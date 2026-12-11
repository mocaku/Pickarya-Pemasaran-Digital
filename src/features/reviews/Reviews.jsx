import { useEffect, useState } from "react"
import { listReviews, postReview, postReply } from "./reviewStore"
import "./reviews.css"

async function readImage(file) {
  if (!file?.size) return ""

  if (
    !["image/jpeg", "image/png"].includes(file.type) ||
    file.size > 1024 * 1024
  ) {
    throw new Error("Pilih JPG atau PNG berukuran maksimal 1 MB.")
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error("Gambar gagal dibaca."))
    reader.readAsDataURL(file)
  })
}

function ReviewForm({ order, onSave }) {
  const [stars, setStars] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  async function submit(event) {
    event.preventDefault()
    if (busy) return

    const data = new FormData(event.currentTarget)
    const text = data.get("text").trim()

    if (!text || !stars) {
      setError("Pilih bintang dan tulis pengalamanmu.")
      return
    }

    setError("")
    setBusy(true)

    try {
      const image = await readImage(data.get("image"))
      const saved = await postReview(order, { stars, text, image })
      onSave(saved)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="pk-card rv-card" onSubmit={submit}>
      <h3>{order.product} · {order.artist}</h3>

      <fieldset>
        <legend>Penilaianmu</legend>
        {[1, 2, 3, 4, 5].map((n) => (
          <label className="rv-star" key={n}>
            <input
              type="radio"
              name="stars"
              required
              aria-label={`${n} bintang`}
              checked={stars === n}
              onChange={() => setStars(n)}
            />
            <span aria-hidden="true">{n <= stars ? "★" : "☆"}</span>
          </label>
        ))}
      </fieldset>

      <label>
        Ulasan
        <textarea
          name="text"
          required
          maxLength={2000}
          className="pk-textarea"
          placeholder="Bagaimana hasil karya dan pengalamanmu dengan artist ini?"
        />
      </label>

      <label>
        Foto (opsional) · JPG/PNG, maks. 1 MB
        <input type="file" name="image" accept="image/jpeg,image/png" />
      </label>

      {error && <p role="alert">{error}</p>}

      <button className="pk-btn pk-btn-primary" disabled={busy}>
        {busy ? "Mengirim…" : "Kirim ulasan"}
      </button>
    </form>
  )
}

function ReviewCard({ row, role, onSave }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  async function submit(event) {
    event.preventDefault()
    if (busy) return

    const reply = new FormData(event.currentTarget).get("reply").trim()

    if (!reply) {
      setError("Isi balasan terlebih dahulu.")
      return
    }

    setBusy(true)
    setError("")

    try {
      const saved = await postReply(row, reply)
      onSave(saved)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <article className="pk-card rv-card">
      <h3>{row.product} · {role === "artist" ? row.buyer : row.artist}</h3>

      <p aria-label={`${row.stars} dari 5 bintang`} className="rv-score">
        {"★".repeat(row.stars)}{"☆".repeat(5 - row.stars)}
      </p>

      <p>{row.text}</p>

      {row.image && (
        <img
          src={row.image}
          loading="lazy"
          alt={`Foto ulasan ${row.product}`}
        />
      )}

      {row.reply ? (
        <blockquote>
          <strong>Balasan artist</strong>
          <p>{row.reply}</p>
        </blockquote>
      ) : (
        role === "artist" && (
          <details>
            <summary>Balas ulasan</summary>
            <form onSubmit={submit}>
              <label>
                Balasanmu
                <textarea
                  name="reply"
                  required
                  maxLength={2000}
                  className="pk-textarea"
                />
              </label>

              {error && <p role="alert">{error}</p>}

              <button className="pk-btn pk-btn-outline" disabled={busy}>
                {busy ? "Mengirim…" : "Kirim balasan"}
              </button>
            </form>
          </details>
        )
      )}
    </article>
  )
}

export default function Reviews({ role, user, orders = [] }) {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState("")
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true

    listReviews(role, user)
      .then((data) => {
        if (active) setRows(data)
      })
      .catch((err) => {
        if (active) setError(err.message)
      })

    return () => { active = false }
  }, [role, user, attempt])

  if (error) {
    return (
      <div role="alert">
        <p>{error}</p>
        <button
          className="pk-btn pk-btn-outline"
          onClick={() => {
            setError("")
            setAttempt((n) => n + 1)
          }}
        >
          Coba lagi
        </button>
      </div>
    )
  }

  if (!rows) return <p>Memuat ulasan…</p>

  const pending = role === "buyer"
    ? orders.filter((order) =>
        order.status === "completed" &&
        String(order.buyerId) === String(user.id) &&
        !rows.some((row) => row._id === String(order._id || order.id))
      )
    : []

  const average = rows.length
    ? (rows.reduce((sum, row) => sum + row.stars, 0) / rows.length)
        .toLocaleString("id-ID", {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        })
    : ""

  return (
    <section className="pk-reviews">
      {role === "artist" && rows.length > 0 && (
        <div className="pk-card rv-card">
          <h2>★ {average}/5</h2>
          <p>Dari {rows.length} ulasan buyer</p>
        </div>
      )}

      {pending.length > 0 && <h2>Pesanan yang bisa diulas</h2>}

      {pending.map((order) => (
        <ReviewForm
          key={order._id || order.id}
          order={order}
          onSave={(row) => setRows((old) => [row, ...old])}
        />
      ))}

      {rows.length > 0 && (
        <h2>{role === "artist" ? "Ulasan buyer" : "Ulasan yang kamu kirim"}</h2>
      )}

      {rows.map((row) => (
        <ReviewCard
          key={row._id}
          row={row}
          role={role}
          onSave={(saved) =>
            setRows((old) => old.map((r) => r._id === saved._id ? saved : r))
          }
        />
      ))}

      {!rows.length && !pending.length && (
        <p className="pk-empty-mini">
          {role === "artist"
            ? "Belum ada ulasan buyer."
            : "Kamu bisa menulis ulasan setelah pesanan selesai."}
        </p>
      )}
    </section>
  )
}
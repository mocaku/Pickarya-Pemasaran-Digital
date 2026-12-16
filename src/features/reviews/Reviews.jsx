import ProfileEmptyState from "../../shared/components/ProfileEmptyState"
import { useEffect, useRef, useState } from "react"
import { listReviews, postReply } from "./reviewStore"
import "./reviews.css"
import RatingSummary from "./RatingSummary"

export function ReviewCard({ row, role, onSave }) {
  const photoDialog = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [replyOpen, setReplyOpen] = useState(false)
  const [draft, setDraft] = useState("")
  const sending = useRef(false)

  function closeReply() {
    setReplyOpen(false)
    setDraft("")
    setError("")
  }

  async function submit(event) {
    event.preventDefault()
    if (sending.current || !replyOpen || row.reply || role !== "artist") return

    const reply = draft.trim()

    if (!reply) {
      setError("Isi balasan terlebih dahulu.")
      return
    }

    sending.current = true
    setBusy(true)
    setError("")

    try {
      const saved = await postReply(row, reply)
      onSave(saved)
      closeReply()
    } catch (err) {
      setError(err.message || "Balasan gagal dikirim. Coba lagi.")
    } finally {
      sending.current = false
      setBusy(false)
    }
  }

  return (
    <article className="pk-card rv-card rv-review-item">
      <header className="rv-card-header">
        <div className="rv-card-identity">
          <h3>{role === "buyer" ? row.artist : row.buyer}</h3>
          <p className="rv-card-product">{row.product}</p>
        </div>
        {row.createdAt && !Number.isNaN(new Date(row.createdAt).getTime()) && (
          <time className="rv-caption rv-card-date" dateTime={new Date(row.createdAt).toISOString()}>{new Date(row.createdAt).toLocaleDateString("id-ID", {day:"numeric", month:"short", year:"numeric"})}</time>
        )}
      </header>
      <p aria-label={`${row.stars} dari 5 bintang`} className="rv-score">
        {"★".repeat(row.stars)}{"☆".repeat(5 - row.stars)}
      </p>

      {row.text && <p className="rv-comment">{row.text}</p>}

      {row.image && (
        <>
          <button type="button" className="rv-thumbnail" aria-label="Perbesar foto ulasan" onClick={()=>photoDialog.current?.showModal()}><img src={row.image} loading="lazy" alt={`Foto ulasan ${row.product}`} /></button>
          <dialog ref={photoDialog} className="rv-photo-dialog" onClick={e=>{if(e.target===e.currentTarget)e.currentTarget.close()}}><button type="button" className="pk-btn pk-btn-outline" onClick={()=>photoDialog.current.close()}>Tutup foto</button><img src={row.image} alt="Foto ulasan ukuran besar"/><a href={row.image} download="foto-ulasan" className="pk-order-link">Unduh foto</a></dialog>
        </>
      )}

      {row.reply ? (
        <blockquote>
          <strong>Balasan artist</strong>
          <p>{row.reply}</p>
        </blockquote>
      ) : (
        role === "artist" && (
          replyOpen ? (
            <form className="rv-reply-form" onSubmit={submit} aria-busy={busy}>
              <label>
                Balasanmu
                <textarea
                  name="reply"
                  required
                  maxLength={2000}
                  className="pk-textarea"
                  placeholder="Tulis balasanmu..."
                  value={draft}
                  disabled={busy}
                  onChange={(event) => {
                    setDraft(event.target.value)
                    setError("")
                  }}
                />
              </label>

              {error && <p role="alert">{error}</p>}

              <div className="rv-reply-actions">
                <button type="button" className="pk-btn pk-btn-outline" disabled={busy} onClick={closeReply}>
                  Batal
                </button>
                <button type="submit" className="pk-btn pk-btn-primary" disabled={busy || !draft.trim()}>
                  {busy ? "Mengirim…" : "Kirim balasan"}
                </button>
              </div>
            </form>
          ) : (
            <button type="button" className="pk-btn pk-btn-outline rv-reply-trigger" onClick={() => setReplyOpen(true)}>
              Balas ulasan
            </button>
          )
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

  return (
    <section className="pk-reviews">
      {role === "artist" && rows.length > 0 && <RatingSummary rows={rows} />}
      {rows.length > 0 && (
        <h2 className="rv-list-heading">{role === "artist" ? "Ulasan buyer" : "Ulasan yang kamu kirim"}</h2>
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

      {!rows.length && (
        <ProfileEmptyState mood="happy" message={role === "artist"
          ? "Belum ada ulasan buyer."
          : "Belum ada ulasan yang kamu kirim. Beri ulasan melalui detail pesanan yang sudah selesai."} />
      )}
    </section>
  )
}
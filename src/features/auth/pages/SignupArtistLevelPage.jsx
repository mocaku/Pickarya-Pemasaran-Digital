import { useRef, useState } from "react"

const levels = {
  beginner: ["Beginner", "0–5"],
  intermediate: ["Intermediate", "6–20"],
  professional: ["Professional", "21+"],
}

function levelFor(count) {
  if (count >= 21) return "professional"
  if (count >= 6) return "intermediate"
  return "beginner"
}

async function makeThumbnail(file) {
  const formats = ["image/jpeg", "image/png", "image/webp"]

  if (!formats.includes(file.type) || file.size > 5 * 1024 * 1024) {
    throw new Error("Gunakan JPG, PNG, atau WebP hingga 5 MB per gambar.")
  }

  const image = await createImageBitmap(file)

  try {
    const scale = Math.min(1, 800 / Math.max(image.width, image.height))
    const canvas = document.createElement("canvas")

    canvas.width = Math.max(1, Math.round(image.width * scale))
    canvas.height = Math.max(1, Math.round(image.height * scale))

    const ctx = canvas.getContext("2d")
    ctx.fillStyle = "white"
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)

    const data = canvas.toDataURL("image/jpeg", 0.65)

    if (data.length > 200000) {
      throw new Error("Pilih versi gambar yang lebih kecil.")
    }

    return data
  } finally {
    image.close()
  }
}

export default function SignupArtistLevelPage({
  signupData,
  setSignupData,
  setCurrentPage,
}) {
  const [step, setStep] = useState(1)
  const [choice, setChoice] = useState(signupData.requestedLevel || "beginner")
  const [photos, setPhotos] = useState(signupData.projectEvidence || [])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [preview, setPreview] = useState(null)

  const picker = useRef(null)
  const dialog = useRef(null)

  const actual = levelFor(photos.length)
  const minimum = { beginner: 0, intermediate: 6, professional: 21 }
  const missing = Math.max(0, minimum[choice] - photos.length)

  async function addPhotos(event) {
    const files = Array.from(event.target.files)
    event.target.value = ""

    if (!files.length || busy) return

    setBusy(true)
    setError("")

    const next = [...photos]
    const problems = []

    try {
      for (const file of files) {
        if (next.length >= 60) {
          problems.push("Maksimal 60 bukti saat mendaftar.")
          break
        }

        try {
          const image = await makeThumbnail(file)

          if (next.includes(image)) {
            throw new Error("Gambar sudah dipilih.")
          }

          next.push(image)
        } catch (err) {
          problems.push(`${file.name} — ${err.message || "Gambar gagal dibaca."}`)
        }
      }

      setPhotos(next)
      setError(problems.join("\n"))
    } finally {
      setBusy(false)
    }
  }

  function nextStep() {
    if (step === 1) {
      setStep(2)
      return
    }

    setSignupData(previous => ({
      ...previous,
      requestedLevel: choice,
      artistLevel: actual,
      projectEvidence: photos,
    }))

    setCurrentPage("signupArtistUsername")
  }

  return (
    <main className="artist-signup">
      <section className="pk-card">
        <h1>{step === 1 ? "Pilih level artist" : "Bukti proyek"}</h1>

        {step === 1 ? (
          <fieldset>
            <legend>Berapa proyek/pesanan yang sudah kamu selesaikan?</legend>

            {Object.entries(levels).map(([key, [name, range]]) => (
              <label key={key} className="level-option">
                <input
                  type="radio"
                  name="requestedLevel"
                  checked={choice === key}
                  onChange={() => setChoice(key)}
                />

                <span>
                  <strong className={`pk-badge pk-badge-${key}`}>{name}</strong>
                  <small>{range} proyek selesai</small>
                </span>
              </label>
            ))}
          </fieldset>
        ) : (
          <>
            <p>
              Kamu memilih <strong className={`pk-badge pk-badge-${choice}`}>{levels[choice][0]}</strong>. Tambahkan
              satu gambar untuk setiap proyek berbeda yang sudah kamu
              selesaikan. Kalau baru mulai, kamu bisa lanjut tanpa gambar.
            </p>

            <h2>Tambah bukti proyek</h2>
            <small>JPG, PNG, atau WebP · Maks. 5 MB per gambar</small>

            <input
              ref={picker}
              hidden
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={addPhotos}
            />

            <button
              type="button"
              className="pk-btn pk-btn-outline pick-project"
              disabled={busy || photos.length >= 60}
              onClick={() => picker.current.click()}
            >
              {busy
                ? "Memproses gambar…"
                : photos.length
                  ? "+ Tambah gambar lagi"
                  : "+ Pilih gambar"}
            </button>

            <div className="project-grid">
              {photos.map((src, index) => (
                <div className="project-tile" key={src}>
                  <button
                    type="button"
                    className="project-thumb"
                    aria-label={`Perbesar bukti proyek ${index + 1}`}
                    onClick={() => {
                      setPreview(index)
                      dialog.current.showModal()
                    }}
                  >
                    <img src={src} alt={`Bukti proyek ${index + 1}`} />
                  </button>

                  <button
                    type="button"
                    className="project-remove"
                    aria-label={`Hapus bukti proyek ${index + 1}`}
                    disabled={busy}
                    onClick={() =>
                      setPhotos(current => current.filter(photo => photo !== src))
                    }
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>

            <div className="project-count" role="status">
              <strong>{photos.length} proyek · </strong>
              <span className={`pk-badge pk-badge-${actual}`}>{levels[actual][0]}</span>

              {missing > 0 && (
                <p>
                  Tambah {missing} bukti lagi untuk mencapai {levels[choice][0]},
                  atau lanjut sebagai {levels[actual][0]}.
                </p>
              )}
            </div>

            {error && <p role="alert">{error}</p>}
          </>
        )}

        <footer>
          <button
            type="button"
            className="pk-btn pk-btn-ghost"
            disabled={busy}
            onClick={() =>
              step === 2 ? setStep(1) : setCurrentPage("signupArtistBank")
            }
          >
            Kembali
          </button>

          <button
            type="button"
            className="pk-btn pk-btn-primary"
            disabled={busy}
            onClick={nextStep}
          >
            {step === 1 ? "Lanjut" : `Lanjut sebagai ${levels[actual][0]}`}
          </button>
        </footer>

        <dialog
          ref={dialog}
          className="project-preview"
          aria-label="Pratinjau bukti proyek"
          onClose={() => setPreview(null)}
        >
          {preview !== null && (
            <>
              <h2>Bukti proyek {preview + 1}</h2>
              <img src={photos[preview]} alt={`Bukti proyek ${preview + 1}`} />
            </>
          )}

          <button
            type="button"
            className="pk-btn pk-btn-outline"
            onClick={() => dialog.current.close()}
          >
            Tutup
          </button>
        </dialog>
      </section>
    </main>
  )
}
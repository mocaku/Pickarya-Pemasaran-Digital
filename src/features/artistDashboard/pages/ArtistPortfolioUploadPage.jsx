import { useEffect, useRef, useState } from "react"

async function uploadImage(file) {
  const body = new FormData()
  body.append("file", file)
  body.append("upload_preset", "pickarya_portofolio")

  const response = await fetch(
    "https://api.cloudinary.com/v1_1/dbno33age/image/upload",
    { method: "POST", body },
  )

  const data = await response.json()

  if (!response.ok || !data.secure_url) {
    throw new Error(`Gagal mengunggah ${file.name}. Coba lagi.`)
  }

  return data.secure_url
}

export default function ArtistPortfolioUploadPage({
  initialPortfolio,
  onUploadPortfolio,
  setCurrentPage,
}) {
  const [pages, setPages] = useState(() =>
    (initialPortfolio?.pages || []).map(page => ({
      ...page,
      id: page.id || page._id || crypto.randomUUID(),
    })),
  )

  const [min, setMin] = useState(initialPortfolio?.durationMin || "1")
  const [max, setMax] = useState(initialPortfolio?.durationMax || "2")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState(null)

  const picker = useRef(null)
  const dialog = useRef(null)
  const urls = useRef(new Set())
  const uploaded = useRef(new Map())

  useEffect(() => {
    const owned = urls.current
    return () => owned.forEach(url => URL.revokeObjectURL(url))
  }, [])

  function addImages(event) {
    const files = Array.from(event.target.files)
    event.target.value = ""
    if (!files.length) return

    const added = []
    const rejected = []

    for (const file of files) {
      if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) {
        rejected.push(file.name)
        continue
      }

      const imageUrl = URL.createObjectURL(file)
      urls.current.add(imageUrl)

      added.push({
        id: crypto.randomUUID(),
        fileName: file.name,
        imageUrl,
        file,
      })
    }

    setPages(current => [...current, ...added])
    setError(
      rejected.length
        ? `File berikut harus berupa gambar dengan ukuran maksimal 10 MB: ${rejected.join(", ")}.`
        : "",
    )
  }

  function removeImage(page) {
    if (urls.current.delete(page.imageUrl)) {
      URL.revokeObjectURL(page.imageUrl)
    }

    uploaded.current.delete(page.id)
    setPages(current => current.filter(item => item.id !== page.id))
    setError("")
  }

  async function savePortfolio(event) {
    event.preventDefault()
    if (busy) return

    if (!pages.length) {
      setError("Tambahkan gambar sampul terlebih dahulu.")
      return
    }

    const validDays = [min, max].every(
      n => Number.isSafeInteger(Number(n)) && Number(n) > 0,
    )

    if (!validDays || Number(max) < Number(min)) {
      setError("Periksa estimasi pengerjaan. Durasi akhir harus sama atau lebih lama dari durasi awal.")
      return
    }

    setBusy(true)
    setError("")

    try {
      const saved = []

      for (const page of pages) {
        let imageUrl = page.imageUrl

        if (page.file) {
          imageUrl = uploaded.current.get(page.id) || await uploadImage(page.file)
          uploaded.current.set(page.id, imageUrl)
        }

        saved.push({
          id: page.id,
          pageNumber: saved.length + 1,
          fileName: page.fileName,
          imageUrl,
        })
      }

      await onUploadPortfolio({
        ...initialPortfolio,
        id: initialPortfolio?.id || crypto.randomUUID(),
        title: initialPortfolio?.title || "Portofolio",
        durationMin: String(min),
        durationMax: String(max),
        pages: saved,
        products: initialPortfolio?.products || [],
      })
    } catch (err) {
      setError(err.message || "Portofolio gagal disimpan. Coba lagi.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="pk-page porto-editor">
      <header>
        <button
          type="button"
          className="pk-icon-btn"
          aria-label="Kembali ke dashboard"
          disabled={busy}
          onClick={() => setCurrentPage("profile")}
        >
          ←
        </button>
        <h1 className="pk-page-title">Portofolio saya</h1>
      </header>

      <form className="pk-card" onSubmit={savePortfolio}>
        <h2>Gambar portofolio</h2>

        <p>
          Gambar pertama menjadi sampul. Setelah itu, gunakan satu slide untuk
          setiap jenis jasa. Tampilkan contoh karya, harga, dan satuan
          pemesanannya. Misalnya, poster Rp10.000 per halaman, animasi per
          detik atau menit, dan presentasi per slide.
        </p>

        <p className="porto-note">
          Beri watermark pada contoh karya sebelum mengunggahnya.
        </p>

        <input
          ref={picker}
          hidden
          type="file"
          accept="image/*"
          multiple
          onChange={addImages}
        />

        <div>
          <button
            type="button"
            className="pk-btn pk-btn-outline"
            disabled={busy}
            onClick={() => picker.current.click()}
          >
            {pages.length ? "+ Tambah gambar lagi" : "+ Pilih gambar"}
          </button>
          <small>Maksimal 10 MB per gambar</small>
        </div>

        <div className="project-grid">
          {pages.map((page, index) => (
            <div key={page.id} className="project-tile">
              <button
                type="button"
                className="project-thumb"
                aria-label={`Lihat gambar ${index + 1}`}
                onClick={() => {
                  setPreview(page)
                  dialog.current.showModal()
                }}
              >
                <img src={page.imageUrl} alt={page.fileName || "Contoh karya"} />
              </button>

              <button
                type="button"
                className="project-remove"
                aria-label={`Hapus gambar ${index + 1}`}
                disabled={busy}
                onClick={() => removeImage(page)}
              >
                ×
              </button>

              <small>{index === 0 ? "Sampul" : `Slide ${index + 1}`}</small>
            </div>
          ))}
        </div>

        <fieldset>
          <legend>Estimasi pengerjaan (hari)</legend>
          <div className="porto-days">
            {[
              ["Dari", min, setMin],
              ["Sampai", max, setMax],
            ].map(([label, value, setValue]) => (
              <label key={label}>
                {label}
                <input
                  className="pk-input"
                  type="number"
                  min="1"
                  step="1"
                  required
                  disabled={busy}
                  value={value}
                  onChange={event => setValue(event.target.value)}
                />
              </label>
            ))}
          </div>
        </fieldset>

        {error && <p role="alert">{error}</p>}

        <button className="pk-btn pk-btn-primary" disabled={busy}>
          {busy ? "Menyimpan…" : "Simpan portofolio"}
        </button>
      </form>

      <dialog
        ref={dialog}
        className="project-preview"
        aria-label="Pratinjau portofolio"
        onClose={() => setPreview(null)}
      >
        {preview && (
          <img src={preview.imageUrl} alt={preview.fileName || "Contoh karya"} />
        )}
        <button
          type="button"
          className="pk-btn pk-btn-outline"
          onClick={() => dialog.current.close()}
        >
          Tutup
        </button>
      </dialog>
    </main>
  )
}
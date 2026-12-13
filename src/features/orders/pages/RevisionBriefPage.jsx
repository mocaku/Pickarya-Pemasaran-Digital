import { useState } from "react"
import { OrderConfirmation } from "../components/PaymentTools"
import "../components/payment.css"
import BriefFiles from "../../cart/BriefFiles"
import "../../cart/cart.css"

const apiMode = Boolean(import.meta.env.VITE_API_URL)
export function revisionExternalLink(value) {
  const raw = String(value || "").trim()
  if (!raw || /\s/.test(raw)) return ""
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`)
    return url.hostname.includes(".") && ["https:", "http:"].includes(url.protocol) ? url.href : ""
  } catch { return "" }
}

export default function RevisionBriefPage({ selectedOrder, setCurrentPage, requestRevisionByBuyer }) {
  const [description, setDescription] = useState("")
  const [files, setFiles] = useState([])
  const [supportLink, setSupportLink] = useState("")
  const [busy, setBusy] = useState(false)
  const [confirmRevision, setConfirmRevision] = useState(false)
  const [error, setError] = useState("")
  if (!selectedOrder) return <div className="pk-page">Tidak ada pesanan yang dipilih.</div>
  const resultHref = revisionExternalLink(selectedOrder.resultLink)
  async function submit(event) {
    event.preventDefault()
    if (busy) return
    if (!description.trim()) return setError("Deskripsi revisi wajib diisi.")
    const link = revisionExternalLink(supportLink)
    if (apiMode && supportLink.trim() && !link) return setError("Masukkan link pendukung yang valid.")
    setError("")
    setConfirmRevision(true)
  }
  async function sendRevision() {
    setBusy(true)
    try {
      await requestRevisionByBuyer(selectedOrder._id || selectedOrder.id, description.trim(), revisionExternalLink(supportLink), files)
      setCurrentPage("orderDetail")
    } finally { setBusy(false) }
  }
  return <div className="pk-page pk-brief-shell">
    <header style={{textAlign:"center",marginBottom:24}}>
      <h1 className="pk-page-title">Brief Revisi</h1>
      <span className="pk-eyebrow">{selectedOrder._id || selectedOrder.id}</span>
      <p className="pk-page-subtitle">Lengkapi detail revisi agar artist memahami perubahan yang kamu inginkan.</p>
    </header>
    <form className="pk-card pk-brief-card" style={{display:"grid",gap:20}} onSubmit={submit}>
      <div><p className="pk-label">HASIL KARYA YANG DIREVISI</p>
        {resultHref ? <a href={resultHref} target="_blank" rel="noreferrer" className="pk-btn pk-btn-ghost" style={{width:180,height:48}}>Lihat Hasil</a> : <p>Link hasil belum tersedia.</p>}
      </div>
      <div><label className="pk-label" htmlFor="revision-description">Deskripsi Request Revisi</label>
        <textarea id="revision-description" className="pk-textarea" value={description} disabled={busy} onChange={e=>setDescription(e.target.value)} placeholder="Jelaskan perubahan yang kamu inginkan..." style={{height:160}} />
      </div>
      {apiMode ? <div><label className="pk-label" htmlFor="revision-link">Link pendukung (opsional)</label><input id="revision-link" className="pk-input" value={supportLink} onChange={e=>setSupportLink(e.target.value)} disabled={busy} placeholder="https://drive.google.com/..."/><p className="brief-file-help">Upload file revisi belum tersedia pada API. Gunakan link yang dapat diakses artist.</p></div> : <BriefFiles files={files} onChange={setFiles} label="File pendukung (opsional)" disabled={busy}/>}
      <p className="brief-file-help">Deskripsi dan lampiran tidak dapat diubah atau dihapus setelah brief revisi dikirim.</p>
      {error && <p role="alert" className="pk-alert">{error}</p>}
      <div style={{display:"flex",gap:12}}><button type="button" disabled={busy} className="pk-btn pk-btn-ghost" style={{flex:1}} onClick={()=>setCurrentPage("orderDetail")}>Batal</button><button disabled={busy || !description.trim()} className="pk-btn pk-btn-primary" style={{flex:2}}>{busy?"Mengirim…":"Kirim Revisi"}</button></div>
    </form>
    {confirmRevision && <OrderConfirmation
      title="Kirim brief revisi?"
      message="Pastikan deskripsi dan lampiran sudah benar. Kamu hanya memiliki satu kesempatan revisi, dan brief tidak dapat diubah setelah dikirim."
      confirmLabel="Ya, kirim revisi"
      onConfirm={sendRevision}
      onCancel={() => setConfirmRevision(false)}
    />}
  </div>
}

import { useEffect, useRef, useState } from "react"
import { FiArrowLeft, FiImage, FiX } from "react-icons/fi"
import { listReviews, postReview } from "./reviewStore"
import "./reviews.css"

function readImage(file) {
  if (!file) return Promise.resolve("")
  if (!['image/jpeg','image/png'].includes(file.type) || file.size > 1024*1024) return Promise.reject(new Error("Pilih JPG atau PNG maksimal 1 MB."))
  return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error("Foto gagal dibaca."));reader.readAsDataURL(file)})
}
export default function ReviewFormPage({order,user,onBack,onSaved}) {
  const [stars,setStars]=useState(0), [text,setText]=useState(""), [image,setImage]=useState(""), [error,setError]=useState(""), [busy,setBusy]=useState(false), [imageBusy,setImageBusy]=useState(false), [eligibility,setEligibility]=useState("loading")
  const fileRef=useRef(null)
  const id=String(order?._id||order?.id)
  const owns=!!order && user?.role==="buyer" && order.status==="completed" && String(user.id)===String(order.buyerId)
  useEffect(()=>{if(!owns)return;let live=true;listReviews("buyer",user).then(rows=>{if(live)setEligibility(rows.some(r=>String(r._id)===id)?"reviewed":"ready")}).catch(e=>{if(live){setError(e.message);setEligibility("error")}});return()=>{live=false}},[owns,id,user])
  async function choose(event){const file=event.target.files?.[0];event.target.value="";if(!file)return;setImageBusy(true);setError("");try{setImage(await readImage(file))}catch(e){setError(e.message)}finally{setImageBusy(false)}}
  async function submit(e){e.preventDefault();if(busy||imageBusy||!owns||eligibility!=="ready"||!stars)return;setBusy(true);setError("");try{await postReview(order,{stars,text:text.trim(),image});onSaved()}catch(err){setError(err.message)}finally{setBusy(false)}}
  return <main className="pk-page pk-brief-shell rv-form-page">
    <div className="pk-heading-main"><button type="button" className="pk-icon-btn" aria-label="Kembali" disabled={busy} onClick={onBack}><FiArrowLeft/></button><h1 className="pk-page-title">Tulis Ulasan</h1></div>
    {!owns ? <p>Hanya pesanan selesai milikmu yang bisa diulas.</p> : eligibility !== "ready" ? <p role="status">{eligibility==="reviewed"?"Pesanan sudah diulas.":eligibility==="error"?error:"Memeriksa pesanan…"}</p> : <>
      <div className="pk-card rv-card rv-order-info">{order.productCoverImageUrl&&<img src={order.productCoverImageUrl} alt="Produk"/>}<div><h3>{order.product} ×{order.quantity||1}</h3><p>{order.artist}</p><small>Pesanan selesai</small></div></div>
      <form className="pk-card rv-card" onSubmit={submit}>
        <fieldset className="rv-rating-input" disabled={busy}><legend>Bagaimana hasil karyanya? (wajib)</legend><div>{[1,2,3,4,5].map(n=><label className="rv-star" key={n}><input type="radio" name="stars" checked={stars===n} onChange={()=>setStars(n)} aria-label={`${n} bintang`}/><span aria-hidden="true">{n<=stars?"★":"☆"}</span></label>)}</div><p>{["Pilih rating","Sangat kurang","Kurang","Cukup","Bagus","Sangat bagus!"][stars]}</p></fieldset>
        <label><span className="pk-label">Komentar (opsional)</span><textarea className="pk-textarea" value={text} disabled={busy} maxLength={2000} onChange={e=>setText(e.target.value)} placeholder="Ceritakan pengalamanmu dengan artist ini…"/></label>
        <div><p className="pk-label">Foto pendukung (opsional)</p><p className="rv-caption">1 foto · JPG/PNG · Maks. 1 MB</p><input ref={fileRef} hidden type="file" accept="image/jpeg,image/png" disabled={busy||imageBusy} onChange={choose}/>{image?<div className="rv-photo-preview"><img src={image} alt="Foto yang dipilih"/><button type="button" disabled={busy} className="pk-icon-btn" aria-label="Hapus foto" onClick={()=>setImage("")}><FiX/></button></div>:null}<button type="button" disabled={busy||imageBusy} className="rv-upload" onClick={()=>fileRef.current.click()}><FiImage/>{imageBusy?"Membaca foto…":image?"Ganti foto":"Tambah foto"}</button></div>
        <p className="rv-caption">Rating dan ulasan dapat dilihat oleh pengunjung profil artist. Jangan unggah informasi pribadi.</p>
        {import.meta.env.VITE_API_URL && <p className="rv-caption">API lama masih mewajibkan komentar. Rating saja tersedia di mode preview sampai integrasi backend selesai.</p>}
        {error&&<p role="alert">{error}</p>}
        <button className="pk-btn pk-btn-primary" disabled={!stars||busy||imageBusy}>{busy?"Mengirim…":"Kirim ulasan"}</button>
      </form>
    </>}
  </main>
}

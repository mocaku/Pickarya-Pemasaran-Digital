import { useEffect, useState } from "react"
import { listReviews } from "./reviewStore"
export default function OrderReviewAction({ order, user, onWrite, onView }) {
  const [state,setState] = useState("loading")
  const [retry,setRetry] = useState(0)
  const id = String(order?._id || order?.id)
  const eligible = user?.role === "buyer" && order?.status === "completed" && String(user.id) === String(order.buyerId)
  useEffect(()=>{
    if (!eligible) return
    let live=true;setState("loading")
    listReviews("buyer",user).then(rows=>{if(live)setState(rows.some(r=>String(r._id)===id)?"reviewed":"ready")}).catch(()=>{if(live)setState("error")})
    return ()=>{live=false}
  },[eligible,id,user,retry])
  if(!eligible) return null
  if(state==="loading")return <p>Memeriksa ulasan…</p>
  if(state==="error")return <button type="button" className="pk-btn pk-btn-outline" onClick={()=>setRetry(n=>n+1)}>Coba cek ulasan lagi</button>
  return <div className="rv-order-action">{state==="reviewed" ? <><p>Ulasan telah dikirim.</p><button type="button" className="pk-btn pk-btn-outline" onClick={onView}>Lihat ulasan</button></> : <><p>Bagaimana pengalamanmu dengan artist ini?</p><button type="button" className="pk-btn pk-btn-primary" onClick={onWrite}>★ Beri ulasan</button></>}</div>
}

import { ratingInfo } from "./reviewStore"
export default function RatingSummary({ rows }) {
  const { count, average } = ratingInfo(rows)
  const formatted = average?.toLocaleString("id-ID", {minimumFractionDigits:1,maximumFractionDigits:1})
  return <section className="pk-card rv-card rv-summary">
    <p className="rv-caption">Rating keseluruhan</p>
    {count ? <><div className="rv-average"><strong>{formatted}</strong><span>/5</span></div>
      <div className="rv-stars-centered" aria-label={`${formatted} dari 5 bintang`}><span>★★★★★</span><span aria-hidden="true" style={{width:`${average/5*100}%`}}>★★★★★</span></div>
      <p className="rv-caption">Berdasarkan {count} ulasan buyer</p>
      <div className="rv-distribution">{[5,4,3,2,1].map(n=>{const total=rows.filter(r=>r.stars===n).length;return <div key={n}><span>{n} ★</span><span className="rv-track"><span style={{width:`${total/count*100}%`}}/></span><span>{total}</span></div>})}</div>
    </> : <p>Belum ada ulasan</p>}
  </section>
}

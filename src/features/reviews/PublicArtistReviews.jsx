import { useEffect,useState } from "react"
import { listPublicArtistReviews, ratingInfo } from "./reviewStore"
import { FiArrowLeft, FiChevronRight } from "react-icons/fi"
import ProfileEmptyState from "../../shared/components/ProfileEmptyState"
import { ReviewCard } from "./Reviews"
import "./reviews.css"
function usePublicReviews(artist) {
  const [state,setState]=useState({rows:null,error:false,loading:true})
  const key=JSON.stringify([artist?.id,artist?.artistUserId,artist?.name])
  useEffect(()=>{let live=true;setState({rows:null,error:false,loading:true});if(artist)listPublicArtistReviews(artist).then(rows=>{if(live)setState({rows,error:false,loading:false})}).catch(()=>{if(live)setState({rows:null,error:true,loading:false})});return()=>{live=false}},[key])
  return state
}
export function ArtistRating({artist, compact = false}) {
  const {rows,loading,error}=usePublicReviews(artist)
  if(loading||error||rows===null)return null
  const {count,average}=ratingInfo(rows)
  return <p className="rv-inline-rating">{count?<><span>★</span> {average.toLocaleString("id-ID",{minimumFractionDigits:1,maximumFractionDigits:1})} <small>({count})</small></>:<small>{compact ? "Belum diulas" : "Belum ada ulasan"}</small>}</p>
}
function CompactRating({ rows }) {
  const {count,average}=ratingInfo(rows)
  return <div className="rv-compact-rating">
    {count ? <><div className="rv-compact-score"><span aria-hidden="true">★</span><strong>{average.toLocaleString("id-ID",{minimumFractionDigits:1,maximumFractionDigits:1})}</strong><small>/5</small></div><p className="rv-caption">{count} ulasan buyer</p></> : <p className="rv-caption">Belum ada ulasan</p>}
  </div>
}

export default function PublicArtistReviews({artist,onOpen}) {
  const {rows,loading,error}=usePublicReviews(artist)
  return <section className="rv-public rv-public-compact" aria-label="Ulasan artist">
    <h2 className="rv-list-heading">Ulasan Artist</h2>
    <div className="pk-card rv-compact-card">
      {loading?<p role="status">Memuat ulasan…</p>:error?<p>Ulasan belum dapat dimuat.</p>:rows===null?<p>Ulasan publik belum tersedia pada API.</p>:<>
        <CompactRating rows={rows}/>
        {rows.length>0 && <button type="button" className="rv-public-link" onClick={onOpen}>Lihat ulasan lengkap <FiChevronRight aria-hidden="true"/></button>}
      </>}
    </div>
  </section>
}

export function PublicArtistReviewsPage({artist,onBack}) {
  const {rows,loading,error}=usePublicReviews(artist)
  return <main className="pk-page pk-page-narrow rv-public-page">
    <div className="pk-heading-main"><button type="button" className="pk-icon-btn" aria-label="Kembali ke detail artist" onClick={onBack}><FiArrowLeft/></button><div><h1 className="pk-page-title">Ulasan Artist</h1><p className="rv-caption">{artist?.name}</p></div></div>
    {loading?<p role="status">Memuat ulasan…</p>:error?<p role="alert">Ulasan belum dapat dimuat.</p>:rows===null?<p>Ulasan publik belum tersedia pada API.</p>:<>
      <div className="pk-card rv-compact-card"><CompactRating rows={rows}/></div>
      {rows.length===0?<ProfileEmptyState mood="happy" message="Belum ada ulasan buyer."/>:<section className="pk-reviews" aria-label="Daftar ulasan buyer">{rows.map(row=><ReviewCard key={row._id} row={row} role="public"/>)}</section>}
    </>}
  </main>
}

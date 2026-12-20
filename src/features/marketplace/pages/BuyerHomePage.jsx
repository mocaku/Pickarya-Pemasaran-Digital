import { listPublicArtistReviews, ratingInfo } from "../../reviews/reviewStore"
import { sortByRating, catalogFilters } from "../../../shared/utils/orderTerms"
import { useEffect, useRef, useState } from "react"
import { HiOutlineAdjustmentsHorizontal } from "react-icons/hi2"
import Pika from "../../../shared/components/Pika"
import ArtistCard from "../components/ArtistCard"

function BuyerHomePage({
  showFilter,
  setShowFilter,
  categories,
  selectedCategories,
  setSelectedCategories,
  removeCategory,
  artistLevels = [],
  selectedLevels = [],
  setSelectedLevels,
  removeLevel = () => {},
  filteredArtists,
  ratingSort, setRatingSort, onlyAccepting, setOnlyAccepting,
  searchQuery = "",
  openDetail,
}) {
  const filterRef = useRef(null)
  const [draftCategories, setDraftCategories] = useState([])
  const [draftLevels, setDraftLevels] = useState([])
  const [draftRating,setDraftRating] = useState(false)
  const [draftAccepting,setDraftAccepting] = useState(false)
  const [ratingState,setRatingState] = useState({key:"", summaries:new Map(), error:false})
  const ratingKey = JSON.stringify(filteredArtists.map(a=>[a.id ?? a._id,a.artistUserId,a.name]))
  useEffect(()=>{
    if (!ratingSort) return
    let live=true
    Promise.all(filteredArtists.map(async a=>{
      const rows=await listPublicArtistReviews(a)
      if (rows === null) throw new Error("Rating publik belum tersedia")
      return [String(a.id ?? a._id),ratingInfo(rows)]
    })).then(rows=>{if(live)setRatingState({key:ratingKey,summaries:new Map(rows),error:false})}).catch(()=>{if(live)setRatingState({key:ratingKey,summaries:new Map(),error:true})})
    return ()=>{live=false}
  },[ratingSort,ratingKey])
  const sortedArtists = ratingSort && ratingState.key===ratingKey && !ratingState.error ? sortByRating(filteredArtists,ratingState.summaries) : filteredArtists
  const draftCount = draftCategories.length + draftLevels.length + Number(draftRating) + Number(draftAccepting)
  const toggle = (set, value) => set(old => old.includes(value) ? old.filter(item => item !== value) : [...old, value])
  const closeFilter = () => setShowFilter(false)
  const openFilter = () => {
    if (showFilter) return closeFilter()
    setDraftCategories([...selectedCategories])
    setDraftLevels([...selectedLevels])
    setDraftRating(ratingSort)
    setDraftAccepting(onlyAccepting)
    setShowFilter(true)
  }
  useEffect(() => {
    if (!showFilter) return
    const outside = e => { if (!filterRef.current?.contains(e.target)) setShowFilter(false) }
    const escape = e => { if (e.key === "Escape") { setShowFilter(false); filterRef.current?.querySelector("button")?.focus() } }
    document.addEventListener("pointerdown", outside)
    document.addEventListener("keydown", escape)
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape) }
  }, [showFilter, setShowFilter])
  const hasFilters = selectedCategories.length > 0 || selectedLevels.length > 0 || ratingSort || onlyAccepting
  const activeFilterCount = selectedCategories.length + selectedLevels.length + Number(ratingSort) + Number(onlyAccepting)

  return (
    <main className="pk-page pk-marketplace-home">
      <section className="pk-home-hero pk-pika-hero" aria-labelledby="pika-hero-title">
        <div className="pk-home-copy">
          <span className="pk-pika-kicker">Halo, aku Pika! <span aria-hidden="true">✦</span></span>
          <h1 id="pika-hero-title" className="pk-home-title">Temukan <span>artist terbaik</span> untuk karya digitalmu.</h1>
          <p className="pk-home-desc">Jelajahi portofolio, pilih artist sesuai kebutuhanmu, dan ajukan brief untuk karya yang kamu inginkan.</p>
        </div>
        <div className="pk-pika-hero-art" aria-hidden="true">
          <span className="pk-pika-spark pk-pika-spark-one">✦</span>
          <Pika mood="hi" loading="eager" />
          <span className="pk-pika-spark pk-pika-spark-two">✧</span>
        </div>
      </section>

      <div className="pk-home-toolbar">
        <div>
          <h2 className="pk-toolbar-title">Rekomendasi Artist</h2>
          <p className="pk-toolbar-subtitle">
            {searchQuery.trim()
              ? `Hasil pencarian untuk "${searchQuery.trim()}"`
              : `${filteredArtists.length} artist tersedia untuk kamu pilih`}
          </p>
        </div>

        <div className="pk-home-filter" ref={filterRef}>
          <button
            onClick={openFilter}
            type="button"
            aria-expanded={showFilter}
            className={`pk-btn pk-filter-trigger ${showFilter || hasFilters ? "pk-filter-selected" : "pk-btn-outline"}`}
          >
            <HiOutlineAdjustmentsHorizontal style={{ fontSize: 18 }} />
            Filter
            {hasFilters && (
              <span style={{
                background: "var(--text-dark)", color: "var(--white)",
                borderRadius: "50%", width: 20, height: 20,
                fontSize: 11, fontWeight: 800, display: "inline-flex",
                alignItems: "center", justifyContent: "center", marginLeft: 4,
              }}>
                {activeFilterCount}
              </span>
            )}
          </button>

          {showFilter && (
            <>
              <div className="pk-filter-panel pk-filter-compact" aria-label="Filter Artist">
                <div className="pk-filter-heading"><h3 className="pk-filter-title">Filter Artist</h3><button type="button" className="pk-icon-btn" aria-label="Tutup filter" onClick={closeFilter}>×</button></div>

                <p style={{ fontSize: 12, fontWeight: 900, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--gray-text)", marginBottom: 10 }}>
                  Produk
                </p>
                <div className="pk-filter-products" role="region" aria-label="Pilihan kategori produk" tabIndex={0}>
                  {categories.map((category) => {
                    const selected = draftCategories.includes(category)
                    return (
                      <button
                        key={category}
                        onClick={() => toggle(setDraftCategories, category)}
                        aria-pressed={selected}
                        className={`pk-chip ${selected ? "active" : ""}`}
                      >
                        {category}
                        {selected && <span style={{ fontWeight: 900 }}>×</span>}
                      </button>
                    )
                  })}
                </div>

                <hr className="pk-divider" />

                <p style={{ fontSize: 12, fontWeight: 900, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--gray-text)", marginBottom: 10 }}>
                  Level Artist
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 24 }}>
                  {artistLevels.map((level) => {
                    const selected = draftLevels.includes(level.value)
                    return (
                      <button
                        key={level.value}
                        onClick={() => toggle(setDraftLevels, level.value)}
                        aria-pressed={selected}
                        className={`pk-chip ${selected ? "active" : ""}`}
                      >
                        {level.label}
                        {selected && <span style={{ fontWeight: 900 }}>×</span>}
                      </button>
                    )
                  })}
                </div>

                {catalogFilters && <>
                  <hr className="pk-divider" />
                  <p className="pk-filter-extra-label">Urutkan & ketersediaan</p>
                  <div className="pk-filter-extra">
                    <button type="button" aria-pressed={draftRating} className={`pk-chip ${draftRating ? "active" : ""}`} onClick={()=>setDraftRating(v=>!v)}>Rating tertinggi</button>
                    <button type="button" aria-pressed={draftAccepting} className={`pk-chip ${draftAccepting ? "active" : ""}`} onClick={()=>setDraftAccepting(v=>!v)}>Menerima pesanan saja</button>
                  </div>
                  <p className="pk-terms-hint">Default: portofolio yang terbaru dipublikasikan.</p>
                </>}
                <div style={{ display: "flex", gap: 10 }}>
                  {(hasFilters || draftCount > 0) && (
                    <button
                      onClick={() => {
                        setDraftCategories([])
                        setDraftLevels([])
                        setSelectedCategories([])
                        setSelectedLevels([])
                        setDraftRating(false); setDraftAccepting(false); setRatingSort(false); setOnlyAccepting(false)
                      }}
                      className="pk-btn pk-btn-ghost"
                      style={{ flex: 1, height: 42, fontSize: 14 }}
                    >
                      Reset
                    </button>
                  )}
                  <button
                    disabled={!draftCount}
                    onClick={() => { setSelectedCategories(draftCategories); setSelectedLevels(draftLevels); setRatingSort(draftRating); setOnlyAccepting(draftAccepting); closeFilter() }}
                    className="pk-btn pk-btn-primary"
                    style={{ flex: 2, height: 42, fontSize: 14 }}
                  >
                    Terapkan
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ACTIVE FILTERS */}
      {hasFilters && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 18 }}>
          {ratingSort && <button type="button" className="pk-chip active" onClick={()=>setRatingSort(false)}>Rating tertinggi ×</button>}
          {onlyAccepting && <button type="button" className="pk-chip active" onClick={()=>setOnlyAccepting(false)}>Menerima pesanan saja ×</button>}
          {selectedCategories.map((category) => (
            <button key={category} onClick={() => removeCategory(category)} className="pk-chip active">
              {category} <span style={{ fontWeight: 900 }}>×</span>
            </button>
          ))}
          {selectedLevels.map((levelValue) => {
            const level = artistLevels.find((item) => item.value === levelValue)
            return (
              <button key={levelValue} onClick={() => removeLevel(levelValue)} className="pk-chip active">
                {level?.label || levelValue} <span style={{ fontWeight: 900 }}>×</span>
              </button>
            )
          })}
        </div>
      )}

      {/* ARTIST GRID */}
      {ratingSort && ratingState.key !== ratingKey && <p role="status" className="pk-terms-hint">Mengurutkan rating…</p>}
      {ratingSort && ratingState.key === ratingKey && ratingState.error && <p role="alert">Rating belum dapat dimuat. Menampilkan urutan default.</p>}
      {filteredArtists.length > 0 ? (
        <div className="pk-artist-grid">
          {sortedArtists.map((artist) => (
            <ArtistCard
              key={artist.id}
              artist={artist}
              openDetail={openDetail}
              selectedCategories={selectedCategories}
            />
          ))}
        </div>
      ) : (
        <div className="pk-card pk-empty">
          <Pika mood="confused" className="pk-pika-empty" />
          <p className="pk-empty-text">
            {searchQuery.trim()
              ? `Artist "${searchQuery.trim()}" tidak ditemukan`
              : hasFilters ? "Belum ada artist yang cocok dengan filtermu." : "Belum ada artist yang tersedia."}
          </p>
          {hasFilters && <button type="button" className="pk-btn pk-btn-outline" onClick={() => { selectedCategories.forEach(removeCategory); selectedLevels.forEach(removeLevel); setRatingSort(false); setOnlyAccepting(false) }}>Reset filter</button>}
        </div>
      )}
    </main>
  )
}

export default BuyerHomePage

import { acceptingOrders } from "../../../shared/utils/orderTerms"
import { ArtistRating } from "../../reviews/PublicArtistReviews"
import { FiHeart } from "react-icons/fi"
import { FaHeart } from "react-icons/fa"

const LEVEL_LABELS = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  professional: "Professional",
}

const LEVEL_CLASS = {
  beginner: "pk-badge pk-badge-beginner",
  intermediate: "pk-badge pk-badge-intermediate",
  professional: "pk-badge pk-badge-professional",
}

function ArtistCard({
  artist,
  openDetail,
  selectedCategories = [],
  showLikeButton = false,
  isLiked = false,
  onToggleLike = () => {},
}) {
  const artistCoverImage =
    artist.coverImageUrl ||
    artist.portfolioPages?.[0]?.imageUrl ||
    (typeof artist.portfolio?.[0] === "string" ? artist.portfolio[0] : "")

  return (
    <div className="pk-card pk-artist-card">
      <button type="button" className="pk-artist-open" aria-label={`Buka portofolio ${artist.name}`} onClick={() => openDetail(artist)} />
      {/* IMAGE */}
      <div className="pk-artist-card-media">
        {showLikeButton && (
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onToggleLike(artist) }}
            className={`pk-icon-btn ${isLiked ? "liked" : ""}`}
            style={{ position: "absolute", top: 10, right: 10, zIndex: 5, width: 36, height: 36 }}
            aria-label={isLiked ? "Hapus dari favorit" : "Sukai portofolio"}
            aria-pressed={isLiked}
          >
            {isLiked
              ? <FaHeart style={{ fontSize: 16 }} />
              : <FiHeart style={{ fontSize: 16 }} />}
          </button>
        )}

        {artistCoverImage
          ? <img src={artistCoverImage} alt={`Portofolio ${artist.name}`} className="pk-portfolio-img" />
          : (
            <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--gray-placeholder)", fontSize: 13, fontWeight: 700 }}>
              Belum ada portofolio
            </div>
          )}
      </div>

      {/* INFO */}
      <div className="pk-artist-card-body">
        <div className="pk-artist-meta">
          <div className="pk-artist-heading">
            <p className="pk-artist-name">{artist.name}</p>
            <ArtistRating artist={artist} compact />
          </div>
          {acceptingOrders(artist) !== undefined && <p className={`pk-availability-label ${acceptingOrders(artist) ? "is-open" : "is-closed"}`}><span aria-hidden="true"/>{acceptingOrders(artist) ? "Menerima pesanan" : "Tidak menerima pesanan"}</p>}
          <div className="pk-artist-tags">
            {(artist.tags || []).slice(0, 3).map((tag) => (
              <span
                key={tag}
                className={`pk-tag ${selectedCategories.includes(tag) ? "highlighted" : ""}`}
              >
                #{String(tag).replace("#", "").toLowerCase()}
              </span>
            ))}
          </div>
          <span className={LEVEL_CLASS[artist.level] || "pk-badge"}>
            {LEVEL_LABELS[artist.level] || artist.level}
          </span>
        </div>
      </div>
    </div>
  )
}

export default ArtistCard

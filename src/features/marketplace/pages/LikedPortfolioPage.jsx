import ArtistCard from "../components/ArtistCard"

function LikedPortfolioPage({
  isLoggedIn,
  likedArtists = [],
  openDetail,
  selectedCategories = [],
  isArtistLiked = () => false,
  toggleLikedArtist = () => {},
}) {
  return (
    <div>
      {!isLoggedIn ? (
        <div className="pk-empty">
          <div className="pk-empty-icon">🔒</div>
          <p className="pk-empty-text">Login terlebih dahulu untuk melihat portofolio yang disukai.</p>
        </div>
      ) : likedArtists.length === 0 ? (
        <div className="pk-empty">
          <div className="pk-empty-icon">🤍</div>
          <p className="pk-empty-text">Belum ada portofolio yang kamu sukai</p>
        </div>
      ) : (
        <div className="pk-artist-grid">
          {likedArtists.map((artist) => (
            <ArtistCard
              key={artist.id}
              artist={artist}
              openDetail={openDetail}
              selectedCategories={selectedCategories}
              showLikeButton
              isLiked={isArtistLiked(artist)}
              onToggleLike={toggleLikedArtist}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default LikedPortfolioPage

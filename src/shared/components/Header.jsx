import { FiShoppingCart, FiSearch, FiUser } from "react-icons/fi"
import HelpMenu from "./HelpMenu"
import logo from "../../assets/pickarya-logo-black.png"

export default function Header({
  currentPage, setCurrentPage, isLoggedIn, role = "buyer", currentUser = null,
  setActiveSidebar = () => {}, setActiveOrderStatus = () => {},
  searchQuery = "", setSearchQuery = () => {},
}) {
  const isAuthPage = currentPage === "login" || currentPage.startsWith("signup")
  const isArtist = isLoggedIn && role === "artist"
  const showSearch = currentPage === "home" && !isArtist
  const cartActive = currentPage === "cart"
  const profileActive = ["profile", "orderDetail", "revisionBrief", "revisionBriefView", "reviewForm"].includes(currentPage)

  function handleLogoClick() {
    if (isArtist) {
      setCurrentPage("profile")
      setActiveSidebar("portfolio")
      setActiveOrderStatus("artist_incoming")
    } else {
      setCurrentPage("home")
    }
  }

  function openProfile() {
    setCurrentPage("profile")
    setActiveSidebar("orders")
    setActiveOrderStatus("waiting")
  }

  function renderSearch(className) {
    return <div className={`pk-search ${className}`}>
      <FiSearch aria-hidden="true" />
      <input type="search" aria-label="Cari username artist" placeholder="Cari username Artist…"
        value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
    </div>
  }

  return (
    <>
      <header className="pk-header">
        <button type="button" onClick={handleLogoClick} className="pk-header-logo"
          aria-label={isArtist ? "Pickarya — Dashboard artist" : "Pickarya — Beranda"}>
          <img src={logo} alt="Pickarya" className="pk-brand-image" />
          {isLoggedIn && !isArtist && <span className="pk-logo-role">Buyer</span>}
        </button>
        {showSearch && renderSearch("pk-search-desktop")}
        <div className="pk-header-actions">
          <HelpMenu key={`${currentPage}:${isLoggedIn}:${role}`} currentPage={currentPage}
            isLoggedIn={isLoggedIn} role={role} currentUser={currentUser} />
          {!isLoggedIn && !isAuthPage && (
            <button type="button" onClick={() => setCurrentPage("login")}
              className="pk-btn pk-btn-primary pk-header-login">LOG IN</button>
          )}
          {isLoggedIn && !isArtist && (
            <>
              <button type="button" className="pk-icon-btn pk-nav-btn" onClick={() => setCurrentPage("cart")}
                aria-current={cartActive ? "page" : undefined} aria-label="Keranjang" title="Keranjang"><FiShoppingCart size={20} aria-hidden="true" /></button>
              <button type="button" onClick={openProfile} className="pk-icon-btn pk-nav-btn"
                aria-current={profileActive ? "page" : undefined} aria-label="Profil" title="Profil"><FiUser size={20} aria-hidden="true" /></button>
            </>
          )}
        </div>
      </header>
      {showSearch && <div className="pk-mobile-search-row">{renderSearch("pk-search-mobile")}</div>}
    </>
  )
}

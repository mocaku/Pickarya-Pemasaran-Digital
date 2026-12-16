import { useRef } from "react"
import { FiHeart, FiImage, FiList, FiStar } from "react-icons/fi"

function ProfileSidebar({ role, activeSidebar, setActiveSidebar, activeOrderStatus, setActiveOrderStatus }) {
  const navRef = useRef(null)
  function selectTab(value) {
    if (value === activeSidebar) return
    const nav = navRef.current
    const header = document.querySelector(".pk-header")
    // If already scrolled, return to the start of the tabs, not the middle of the new list.
    if (nav && header && nav.getBoundingClientRect().top <= header.getBoundingClientRect().bottom + 10) {
      const previous = nav.previousElementSibling
      if (previous) {
        const gap = parseFloat(getComputedStyle(nav.parentElement).rowGap) || 16
        const top = window.scrollY + previous.getBoundingClientRect().bottom + gap - header.offsetHeight - 8
        window.scrollTo({ top: Math.max(0, top), behavior: "instant" })
      }
    }
    setActiveSidebar(value)
  }
  const artist = role === "artist"
  const tabs = artist
    ? [["portfolio", "Portofolio", FiImage], ["orders", "Riwayat penjualan", FiList], ["reviews", "Ulasan", FiStar]]
    : [["orders", "Riwayat pesanan", FiList], ["reviews", "Riwayat ulasan", FiStar], ["favorites", "Favorit", FiHeart]]
  const orderSubItems = role === "artist"
    ? [
        { value: "artist_incoming",  label: "Pesanan Masuk" },
        { value: "artist_process",   label: "Diproses" },
        { value: "artist_completed", label: "Selesai" },
        { value: "artist_cancelled", label: "Dibatalkan" },
      ]
    : [
        { value: "waiting",   label: "Menunggu Persetujuan" },
        { value: "unpaid",    label: "Pembayaran" },
        { value: "process",   label: "Diproses" },
        { value: "revision",  label: "Revisi" },
        { value: "completed", label: "Selesai" },
        { value: "cancelled", label: "Dibatalkan" },
      ]

  return (
    <>
      <nav ref={navRef} className="pk-dashboard-tabs" aria-label="Menu profil">
        {tabs.map(([value, label, Icon]) => (
          <button key={value} aria-pressed={activeSidebar === value} onClick={() => selectTab(value)}>
            <Icon size={19} aria-hidden="true" />{label}
          </button>
        ))}
      </nav>
      {activeSidebar === "orders" && (
        <div className="pk-order-filters" role="group" aria-label="Status pesanan">
          {orderSubItems.map(({ value, label }) => (
            <button key={value} aria-pressed={activeOrderStatus === value} onClick={() => setActiveOrderStatus(value)}>
              {label}
            </button>
          ))}
        </div>
      )}
    </>
  )
}

export default ProfileSidebar

import { FiHeart, FiImage, FiList, FiStar } from "react-icons/fi"

function ProfileSidebar({ role, activeSidebar, setActiveSidebar, activeOrderStatus, setActiveOrderStatus }) {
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
      <nav className="pk-dashboard-tabs" aria-label="Menu profil">
        {tabs.map(([value, label, Icon]) => (
          <button key={value} aria-pressed={activeSidebar === value} onClick={() => setActiveSidebar(value)}>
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

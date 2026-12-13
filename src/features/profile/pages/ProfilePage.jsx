import { useState } from "react"

import ProfileSidebar from "../components/ProfileSidebar"
import ProfileAccount from "../components/ProfileAccount"
import ProfileOrders from "../components/ProfileOrders"
import ProfileConfirmPopup from "../components/ProfileConfirmPopup"

import "../profile.css"
import ArtistPortfolioPage from "../../artistDashboard/components/ArtistPortfolioPage"
import Reviews from "../../reviews/Reviews"

function ProfilePage({
favorites,
acceptingNewOrders,
onAvailabilityChange,
onProfileSaved,
role = "buyer",
currentUser = null,
currentArtist = null,
artistPortfolio = null,
currentPage = "profile",
selectedOrder = null,
activeSidebar = "account",
setActiveSidebar = () => {},
activeOrderStatus = "waiting",
setActiveOrderStatus = () => {},
showDeletePopup = false,
setShowDeletePopup = () => {},
setCurrentPage = () => {},
onDeleteAccount = () => {},
onDeletePortfolio = () => {},
onDeleteProduct = () => {},
onPublishPortfolio = () => {},
onLogout = () => {},
phone = "",
setPhone = () => {},
gender = "",
setGender = () => {},
profilePhotoUrl = "",
profilePhotoPosition = { x: 0, y: 0 },
setProfilePhotoUrl = () => {},
setProfilePhotoPosition = () => {},
showToast = () => {},
orders = [],
cancelOrder = () => {},
rejectOrderByArtist = () => {},
acceptOrderByArtist = () => {},
confirmPaymentByBuyer = () => {},
uploadResultByArtist = () => {},
uploadRevisionByArtist = () => {},
requestRevisionByBuyer = () => {},
completeOrderByBuyer = () => {},
updatePaymentProofLink = () => {},
updateResultLink = () => {},
updateRevisionLink = () => {},
setSelectedOrder = () => {},
}) {
const [showLogoutPopup, setShowLogoutPopup] = useState(false)

const tab = activeSidebar === "account" ? (role === "artist" ? "portfolio" : "orders") : activeSidebar
const isDetail = currentPage === "orderDetail"

return (
<>
{showDeletePopup && (
<ProfileConfirmPopup
message="Apakah kamu yakin ingin menghapus akun ini?"
confirmText="Hapus"
cancelText="Batal"
onCancel={() => setShowDeletePopup(false)}
onConfirm={onDeleteAccount}
/>
)}
{showLogoutPopup && (
<ProfileConfirmPopup
message="Apakah kamu yakin ingin Log out?"
confirmText="Log out"
cancelText="Batal"
onCancel={() => setShowLogoutPopup(false)}
onConfirm={() => { setShowLogoutPopup(false); onLogout() }}
/>
)}

  <div className="pk-page pk-dashboard">
    {!isDetail && (
      <>
        <ProfileAccount
          onBackHome={() => setCurrentPage("home")}
          onProfileSaved={onProfileSaved}
          role={role}
          currentUser={currentUser}
          phone={phone}
          setPhone={setPhone}
          gender={gender}
          setGender={setGender}
          profilePhotoUrl={profilePhotoUrl}
          profilePhotoPosition={profilePhotoPosition}
          setProfilePhotoUrl={setProfilePhotoUrl}
          setProfilePhotoPosition={setProfilePhotoPosition}
          showToast={showToast}
          setShowDeletePopup={setShowDeletePopup}
          setShowLogoutPopup={setShowLogoutPopup}
        />
        {role === "artist" && <section className="pk-card pk-availability-card" aria-label="Penerimaan pesanan baru">
          <div>
            <h2>Status penerimaan pesanan</h2>
            <p className={`pk-availability-label ${acceptingNewOrders === true ? "is-open" : acceptingNewOrders === false ? "is-closed" : "is-unknown"}`} role="status">
              <span aria-hidden="true" />
              {acceptingNewOrders === false ? "Sedang tidak menerima pesanan baru" : acceptingNewOrders === true ? "Sedang menerima pesanan baru" : "Status belum tersedia"}
            </p>
            <small>Pesanan yang sudah diajukan tetap dapat diproses.</small>
          </div>
          <button type="button" role="switch" aria-label="Menerima pesanan baru" aria-checked={acceptingNewOrders === true} disabled={!onAvailabilityChange} onClick={()=>onAvailabilityChange?.(acceptingNewOrders === false)} className="pk-availability-switch"><span/></button>
          {!onAvailabilityChange && <small>Pengaturan ini menunggu integrasi backend.</small>}
        </section>}
        <ProfileSidebar
          role={role}
          activeSidebar={tab}
          setActiveSidebar={setActiveSidebar}
          activeOrderStatus={activeOrderStatus}
          setActiveOrderStatus={setActiveOrderStatus}
        />
      </>
    )}
    <div className={isDetail ? "pk-profile-content order-detail-open" : tab === "portfolio" ? "pk-profile-content" : "pk-profile-panel"}>
      {role === "artist" && tab === "portfolio" && (
        <ArtistPortfolioPage
          portfolio={artistPortfolio}
          onUploadClick={() => setCurrentPage("artistPortfolioUpload")}
          onDeleteClick={onDeletePortfolio}
          onDeleteProduct={onDeleteProduct}
          onPublishClick={onPublishPortfolio}
          onAddProductClick={() => setCurrentPage("artistProductForm")}
        />
      )}

      {tab === "orders" && (
        <ProfileOrders
          role={role}
          currentArtist={currentArtist}
          currentUser={currentUser}
          onViewReviews={() => { setActiveSidebar("reviews"); setCurrentPage("profile") }}
          currentPage={currentPage}
          selectedOrder={selectedOrder}
          activeOrderStatus={activeOrderStatus}
          setCurrentPage={setCurrentPage}
          orders={orders}
          cancelOrder={cancelOrder}
          rejectOrderByArtist={rejectOrderByArtist}
          acceptOrderByArtist={acceptOrderByArtist}
          confirmPaymentByBuyer={confirmPaymentByBuyer}
          uploadResultByArtist={uploadResultByArtist}
          uploadRevisionByArtist={uploadRevisionByArtist}
          requestRevisionByBuyer={requestRevisionByBuyer}
          completeOrderByBuyer={completeOrderByBuyer}
          updatePaymentProofLink={updatePaymentProofLink}
          updateResultLink={updateResultLink}
          updateRevisionLink={updateRevisionLink}
          setSelectedOrder={setSelectedOrder}
        />
      )}

      {role === "buyer" && tab === "favorites" && favorites}
      {tab === "reviews" && currentUser && (
  <Reviews
    key={`${role}-${currentUser.id}`}
    role={role}
    user={currentUser}
    orders={orders}
  />
)}
    </div>
  </div>
</>

)
}

export default ProfilePage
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
        <ProfileSidebar
          role={role}
          activeSidebar={tab}
          setActiveSidebar={setActiveSidebar}
          activeOrderStatus={activeOrderStatus}
          setActiveOrderStatus={setActiveOrderStatus}
        />
      </>
    )}
    <div className={isDetail ? "pk-profile-content order-detail-open" : "pk-profile-content"}>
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

      {role === "buyer" &&
  tab === "orders" &&
  activeOrderStatus === "completed" &&
  !isDetail && (
    <button
      type="button"
      className="pk-btn pk-btn-outline"
      onClick={() => setActiveSidebar("reviews")}
    >
      Buka ulasan pesanan selesai
    </button>
  )}

      {tab === "orders" && (
        <ProfileOrders
          role={role}
          currentArtist={currentArtist}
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
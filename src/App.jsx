import { PublicArtistReviewsPage } from "./features/reviews/PublicArtistReviews"
import ReviewFormPage from "./features/reviews/ReviewFormPage"
import "./pickarya-ui.css"
import { useEffect, useRef, useState } from "react"
import { previewArtistEntry, previewArtistMatches } from "./shared/utils/previewIdentity"
import Header from "./shared/components/Header"
import Toast from "./shared/components/Toast"

import BuyerHomePage from "./features/marketplace/pages/BuyerHomePage"
import ArtistDetailPage from "./features/marketplace/pages/ArtistDetailPage"
import BriefPage from "./features/marketplace/pages/BriefPage"
import ProfilePage from "./features/profile/pages/ProfilePage"

import AdminLoginPage from "./features/auth/pages/AdminLoginPages"
import AdminDashboardPage from "./features/auth/pages/AdminDashboardPages"

import ArtistPortfolioUploadPage from "./features/artistDashboard/pages/ArtistPortfolioUploadPage"
import ArtistProductFormPage from "./features/artistDashboard/pages/ArtistProductFormPage"
import { getArtists, getArtistByUserId, uploadPortfolio, publishPortfolio, unpublishPortfolio, clearPortfolio, updateProfilePhoto, setAcceptingOrders } from "./features/auth/services/artistService"

import { getOrdersByBuyer, getOrdersByArtist } from "./features/auth/services/orderService"
import RevisionBriefPage from "./features/orders/pages/RevisionBriefPage"
import RevisionBriefViewPage from "./features/orders/pages/RevisionBriefViewPage"

import { artists } from "./features/marketplace/data/artists"

import CartPage from "./features/cart/CartPage"
import { sendBrief, getFile } from "./features/cart/cartApi"

import { useOrderActions } from "./features/orders/hooks/useOrderActions"

import LoginPage from "./features/auth/pages/LoginPage"
import SignupAccountPage from "./features/auth/pages/SignupAccountPage"
import SignupRolePage from "./features/auth/pages/SignupRolePage"
import SignupBuyerUsernamePage from "./features/auth/pages/SignupBuyerUsernamePage"
import SignupArtistLevelPage from "./features/auth/pages/SignupArtistLevelPage"
import SignupArtistUsernamePage from "./features/auth/pages/SignupArtistUsernamePage"
import SignupPhonePage from "./features/auth/pages/SignupPhonePage"
import SignupArtistBankPage from "./features/auth/pages/SignupArtistBankPage"

import {
getCurrentUser,
logoutUser,
deleteCurrentUserAccount,
} from "./features/auth/services/authService"

import {
DEFAULT_ARTIST,
MARKETPLACE_CATEGORIES,
ARTIST_LEVELS,
} from "./shared/constants/appDefaults"

import { getCurrentArtistInfo } from "./shared/utils/userHelpers"

import LikedPortfolioPage from "./features/marketplace/pages/LikedPortfolioPage"
import "./shared/styles/marketplaceTheme.css"
import "./shared/styles/pikaTheme.css"
import "./shared/styles/refinementTheme.css"
import "./shared/styles/orderTerms.css"
import { previewTerms, deadlineTerms, acceptingOrders, setPreviewAvailability, validDeadline } from "./shared/utils/orderTerms"

function publication(portfolio) {
  return JSON.stringify([
    String(portfolio.durationMin),
    String(portfolio.durationMax),
    (portfolio.pages || []).map(page => page.imageUrl),
    (portfolio.products || []).map(product => [
      product.tag,
      String(product.priceMin),
      String(product.priceMax),
      product.coverImageUrl,
    ]),
  ])
}

function orderWithCover(order, artists) {
  if (!order || order.productCoverImageUrl) return order

  const artist = artists.find(entry =>
    [entry.id, entry._id, entry.userId].some(id =>
      id != null && String(id) === String(order.artistId)
    )
  )

  const tag = value => String(value || "").replace(/^#/, "").trim().toLowerCase()
  const matches = artist?.products?.filter(product =>
    tag(product.tag) === tag(order.product)
  ) || []

  return matches.length === 1
    ? { ...order, productCoverImageUrl: matches[0].coverImageUrl }
    : order
}

function App() {
const handleLoginSuccess = (user) => {
setArtistPortfolio(null)
setArtistId(null)
setMyAccepting(undefined)
setCurrentUser(user)
setIsLoggedIn(true)
setRole(user.role)

if (user.role === "artist") {
  setCurrentPage("profile")
  setActiveSidebar("portfolio")
  setActiveOrderStatus("artist_incoming")
} else {
  setCurrentPage("home")
}

}

const handleLogout = () => {
logoutUser()
setCurrentUser(null)
setArtistPortfolio(null)
setArtistId(null)
setMyAccepting(undefined)
setIsLoggedIn(false)
setRole("buyer")
setCurrentPage("home")
}

const getArtistIdentityKeys = (artist = {}) => {
return [
artist.id,
artist.email,
artist.username,
artist.name,
]
.filter(Boolean)
.map(String)
}

const isSameArtistByKeys = (artist, keys = []) => {
const artistKeys = getArtistIdentityKeys(artist)
return artistKeys.some((key) => keys.includes(key))
}

const handleDeleteAccount = async () => {
const deletedUser = currentUser
const deletedUserKeys = getArtistIdentityKeys(deletedUser)

try {
  await deleteCurrentUserAccount()

  if (deletedUser?.role === "artist") {
    setArtistPortfolio(null)

    setPublishedArtists((prevArtists) =>
      prevArtists.filter(
        (artist) => !isSameArtistByKeys(artist, deletedUserKeys)
      )
    )

    setDeletedArtistKeys((prevKeys) => {
      const nextKeys = [...new Set([...prevKeys, ...deletedUserKeys])]
      localStorage.setItem(
        "pickaryaDeletedArtistKeys",
        JSON.stringify(nextKeys)
      )
      return nextKeys
    })

    setSelectedArtist((prevArtist) =>
      prevArtist && isSameArtistByKeys(prevArtist, deletedUserKeys)
        ? null
        : prevArtist
    )
  }

  setCurrentUser(null)
  setIsLoggedIn(false)
  setRole("buyer")
  setShowDeletePopup(false)
  setCurrentPage("home")
  showToast("Akun berhasil dihapus")
} catch (error) {
  showToast(error.message || "Gagal menghapus akun")
}

}

const [currentUser, setCurrentUser] = useState(null)
const [isLoggedIn, setIsLoggedIn] = useState(false)
const [currentPage, setCurrentPage] = useState("home")
const [role, setRole] = useState("buyer")
const [signupData, setSignupData] = useState({})

const [toastMessage, setToastMessage] = useState("")

const [showFilter, setShowFilter] = useState(false)
const [searchQuery, setSearchQuery] = useState("")
const [selectedCategories, setSelectedCategories] = useState([])
const [selectedLevels, setSelectedLevels] = useState([])

const [selectedArtist, setSelectedArtist] = useState(null)
const [portfolioIndex, setPortfolioIndex] = useState(0)
const [showLoginWarning, setShowLoginWarning] = useState(false)

const [showLikeWarning, setShowLikeWarning] = useState(false)

const [likedArtistIdsByUser, setLikedArtistIdsByUser] = useState(() => {
try {
return JSON.parse(localStorage.getItem("pickaryaLikedArtistIdsByUser")) || {}
} catch {
return {}
}
})

const [selectedProduct, setSelectedProduct] = useState(null)
const [quantity, setQuantity] = useState("")
const [description, setDescription] = useState("")
const [requestedDeadline, setRequestedDeadline] = useState("")
const [, refreshAvailability] = useState(0)
const [ratingSort, setRatingSort] = useState(false)
const [onlyAccepting, setOnlyAccepting] = useState(false)
const [showError, setShowError] = useState(false)

const [orders, setOrders] = useState([])
const [selectedOrder, setSelectedOrder] = useState(null)
const [artistPortfolio, setArtistPortfolio] = useState(null)
const [publishedArtists, setPublishedArtists] = useState(() => {
    if (import.meta.env.VITE_API_URL) return []
    try {
      return JSON.parse(localStorage.getItem("pickaryaPreviewPublished") || "[]")
    } catch {
      return []
    }
  })

  useEffect(() => {
    if (!import.meta.env.VITE_API_URL) {
      localStorage.setItem("pickaryaPreviewPublished", JSON.stringify(publishedArtists))
    }
  }, [publishedArtists])
const [artistId, setArtistId] = useState(null)
const [artistList, setArtistList] = useState([])
const [myAccepting, setMyAccepting] = useState(undefined)

const [deletedArtistKeys, setDeletedArtistKeys] = useState(() => {
try {
return JSON.parse(localStorage.getItem("pickaryaDeletedArtistKeys")) || []
} catch {
return []
}
})

const addArtistProduct = (newProduct) => {
setArtistPortfolio((prevPortfolio) => {
if (!prevPortfolio) return prevPortfolio

  const updated = {
    ...prevPortfolio,
    publishedVersion: prevPortfolio.publishedVersion ?? publication(prevPortfolio),
    products: [...(prevPortfolio.products || []), newProduct],
  }
  // Save draft to localStorage
  if (currentUser?.id) {
    localStorage.setItem(
      `pickaryaArtistPortfolioDraft_${currentUser.id}`,
      JSON.stringify(updated)
    )
  }
  return updated
})

setActiveSidebar("portfolio")
setCurrentPage("profile")
showToast("Produk berhasil ditambahkan")

}

const deleteArtistProduct = (productId) => {
setArtistPortfolio((prevPortfolio) => {
if (!prevPortfolio) return prevPortfolio

  const updated = {
    ...prevPortfolio,
    publishedVersion: prevPortfolio.publishedVersion ?? publication(prevPortfolio),
    products: prevPortfolio.products.filter(product =>
      (product._id || product.id) !== productId
    ),
  }

  if (currentUser?.id) {
    localStorage.setItem("pickaryaArtistPortfolioDraft_" + currentUser.id, JSON.stringify(updated))
  }
  return updated
})

showToast("Produk berhasil dihapus")

}

const [activeSidebar, setActiveSidebar] = useState("account")
const [activeOrderStatus, setActiveOrderStatus] = useState("waiting")

const [accountProfiles, setAccountProfiles] = useState(() => {
try {
return JSON.parse(localStorage.getItem("pickaryaAccountProfiles")) || {}
} catch {
return {}
}
})

const accountProfilesRef = useRef(accountProfiles)

const currentAccountProfileKey =
currentUser?.id ||
currentUser?.email ||
currentUser?.username ||
currentUser?.name ||
"guest"

const currentAccountProfile =
accountProfiles[currentAccountProfileKey] || {}

const phone = currentAccountProfile.phone || ""
const gender = currentAccountProfile.gender || ""

const profilePhotoUrl = currentAccountProfile.profilePhotoUrl || ""

const profilePhotoPosition =
currentAccountProfile.profilePhotoPosition || { x: 0, y: 0 }

const updateAccountProfile = (field, value) => {
  const prevProfiles = accountProfilesRef.current
  const nextProfiles = {
    ...prevProfiles,
    [currentAccountProfileKey]: { ...(prevProfiles[currentAccountProfileKey] || {}), [field]: value },
  }
  // Persist outside React's updater so upload errors can be handled by the form.
  try {
    localStorage.setItem("pickaryaAccountProfiles", JSON.stringify(nextProfiles))
  } catch {
    throw new Error("Penyimpanan foto atau profil penuh/tidak tersedia. Coba lagi.")
  }
  accountProfilesRef.current = nextProfiles
  setAccountProfiles(nextProfiles)
}

const setPhone = (value) => {
updateAccountProfile("phone", value)
}

const setGender = (value) => {
updateAccountProfile("gender", value)
}

const syncPublishedArtistProfile = (changes) => {
if (role !== "artist" || !currentUser) return

const currentArtistId =
  currentUser?.id ||
  currentUser?.email ||
  currentUser?.username

const currentArtistName =
  currentUser?.username ||
  currentUser?.name

setPublishedArtists((prevArtists) =>
  prevArtists.map((artist) =>
    String(artist.id) === String(currentArtistId) ||
    artist.name === currentArtistName
      ? {
          ...artist,
          ...changes,
        }
      : artist
  )
)

}

const setProfilePhotoUrl = async (value) => {
  // Use the existing artist endpoint; do not claim success on a failed response.
  if (role === "artist" && artistId && import.meta.env.VITE_API_URL) {
    await updateProfilePhoto(artistId, value)
  }
  updateAccountProfile("profilePhotoUrl", value)
  syncPublishedArtistProfile({ profilePhotoUrl: value })
}

const setProfilePhotoPosition = (value) => {
updateAccountProfile("profilePhotoPosition", value)
syncPublishedArtistProfile({ profilePhotoPosition: value })
}

const [showDeletePopup, setShowDeletePopup] = useState(false)

useEffect(() => {
const savedUser = getCurrentUser()

if (!savedUser) return

setCurrentUser(savedUser)
setIsLoggedIn(true)
setRole(savedUser.role)

if (savedUser.role === "artist") {
  setCurrentPage("profile")
  setActiveSidebar("portfolio")
  setActiveOrderStatus("artist_incoming")
} else {
  setCurrentPage("home")
}

}, [])

useEffect(() => {
if (currentUser?.role === 'artist' && currentUser?.id) {
getArtistByUserId(currentUser.id).then((data) => {
const key = "pickaryaArtistPortfolioDraft_" + currentUser.id
      let draft
      try {
        draft = JSON.parse(localStorage.getItem(key))
      } catch {
        draft = null
      }

      if (!data && draft?.pages?.length) setArtistPortfolio(draft)

      if (data && data._id) {
        setArtistId(data._id)
        setMyAccepting(data.acceptingOrders)
if (data.profilePhotoUrl) {
updateAccountProfile("profilePhotoUrl", data.profilePhotoUrl)
}

    // Restore artist portfolio dari backend
    if (draft?.pages?.length && draft.publishedVersion != null) {
          setArtistPortfolio(draft)
        } else if (data.portfolioPages && data.portfolioPages.length > 0) {
      setArtistPortfolio({
        id: data._id,
        title: data.title || '',
        durationMin: data.durationMin || '1',
        durationMax: data.durationMax || '2',
        pages: data.portfolioPages || [],
        products: data.products || [],
        isPublished: data.isPublished || false,
      })
    } else {
      // Jika tidak ada di backend, coba restore dari localStorage
      const draft = localStorage.getItem(`pickaryaArtistPortfolioDraft_${currentUser.id}`)
      if (draft) {
        try {
          setArtistPortfolio(JSON.parse(draft))
        } catch (e) {
          console.error("Error parsing portfolio draft:", e)
        }
      }
    }
  }
})

}
}, [currentUser])

useEffect(() => {
getArtists().then((data) => {
if (data && Array.isArray(data)) {
setArtistList(data)
}
})
}, [])

useEffect(() => {
if (isLoggedIn && currentUser?.id) {
if (role === 'buyer') {
getOrdersByBuyer(currentUser.id).then((data) => {
if (Array.isArray(data)) {
setOrders(data)
}
}).catch(err => console.error("Error fetching buyer orders:", err))
} else if (role === 'artist') {
getOrdersByArtist(currentUser.id).then((data) => {
if (Array.isArray(data)) {
setOrders(data)
}
}).catch(err => console.error("Error fetching artist orders:", err))
}
}
}, [isLoggedIn, currentUser?.id, role, currentPage])

useEffect(() => {
window.scrollTo({ top: 0, behavior: 'instant' })
setShowFilter(false)
}, [currentPage])

const showToast = (msg, duration = 3000) => {
setToastMessage(msg)
setTimeout(() => setToastMessage(""), duration)
}

const {
cancelOrder,
rejectOrderByArtist,
acceptOrderByArtist,
confirmPaymentByBuyer,
uploadResultByArtist,
uploadRevisionByArtist,
requestRevisionByBuyer,
completeOrderByBuyer,
updatePaymentProofLink,
updateResultLink,
updateRevisionLink,
} = useOrderActions({
orders,
setOrders,
setSelectedOrder,
setCurrentPage,
setActiveSidebar,
setActiveOrderStatus,
showToast,
})

const categories = MARKETPLACE_CATEGORIES
const artistLevels = ARTIST_LEVELS

const toggleCategory = (cat) => {
if (selectedCategories.includes(cat)) {
setSelectedCategories(old => old.filter(c => c !== cat))
} else {
setSelectedCategories(old => [...old, cat])
}
}

const removeCategory = (cat) => {
setSelectedCategories(old => old.filter(c => c !== cat))
}

const toggleLevel = (level) => {
if (selectedLevels.includes(level)) {
setSelectedLevels(old => old.filter(item => item !== level))
} else {
setSelectedLevels(old => [...old, level])
}
}

const removeLevel = (level) => {
setSelectedLevels(old => old.filter(item => item !== level))
}



const catalogEntry = import.meta.env.VITE_API_URL ? entry => entry : previewArtistEntry
const rawMarketplaceArtists = artistList.length > 0
? artistList.filter(
(artist) => !isSameArtistByKeys(artist, deletedArtistKeys)
)
: [
...publishedArtists.map(catalogEntry),
...artists.map(catalogEntry).filter(
(artist) =>
!publishedArtists.some(
(publishedArtist) =>
String(publishedArtist.id) === String(artist.id) ||
catalogEntry(publishedArtist).name === artist.name
)
),
].filter(
(artist) => !isSameArtistByKeys(artist, deletedArtistKeys)
)

const marketplaceArtists = rawMarketplaceArtists.map(artist => ({...artist, acceptingOrders: acceptingOrders(artist)}))

const currentLikedUserKey =
currentUser?.id ||
currentUser?.email ||
currentUser?.username ||
currentUser?.name ||
"guest"

const likedArtistIds =
likedArtistIdsByUser[currentLikedUserKey] || []

const isArtistLiked = (artist) => {
return likedArtistIds.some(
(artistId) => String(artistId) === String(artist?.id)
)
}

const likedArtists = marketplaceArtists.filter((artist) =>
isArtistLiked(artist)
)

const toggleLikedArtist = (artist) => {
if (!artist) return

if (!isLoggedIn) {
  setShowLikeWarning(true)
  return
}

setLikedArtistIdsByUser((prevLikedData) => {
  const previousLikedIds = prevLikedData[currentLikedUserKey] || []
  const artistId = artist.id

  const nextLikedIds = previousLikedIds.some(
    (likedId) => String(likedId) === String(artistId)
  )
    ? previousLikedIds.filter(
        (likedId) => String(likedId) !== String(artistId)
      )
    : [...previousLikedIds, artistId]

  const nextLikedData = {
    ...prevLikedData,
    [currentLikedUserKey]: nextLikedIds,
  }

  localStorage.setItem(
    "pickaryaLikedArtistIdsByUser",
    JSON.stringify(nextLikedData)
  )

  return nextLikedData
})

setShowLikeWarning(false)

}

const currentArtist = getCurrentArtistInfo({
role,
currentUser,
artists: marketplaceArtists,
defaultArtist: DEFAULT_ARTIST,
})

const normalizeProductTag = (tag) => {
const cleanTag = String(tag || "").replace("#", "").trim()

const matchedCategory = categories.find(
  (category) => category.toLowerCase() === cleanTag.toLowerCase()
)

return matchedCategory || cleanTag

}

const buildPublishedArtist = (portfolio) => {
const portfolioProducts = portfolio?.products || []
const portfolioPages = portfolio?.pages || []

const artistId =
  currentUser?.id ||
  currentUser?.email ||
  currentUser?.username ||
  `published-artist-${Date.now()}`

const artistName =
  currentUser?.username || currentUser?.name || "artist-baru"

return {
  id: artistId,
  ...(!import.meta.env.VITE_API_URL && { artistUserId: currentUser?.id }),
  name: artistName,
  profilePhotoUrl,
  profilePhotoPosition,
  level: currentUser?.artistLevel || "beginner",
  rating: 0,
  // Legacy duration fields remain in the API payload only.
  publishedAt: new Date().toISOString(),
  tags: [
    ...new Set(
      portfolioProducts.map((product) =>
        normalizeProductTag(product.tag)
      )
    ),
  ],
  coverImageUrl: portfolioPages[0]?.imageUrl || "",
  portfolioPages,
  portfolio: portfolioPages.map((page) => page.imageUrl),
  products: portfolioProducts.map((product) => {
    const cleanTag = normalizeProductTag(product.tag)

    return {
      tag: `#${cleanTag.toLowerCase()}`,
      price: `Rp${Number(product.priceMin).toLocaleString(
        "id-ID"
      )} - Rp${Number(product.priceMax).toLocaleString("id-ID")}`,
      coverImageUrl: product.coverImageUrl || "",
    }
  }),
}

}

const publishArtistPortfolio = async () => {
const resolvedArtistId = artistId || artistPortfolio?.id
console.log("DEBUG: publishArtistPortfolio called, artistId=", artistId, "portfolio=", artistPortfolio)

if (!artistPortfolio || artistPortfolio.pages.length === 0) {
showToast("Portfolio masih kosong, silakan upload gambar terlebih dahulu")
return
}

if (!resolvedArtistId) {
showToast("Error: Artist ID tidak ditemukan. Silakan refresh dan login ulang")
return
}

try {
console.log("DEBUG: Sending portfolio to backend...")
await uploadPortfolio(resolvedArtistId, {
title: artistPortfolio?.title,
durationMin: artistPortfolio?.durationMin,
durationMax: artistPortfolio?.durationMax,
pages: artistPortfolio?.pages || [],
products: artistPortfolio?.products || [],
})

console.log("DEBUG: Portfolio uploaded, publishing...")
if (!artistPortfolio.isPublished) await publishPortfolio(resolvedArtistId)

// Clear draft from localStorage
localStorage.removeItem(`pickaryaArtistPortfolioDraft_${currentUser.id}`)

getArtists().then((data) => {
  if (data && Array.isArray(data)) {
    setArtistList(data)
  }
})

setArtistPortfolio((prevPortfolio) => {

if (!prevPortfolio) return prevPortfolio

const updatedPortfolio = {
    ...artistPortfolio,
    publishedVersion: publication(artistPortfolio),
    isPublished: true,
}

if (!import.meta.env.VITE_API_URL) {
    localStorage.setItem("pickaryaArtistPortfolioDraft_" + currentUser.id, JSON.stringify(updatedPortfolio))
  }
  const publishedArtist = buildPublishedArtist(updatedPortfolio)
const publishedArtistKeys = getArtistIdentityKeys(publishedArtist)

setDeletedArtistKeys((prevKeys) => {
const nextKeys = prevKeys.filter(
(key) => !publishedArtistKeys.includes(key)
)
localStorage.setItem(
"pickaryaDeletedArtistKeys",
JSON.stringify(nextKeys)
)
return nextKeys
})

setPublishedArtists((prevArtists) => [
publishedArtist,
...prevArtists.filter(
(artist) =>
String(artist.id) !== String(publishedArtist.id) &&
artist.name !== publishedArtist.name
),
])

return updatedPortfolio
})

showToast("Portofolio berhasil dipublikasikan")

} catch (error) {
console.error("Error publishing portfolio:", error)
showToast(error.message || "Gagal mempublikasikan portofolio")
}
}

const deleteArtistPortfolio = async () => {
try {
if (artistId) {
await clearPortfolio(artistId) // ✅ hapus dari MongoDB
}

setArtistPortfolio(null)
    setPublishedArtists(old => old.filter(artist => String(artist.id) !== String(currentUser?.id)))
localStorage.removeItem(`pickaryaArtistPortfolioDraft_${currentUser?.id}`)

// Refresh artist list
getArtists().then((data) => {
  if (data && Array.isArray(data)) {
    setArtistList(data)
  }
})

showToast("Portofolio berhasil dihapus")

} catch (error) {
console.error("Error deleting portfolio:", error)
showToast("Gagal menghapus portofolio")
}
}
const filteredArtists = marketplaceArtists.filter((artist) => {
const normalizedSearchQuery = searchQuery.trim().toLowerCase()

const artistSearchText = [
  artist.name,
  artist.username,
]
  .filter(Boolean)
  .join(" ")
  .toLowerCase()

const matchSearch =
  normalizedSearchQuery === "" ||
  artistSearchText.includes(normalizedSearchQuery)

const matchCategory =
  selectedCategories.length === 0 ||
  artist.tags.some((tag) => selectedCategories.some((cat) => String(cat).replace("#", "").trim().toLowerCase() === String(tag).replace("#", "").trim().toLowerCase()))

const matchLevel =
  selectedLevels.length === 0 ||
  selectedLevels.includes(artist.level)

return matchSearch && matchCategory && matchLevel && (!onlyAccepting || artist.acceptingOrders === true)

})

const openDetail = (artist) => {
setSelectedArtist(artist)
setPortfolioIndex(0)
setShowLikeWarning(false)
setShowLoginWarning(false)
setCurrentPage("detail")
}

const [editingBrief, setEditingBrief] = useState(null)
const [initialFiles, setInitialFiles] = useState([])

function openNewBrief(page) {
if (page === "brief") {
setEditingBrief(null)
setInitialFiles([])
setSelectedProduct(null)
setQuantity("")
setDescription("")
setRequestedDeadline("")
setShowError(false)
}
setCurrentPage(page)
}

async function editCartItem(item) {
const artist = marketplaceArtists.find(a => String(a._id || a.id) === item.artistId)
const product = artist?.products.find(p => p.tag === item.product)
if (!artist) throw new Error("Artist ini sedang tidak tersedia di katalog.")
const files = await Promise.all(item.files.map(async file => {
const blob = await getFile(item.id, file)
const extension = file.name.split(".").pop().toLowerCase()
const types = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", pdf: "application/pdf" }
return new File([blob], file.name, { type: types[extension] || blob.type })
}))
setEditingBrief(item)
setInitialFiles(files)
setSelectedArtist(artist)
setSelectedProduct(product || null)
setQuantity(String(item.quantity))
setDescription(item.description)
setRequestedDeadline(item.requestedDeadline || "")
setShowError(false)
setCurrentPage("brief")
}

function addOrders(created) {
const ids = new Set(created.map(order => order._id))
setOrders(old => [...created, ...old.filter(order => !ids.has(order._id))])
}

async function handleSubmitBrief(mode, files, key) {
if (!selectedProduct || !Number.isSafeInteger(Number(quantity)) || Number(quantity) < 1 || !description.trim()) {
setShowError(true)
return
}
if (deadlineTerms && !validDeadline(requestedDeadline)) throw new Error("Pilih ekspektasi deadline yang valid.")
if (mode === "direct" && acceptingOrders(selectedArtist) === false) throw new Error("Artist sedang tidak menerima pesanan baru.")
const draft = { ...(deadlineTerms && { requestedDeadline }), artistId: selectedArtist._id || selectedArtist.id, artistName: selectedArtist.name,
...(!import.meta.env.VITE_API_URL && { artistUserId: selectedArtist.artistUserId }),
product: selectedProduct.tag,
    productCoverImageUrl: selectedProduct.coverImageUrl || "",
    price: selectedProduct.price || "",
    quantity: Number(quantity), description }
const saved = await sendBrief(draft, files, mode, key, editingBrief)
if (mode === "direct") addOrders([saved])
showToast(mode === "direct" ? "Pesanan berhasil diajukan" : editingBrief ? "Brief diperbarui" : "Brief ditambahkan ke keranjang")
setEditingBrief(null)
setInitialFiles([])
setShowError(false)
setCurrentPage(mode === "direct" ? "home" : "cart")
}

let page

switch (currentPage) {
case "home":
page = (
<BuyerHomePage
       showFilter={showFilter}
       setShowFilter={setShowFilter}
       categories={categories}
       selectedCategories={selectedCategories}
       setSelectedCategories={setSelectedCategories}
       removeCategory={removeCategory}
       artistLevels={artistLevels}
       selectedLevels={selectedLevels}
       setSelectedLevels={setSelectedLevels}
       removeLevel={removeLevel}
       filteredArtists={filteredArtists}
       ratingSort={ratingSort} setRatingSort={setRatingSort}
       onlyAccepting={onlyAccepting} setOnlyAccepting={setOnlyAccepting}
       searchQuery={searchQuery}
       openDetail={openDetail}
     />
)
break

case "cart":
  page = isLoggedIn && role === "buyer" && (
    <CartPage key={currentUser?.id} onEdit={editCartItem} onOrdersCreated={addOrders} onBrowse={() => setCurrentPage("home")} />
  )
  break

case "detail":
  page = (
    <ArtistDetailPage
      selectedArtist={selectedArtist}
      onOpenReviews={() => setCurrentPage("artistReviews")}
      portfolioIndex={portfolioIndex}
      setPortfolioIndex={setPortfolioIndex}
      isLoggedIn={isLoggedIn}
      setIsLoggedIn={setIsLoggedIn}
      setCurrentPage={openNewBrief}
      showLoginWarning={showLoginWarning}
      setShowLoginWarning={setShowLoginWarning}
      showLikeWarning={showLikeWarning}
      setShowLikeWarning={setShowLikeWarning}
      isArtistLiked={isArtistLiked(selectedArtist)}
      toggleLikedArtist={toggleLikedArtist}
      similarArtists={marketplaceArtists.filter(
        (a) => a.id !== selectedArtist?.id
      )}
      openDetail={openDetail}
    />
  )
  break

case "artistReviews":
  page = <PublicArtistReviewsPage artist={selectedArtist} onBack={() => setCurrentPage("detail")} />
  break

case "brief":
  page = (
    <BriefPage
      selectedArtist={selectedArtist}
      selectedProduct={selectedProduct}
      setSelectedProduct={setSelectedProduct}
      quantity={quantity}
      setQuantity={setQuantity}
      description={description}
      setDescription={setDescription}
      requestedDeadline={requestedDeadline}
      setRequestedDeadline={setRequestedDeadline}
      handleSubmitBrief={handleSubmitBrief}
      editing={!!editingBrief}
      initialFiles={initialFiles}
      showError={showError}
      setCurrentPage={setCurrentPage}
    />
  )
  break

case "orderDetail":
case "profile":
  page = (
    <ProfilePage
      role={role}
      acceptingNewOrders={previewTerms && currentUser?.role === "artist" ? acceptingOrders({artistUserId:currentUser.id}) : role === "artist" ? myAccepting : currentArtist?.acceptingOrders}
      onAvailabilityChange={previewTerms ? value => { try { setPreviewAvailability(currentUser,value); refreshAvailability(n=>n+1); showToast(value ? "Kamu menerima pesanan baru" : "Penerimaan pesanan baru dijeda") } catch (e) { showToast(e.message) } } : role === "artist" && artistId ? async value => { try { await setAcceptingOrders(artistId, value); setMyAccepting(value); showToast(value ? "Kamu menerima pesanan baru" : "Penerimaan pesanan baru dijeda") } catch (e) { showToast(e.message) } } : undefined}
      currentArtist={currentArtist}
      artistPortfolio={artistPortfolio && {
            ...artistPortfolio,
            publicationChanged: artistPortfolio.publishedVersion != null &&
              artistPortfolio.publishedVersion !== publication(artistPortfolio),
          }}
      onDeletePortfolio={deleteArtistPortfolio}
      onDeleteProduct={deleteArtistProduct}
      onPublishPortfolio={publishArtistPortfolio}
      currentPage={currentPage}
      selectedOrder={orderWithCover(selectedOrder, marketplaceArtists)}
      setSelectedOrder={setSelectedOrder}
      onProfileSaved={(user) => {
        setCurrentUser(user)
        if (user.role === "artist") {
          syncPublishedArtistProfile({ name: user.username, level: user.artistLevel })
          if (import.meta.env.VITE_API_URL) {
            getArtists().then(data => { if (Array.isArray(data)) setArtistList(data) }).catch(() => {})
          } else {
            setOrders(old => old.map(order => previewArtistMatches(user, order) ? { ...order, artist: user.username, artistUserId: user.id } : order))
          }
        } else if (!import.meta.env.VITE_API_URL) {
          setOrders(old => old.map(order => String(order.buyerId) === String(user.id) ? { ...order, buyer: user.username } : order))
        }
      }}
      favorites={(
        <LikedPortfolioPage
          isLoggedIn={isLoggedIn}
          likedArtists={likedArtists}
          openDetail={openDetail}
          selectedCategories={selectedCategories}
          isArtistLiked={isArtistLiked}
          toggleLikedArtist={toggleLikedArtist}
        />
      )}
      activeSidebar={currentPage === "orderDetail" ? "orders" : activeSidebar}
      setActiveSidebar={setActiveSidebar}
      activeOrderStatus={activeOrderStatus}
      setActiveOrderStatus={setActiveOrderStatus}
      showDeletePopup={showDeletePopup}
      setShowDeletePopup={setShowDeletePopup}
      setCurrentPage={setCurrentPage}
      onLogout={handleLogout}
      onDeleteAccount={handleDeleteAccount}
      phone={phone}
      setPhone={setPhone}
      gender={gender}
      setGender={setGender}
      profilePhotoUrl={profilePhotoUrl}
      profilePhotoPosition={profilePhotoPosition}
      setProfilePhotoUrl={setProfilePhotoUrl}
      setProfilePhotoPosition={setProfilePhotoPosition}
      showToast={showToast}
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
      currentUser={currentUser}
    />
  )
  break

case "reviewForm":
  page = role === "buyer" && currentUser && (
    <ReviewFormPage order={orderWithCover(selectedOrder, marketplaceArtists)} user={currentUser}
      onBack={() => setCurrentPage("orderDetail")}
      onSaved={() => { showToast("Ulasan berhasil dikirim", 5000); setCurrentPage("orderDetail") }} />
  )
  break

case "revisionBrief":
  page = (
    <RevisionBriefPage
      selectedOrder={selectedOrder}
      setSelectedOrder={setSelectedOrder}
      requestRevisionByBuyer={requestRevisionByBuyer}
      setCurrentPage={setCurrentPage}
    />
  )
  break

case "revisionBriefView":
  page = (
    <RevisionBriefViewPage
      selectedOrder={selectedOrder}
      setCurrentPage={setCurrentPage}
    />
  )
  break

case "artistPortfolioUpload":
  page = (
    <ArtistPortfolioUploadPage
      initialPortfolio={artistPortfolio}
      onUploadPortfolio={(newPortfolio) => {
        newPortfolio.publishedVersion = artistPortfolio?.publishedVersion ??
              (artistPortfolio ? publication(artistPortfolio) : null)
            setArtistPortfolio(newPortfolio)
        // Save draft to localStorage
        if (currentUser?.id) {
          localStorage.setItem(
            `pickaryaArtistPortfolioDraft_${currentUser.id}`,
            JSON.stringify(newPortfolio)
          )
        }
        setActiveSidebar("portfolio")
        setCurrentPage("profile")
        showToast(
          artistPortfolio
            ? "Portofolio berhasil diperbarui"
            : "Portofolio berhasil diupload"
        )
      }}
      setCurrentPage={setCurrentPage}
    />
  )
  break

case "artistProductForm":
  page = (
    <ArtistProductFormPage
      portfolio={artistPortfolio}
      onAddProduct={addArtistProduct}
      setCurrentPage={setCurrentPage}
    />
  )
  break

case "login":
  page = (
    <LoginPage
      setCurrentPage={setCurrentPage}
      onLoginSuccess={handleLoginSuccess}
    />
  )
  break

case "signupAccount":
  page = (
    <SignupAccountPage
      setCurrentPage={setCurrentPage}
      signupData={signupData}
      setSignupData={setSignupData}
    />
  )
  break

case "signupRole":
  page = (
    <SignupRolePage
      setCurrentPage={setCurrentPage}
      signupData={signupData}
      setSignupData={setSignupData}
    />
  )
  break

case "signupPhone":
  page = (
    <SignupPhonePage
      setCurrentPage={setCurrentPage}
      signupData={signupData}
      setSignupData={setSignupData}
    />
  )
  break

case "signupArtistBank":
  page = (
    <SignupArtistBankPage
      setCurrentPage={setCurrentPage}
      signupData={signupData}
      setSignupData={setSignupData}
    />
  )
  break

case "signupBuyerUsername":
  page = (
    <SignupBuyerUsernamePage
      setCurrentPage={setCurrentPage}
      signupData={signupData}
      setSignupData={setSignupData}
      onLoginSuccess={handleLoginSuccess}
    />
  )
  break

case "signupArtistLevel":
  page = (
    <SignupArtistLevelPage
      setCurrentPage={setCurrentPage}
      signupData={signupData}
      setSignupData={setSignupData}
    />
  )
  break

case "signupArtistUsername":
  page = (
    <SignupArtistUsernamePage
      setCurrentPage={setCurrentPage}
      signupData={signupData}
      setSignupData={setSignupData}
      onLoginSuccess={handleLoginSuccess}
    />
  )
  break

default:
  page = <div>Page not found</div>

}

if (window.location.pathname === '/admin') {
return <AdminLoginPage />
}
if (window.location.pathname === '/admin/dashboard') {
return <AdminDashboardPage />
}

return (
<div className="pk-app-shell" data-page={currentPage}>
<Header
     currentPage={currentPage}
     setCurrentPage={setCurrentPage}
     isLoggedIn={isLoggedIn}
     currentUser={currentUser}
     setIsLoggedIn={setIsLoggedIn}
     role={role}
     setActiveSidebar={setActiveSidebar}
     setActiveOrderStatus={setActiveOrderStatus}
     searchQuery={searchQuery}
     setSearchQuery={setSearchQuery}
   />

  <Toast message={toastMessage} />

  {currentPage === "login" || currentPage.startsWith("signup")
        ? <div className="auth-layout">{page}</div>
        : page}
</div>
)

}
export default App
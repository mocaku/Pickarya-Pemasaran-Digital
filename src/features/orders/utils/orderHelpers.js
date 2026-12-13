import { ORDER_STATUS } from "../constants/orderStatus"

// Persist ISO 8601 with timezone; never store display-formatted dates.
export const getCurrentOrderDateTime = () => new Date().toISOString()

export function createOrder({
  selectedArtist,
  selectedProduct,
  quantity,
  description,
  currentBuyerName,
  currentUser,
}) {
  return {
    id: Date.now(),
    createdAt: getCurrentOrderDateTime(),
    artistId: selectedArtist?._id,
    artist: selectedArtist?.name,
    buyer: currentBuyerName,
    buyerId: currentUser?.id || null,
    buyerEmail: currentUser?.email || "",
    product: selectedProduct.tag,
    productCoverImageUrl: selectedProduct.coverImageUrl || "",
    priceRange: selectedProduct.price,
    totalPrice: null,
    quantity,
    description,
    status: ORDER_STATUS.WAITING,
    rejectedAt: null,
    cancelledAt: null,
    acceptedAt: null,
    paymentConfirmedAt: null,
    processedAt: null,
    resultUploadedAt: null,
    revisionRequestedAt: null,
    revisionUploadedAt: null,
    approvedAt: null,
    completedAt: null,
    resultLink: "",
    revisionNote: "",
    revisionLink: "",
    finalLink: "",
  }
}

export function updateOrderById(orders, id, changes) {
  return orders.map((order) =>
    String(order._id || order.id) === String(id)
      ? { ...order, ...changes }
      : order
  )
}

export function updateSelectedOrderById(prevOrder, id, changes) {
  return String(prevOrder?._id || prevOrder?.id) === String(id)
    ? { ...prevOrder, ...changes }
    : prevOrder
}

// Earlier preview revisions stored local DD-MM-YYYY HH:mm. Parse explicitly;
// Date.parse treats ambiguous day/month strings differently across browsers.
export function parseOrderDateTime(value) {
  if (value == null || value === "" || value === "-") return null
  if (typeof value === "string") {
    const legacy = /^(\d{2})([-/])(\d{2})\2(\d{4})[ T](\d{2})[:.](\d{2})(?::(\d{2}))?$/.exec(value.trim())
    if (legacy) {
      const [, d, , m, y, h, min, sec = "0"] = legacy
      const parts = [y, m, d, h, min, sec].map(Number)
      const [year, month, day, hour, minute, second] = parts
      const date = new Date(0)
      date.setFullYear(year, month - 1, day)
      date.setHours(hour, minute, second, 0)
      if (date.getFullYear() !== year || date.getMonth() !== month - 1 ||
          date.getDate() !== day || date.getHours() !== hour ||
          date.getMinutes() !== minute || date.getSeconds() !== second) return null
      return date
    }
    // Reject unknown formats rather than guessing day/month or inventing a time.
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value.trim())) return null
  } else if (!(value instanceof Date) && typeof value !== "number") return null
  const date = new Date(value)
  return Number.isFinite(date.getTime()) ? date : null
}

export function formatOrderDateTime(...values) {
  const date = values.map(parseOrderDateTime).find(Boolean)
  if (!date) return "Waktu tidak tercatat"
  const day = String(date.getDate()).padStart(2, "0")
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const year = date.getFullYear()
  const hour = String(date.getHours()).padStart(2, "0")
  const minute = String(date.getMinutes()).padStart(2, "0")
  return `${day}/${month}/${year} ${hour}.${minute}`
}

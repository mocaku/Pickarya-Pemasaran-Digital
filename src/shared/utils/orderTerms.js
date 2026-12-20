import { previewArtistOwner } from "./previewIdentity"


// New writes are preview-only until the backend contract is implemented.
export const previewTerms = !import.meta.env.VITE_API_URL && import.meta.env.VITE_PICKARYA_PREVIEW === true
export const rejectionNotes = !!import.meta.env.VITE_API_URL || previewTerms
export const catalogFilters = !!import.meta.env.VITE_API_URL || previewTerms
export const offerTerms = !!import.meta.env.VITE_API_URL || previewTerms
export const deadlineTerms = !!import.meta.env.VITE_API_URL || previewTerms
const availabilityKey = "pickaryaPreviewAcceptingOrders_v1"


export function todayDate(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`
}

export function validDeadline(value, today = todayDate()) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < today) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0,10) === value
}

export function formatDeadline(value) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return "Belum ditentukan"
  const date = new Date(`${value}T00:00:00Z`)
  return Number.isNaN(date.getTime()) ? "Belum ditentukan" : date.toLocaleDateString("id-ID", {day:"numeric",month:"long",year:"numeric",timeZone:"UTC"})
}

function readAvailability() {
  try { return JSON.parse(localStorage.getItem(availabilityKey) || "{}") || {} } catch { return {} }
}
export function acceptingOrders(artist) {
  if (!artist) return undefined
  if (!previewTerms) return typeof artist.acceptingOrders === "boolean" ? artist.acceptingOrders : undefined
  const id = artist.artistUserId ?? previewArtistOwner(artist)?.id
  return id == null ? true : readAvailability()[String(id)] !== false
}
export function setPreviewAvailability(user, value) {
  if (!previewTerms || user?.role !== "artist" || user.id == null || typeof value !== "boolean") throw new Error("Status penerimaan belum dapat diubah.")
  localStorage.setItem(availabilityKey, JSON.stringify({...readAvailability(), [String(user.id)]:value}))
}
export function assertPreviewSubmission(item) {
  if (!previewTerms) return
  if (!validDeadline(item.requestedDeadline)) throw new Error("Perbarui ekspektasi deadline terlebih dahulu.")
  if (acceptingOrders(item) === false) throw new Error("Artist sedang tidak menerima pesanan baru.")
}
export function sortByRating(entries, summaries) {
  return [...entries].sort((a,b) => {
    const x = summaries.get(String(a.id ?? a._id)), y = summaries.get(String(b.id ?? b._id))
    return (y?.average ?? -1) - (x?.average ?? -1) || (y?.count ?? 0) - (x?.count ?? 0)
  })
}

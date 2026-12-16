// Hanya untuk data simulasi di localhost. Bukan pemeriksaan akses API.
export function previewUsers() {
  return JSON.parse(localStorage.getItem("pickarya_users") || "[]")
}
const lower = value => String(value ?? "").toLowerCase()
export function previewNames(user) {
  return [user?.username, user?.name, ...(user?.previousUsernames || [])].filter(Boolean).map(lower)
}
export function previewArtistMatches(user, record) {
  if (!user || user.role !== "artist" || !record) return false
  if (record.artistUserId != null) return String(record.artistUserId) === String(user.id)
  return previewNames(user).includes(lower(record.artist || record.artistName || record.name))
}
export function previewArtistOwner(record) {
  return previewUsers().find(user => previewArtistMatches(user, record))
}
export function previewArtistEntry(entry) {
  const owner = previewArtistOwner(entry)
  return owner ? { ...entry, artistUserId: owner.id, name: owner.username } : entry
}
export function previewArtistName(record) {
  return previewArtistOwner(record)?.username || record.artistName || record.artist
}
// Seed katalog yang tidak memiliki akun tidak boleh diambil oleh akun preview baru.
export function previewNameTaken(users, name, exceptId) {
  return ["artist2", "artist3"].includes(name) || users.some(user =>
    String(user.id) !== String(exceptId) && previewNames(user).includes(name))
}

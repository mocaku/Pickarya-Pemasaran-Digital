import { previewNames, previewArtistOwner } from "../../../shared/utils/previewIdentity"

export function levelFor(count) {
  if (count >= 21) return "professional"
  if (count >= 6) return "intermediate"
  return "beginner"
}

export function withProgress(user) {
  if (!user || user.role !== "artist") return user

  const prefixes = [`pickarya:finished-id:${user.id}:`, ...previewNames(user).map(name => `pickarya:finished:${name}:`)]
  const finished = new Set(Object.keys(localStorage).flatMap(key => {
    const prefix = prefixes.find(value => key.startsWith(value))
    return prefix ? [key.slice(prefix.length)] : []
  })).size

  const totalProjects = (user.initialProjects || 0) + finished
  const calculated = levelFor(totalProjects)
  const rank = ["beginner", "intermediate", "professional"]

  // Akun lama belum punya riwayat bukti pendaftaran.
  const keepLegacyLevel =
    user.initialProjects == null &&
    rank.indexOf(user.artistLevel) > rank.indexOf(calculated)

  return {
    ...user,
    totalProjects,
    artistLevel: keepLegacyLevel ? user.artistLevel : calculated,
  }
}

export function creditPreviewOrder(order) {
  const orderId = order?._id || order?.id
  if (!order?.artist || !orderId) return

  const owner = previewArtistOwner(order)
  const key = owner ? `pickarya:finished-id:${owner.id}:${orderId}` : `pickarya:finished:${order.artist.toLowerCase()}:${orderId}`
  localStorage.setItem(key, "1")
}

export async function savePreviewEvidence(userId, images) {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open("pickarya-project-evidence", 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore("evidence")
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

  try {
    await new Promise((resolve, reject) => {
      const tx = db.transaction("evidence", "readwrite")
      tx.objectStore("evidence").put(images, String(userId))
      tx.oncomplete = resolve
      tx.onabort = () => reject(tx.error || new Error("Bukti gagal disimpan."))
    })
  } finally {
    db.close()
  }
}
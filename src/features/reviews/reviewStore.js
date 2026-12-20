import { previewArtistMatches, previewArtistOwner } from "../../shared/utils/previewIdentity"

async function preview(action, update = false) {
  const db = await new Promise((resolve, reject) => {
    const open = indexedDB.open("pickarya-preview-reviews", 1)

    open.onupgradeneeded = () => {
      open.result.createObjectStore("reviews", { keyPath: "_id" })
    }
    open.onsuccess = () => resolve(open.result)
    open.onerror = () => reject(open.error)
  })

  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction("reviews", update ? "readwrite" : "readonly")
      const request = action(tx.objectStore("reviews"))

      tx.oncomplete = () => resolve(request.result)
      tx.onabort = () => {
        reject(new Error("Perubahan gagal disimpan. Buka ulang tab Ulasan."))
      }
    })
  } finally {
    db.close()
  }
}

const base = import.meta.env.VITE_API_URL

async function api(path, body) {
  const token = JSON.parse(localStorage.getItem("pickarya_session"))?.token

  const response = await fetch(`${base}/reviews${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body && { "Content-Type": "application/json" }),
    },
    body: body && JSON.stringify(body),
  })

  if (!response.ok) {
    const data = await response.json().catch(() => ({}))
    throw new Error(
      data.message || `Ulasan gagal diproses (${response.status}).`
    )
  }

  return response.json()
}

export async function listReviews(role, user) {
  if (base) return api("")

  const rows = await preview((store) => store.getAll())

  return rows
    .filter((row) =>
      role === "artist"
        ? previewArtistMatches(user, row)
        : String(row.buyerId) === String(user.id)
    )
    .sort((a, b) => b.createdAt - a.createdAt)
}

export async function postReview(order, fields) {
  const id = String(order._id || order.id)

  if (base) return api(`/${encodeURIComponent(id)}`, fields)
  const user = JSON.parse(localStorage.getItem("pickarya_session") || "null")?.user
  if (user?.role !== "buyer" || String(user.id) !== String(order.buyerId) || order.status !== "completed") throw new Error("Pilih pesanan selesai milikmu.")
  if (!Number.isInteger(fields.stars) || fields.stars < 1 || fields.stars > 5 || typeof fields.text !== "string" || fields.text.length > 2000) throw new Error("Periksa rating dan komentar.")

  const row = {
    _id: id,
    buyerId: order.buyerId,
    buyer: order.buyer,
    artist: order.artist,
    artistUserId: order.artistUserId ?? previewArtistOwner(order)?.id,
    product: order.product,
    createdAt: Date.now(),
    ...fields,
  }

  // add() menjaga agar pesanan yang sama hanya bisa diulas sekali.
  await preview((store) => store.add(row), true)
  return row
}

export async function postReply(row, reply) {
  if (base) {
    return api(`/${encodeURIComponent(row._id)}/reply`, { reply })
  }

  const original = await preview((store) => {
    const read = store.get(row._id)

    read.onsuccess = () => {
      if (!read.result || read.result.reply) {
        store.transaction.abort()
        return
      }

      store.put({ ...read.result, reply })
    }

    return read
  }, true)

  return { ...original, reply }
}

// API publik belum tersedia; jangan menggunakan data privat dari endpoint /reviews.
export async function listPublicArtistReviews(artist) {
    if (base) {
    const id = artist.id ?? artist._id
    const response = await fetch(`${base}/reviews/artist/${encodeURIComponent(id)}`)
    if (!response.ok) throw new Error('Ulasan gagal dimuat')
    return response.json()
  }
  const rows = await preview(store => store.getAll())
  const owner = previewArtistOwner(artist)
  const userId = artist.artistUserId ?? owner?.id
  return rows.filter(row => userId != null && row.artistUserId != null
    ? String(row.artistUserId) === String(userId)
    : owner ? previewArtistMatches(owner, row) : String(row.artist).toLowerCase() === String(artist.name).toLowerCase())
    .sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map(({_id, buyer, product, stars, text, image, reply, createdAt}) => ({_id, buyer, product, stars, text, image, reply, createdAt}))
}
export function ratingInfo(rows = []) {
  const valid = rows.filter(r => Number.isInteger(r.stars) && r.stars >= 1 && r.stars <= 5)
  return { count: valid.length, average: valid.length ? valid.reduce((sum,r) => sum+r.stars,0)/valid.length : null }
}

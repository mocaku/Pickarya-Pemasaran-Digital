import { previewArtistMatches, previewArtistName, previewArtistOwner } from "../../shared/utils/previewIdentity"
import { assertPreviewSubmission } from "../../shared/utils/orderTerms"
import { artists } from "../marketplace/data/artists"

function buyer() {
  const user = JSON.parse(localStorage.getItem("pickarya_session"))?.user
  if (user?.role !== "buyer") throw new Error("Login sebagai buyer dulu.")
  return user
}

async function access(mode, operation, owner = buyer().id) {
  const name = "pickarya-preview-cart-" + owner

  const db = await new Promise((resolve, reject) => {
    const open = indexedDB.open(name, 1)

    open.onupgradeneeded = () => {
      open.result.createObjectStore("briefs", { keyPath: "id" })
    }
    open.onsuccess = () => resolve(open.result)
    open.onerror = () => reject(open.error)
  })

  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction("briefs", mode)
      const request = operation(tx.objectStore("briefs"))

      tx.oncomplete = () => resolve(request.result)
      tx.onabort = () => {
        reject(tx.error || new Error("Gagal menyimpan brief."))
      }
    })
  } finally {
    db.close()
  }
}

export async function listCart() {
  const rows = await access("readonly", store => store.getAll())
  return rows.filter(row => row.state === "draft").map(row => ({ ...row, artistName: previewArtistName(row) }))
}

export function deleteItem(item) {
  return access("readwrite", store => store.delete(item.id))
}

export async function getFile(id, file, order) {
  const user = JSON.parse(localStorage.getItem("pickarya_session"))?.user
  const artist = previewArtistMatches(user, order)
  const owner = artist ? order.buyerId : buyer().id
  const row = await access("readonly", store => store.get(id), owner)
  if (artist && (row?.state !== "submitted" || !previewArtistMatches(user, row)))
    throw new Error("Lampiran tidak tersedia untuk akun ini.")
  const saved = row?.files.find(entry => entry.id === file.id)

  if (!saved) throw new Error("Lampiran tidak ditemukan.")
  return saved.blob
}

export async function submitItem(item) {
  const user = buyer()

  item = { ...item, artistName: previewArtistName(item), artistUserId: item.artistUserId ?? previewArtistOwner(item)?.id }
  assertPreviewSubmission(item)
  await access("readwrite", store =>
    store.put({ ...item, state: "submitted" })
  )

  return {
    ...item,
    _id: item.id,
    status: "waiting",
    createdAt: new Date().toISOString(),
    buyerId: user.id,
    buyer: user.username,
    buyerEmail: user.email,
    artist: item.artistName,
    priceRange: item.price,
    briefFiles: item.files,
  }
}

export async function sendBrief(draft, files, mode, key, previous) {
  const artist = artists.find(
    entry => String(entry.id) === String(draft.artistId)
  )
  const product = artist?.products.find(entry => entry.tag === draft.product)

  const item = {
    ...draft,
    id: previous?.id || key,
    artistId: String(draft.artistId),
    state: "draft",
    productCoverImageUrl: draft.productCoverImageUrl || product?.coverImageUrl || "",
    price: draft.price || product?.price || "",
    files: files.map(blob => ({
      id: crypto.randomUUID(),
      name: blob.name,
      blob,
    })),
  }

  if (mode === "direct") return submitItem(item)

  await access("readwrite", store => store.put(item))
  return item
}
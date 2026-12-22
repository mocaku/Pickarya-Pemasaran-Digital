import { previewTerms, rejectionNotes, offerTerms, validDeadline } from "../../../shared/utils/orderTerms"
import { creditPreviewOrder } from "../../auth/services/projectProgress"
import { savePaymentProof } from "../utils/paymentProof"
import { ORDER_STATUS } from "../constants/orderStatus"
import { updateOrderStatus } from "../../auth/services/orderService"  // ✅ import API
import { encode } from "../../cart/cartApi"

import {
  getCurrentOrderDateTime,
  updateOrderById,
  updateSelectedOrderById,
} from "../utils/orderHelpers"

export function useOrderActions({
  orders = [],
  setOrders = () => {},
  setSelectedOrder = () => {},
  setCurrentPage = () => {},
  setActiveSidebar = () => {},
  setActiveOrderStatus = () => {},
  showToast = () => {},
}) {
  const cancelOrder = async (id) => {
    const changes = {
      status: ORDER_STATUS.CANCELLED_BY_BUYER,
      cancelledAt: getCurrentOrderDateTime(),
      cancelReason: "Anda membatalkan pesanan",
    }
    await updateOrderStatus(id, 'cancel')  // ✅ simpan ke backend
    setOrders((prevOrders) => updateOrderById(prevOrders, id, changes))
    setSelectedOrder((prevOrder) => updateSelectedOrderById(prevOrder, id, changes))
    showToast("Pesanan dibatalkan", 5000)
  }

  const rejectOrderByArtist = async (id, rejectionReason = "") => {
    if (rejectionNotes && !rejectionReason.trim()) throw new Error("Alasan penolakan wajib diisi.")
    const changes = {
      status: ORDER_STATUS.REJECTED_BY_ARTIST,
      rejectedAt: getCurrentOrderDateTime(),
      ...(rejectionNotes && { rejectionReason: rejectionReason.trim() }),
      cancelledAt: getCurrentOrderDateTime(),
    }
    await updateOrderStatus(id, 'reject', { rejectionReason: rejectionReason.trim() })
    setOrders((prevOrders) => updateOrderById(prevOrders, id, changes))
    setSelectedOrder((prevOrder) => updateSelectedOrderById(prevOrder, id, changes))
    showToast("Pesanan ditolak artist", 5000)
  }

  const acceptOrderByArtist = async (id, totalPrice, offeredDeadline, artistNote = "") => {
    if (offerTerms && !validDeadline(offeredDeadline)) throw new Error("Pilih deadline yang valid.")
    const changes = {
      status: ORDER_STATUS.ACCEPTED,
      totalPrice,
      ...(offerTerms && { offeredDeadline, artistNote: artistNote.trim() }),
      acceptedAt: getCurrentOrderDateTime(),
    }
    await updateOrderStatus(id, 'accept', { totalPrice, ...(offerTerms && { offeredDeadline, artistNote: artistNote.trim() }) })
    setOrders((prevOrders) => updateOrderById(prevOrders, id, changes))
    setSelectedOrder((prevOrder) => updateSelectedOrderById(prevOrder, id, changes))
    showToast(offerTerms ? "Penawaran berhasil diajukan" : "Harga berhasil diajukan", 5000)
  }

  const confirmPaymentByBuyer = async (id, file) => {
    const paymentProof = await savePaymentProof(id, file, false)
    const changes = {
      status: ORDER_STATUS.BUYER_CONFIRMED_PAYMENT,
      paymentConfirmedAt: getCurrentOrderDateTime(),
      paymentProof, paymentProofLink: "",
    }
    setOrders((prevOrders) => updateOrderById(prevOrders, id, changes))
    setSelectedOrder((prevOrder) => updateSelectedOrderById(prevOrder, id, changes))
    showToast("Konfirmasi pembayaran berhasil dikirim", 5000)
  }

  const uploadResultByArtist = async (id, resultLink) => {
    const changes = {
      status: ORDER_STATUS.RESULT_UPLOADED,
      resultLink,
      resultUploadedAt: getCurrentOrderDateTime(),
    }
    await updateOrderStatus(id, 'upload-result', { resultLink })  // ✅
    setOrders((prevOrders) => updateOrderById(prevOrders, id, changes))
    setSelectedOrder((prevOrder) => updateSelectedOrderById(prevOrder, id, changes))
    showToast("Hasil karya berhasil dikirim", 5000)
  }

  const uploadRevisionByArtist = async (id, revisionLink) => {
    const changes = {
      status: ORDER_STATUS.REVISION_UPLOADED,
      revisionLink,
      revisionUploadedAt: getCurrentOrderDateTime(),
    }
    await updateOrderStatus(id, 'upload-revision', { revisionLink })  // ✅
    setOrders((prevOrders) => updateOrderById(prevOrders, id, changes))
    setSelectedOrder((prevOrder) => updateSelectedOrderById(prevOrder, id, changes))
    showToast("Hasil revisi berhasil dikirim", 5000)
  }

  const requestRevisionByBuyer = async (id, revisionDescription, revisionSupportLink = "", files = []) => {
    const order = orders.find(o => String(o._id || o.id) === String(id))
    if (!order || order.status !== ORDER_STATUS.RESULT_UPLOADED || order.revisionRequestedAt) throw new Error("Pesanan ini tidak dapat direvisi lagi.")
    if (!revisionDescription.trim()) throw new Error("Deskripsi revisi wajib diisi.")
    if (files.length > 3 || files.some(f => f.size > 5 * 1024 * 1024 || !/\.(jpe?g|png|pdf|pptx?|docx?)$/i.test(f.name))) throw new Error("Periksa jenis, jumlah, dan ukuran lampiran.")
      
    const changes = {
      status: ORDER_STATUS.REVISION_REQUESTED,
      revisionDescription,
      revisionSupportLink,
      ...(!import.meta.env.VITE_API_URL && { revisionFiles: [...files] }),
      revisionRequestedAt: getCurrentOrderDateTime(),
    }
    const encoded = import.meta.env.VITE_API_URL ? await Promise.all(files.map(encode)) : []
    const saved = await updateOrderStatus(id, 'request-revision', { revisionDescription, revisionSupportLink, files: encoded })
    if (saved?.revisionFiles) changes.revisionFiles = saved.revisionFiles
    setOrders((prevOrders) => updateOrderById(prevOrders, id, changes))
    setSelectedOrder((prevOrder) => updateSelectedOrderById(prevOrder, id, changes))
    setActiveSidebar("orders")
    setActiveOrderStatus("revision")
    showToast("Request revisi berhasil dikirim", 5000)
  }

  const completeOrderByBuyer = async (id) => {
    const changes = {
      status: ORDER_STATUS.COMPLETED,
      completedAt: getCurrentOrderDateTime(),
    }
    const order = orders.find(o => String(o._id || o.id) === String(id))
    if (!import.meta.env.VITE_API_URL && !["result_uploaded", "revision_uploaded"].includes(order?.status)) return
    await updateOrderStatus(id, "complete")
    if (!import.meta.env.VITE_API_URL) creditPreviewOrder(order)
    setOrders((prevOrders) => updateOrderById(prevOrders, id, changes))
    setSelectedOrder((prevOrder) => updateSelectedOrderById(prevOrder, id, changes))
    setActiveSidebar("orders")
    setActiveOrderStatus("completed")
    showToast("Pesanan berhasil diselesaikan", 5000)
  }

  const updatePaymentProofLink = async (id, file) => {
  const paymentProof = await savePaymentProof(id, file, true)
  const changes = { paymentProof, paymentProofLink: "" }
  setOrders((prevOrders) => updateOrderById(prevOrders, id, changes))
  setSelectedOrder((prevOrder) => updateSelectedOrderById(prevOrder, id, changes))
  showToast("Bukti pembayaran berhasil diganti", 5000)
}

  const updateResultLink = async (id, resultLink) => {
  const changes = { resultLink }
  await updateOrderStatus(id, 'update-result-link', { resultLink })  // ✅
  setOrders((prevOrders) => updateOrderById(prevOrders, id, changes))
  setSelectedOrder((prevOrder) => updateSelectedOrderById(prevOrder, id, changes))
  showToast("Link hasil pesanan berhasil diganti", 5000)
}

 const updateRevisionLink = async (id, revisionLink) => {
  const changes = { revisionLink }
  await updateOrderStatus(id, 'update-revision-link', { revisionLink })  // ✅
  setOrders((prevOrders) => updateOrderById(prevOrders, id, changes))
  setSelectedOrder((prevOrder) => updateSelectedOrderById(prevOrder, id, changes))
  showToast("Link hasil revisi berhasil diganti", 5000)
}
  return {
    cancelOrder,
    rejectOrderByArtist,
    acceptOrderByArtist,
    confirmPaymentByBuyer,
    uploadResultByArtist,
    requestRevisionByBuyer,
    completeOrderByBuyer,
    uploadRevisionByArtist,
    updatePaymentProofLink,
    updateResultLink,
    updateRevisionLink,
  }
}
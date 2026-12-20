import { previewTerms, rejectionNotes, offerTerms, todayDate, validDeadline, formatDeadline } from "../../../shared/utils/orderTerms"
import OrderReviewAction from "../../reviews/OrderReviewAction"
import { SUPPORT_LINKS } from "../../../shared/constants/support"
import { OrderConfirmation, OrderDialog, PriceDetails, ProofButton } from "../components/PaymentTools"
import "../components/payment.css"
import OrderFiles from "../../cart/OrderFiles"
import { useState } from "react"
import { IoArrowBack } from "react-icons/io5"
import { LuClipboardList } from "react-icons/lu"
import {
  FiX,
  FiDollarSign,
  FiEdit2,
  FiRefreshCcw,
  FiCheck,
} from "react-icons/fi"
import qrisPickarya from "../../../assets/qris-urchoco.jpg"
import { ORDER_STATUS } from "../constants/orderStatus"
import { formatOrderDateTime as formatDateTime } from "../utils/orderHelpers"
function OrderDetailPage({
  role = "buyer",
  currentUser,
  onViewReviews,
  selectedOrder,
  setCurrentPage,
  cancelOrder,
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
}) {
  const [confirmAction, setConfirmAction] = useState(null)
  const [showPricePopup, setShowPricePopup] = useState(false)
  const [offeredDeadline,setOfferedDeadline] = useState("")
  const [artistNote,setArtistNote] = useState("")
  const [offerBusy,setOfferBusy] = useState(false)
  const [offerError,setOfferError] = useState("")
  const [rejectReason,setRejectReason] = useState("")
  const [finalPriceInput, setFinalPriceInput] = useState("0")
  const [showUploadPopup, setShowUploadPopup] = useState(false)
  const [uploadMode, setUploadMode] = useState("result")
  const [gdriveLink, setGdriveLink] = useState("")
  const [uploadLinkError, setUploadLinkError] = useState("")

  const [showPaymentProofPopup, setShowPaymentProofPopup] = useState(false)
  const [proofFile, setProofFile] = useState(null)
  const [savingProof, setSavingProof] = useState(false)
  const [paymentProofError, setPaymentProofError] = useState("")
  const [isEditingUploadLink, setIsEditingUploadLink] = useState(false)
  const [isEditingPaymentProof, setIsEditingPaymentProof] = useState(false)
  const ADMIN_WHATSAPP_LINK = SUPPORT_LINKS.whatsapp

  if (!selectedOrder) {
    return (
      <div className="p-10 text-center">
        Tidak ada order dipilih
      </div>
    )
  }

  const id = selectedOrder?._id || selectedOrder?.id
  const artist = selectedOrder?.artist || "Unknown Artist"
  const buyer = selectedOrder?.buyer || "Unknown Buyer"
  const displayName = role === "artist" ? buyer : artist

  const product = selectedOrder?.product || "Unknown Product"
  const productCoverImageUrl = selectedOrder?.productCoverImageUrl || ""
  const price = selectedOrder?.priceRange || selectedOrder?.price || "-"
  const quantity = selectedOrder?.quantity || 1
  const description = selectedOrder?.description || "-"
  const status = selectedOrder?.status || ORDER_STATUS.WAITING

 
  

  const createdAt = formatDateTime(selectedOrder?.createdAt)
  const cancelledAt = selectedOrder?.status === ORDER_STATUS.REJECTED_BY_ARTIST
    ? formatDateTime(selectedOrder?.rejectedAt, selectedOrder?.cancelledAt)
    : formatDateTime(selectedOrder?.cancelledAt)
  const acceptedAt = formatDateTime(selectedOrder?.acceptedAt)
  const paymentConfirmedAt = formatDateTime(selectedOrder?.paymentConfirmedAt)
  const processedAt = formatDateTime(selectedOrder?.processedAt)
  const resultUploadedAt = formatDateTime(selectedOrder?.resultUploadedAt)
  const revisionRequestedAt = formatDateTime(selectedOrder?.revisionRequestedAt)
  const revisionUploadedAt = formatDateTime(selectedOrder?.revisionUploadedAt)  
  const completedAt = formatDateTime(selectedOrder?.completedAt, selectedOrder?.approvedAt)
  

 

  const isCancelled =
    status === ORDER_STATUS.CANCELLED_BY_BUYER ||
    status === ORDER_STATUS.REJECTED_BY_ARTIST ||
    status === "cancelled"

  const isRejectedByArtist =
    status === ORDER_STATUS.REJECTED_BY_ARTIST

  const isCancelledByBuyer =
    status === ORDER_STATUS.CANCELLED_BY_BUYER ||
    status === "cancelled"

  const isAccepted =
    status === ORDER_STATUS.ACCEPTED

  const isBuyerConfirmedPayment =
    status === ORDER_STATUS.BUYER_CONFIRMED_PAYMENT

  const isUnpaid =
    isAccepted ||
    isBuyerConfirmedPayment

  const isProcessed =
    status === ORDER_STATUS.PAID_CONFIRMED

  const isResultUploaded =
    status === ORDER_STATUS.RESULT_UPLOADED

  const isRevisionRequested =
    status === ORDER_STATUS.REVISION_REQUESTED

  const isRevisionUploaded =
    status === ORDER_STATUS.REVISION_UPLOADED

  const isCompleted =
    status === ORDER_STATUS.COMPLETED ||
    status === ORDER_STATUS.APPROVED_BY_BUYER

  const canCancel =
    status === ORDER_STATUS.WAITING ||
    status === "waiting"

  const cancelSubtitle = isRejectedByArtist
    ? role === "artist"
      ? "Anda menolak pesanan"
      : "Artist menolak pesanan"
    : isCancelledByBuyer
      ? role === "artist"
        ? "Buyer membatalkan pesanan"
        : "Anda membatalkan pesanan"
      : "Pesanan dibatalkan"

  const priceNumber =
    Number(finalPriceInput.replace(/\D/g, "")) || 0

  const receivedAmount = priceNumber - Math.round(priceNumber * 0.1)

  const formatRupiah = (number) => {
    return `Rp${Number(number).toLocaleString("id-ID")}`
  }

  // Use the same agreed total and formatting rules as PriceDetails.
  const rawPaymentTotal = String(selectedOrder.totalPrice ?? "")
  const paymentTotal = /^\s*(?:Rp\s*)?[\d.]+\s*$/i.test(rawPaymentTotal)
    ? Number(rawPaymentTotal.replace(/\D/g, ""))
    : 0

  const getValidExternalLink = (link) => {
  const trimmedLink = String(link || "").trim()

  if (!trimmedLink) return ""

  if (/\s/.test(trimmedLink)) return ""

  const linkWithProtocol = /^https?:\/\//i.test(trimmedLink)
    ? trimmedLink
    : `https://${trimmedLink}`

  try {
    const url = new URL(linkWithProtocol)
    const hostname = url.hostname.toLowerCase()

    if (!hostname.includes(".")) return ""

    return url.href
  } catch {
    return ""
  }
}

  const DummyQR = () => {
  return (
    <img
      src={qrisPickarya}
      alt="QRIS pembayaran URCHOCO STORE, DIGITAL"
      className="w-[270px] h-[270px] object-contain"
    />
  )
}

  const handlePriceChange = (e) => {
    const onlyNumbers = e.target.value.replace(/\D/g, "")

    if (!onlyNumbers) {
      setFinalPriceInput("0")
      return
    }

    setFinalPriceInput(
      Number(onlyNumbers).toLocaleString("id-ID")
    )
  }

  const handleAcceptOrder = async () => {
    if (offerBusy || !Number.isSafeInteger(priceNumber) || priceNumber <= 0 || (offerTerms && !validDeadline(offeredDeadline))) return
    setOfferBusy(true); setOfferError("")
    try {
      await acceptOrderByArtist(id, priceNumber, offeredDeadline, artistNote)
      setShowPricePopup(false); setFinalPriceInput("0"); setCurrentPage("profile")
    } catch (err) { setOfferError(err.message || "Penawaran gagal dikirim.") }
    finally { setOfferBusy(false) }
  }

  const openUploadPopup = (mode, currentLink = "", isEditing = false) => {
  setUploadMode(mode)
  setGdriveLink(currentLink || "")
  setUploadLinkError("")
  setIsEditingUploadLink(isEditing)
  setShowUploadPopup(true)
}

  const openPaymentProofPopup = (isEditing = false) => {
  setProofFile(null)
  setPaymentProofError("")
  setIsEditingPaymentProof(isEditing)
  setShowPaymentProofPopup(true)
}

  const handleUploadResult = () => {
  const validLink = getValidExternalLink(gdriveLink)

  if (!validLink) {
    setUploadLinkError("Masukkan link yang valid. Pastikan akses file sudah dibuka.")
    return
  }

  if (uploadMode === "revision") {
    if (isEditingUploadLink) {
      updateRevisionLink(id, validLink)
    } else {
      uploadRevisionByArtist(id, validLink)
    }
  } else {
    if (isEditingUploadLink) {
      updateResultLink(id, validLink)
    } else {
      uploadResultByArtist(id, validLink)
    }
  }

  setShowUploadPopup(false)
  setUploadMode("result")
  setGdriveLink("")
  setUploadLinkError("")
  setIsEditingUploadLink(false)
}

  const handleSubmitPaymentProof = async () => {
    if (savingProof) return
    setSavingProof(true)
    setPaymentProofError("")
    try {
      const save = isEditingPaymentProof ? updatePaymentProofLink : confirmPaymentByBuyer
      await save(id, proofFile)
      setShowPaymentProofPopup(false)
    } catch (err) {
      setPaymentProofError(err.message || "Bukti gagal disimpan.")
    } finally {
      setSavingProof(false)
    }
  }

  const headerStatus = isCancelled
    ? (isRejectedByArtist ? "Ditolak artist" : "Dibatalkan")
    : isCompleted
      ? "Selesai"
      : isRevisionRequested || isRevisionUploaded
        ? "Revisi"
        : isProcessed || isResultUploaded
          ? "Diproses"
          : isUnpaid
            ? (isBuyerConfirmedPayment ? "Menunggu verifikasi" : "Belum dibayar")
            : "Menunggu persetujuan"

  const headerStatusType = isCancelled
    ? "cancelled"
    : isCompleted
      ? "completed"
      : isRevisionRequested || isRevisionUploaded
        ? "revision"
        : isProcessed || isResultUploaded
          ? "process"
          : isUnpaid
            ? "payment"
            : "waiting"

  const hasAcceptedAt = Boolean(selectedOrder?.acceptedAt)
  const hasPaymentConfirmedAt = Boolean(selectedOrder?.paymentConfirmedAt)
  const hasProcessedAt = Boolean(selectedOrder?.processedAt)
  const hasResultUploadedAt = Boolean(selectedOrder?.resultUploadedAt)

  const TimelineMarker = ({
    type = "icon",
    active = false,
    icon,
  }) => {
    return (
      <div className={`pk-timeline-marker ${active ? "is-active" : ""} ${type === "dot" ? "is-dot" : ""}`}>
        {type === "dot" ? <span /> : icon}
      </div>
    )
  }

  const TimelineStep = ({ step }) => {
    return (
      <div className={`pk-timeline-step ${step.active ? "is-active" : ""}`}>
        <TimelineMarker
          type={step.type}
          active={step.active}
          icon={step.icon}
        />

        <p className="pk-timeline-date">
          {step.date}
        </p>

        <div className="pk-timeline-content">
          <p className={step.bold === false ? "pk-timeline-title is-normal" : "pk-timeline-title"}>
            {step.title}
          </p>

          {step.subtitles?.map((subtitle) => (
            <p
              key={subtitle}
              className="pk-timeline-subtitle"
            >
              {subtitle}
            </p>
          ))}

          {step.linkText && (
            <a
              href={step.linkHref || "#"}
              target={step.linkHref ? "_blank" : undefined}
              rel={step.linkHref ? "noreferrer" : undefined}
              onClick={(e) => {
                if (step.linkOnClick) {
                  e.preventDefault()
                  step.linkOnClick()
                  return
                }

                if (!step.linkHref) e.preventDefault()
              }}
              className="pk-order-link"
            >
              {step.linkText}
            </a>
          )}

          {step.extra}

          {step.actions}
        </div>
      </div>
    )
  }

  const timelineSteps = []

  const addCreatedStep = (active = false) => {
    timelineSteps.push({
      date: createdAt,
      title: role === "artist" ? "Pesanan masuk" : "Pesanan diajukan",
      subtitles:
        ["Brief pesanan telah diajukan", ...(selectedOrder.requestedDeadline ? [`Ekspektasi deadline: ${formatDeadline(selectedOrder.requestedDeadline)}`] : [])],
      active,
      icon: <LuClipboardList className="text-[20px]" />,
    })
  }

  const addBuyerWillPayStep = () => {
    timelineSteps.push({
      type: "dot",
      date: acceptedAt,
      title: role === "buyer" && isBuyerConfirmedPayment ? "Pembayaran pesanan" : "Penawaran artist diajukan",
      subtitles: [role === "buyer" && isBuyerConfirmedPayment ? "Kamu telah melakukan pembayaran dan menyetujui penawaran artist." : (selectedOrder.offeredDeadline ? "Harga dan deadline ditawarkan kepada buyer." : "Harga ditawarkan kepada buyer.")],
      active: false,
      bold: false,
    })
  }



  const addPaymentConfirmedStep = () => {
  const paymentProofHref = getValidExternalLink(selectedOrder?.paymentProofLink)

  timelineSteps.push({
    date: paymentConfirmedAt,
    title: "Bukti pembayaran dikirim",
    subtitles: ["Buyer telah mengunggah bukti pembayaran."],
    linkText: paymentProofHref
        ? "Lihat Bukti Pembayaran"
        : null,
    linkHref: paymentProofHref || "",
    extra: role === "buyer" && <ProofButton order={selectedOrder} />,
    active: false,
    icon: <FiDollarSign />,
  })
}

  const addProcessedStartedStep = () => {
    timelineSteps.push({
      type: "dot",
      date: processedAt,
      title: "Pesanan mulai diproses",
      subtitles: ["Pembayaran telah diverifikasi oleh admin."],
      active: false,
      bold: false,
    })
  }

  const addResultUploadedStep = (active = false) => {
  timelineSteps.push({
    date: resultUploadedAt,
    title: "Pesanan diproses",
    subtitles: ["Hasil pesanan sudah dikirim"],
    linkText: "Lihat hasil",
    linkHref: selectedOrder?.resultLink,
    active,
    icon: <FiEdit2 className="text-[22px]" />,
    extra:
  role === "artist" &&
  active &&
  status === ORDER_STATUS.RESULT_UPLOADED ? (
    <div className="flex justify-end mt-3 w-full">
      <button
        type="button"
        onClick={() =>
          openUploadPopup("result", selectedOrder?.resultLink, true)
        }
        className="w-[190px] h-[46px] bg-black text-white rounded-[10px] text-[18px]"
      >
        Ganti Link Hasil
      </button>
    </div>
  ) : null,
    actions:
      role === "buyer" &&
      active &&
      status === ORDER_STATUS.RESULT_UPLOADED &&
      !selectedOrder?.revisionRequestedAt
        ? (
          <div className="flex justify-end gap-5 mt-3 w-full">
            <button
              type="button"
              onClick={() => setCurrentPage("revisionBrief")}
              className="w-[150px] h-[46px] bg-black text-white rounded-[10px] text-[18px]"
            >
              Ajukan Revisi
            </button>

            <button
              type="button"
              onClick={() => setConfirmAction("complete")}
              className="w-[190px] h-[46px] bg-black text-white rounded-[10px] text-[18px]"
            >
              Selesaikan Pesanan
            </button>
          </div>
        )
        : null,
  })
}

  if (isCancelled) {
    timelineSteps.push({
      date: cancelledAt,
      title: isRejectedByArtist ? "Pesanan ditolak" : "Pesanan dibatalkan",
      subtitles: [cancelSubtitle, ...(isRejectedByArtist && selectedOrder.rejectionReason ? [`Alasan penolakan: ${selectedOrder.rejectionReason}`] : [])],
      active: true,
      icon: <FiX className="text-[22px]" />,
    })

    if (hasResultUploadedAt) {
      addResultUploadedStep(false)
      addProcessedStartedStep()
      addPaymentConfirmedStep()
      addBuyerWillPayStep()
    } else if (hasProcessedAt) {
      timelineSteps.push({
        date: processedAt,
        title: "Pesanan diproses",
        subtitles:
        role === "artist"
         ? ["Kerjakan dan kirim hasil pesanan"]
         : ["Karya sedang dibuat"],
        active: false,
        icon: <FiEdit2 className="text-[20px]" />,
      })
      addPaymentConfirmedStep()
      addBuyerWillPayStep()
    } else if (hasPaymentConfirmedAt) {
      addPaymentConfirmedStep()
      addBuyerWillPayStep()
    } else if (hasAcceptedAt) {
      timelineSteps.push({
        date: acceptedAt,
        title: "Menunggu pembayaran",
        subtitles:
         role === "buyer"
          ? ["Lakukan pembayaran melalui kode QR berikut"]
          : ["Buyer akan melakukan pembayaran"],
        active: false,
        icon: <FiDollarSign className="text-[20px]" />,
      })
    }

    addCreatedStep(false)
  } else if (isCompleted) {
  timelineSteps.push({
  date: completedAt,
  title: "Pesanan selesai",
  subtitles: [],
  active: true,
  icon: <FiCheck className="text-[22px]" />,
  extra:
    role === "artist" ? (
      <div className="mt-[2px]">
        <p className="pk-timeline-subtitle">
          Admin akan melakukan pembayaran pada pukul 10.00 WIB melalui rekening yang Anda daftarkan
        </p>

        <a
          href={ADMIN_WHATSAPP_LINK}
          target="_blank"
          rel="noreferrer"
          className="pk-order-link"
        >
          Hubungi Admin
        </a>
      </div>
    ) : (selectedOrder.status === "completed" && <OrderReviewAction order={selectedOrder} user={currentUser} onWrite={() => setCurrentPage("reviewForm")} onView={onViewReviews}/>),
})

  if (selectedOrder?.revisionUploadedAt) {
    timelineSteps.push({
      date: revisionUploadedAt,
      title: "Pesanan direvisi",
      subtitles: ["Hasil revisi telah dikirim"],
      linkText: "Lihat hasil revisi",
      linkHref: selectedOrder?.revisionLink,
      active: false,
      icon: <FiRefreshCcw className="text-[22px]" />,
    })

    timelineSteps.push({
  type: "dot",
  date: revisionRequestedAt,
  title:
    role === "artist"
      ? "Buyer mengajukan revisi, kerjakan dan kirim hasil revisi"
      : "Revisi karya sedang dibuat",
  linkText: "Lihat brief revisi",
  linkOnClick: () => setCurrentPage("revisionBriefView"),
  active: false,
  bold: false,
})
  }

  addResultUploadedStep(false)
  addProcessedStartedStep()
  addPaymentConfirmedStep()
  addBuyerWillPayStep()
  addCreatedStep(false)
  } else if (isRevisionRequested) {
  timelineSteps.push({
    date: revisionRequestedAt,
    title: "Pesanan direvisi",
    subtitles:
      role === "artist"
        ? ["Buyer mengajukan revisi, kerjakan dan kirim hasil revisi"]
        : ["Revisi karya sedang dibuat"],
    linkText: "Lihat brief revisi",
    linkOnClick: () => setCurrentPage("revisionBriefView"),
    active: true,
    icon: <FiRefreshCcw className="text-[22px]" />,
    actions:
      role === "artist"
        ? (
          <div className="flex justify-end mt-3 w-full">
            <button
              type="button"
              onClick={() => openUploadPopup("revision")}
              className="w-[130px] h-[46px] bg-black text-white rounded-[10px] text-[20px]"
            >
              Upload
            </button>
          </div>
        )
        : null,
  })

  addResultUploadedStep(false)
  addProcessedStartedStep()
  addPaymentConfirmedStep()
  addBuyerWillPayStep()
  addCreatedStep(false)
  } else if (isRevisionUploaded) {
  timelineSteps.push({
    date: revisionUploadedAt,
    title: "Pesanan direvisi",
    subtitles: ["Hasil revisi telah dikirim"],
    linkText: "Lihat hasil revisi",
    linkHref: selectedOrder?.revisionLink,
    active: true,
    icon: <FiRefreshCcw className="text-[22px]" />,
    extra:
  role === "artist" ? (
    <div className="flex justify-end mt-3 w-full">
      <button
        type="button"
        onClick={() =>
          openUploadPopup("revision", selectedOrder?.revisionLink, true)
        }
        className="w-[230px] h-[46px] bg-black text-white rounded-[10px] text-[18px]"
      >
        Ganti Link Hasil Revisi
      </button>
    </div>
  ) : null,
    actions:
      role === "buyer"
        ? (
          <div className="flex justify-end mt-3 w-full">
            <button
              type="button"
              onClick={() => setConfirmAction("complete")}
              className="w-[210px] h-[46px] bg-black text-white rounded-[10px] text-[18px]"
            >
              Selesaikan Pesanan
            </button>
          </div>
        )
        : null,
  })

  timelineSteps.push({
  type: "dot",
  date: revisionRequestedAt,
  title:
    role === "artist"
      ? "Buyer mengajukan revisi, kerjakan dan kirim hasil revisi"
      : "Revisi karya sedang dibuat",
  linkText: "Lihat brief revisi",
  linkOnClick: () => setCurrentPage("revisionBriefView"),
  active: false,
  bold: false,
})

  addResultUploadedStep(false)
  addProcessedStartedStep()
  addPaymentConfirmedStep()
  addBuyerWillPayStep()
  addCreatedStep(false)
} else if (isResultUploaded) {
    addResultUploadedStep(true)

    addProcessedStartedStep()
    addPaymentConfirmedStep()
    addBuyerWillPayStep()
    addCreatedStep(false)
  } else if (isProcessed) {
    timelineSteps.push({
    date: processedAt,
    title: "Pesanan diproses",
    subtitles:
     role === "artist"
      ? ["Pembayaran telah diverifikasi. Kerjakan dan kirim hasil pesanan."]
      : ["Pembayaran telah diverifikasi. Karya sedang dibuat."],
    active: true,
    icon: <FiEdit2 className="text-[22px]" />,
    actions:
    role === "artist" ? (
          <div className="flex justify-end mt-[30px]">
            <button
              onClick={() => openUploadPopup("result")}
              className="w-[130px] h-[46px] bg-black text-white rounded-[10px] text-[20px]"
            >
              Upload
            </button>
          </div>
        ) : null,
    })

    addPaymentConfirmedStep()
    addBuyerWillPayStep()
    addCreatedStep(false)
  } else if (isBuyerConfirmedPayment) {
  const paymentProofHref = getValidExternalLink(selectedOrder?.paymentProofLink)

  timelineSteps.push({
    date: paymentConfirmedAt,
    title: "Menunggu verifikasi pembayaran",
    subtitles: ["Bukti pembayaran sudah dikirim. Admin akan memeriksanya."],
    linkText:
      role === "buyer" && paymentProofHref
        ? "Lihat Bukti Pembayaran"
        : null,
    linkHref:
      role === "buyer" && paymentProofHref
        ? paymentProofHref
        : "",
    active: true,
    icon: <FiDollarSign />,
    extra:
      role === "buyer" ? (
        <div className="grid gap-2 mt-3">
          <ProofButton order={selectedOrder} />
          <button
            type="button"
            onClick={() =>
              openPaymentProofPopup(true)
            }
            className="w-[230px] h-[46px] bg-black text-white rounded-[10px] text-[18px]"
          >
            Ganti Bukti Pembayaran
          </button>
        </div>
      ) : null,
    actions: null,
  })

  addBuyerWillPayStep()
  addCreatedStep(false)
  } else if (isAccepted) {
    timelineSteps.push({
      date: acceptedAt,
      title: "Menunggu pembayaran",
      subtitles:
        role === "buyer"
          ? ["Lakukan pembayaran melalui kode QR berikut"]
          : ["Buyer akan meninjau penawaran dan melakukan pembayaran"],
      active: true,
      icon: <FiDollarSign className="text-[22px]" />,
      extra:
        role === "buyer" ? (
          <>
            <div className="pk-payment-box">
              <div style={{ width: "100%", textAlign: "center", fontSize: "clamp(22px, 5vw, 28px)", fontWeight: 800, lineHeight: 1.25, marginBottom: 12, color: "var(--text-dark)" }}>
                {paymentTotal > 0 ? formatRupiah(paymentTotal) : "Nominal belum tersedia"}
              </div>
              <DummyQR />
            </div>
            <p className="pk-payment-note">
              {import.meta.env.VITE_API_URL
                ? "Setelah membayar, unggah foto atau PDF bukti pembayaran."
                : "Setelah membayar, konfirmasi dengan mengunggah bukti pembayaran."}
            </p>
          </>
        ) : null,
      actions:
        role === "buyer" ? (
          <div className="flex justify-end gap-4 mt-4 w-full max-w-[580px] ml-auto">
            <button
  onClick={() => openPaymentProofPopup()}
  className="w-[150px] h-[46px] bg-black text-white rounded-[10px] text-[20px]"
>
  Konfirmasi
</button>

            <button
              onClick={() => setConfirmAction("cancel")}
              className="w-[130px] h-[46px] bg-black text-white rounded-[10px] text-[20px]"
            >
              Batalkan
            </button>
          </div>
        ) : null,
    })

    addCreatedStep(false)
  } else {
    timelineSteps.push({
      date: createdAt,
      title: role === "artist" ? "Pesanan masuk" : "Pesanan diajukan",
      subtitles:
      role === "artist"
        ? ["Tolak/Terima pesanan ini", ...(selectedOrder.requestedDeadline ? [`Ekspektasi deadline: ${formatDeadline(selectedOrder.requestedDeadline)}`] : [])]
        : ["Menunggu persetujuan artist", ...(selectedOrder.requestedDeadline ? [`Ekspektasi deadline: ${formatDeadline(selectedOrder.requestedDeadline)}`] : [])],
      active: true,
      icon: <LuClipboardList className="text-[20px]" />,
      actions:
        role === "buyer" && canCancel ? (
          <div className="flex justify-end mt-[30px]">
            <button
              onClick={() => setConfirmAction("cancel")}
              className="w-[130px] h-[46px] bg-black text-white rounded-[10px] text-[20px]"
            >
              Batalkan
            </button>
          </div>
        ) : role === "artist" && status === ORDER_STATUS.WAITING ? (
          <div className="flex justify-end gap-5 mt-[30px]">
            <button
              onClick={() => {setRejectReason("");setConfirmAction("reject")}}
              className="w-[110px] h-[46px] bg-black text-white rounded-[10px] text-[20px]"
            >
              Tolak
            </button>

            <button
              onClick={() => {setOfferedDeadline(validDeadline(selectedOrder.requestedDeadline) ? selectedOrder.requestedDeadline : "");setArtistNote("");setOfferError("");setShowPricePopup(true)}}
              className="w-[130px] h-[46px] bg-black text-white rounded-[10px] text-[20px]"
            >
              Terima
            </button>
          </div>
        ) : null,
    })
  }

  const confirmation = {
    cancel: {
      title: "Batalkan pesanan?",
      message: "Apakah kamu yakin ingin membatalkan pesanan ini? Pesanan yang sudah dibatalkan tidak dapat dilanjutkan.",
      confirmLabel: "Ya, batalkan", destructive: true,
      onConfirm: async () => { await cancelOrder(id); setCurrentPage("profile") },
    },
    reject: {
      title: "Tolak pesanan?",
      message: "Apakah kamu yakin ingin menolak pesanan ini? Buyer tidak dapat melanjutkan pesanan yang ditolak.",
      confirmLabel: "Ya, tolak", destructive: true,
      onConfirm: () => rejectOrderByArtist(id, rejectReason),
      confirmDisabled: rejectionNotes && !rejectReason.trim(),
      children: rejectionNotes && <label>Alasan penolakan (wajib)<textarea className="pk-textarea pk-terms-textarea" rows={3} maxLength={500} value={rejectReason} onChange={e=>setRejectReason(e.target.value)} placeholder="Jelaskan alasanmu kepada buyer…" /></label>,
    },
    complete: {
      title: "Selesaikan pesanan?",
      message: "Pastikan hasil karya sudah sesuai. Setelah pesanan selesai, kamu tidak dapat mengajukan revisi lagi dan bisa memberikan ulasan.",
      confirmLabel: "Ya, selesaikan",
      onConfirm: () => completeOrderByBuyer(id),
    },
  }[confirmAction]

  return (
    <>
      {confirmation && <OrderConfirmation {...confirmation} onCancel={() => setConfirmAction(null)} />}
      {showPricePopup && (
        <OrderDialog title={offerTerms ? "Ajukan penawaran" : "Tentukan harga pesanan"} onCancel={() => {if (!offerBusy) setShowPricePopup(false)}}>
          {offerTerms && <p className="pk-terms-hint">Ekspektasi buyer: <strong>{formatDeadline(selectedOrder.requestedDeadline)}</strong></p>}
          <label>Harga final (Rp)
            <input className="pk-input" autoFocus inputMode="numeric"
              disabled={offerBusy} value={finalPriceInput} onChange={handlePriceChange} />
          </label>
          <p>Setelah biaya layanan 10%, kamu menerima <strong>{formatRupiah(receivedAmount)}</strong>.</p>
          {offerTerms && <>
            <label>Deadline yang disanggupi<input className="pk-input pk-date-input" type="date" min={todayDate()} required value={offeredDeadline} disabled={offerBusy} onChange={e=>setOfferedDeadline(e.target.value)} /></label>
            <label>Catatan untuk buyer (opsional)<textarea className="pk-textarea pk-terms-textarea" rows={3} maxLength={500} disabled={offerBusy} value={artistNote} onChange={e=>setArtistNote(e.target.value)} placeholder="Misalnya perubahan deadline atau detail brief…" /></label>
          </>}
          {offerError && <p role="alert">{offerError}</p>}
          <footer>
            <button className="pk-btn pk-btn-ghost" disabled={offerBusy} onClick={() => setShowPricePopup(false)}>Batal</button>
            <button className="pk-btn pk-btn-primary" disabled={offerBusy || !Number.isSafeInteger(priceNumber) || !priceNumber || (offerTerms && !validDeadline(offeredDeadline))} onClick={handleAcceptOrder}>{offerBusy ? "Mengirim…" : "Ajukan"}</button>
          </footer>
        </OrderDialog>
      )}

      {showUploadPopup && (
        <>
          <div
            className="fixed inset-0 bg-black/30 z-[80]"
            onClick={() => {
              setShowUploadPopup(false)
              setUploadMode("result")
              setGdriveLink("")
              setUploadLinkError("")
              setIsEditingUploadLink(false)
            }}
          />

          <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[430px] bg-white rounded-[24px] shadow-lg z-[90] px-8 py-8">
            <p className="text-[24px] text-center">
              {isEditingUploadLink
               ? uploadMode === "revision"
                 ? "Ganti link G-drive hasil revisi"
                 : "Ganti link G-drive hasil pesanan"
               : uploadMode === "revision"
                 ? "Link G-drive hasil revisi"
                 : "Link G-drive"}
            </p>

            <input
              value={gdriveLink}
              onChange={(e) => {
  setGdriveLink(e.target.value)
  setUploadLinkError("")
}}
              placeholder={
                uploadMode === "revision"
                  ? "Masukkan link G-drive hasil revisi"
                  : "Masukkan link G-drive hasil pesanan"
              }
              className="w-full h-[46px] border-[3px] border-black rounded-[18px] px-4 text-[18px] outline-none mt-6"
            />

            <p className="text-[16px] text-[#8A8A8A] mt-2">
  Pastikan link benar dan akses file sudah dibuka.
</p>

            {uploadLinkError && (
  <p className="text-[#FD0707] text-[16px] mt-3">
    {uploadLinkError}
  </p>
)}

            <div className="flex justify-end mt-7">
              <button
                onClick={handleUploadResult}
                className="w-[130px] h-[46px] bg-black text-white rounded-[10px] text-[20px]"
              >
                {isEditingUploadLink ? "Simpan" : "Upload"}
              </button>
            </div>
          </div>
        </>
      )}

      {showPaymentProofPopup && (
        <OrderDialog
          title={isEditingPaymentProof ? "Ganti bukti pembayaran" : "Unggah bukti pembayaran"}
          onCancel={() => { if (!savingProof) setShowPaymentProofPopup(false) }}
        >
          <label>File bukti · JPG, PNG, atau PDF, maks. 5 MB
            <input type="file" accept="image/jpeg,image/png,application/pdf"
              disabled={savingProof}
              onChange={event => {
                setProofFile(event.target.files[0])
                setPaymentProofError("")
              }} />
          </label>
          <p>Bukti bisa diganti sampai admin mengonfirmasi pembayaran.</p>
          {paymentProofError && <p role="alert">{paymentProofError}</p>}
          <footer>
            <button className="pk-btn pk-btn-ghost" disabled={savingProof}
              onClick={() => setShowPaymentProofPopup(false)}>Batal</button>
            <button className="pk-btn pk-btn-primary" disabled={!proofFile || savingProof}
              onClick={handleSubmitPaymentProof}>
              {savingProof ? "Mengirim…" : "Simpan bukti"}
            </button>
          </footer>
        </OrderDialog>
      )}

      <div className="pk-order-detail-shell">
        <div className="pk-order-detail-card">
          <div className="pk-order-detail-topbar">
            <div className="pk-order-top-left">
              <button
                onClick={() => setCurrentPage("profile")}
                className="pk-back-btn"
                aria-label="Kembali ke profil"
              >
                <IoArrowBack />
              </button>

              <div>
                <p className="pk-order-label">Detail Pesanan</p>
                <p className="pk-order-number">
                  #{id ? String(id).slice(-6).toUpperCase() : "------"}
                </p>
              </div>
            </div>

            <p className={`pk-order-status-pill is-${headerStatusType}`}>
              {headerStatus}
            </p>
          </div>

          {selectedOrder.totalPrice && (
            <section className="brief-section agreed-total">
              <h3>{isAccepted && selectedOrder.offeredDeadline ? "Penawaran artist" : "Harga pesanan yang disepakati"}</h3>
              <PriceDetails total={selectedOrder.totalPrice} />
              {selectedOrder.offeredDeadline && <div className="pk-terms-offer">
                <p>Ekspektasi buyer: <strong>{formatDeadline(selectedOrder.requestedDeadline)}</strong></p>
                <p>Deadline yang ditawarkan: <strong>{formatDeadline(selectedOrder.offeredDeadline)}</strong></p>
                {selectedOrder.artistNote && <p>Catatan artist: <span>{selectedOrder.artistNote}</span></p>}
                {role === "buyer" && isAccepted && <p className="pk-terms-hint">Dengan melakukan pembayaran, kamu menyetujui harga dan deadline yang ditawarkan. Jika tidak setuju, batalkan pesanan.</p>}
              </div>}
            </section>
          )}

          <div className="pk-order-timeline-wrap">
            <div className="pk-order-section-heading">
              <p>Status Pesanan</p>
              <span>Ikuti perkembangan pesanan dari pengajuan sampai selesai.</span>
            </div>

            <div className="pk-timeline-list">
              {timelineSteps.length > 1 && (
                <div className="pk-timeline-line" />
              )}

              <div className="pk-timeline-items">
                {timelineSteps.map((step, index) => (
                  <TimelineStep
                    key={`${step.title}-${index}`}
                    step={step}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="pk-order-summary-card">
            <div className="pk-order-section-heading">
              <p>Ringkasan Brief</p>

            </div>

            <div className="pk-order-product-row">
              {productCoverImageUrl && (
                <div className="pk-order-product-image">
                  <img src={productCoverImageUrl} alt={product} />
                </div>
              )}

              <div className="pk-order-product-info">
                <p className="pk-order-person-name">
                  {displayName}
                </p>

                <p className="pk-order-product-name">
                  {product} <span>x{quantity}</span>
                </p>

                {price && price !== "-" && (
                  <p className="pk-order-price">Estimasi harga produk: {price}</p>
                )}
              </div>
            </div>

            <section className="brief-section">
              <h3>Deskripsi brief</h3>
              {selectedOrder.requestedDeadline && <p className="pk-terms-hint">Ekspektasi deadline: {formatDeadline(selectedOrder.requestedDeadline)}</p>}
              <p>{description}</p>
            </section>

            <section className="brief-section">
              <h3>Lampiran brief</h3>
              {selectedOrder.briefFiles?.length ? (
                <OrderFiles order={selectedOrder} />
              ) : (
                <p>Tanpa lampiran</p>
              )}
            </section>
          </div>
        </div>
      </div>

    </>
  )
}

export default OrderDetailPage
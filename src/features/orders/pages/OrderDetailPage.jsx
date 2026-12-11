import { SUPPORT_LINKS } from "../../../shared/constants/support"
import { OrderDialog, PriceDetails, ProofButton } from "../components/PaymentTools"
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
function OrderDetailPage({
  role = "buyer",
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
  const [showPricePopup, setShowPricePopup] = useState(false)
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

  const formatDateTime = (dateStr) => {
  if (!dateStr || dateStr === '-') return '-'
  const date = new Date(dateStr)
  if (isNaN(date)) return '-'
  const tanggal = date.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' })
  const jam = date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
  return `${tanggal} ${jam}`
}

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
  const cancelledAt = formatDateTime(selectedOrder?.cancelledAt)
  const acceptedAt = formatDateTime(selectedOrder?.acceptedAt)
  const paymentConfirmedAt = formatDateTime(selectedOrder?.paymentConfirmedAt)
  const processedAt = formatDateTime(selectedOrder?.processedAt)
  const resultUploadedAt = formatDateTime(selectedOrder?.resultUploadedAt)
  const revisionRequestedAt = formatDateTime(selectedOrder?.revisionRequestedAt)
  const revisionUploadedAt = formatDateTime(selectedOrder?.revisionUploadedAt)  
  const completedAt = formatDateTime(selectedOrder?.completedAt || selectedOrder?.approvedAt)
  

 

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

  const handleAcceptOrder = () => {
  if (priceNumber <= 0) return
    acceptOrderByArtist(id, priceNumber)
    setShowPricePopup(false)
    setFinalPriceInput("0")
    setCurrentPage("profile")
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
    ? "Dibatalkan"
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
       role === "artist"
        ? ["Tolak/Terima pesanan ini"]
        : ["Menunggu persetujuan artist"],
      active,
      icon: <LuClipboardList className="text-[20px]" />,
    })
  }

  const addBuyerWillPayStep = () => {
    timelineSteps.push({
      type: "dot",
      date: acceptedAt,
      title:
      role === "artist"
        ? "Buyer akan melakukan pembayaran"
        : "Lakukan pembayaran melalui kode QR berikut",
      active: false,
      bold: false,
    })
  }



  const addPaymentConfirmedStep = () => {
  const paymentProofHref = getValidExternalLink(selectedOrder?.paymentProofLink)

  timelineSteps.push({
    date: paymentConfirmedAt,
    title: "Menunggu pembayaran",
    subtitles:
      role === "artist"
        ? ["Buyer telah melakukan pembayaran"]
        : ["Menunggu verifikasi pembayaran oleh admin"],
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
      title:
      role === "artist"
        ? "Kerjakan dan kirim hasil pesanan"
        : "Karya sedang dibuat",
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
              onClick={() => completeOrderByBuyer(id)}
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
      title: "Pesanan dibatalkan",
      subtitles: [cancelSubtitle],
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
    ) : null,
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
              onClick={() => completeOrderByBuyer(id)}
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
      ? ["Kerjakan dan kirim hasil pesanan"]
      : ["Karya sedang dibuat"],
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

  if (role === "buyer") {
    addBuyerWillPayStep() 
  }
  addCreatedStep(false)
  } else if (isAccepted) {
    timelineSteps.push({
      date: acceptedAt,
      title: "Menunggu pembayaran",
      subtitles:
        role === "buyer"
          ? ["Lakukan pembayaran melalui kode QR berikut"]
          : ["Buyer akan melakukan pembayaran"],
      active: true,
      icon: <FiDollarSign className="text-[22px]" />,
      extra:
        role === "buyer" ? (
          <>
            <div className="pk-payment-box">


              <DummyQR />
            </div>

            <p className="pk-payment-note">
              Setelah membayar, unggah foto atau PDF bukti pembayaran.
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
              onClick={() => {
                cancelOrder(id)
                setCurrentPage("profile")
              }}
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
        ? ["Tolak/Terima pesanan ini"]
        : ["Menunggu persetujuan artist"],
      active: true,
      icon: <LuClipboardList className="text-[20px]" />,
      actions:
        role === "buyer" && canCancel ? (
          <div className="flex justify-end mt-[30px]">
            <button
              onClick={() => {
                cancelOrder(id)
                setCurrentPage("profile")
              }}
              className="w-[130px] h-[46px] bg-black text-white rounded-[10px] text-[20px]"
            >
              Batalkan
            </button>
          </div>
        ) : role === "artist" && status === ORDER_STATUS.WAITING ? (
          <div className="flex justify-end gap-5 mt-[30px]">
            <button
              onClick={() => rejectOrderByArtist(id)}
              className="w-[110px] h-[46px] bg-black text-white rounded-[10px] text-[20px]"
            >
              Tolak
            </button>

            <button
              onClick={() => setShowPricePopup(true)}
              className="w-[130px] h-[46px] bg-black text-white rounded-[10px] text-[20px]"
            >
              Terima
            </button>
          </div>
        ) : null,
    })
  }

  return (
    <>
      {showPricePopup && (
        <OrderDialog title="Tentukan harga pesanan" onCancel={() => setShowPricePopup(false)}>
          <label>Harga final (Rp)
            <input className="pk-input" autoFocus inputMode="numeric"
              value={finalPriceInput} onChange={handlePriceChange} />
          </label>
          <p>Setelah biaya layanan 10%, kamu menerima <strong>{formatRupiah(receivedAmount)}</strong>.</p>
          <footer>
            <button className="pk-btn pk-btn-ghost" onClick={() => setShowPricePopup(false)}>Batal</button>
            <button className="pk-btn pk-btn-primary" disabled={!priceNumber} onClick={handleAcceptOrder}>Ajukan</button>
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
              <h3>Harga pesanan yang disepakati</h3>
              <PriceDetails total={selectedOrder.totalPrice} />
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
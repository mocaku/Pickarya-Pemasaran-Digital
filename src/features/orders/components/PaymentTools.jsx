import { useEffect, useRef, useState } from "react"

const base = import.meta.env.VITE_API_URL
const rupiah = (n) => `Rp${n.toLocaleString("id-ID")}`

export function PriceDetails({ total }) {
  if (!/^\s*(?:Rp\s*)?[\d.]+\s*$/i.test(String(total))) return null

  const amount = Number(String(total).replace(/\D/g, ""))
  if (!amount) return null

  const fee = Math.round(amount * 0.1)

  return (
    <dl className="pk-fees">
      <div><dt>Untuk artist</dt><dd>{rupiah(amount - fee)}</dd></div>
      <div><dt>Biaya layanan (10%)</dt><dd>{rupiah(fee)}</dd></div>
      <div><dt>Total pembayaran</dt><dd>{rupiah(amount)}</dd></div>
    </dl>
  )
}

export function OrderDialog({ title, onCancel, children }) {
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    dialog.querySelector("[data-initial-focus]")?.focus()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      className="pk-order-dialog"
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault()
        onCancel()
      }}
    >
      <h2>{title}</h2>
      {children}
    </dialog>
  )
}

// Use a separate confirmation for actions that change an order permanently.
export function OrderConfirmation({ title, message, confirmLabel, destructive = false, onConfirm, onCancel, confirmDisabled = false, children }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const pending = useRef(false)

  const close = () => { if (!pending.current) onCancel() }
  async function confirm() {
    if (pending.current || confirmDisabled) return
    pending.current = true
    setBusy(true)
    setError("")
    try {
      await onConfirm()
      onCancel()
    } catch (err) {
      setError(err?.message || "Tindakan gagal. Silakan coba lagi.")
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  return (
    <OrderDialog title={title} onCancel={close}>
      <div className="pk-order-confirmation">
        <p className="pk-order-confirmation-message">{message}</p>
        {children && <fieldset disabled={busy} className="pk-terms-confirm-fields">{children}</fieldset>}
        {error && <p role="alert" className="pk-order-confirmation-error">{error}</p>}
        <footer>
          <button type="button" className="pk-btn pk-btn-ghost" data-initial-focus disabled={busy} onClick={close}>Kembali</button>
          <button type="button" className={`pk-btn ${destructive ? "pk-order-confirm-danger" : "pk-btn-primary"}`} disabled={busy || confirmDisabled} onClick={confirm}>
            {busy ? "Memproses…" : confirmLabel}
          </button>
        </footer>
      </div>
    </OrderDialog>
  )
}

export function ProofButton({ order, admin = false }) {
  const [error, setError] = useState("")
  const proof = order.paymentProof
  if (!proof?.name) return null

  async function download() {
    setError("")
    try {
      let blob = proof.file

      if (!(blob instanceof Blob)) {
        const session = JSON.parse(localStorage.getItem("pickarya_session"))
        const headers = admin
          ? { "x-admin-token": sessionStorage.getItem("adminToken") }
          : { Authorization: `Bearer ${session?.token}` }

        const path = admin ? "/admin/orders/" : "/orders/"
        const id = order._id || order.id
        const response = await fetch(`${base}${path}${id}/proof-file`, { headers })

        if (!response.ok) {
          throw new Error("Bukti gagal dibuka. Muat ulang pesanan.")
        }
        blob = await response.blob()
      }

      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = proof.name
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 60000)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div>
      <button type="button" className="pk-order-link" onClick={download}>Unduh bukti pembayaran</button>
    <small className="proof-filename">{proof.name}</small>
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
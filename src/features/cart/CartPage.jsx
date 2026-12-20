import { useEffect, useRef, useState } from "react"
import { FiArrowLeft, FiTrash2 } from "react-icons/fi"
import { deleteItem, listCart, submitItem } from "./cartApi"
import "./cart.css"
import { formatDeadline, acceptingOrders, deadlineTerms, validDeadline } from "../../shared/utils/orderTerms"
import Pika from "../../shared/components/Pika"

export default function CartPage({ onEdit, onBrowse, onOrdersCreated }) {
  const [items, setItems] = useState(null)
  const [selected, setSelected] = useState([])
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  const [reload, setReload] = useState(0)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleteError, setDeleteError] = useState("")
  const dialogRef = useRef(null)
  const receiptRef = useRef(null)
  const titleRef = useRef(null)
  const cartRef = useRef(null)
  const checkoutRef = useRef(null)
  const hasItems = Boolean(items?.length)

  // Reserve the actual height of the fixed checkout bar, including safe area.
  useEffect(() => {
    const cart = cartRef.current
    const checkout = checkoutRef.current
    if (!hasItems || !cart || !checkout) return

    function measure() {
      cart.style.setProperty("--pk-checkout-height", `${checkout.offsetHeight}px`)
    }

    measure()
    const observer = typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(measure)
      : null
    observer?.observe(checkout)
    window.addEventListener("resize", measure)
    return () => {
      observer?.disconnect()
      window.removeEventListener("resize", measure)
      cart.style.removeProperty("--pk-checkout-height")
    }
  }, [hasItems])

  useEffect(() => {
    let active = true

    listCart()
      .then((data) => {
        if (active) setItems(data)
      })
      .catch((error) => {
        if (active) setMessage(error.message || "Keranjang gagal dimuat.")
      })

    return () => {
      active = false
    }
  }, [reload])

  useEffect(() => {
    const dialog = dialogRef.current
    if (deleteTarget && dialog && !dialog.open) dialog.showModal()
  }, [deleteTarget])

  function removeFromList(id) {
    setItems((list) => list.filter((item) => item.id !== id))
    setSelected((ids) => ids.filter((value) => value !== id))
  }

  function toggleItem(id, checked) {
    setSelected((ids) =>
      checked ? [...ids, id] : ids.filter((value) => value !== id)
    )
  }

  function closeDeleteDialog() {
    dialogRef.current?.close()
    setDeleteTarget(null)
    setDeleteError("")
  }

  async function confirmDelete() {
    if (!deleteTarget || busy) return

    setBusy(true)
    setDeleteError("")

    try {
      await deleteItem(deleteTarget)
      removeFromList(deleteTarget.id)
      closeDeleteDialog()
      setMessage("Brief dihapus dari keranjang.")
      titleRef.current?.focus()
    } catch (error) {
      setDeleteError(error.message || "Brief gagal dihapus. Coba lagi.")
    } finally {
      setBusy(false)
    }
  }

  async function act(task) {
    if (busy) return
    setBusy(true)
    setMessage("")

    try {
      await task()
    } catch (error) {
      setMessage(error.message || "Terjadi kesalahan. Coba lagi.")
    } finally {
      setBusy(false)
    }
  }

  async function submitSelected() {
    const orders = []
    const errors = []

    for (const item of items.filter((entry) => selected.includes(entry.id))) {
      try {
        orders.push(await submitItem(item))
        removeFromList(item.id)
      } catch (error) {
        errors.push(`${item.product}: ${error.message}`)
      }
    }

    if (orders.length) onOrdersCreated(orders)

    const result = orders.length
      ? [`${orders.length} pesanan berhasil diajukan.`, ...errors]
      : errors
    setMessage(result.join(" "))
    receiptRef.current.showModal()
  }

  return (
    <main ref={cartRef} className="pk-page pk-cart" data-has-items={hasItems}>
      <dialog
        ref={receiptRef}
        className="cart-delete-dialog cart-receipt"
        aria-labelledby="cart-receipt-title"
        aria-describedby="cart-receipt-message"
      >
        <h2 id="cart-receipt-title">Hasil pengajuan pesanan</h2>
        <p id="cart-receipt-message">{message}</p>

        <button
          type="button"
          className="pk-btn pk-btn-primary"
          autoFocus
          onClick={() => receiptRef.current.close()}
        >
          Mengerti
        </button>
      </dialog>
      <div className="pk-page-heading pk-cart-heading">
        <div className="pk-heading-main">
          <button
            type="button"
            className="pk-icon-btn"
            onClick={onBrowse}
            aria-label="Kembali ke beranda"
            title="Kembali ke beranda"
          >
            <FiArrowLeft size={20} aria-hidden="true" />
          </button>
          <h1 ref={titleRef} tabIndex={-1} className="pk-page-title">
            Keranjang
          </h1>
        </div>
        {items !== null && <span className="pk-cart-count">{items.length} brief</span>}
      </div>

      {message && (
        <p role="status" className="pk-cart-message">{message}</p>
      )}

      {items === null && (
        message ? (
          <button
            type="button"
            className="pk-btn pk-btn-outline"
            onClick={() => {
              setMessage("")
              setReload((count) => count + 1)
            }}
          >
            Coba lagi
          </button>
        ) : (
          <p>Memuat keranjang…</p>
        )
      )}

      {items?.length === 0 && (
        <div className="pk-card pk-cart-empty">
          <Pika mood="sad" className="pk-pika-empty" />
          <h2>Keranjangmu masih kosong</h2>
          <p className="pk-page-subtitle">
            Buka portofolio artist, pilih produk, lalu isi brief. Tekan{" "}
            <strong>Tambah ke keranjang</strong> untuk menyimpannya di sini.
          </p>
          <button
            type="button"
            className="pk-btn pk-btn-primary"
            onClick={onBrowse}
          >
            Cari artist
          </button>
        </div>
      )}

      {items?.map((item) => (
        <article className="pk-card pk-cart-item" key={item.id} data-selected={selected.includes(item.id)}>
          <label>
            <input
              type="checkbox"
              disabled={busy || acceptingOrders(item) === false || (deadlineTerms && !validDeadline(item.requestedDeadline))}
              checked={selected.includes(item.id)}
              onChange={(event) => toggleItem(item.id, event.target.checked)}
            />
            <span className="pk-cart-item-title"><strong>{item.product}</strong><span>{item.artistName}</span></span>
          </label>

          <p className="pk-cart-item-meta">{item.quantity} unit · {item.price}</p>
          {item.requestedDeadline && <p className="pk-cart-item-meta">Ekspektasi deadline: {formatDeadline(item.requestedDeadline)}</p>}
          {deadlineTerms && !validDeadline(item.requestedDeadline) && <p className="pk-terms-unavailable">Lengkapi atau perbarui deadline melalui Edit Brief.</p>}
          {acceptingOrders(item) === false && <p className="pk-terms-unavailable">Artist sedang tidak menerima pesanan baru.</p>}
          <p className="pk-cart-description">{item.description}</p>

          {item.files?.length > 0 && (
            <small>{item.files.length} lampiran</small>
          )}

          {item.state === "sending" ? (
            <p>Pilih dan ajukan lagi untuk melanjutkan pengiriman.</p>
          ) : (
            <div className="pk-cart-actions">
              <button
                type="button"
                className="cart-edit"
                disabled={busy}
                onClick={() => act(() => onEdit(item))}
              >
                Edit Brief
              </button>

              <button
                type="button"
                className="cart-trash"
                disabled={busy}
                title="Hapus brief"
                aria-label={`Hapus brief ${item.product} dari ${item.artistName}`}
                onClick={() => setDeleteTarget(item)}
              >
                <FiTrash2 size={18} aria-hidden="true" />
              </button>
            </div>
          )}
        </article>
      ))}

      {hasItems && (
        <section ref={checkoutRef} className="pk-cart-checkout" aria-label="Pengajuan brief">
          <div className="pk-cart-checkout-inner">
            <p className="pk-cart-checkout-count" aria-live="polite" aria-atomic="true">
              <strong>{selected.length}</strong> brief dipilih
            </p>
            <button
              type="button"
              className="pk-btn pk-btn-primary"
              disabled={busy || selected.length === 0}
              onClick={() => act(submitSelected)}
            >
              {busy ? "Memproses…" : "Ajukan brief"}
            </button>
          </div>
        </section>
      )}

      <dialog
        ref={dialogRef}
        className="cart-delete-dialog"
        aria-labelledby="cart-delete-title"
        aria-describedby="cart-delete-detail"
        onCancel={(event) => {
          event.preventDefault()
          if (!busy) closeDeleteDialog()
        }}
      >
        <h2 id="cart-delete-title">Hapus brief ini?</h2>
        <p id="cart-delete-detail">
          Brief <strong>{deleteTarget?.product}</strong> dari{" "}
          <strong>{deleteTarget?.artistName}</strong> akan dihapus dari
          keranjangmu.
        </p>

        {deleteError && <p role="alert">{deleteError}</p>}

        <div className="cart-dialog-actions">
          <button
            type="button"
            className="cart-dialog-cancel"
            autoFocus
            disabled={busy}
            onClick={closeDeleteDialog}
          >
            Batal
          </button>
          <button
            type="button"
            className="cart-dialog-confirm"
            disabled={busy}
            onClick={confirmDelete}
          >
            {busy ? "Menghapus…" : "Hapus brief"}
          </button>
        </div>
      </dialog>
    </main>
  )
}
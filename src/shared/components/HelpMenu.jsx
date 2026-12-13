import { useEffect, useRef, useState } from "react"
import { FiHelpCircle, FiHeadphones, FiYoutube, FiExternalLink } from "react-icons/fi"
import { SUPPORT_LINKS, customerServiceLink } from "../constants/support"
import "./helpMenu.css"
import Pika from "./Pika"

export default function HelpMenu({ currentPage, isLoggedIn, role, currentUser }) {
  const [open, setOpen] = useState(false)
  const root = useRef(null)
  const trigger = useRef(null)

  useEffect(() => {
    if (!open) return
    const outside = event => {
      if (!root.current?.contains(event.target)) setOpen(false)
    }
    const escape = event => {
      if (event.key === "Escape") {
        setOpen(false)
        trigger.current?.focus()
      }
    }
    document.addEventListener("pointerdown", outside)
    document.addEventListener("focusin", outside)
    document.addEventListener("keydown", escape)
    return () => {
      document.removeEventListener("pointerdown", outside)
      document.removeEventListener("focusin", outside)
      document.removeEventListener("keydown", escape)
    }
  }, [open])

  const tutorials = [
    { role: "buyer", title: "Tutorial Buyer", url: SUPPORT_LINKS.buyerTutorial },
    { role: "artist", title: "Tutorial Artist", url: SUPPORT_LINKS.artistTutorial },
  ].filter(item => !isLoggedIn || item.role === role)

  return (
    <div ref={root} className="pk-help" data-page={currentPage}>
      <button ref={trigger} type="button" className="pk-icon-btn pk-help-trigger"
        aria-label="Pusat bantuan" aria-expanded={open} aria-controls="pk-help-panel"
        title="Pusat bantuan" onClick={() => setOpen(value => !value)}>
        <FiHelpCircle size={20} aria-hidden="true" />
      </button>
      {open && (
        <div id="pk-help-panel" className="pk-help-panel" aria-label="Pusat bantuan">
          <div className="pk-pika-help-heading"><div><h2>Pusat Bantuan</h2><p>Butuh bantuan? Pika siap!</p></div><Pika mood="confused" /></div>
          <a className="pk-help-item" href={customerServiceLink(isLoggedIn ? currentUser : null)}
            target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}>
            <FiHeadphones aria-hidden="true" />
            <span><strong>Customer Service</strong><small>Hubungi kami via WhatsApp</small></span>
            <FiExternalLink aria-hidden="true" />
          </a>
          {tutorials.map(item => item.url ? (
            <a key={item.role} className="pk-help-item" href={item.url} target="_blank"
              rel="noopener noreferrer" onClick={() => setOpen(false)}>
              <FiYoutube aria-hidden="true" />
              <span><strong>{item.title}</strong><small>Tonton panduan penggunaan</small></span>
              <FiExternalLink aria-hidden="true" />
            </a>
          ) : (
            <div key={item.role} className="pk-help-item pk-help-unavailable" aria-disabled="true">
              <FiYoutube aria-hidden="true" />
              <span><strong>{item.title}</strong><small>Link video belum tersedia</small></span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

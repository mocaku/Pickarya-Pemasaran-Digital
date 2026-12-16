import { whatsappNationalPart } from "../utils/accountValidation"
import "./accountFieldHint.css"

export default function WhatsAppInput({ id, value, onChange, error, hintId, disabled = false }) {
  return (
    <div className={`pk-input pk-phone-control${error ? " pk-phone-invalid" : ""}`}>
      <span className="pk-phone-prefix" aria-hidden="true">+62</span>
      <input id={id} type="tel" inputMode="numeric" autoComplete="tel-national"
        aria-label="Nomor WhatsApp setelah +62" aria-invalid={Boolean(error)}
        aria-describedby={[error ? `${id}-error` : "", hintId].filter(Boolean).join(" ")}
        value={value} disabled={disabled} placeholder="81234567890"
        onChange={e => onChange(whatsappNationalPart(e.target.value))} />
    </div>
  )
}

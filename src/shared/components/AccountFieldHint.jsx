import { FiInfo } from "react-icons/fi"
import "./accountFieldHint.css"

export default function AccountFieldHint({ id, children }) {
  return <p id={id} className="pk-field-hint"><FiInfo size={15} aria-hidden="true" /><span>{children}</span></p>
}

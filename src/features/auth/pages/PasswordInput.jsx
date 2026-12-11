import { useState } from "react"
import { FiEye, FiEyeOff } from "react-icons/fi"

export default function PasswordInput(props) {
  const [visible, setVisible] = useState(false)

  return (
    <div style={{ position: "relative" }}>
      <input
        {...props}
        type={visible ? "text" : "password"}
        style={{ ...props.style, paddingRight: 48 }}
      />

      <button
        type="button"
        aria-label={visible ? "Sembunyikan password" : "Tampilkan password"}
        aria-pressed={visible}
        onClick={() => setVisible((value) => !value)}
        style={{
          position: "absolute",
          right: 4,
          top: "50%",
          transform: "translateY(-50%)",
          width: 40,
          height: 40,
          display: "grid",
          placeItems: "center",
          cursor: "pointer",
        }}
      >
        {visible ? <FiEyeOff size={18} /> : <FiEye size={18} />}
      </button>
    </div>
  )
}
import { useState } from "react"
import WhatsAppInput from "../../../shared/components/WhatsAppInput"
import AccountFieldHint from "../../../shared/components/AccountFieldHint"
import { normalizeWhatsApp, whatsappNationalPart, WHATSAPP_HINT } from "../../../shared/utils/accountValidation"

function SignupPhonePage({ setCurrentPage, signupData, setSignupData }) {
  const [phone, setPhone] = useState(whatsappNationalPart(signupData.phone))
  const [error, setError] = useState("")

  const handleSubmit = (event) => {
    event.preventDefault()

    const normalized = normalizeWhatsApp("+62" + phone)
    if (!normalized) {
      setError(phone.trim() ? "Masukkan nomor WhatsApp Indonesia yang valid." : "Nomor WhatsApp wajib diisi.")
      return
    }

    setSignupData((prev) => ({
      ...prev,
      phone: normalized,
    }))

    if (signupData.role === "artist") {
      setCurrentPage("signupArtistBank")
      return
    }

    setCurrentPage("signupBuyerUsername")
  }

  return (
  <div
    style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "var(--bg-top)",
      paddingTop: 72,
    }}
  >
    <div
      className="pk-card"
      style={{
        width: "100%",
        maxWidth: 440,
        padding: "48px 40px",
        borderRadius: "var(--radius-xl)",
      }}
    >
      <div style={{ textAlign: "center", marginBottom: 36 }}>
        <p
          style={{
            fontSize: 28,
            fontWeight: 800,
            color: "var(--blue-primary)",
            letterSpacing: "0.06em",
            marginBottom: 6,
          }}
        >
          PICKARYA
        </p>

        <h1
          style={{
            fontSize: 22,
            fontWeight: 700,
            color: "var(--text-dark)",
            margin: 0,
          }}
        >
          SIGN UP
        </h1>
      </div>

      <form
        onSubmit={handleSubmit}
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 16,
        }}
      >
        <div>
          <label htmlFor="signup-phone" className="pk-label">
            NOMOR WHATSAPP
          </label>

          <WhatsAppInput id="signup-phone" value={phone} error={error} hintId="signup-phone-hint"
            onChange={value => { setPhone(value); setError("") }} />
          {error && <p id="signup-phone-error" role="alert" className="pk-field-error">{error}</p>}
          <AccountFieldHint id="signup-phone-hint">{WHATSAPP_HINT}</AccountFieldHint>
        </div>

        <div
          style={{
            display: "flex",
            gap: 12,
            marginTop: 8,
          }}
        >
          <button
            type="button"
            onClick={() => setCurrentPage("signupRole")}
            className="pk-btn"
            style={{
              flex: 1,
              height: 52,
              border: "1.5px solid var(--blue-primary)",
              background: "white",
              color: "var(--blue-primary)",
              fontWeight: 700,
            }}
          >
            ← BACK
          </button>

          <button
            type="submit"
            className="pk-btn pk-btn-primary"
            style={{
              flex: 1,
              height: 52,
            }}
          >
            NEXT
          </button>
        </div>
      </form>
    </div>
  </div>
)
}

export default SignupPhonePage
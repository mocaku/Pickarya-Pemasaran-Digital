import { useRef, useState } from "react"
import { FiArrowLeft, FiEdit2, FiMoreVertical, FiLock } from "react-icons/fi"
import { normalizeWhatsApp, whatsappNationalPart, normalizeUsername, usernameError, WHATSAPP_HINT, USERNAME_HINT } from "../../../shared/utils/accountValidation"
import WhatsAppInput from "../../../shared/components/WhatsAppInput"
import AccountFieldHint from "../../../shared/components/AccountFieldHint"
import { saveProfileDetails, canEditUsername } from "../../auth/services/authService"
import ProfileAvatar from "../../../shared/components/ProfileAvatar"

const LEVEL_LABELS = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  professional: "Professional",
}

const LEVEL_CLASS = {
  beginner: "pk-badge pk-badge-beginner",
  intermediate: "pk-badge pk-badge-intermediate",
  professional: "pk-badge pk-badge-professional",
}

function ProfileAccount({
  onBackHome,
  role = "buyer",
  currentUser = null,
  onProfileSaved,
  profilePhotoUrl = "",
  setProfilePhotoUrl = () => {},
  setProfilePhotoPosition = () => {},
  showToast = () => {},
  setShowDeletePopup = () => {},
  setShowLogoutPopup = () => {},
}) {
  const [showMenu, setShowMenu] = useState(false)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [errors, setErrors] = useState({})
  const [phoneDraft, setPhoneDraft] = useState("")
  const clearError = field => setErrors(prev => ({ ...prev, [field]: "", form: "" }))
  const fileInputRef = useRef(null)

  const username = currentUser?.username || currentUser?.name || "-"
  const email = currentUser?.email || "-"
  const phone = currentUser?.phone || "-"
  const accountNumber =
    currentUser?.bankAccount || currentUser?.bankAccountNumber || ""
  const bank =
    [currentUser?.bankName, accountNumber].filter(Boolean).join(" · ") ||
    "Belum tersedia"
  const level = currentUser?.artistLevel

  async function handlePhotoChange(event) {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
    if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) {
      showToast("Pilih foto JPG, PNG, atau WebP.")
      return
    }
    if (file.size > 15 * 1024 * 1024) {
      showToast("Ukuran foto maksimal 15 MB.")
      return
    }
    setPhotoBusy(true)
    const url = URL.createObjectURL(file)
    try {
      const image = new Image()
      image.src = url
      await image.decode()
      const ratio = Math.min(1, 512 / Math.max(image.width, image.height))
      const canvas = document.createElement("canvas")
      canvas.width = Math.max(1, Math.round(image.width * ratio))
      canvas.height = Math.max(1, Math.round(image.height * ratio))
      const ctx = canvas.getContext("2d")
      if (!ctx) throw new Error("Foto tidak dapat diproses.")
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
      const result = canvas.toDataURL("image/webp", 0.86)
      await setProfilePhotoUrl(result)
      setProfilePhotoPosition({ x: 0, y: 0 })
      showToast("Foto profil diperbarui.")
    } catch (err) {
      showToast(err.message || "Foto gagal diproses. Coba lagi.")
    } finally {
      URL.revokeObjectURL(url)
      setPhotoBusy(false)
    }
  }

  async function saveDetails(event) {
    event.preventDefault()
    if (saving) return

    const fields = Object.fromEntries(new FormData(event.currentTarget))

    const nextErrors = {}
    const problem = fields.username != null && normalizeUsername(fields.username) !== normalizeUsername(username) ? usernameError(fields.username) : ""
    if (problem) nextErrors.username = problem
    const normalized = normalizeWhatsApp("+62" + phoneDraft)
    if (!normalized) nextErrors.phone = phoneDraft ? "Masukkan nomor WhatsApp Indonesia yang valid." : "Nomor WhatsApp wajib diisi."
    fields.phone = normalized
    if (role === "artist") {
      if (!fields.bankName?.trim()) nextErrors.bankName = "Isi nama bank terlebih dahulu."
      if (!/^\d+$/.test(fields.bankAccount || "")) nextErrors.bankAccount = "Nomor rekening wajib diisi dengan angka."
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    setSaving(true)
    try {
      const user = await saveProfileDetails(fields)
      onProfileSaved(user)
      setEditing(false)
      showToast("Profil berhasil diperbarui")
    } catch (err) {
      const message = err.message || "Profil gagal disimpan. Coba lagi."
      const field = err.field === "username" || /username|nama pengguna/i.test(message) ? "username"
        : err.field === "phone" || /whatsapp|nomor telepon/i.test(message) ? "phone" : "form"
      setErrors({ [field]: message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="pk-account-section">
      <div className="pk-page-heading pk-account-heading">
        <div className="pk-heading-main">
          {role === "buyer" && (
            <button
              type="button"
              className="pk-icon-btn"
              onClick={onBackHome}
              aria-label="Kembali ke beranda"
              title="Kembali ke beranda"
            >
              <FiArrowLeft size={20} aria-hidden="true" />
            </button>
          )}

          <h1 className="pk-page-title">
            {role === "artist" ? "Dashboard artist" : "Profil saya"}
          </h1>
        </div>

        <div style={{ position: "relative" }}>
          <button
            type="button"
            className="pk-icon-btn"
            aria-label="Menu akun"
            aria-expanded={showMenu}
            onClick={() => setShowMenu((open) => !open)}
          >
            <FiMoreVertical size={20} />
          </button>

          {showMenu && (
            <>
              <div
                onClick={() => setShowMenu(false)}
                style={{ position: "fixed", inset: 0, zIndex: 10 }}
              />
              <div
                className="pk-dropdown"
                style={{
                  position: "absolute",
                  right: 0,
                  top: 52,
                  zIndex: 20,
                  minWidth: 160,
                }}
              >
                <button
                  type="button"
                  className="pk-dropdown-item"
                  onClick={() => {
                    setShowMenu(false)
                    setErrors({})
                    setPhoneDraft(whatsappNationalPart(currentUser?.phone))
                    setEditing(true)
                  }}
                >
                  Edit profil
                </button>
                <button
                  type="button"
                  className="pk-dropdown-item"
                  onClick={() => {
                    setShowMenu(false)
                    setShowLogoutPopup(true)
                  }}
                >
                  Log out
                </button>
                <button
                  type="button"
                  className="pk-dropdown-item"
                  style={{ color: "var(--red-salmon)" }}
                  onClick={() => {
                    setShowMenu(false)
                    setShowDeletePopup(true)
                  }}
                >
                  Hapus Akun
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="pk-account-summary pk-account-card pk-card" data-editing={editing}>
        <div
          style={{
            flexShrink: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 12,
          }}
        >
          <div style={{ position: "relative" }}>
            <ProfileAvatar
              imageUrl={profilePhotoUrl}
              sizeClass="w-[72px] h-[72px]"
              iconClass="text-[36px]"
            />
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoChange}
              hidden
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="pk-avatar-edit"
              aria-label={photoBusy ? "Memproses foto profil" : "Edit foto profil"}
              title="Edit foto profil"
              disabled={photoBusy}
              aria-busy={photoBusy}
            >
              {photoBusy ? <span className="pk-mini-spinner" aria-hidden="true" /> : <FiEdit2 size={16} aria-hidden="true" />}
            </button>
          </div>

          <p className="pk-account-username">
            {username}
          </p>

          {role === "artist" && LEVEL_LABELS[level] && (
            <span className={LEVEL_CLASS[level]}>
              {LEVEL_LABELS[level]}{currentUser?.totalProjects != null && " · " + currentUser.totalProjects + " proyek"}
            </span>
          )}
        </div>

        {editing ? (
          <form className="pk-account-details pk-account-edit" onSubmit={saveDetails} noValidate>
            <h2 className="pk-edit-title">Edit profil</h2>
            <div className="pk-edit-field">
              <label className="pk-label" htmlFor="profile-username">Username</label>
              <input id="profile-username" className="pk-input" name="username" defaultValue={username}
                autoComplete="username" aria-describedby={errors.username ? "profile-username-error profile-username-hint" : "profile-username-hint"}
                aria-invalid={Boolean(errors.username)} disabled={!canEditUsername || saving}
                onChange={() => clearError("username")} />
              {errors.username && <p id="profile-username-error" role="alert" className="pk-field-error">{errors.username}</p>}
              <AccountFieldHint id="profile-username-hint">{canEditUsername ? USERNAME_HINT : "Perubahan username menunggu integrasi backend."}</AccountFieldHint>
            </div>
            <div className="pk-edit-field">
              <label className="pk-label" htmlFor="profile-email">Email</label>
              <div className="pk-email-readonly-wrap">
                <input id="profile-email" type="email" className="pk-input pk-email-readonly"
                  value={email} readOnly aria-describedby="profile-email-hint" />
                <FiLock size={17} aria-hidden="true" className="pk-email-lock" />
              </div>
              <AccountFieldHint id="profile-email-hint">Alamat email tidak dapat diubah.</AccountFieldHint>
            </div>
            <div className="pk-edit-field">
              <label className="pk-label" htmlFor="profile-phone">Nomor WhatsApp</label>
              <WhatsAppInput id="profile-phone" value={phoneDraft} error={errors.phone} hintId="profile-phone-hint"
                disabled={saving} onChange={value => { setPhoneDraft(value); clearError("phone") }} />
              {errors.phone && <p id="profile-phone-error" role="alert" className="pk-field-error">{errors.phone}</p>}
              <AccountFieldHint id="profile-phone-hint">{WHATSAPP_HINT}</AccountFieldHint>
            </div>
            {role === "artist" && <>
              <div className="pk-edit-field">
                <label className="pk-label" htmlFor="profile-bank">Nama bank</label>
                <input id="profile-bank" className="pk-input" name="bankName" disabled={saving} maxLength={100} defaultValue={currentUser?.bankName || ""}
                  aria-invalid={Boolean(errors.bankName)} aria-describedby={errors.bankName ? "profile-bank-error" : undefined} onChange={() => clearError("bankName")} />
                {errors.bankName && <p id="profile-bank-error" role="alert" className="pk-field-error">{errors.bankName}</p>}
              </div>
              <div className="pk-edit-field">
                <label className="pk-label" htmlFor="profile-account">Nomor rekening</label>
                <input id="profile-account" className="pk-input" name="bankAccount" disabled={saving} inputMode="numeric" maxLength={40} defaultValue={accountNumber}
                  aria-invalid={Boolean(errors.bankAccount)} aria-describedby={errors.bankAccount ? "profile-account-error" : undefined} onChange={() => clearError("bankAccount")} />
                {errors.bankAccount && <p id="profile-account-error" role="alert" className="pk-field-error">{errors.bankAccount}</p>}
              </div>
              <AccountFieldHint>Level dihitung dari jumlah proyek selesai.</AccountFieldHint>
            </>}
            {errors.form && <p role="alert" className="pk-field-error">{errors.form}</p>}
            <div className="pk-edit-actions">
              <button
                type="button"
                className="pk-btn pk-btn-ghost"
                disabled={saving}
                onClick={() => { setEditing(false); setErrors({}) }}
              >
                Batal
              </button>
              <button
                type="submit"
                className="pk-btn pk-btn-primary"
                disabled={saving}
              >
                {saving ? "Menyimpan…" : "Simpan"}
              </button>
            </div>
          </form>
        ) : (
          <dl className="pk-account-details">
            <div><dt>Email</dt><dd>{email}</dd></div>
            <div><dt>Nomor WhatsApp</dt><dd>{phone}</dd></div>
            {role === "artist" && (
              <div><dt>Rekening pembayaran</dt><dd>{bank}</dd></div>
            )}
          </dl>
        )}
      </div>
    </section>
  )
}

export default ProfileAccount
export const normalizeUsername = value => String(value ?? "").trim().toLowerCase()

export function usernameError(value) {
  const name = normalizeUsername(value)
  if (!name) return "Username wajib diisi."
  if (!/^[a-z0-9_.]{3,20}$/.test(name)) {
    return "Gunakan 3–20 karakter: huruf, angka, titik, atau underscore, tanpa spasi."
  }
  return ""
}

// Nomor seluler Indonesia. Validasi format saja, bukan verifikasi WhatsApp.
export function normalizeWhatsApp(value) {
  const phone = String(value ?? "").trim().replace(/[\s()-]/g, "")
  if (!/^(?:08|628|\+628)\d{7,11}$/.test(phone)) return ""
  return phone.startsWith("08") ? "+62" + phone.slice(1) : "+" + phone.replace(/^\+/, "")
}

// Convert a stored or pasted phone into the national part after +62.
export function whatsappNationalPart(value) {
  let digits = String(value ?? "").replace(/[^0-9]/g, "")
  if (digits.startsWith("628")) digits = digits.slice(2)
  else if (digits.startsWith("08")) digits = digits.slice(1)
  return digits
}

export const WHATSAPP_HINT = "Pastikan nomor WhatsApp aktif dan benar. Admin Pickarya akan menghubungi nomor terdaftar untuk konfirmasi pesanan, pembayaran, dan informasi penting lainnya."
export const USERNAME_HINT = "Username unik, 3–20 karakter, tanpa spasi. Huruf, angka, titik, dan underscore diperbolehkan."

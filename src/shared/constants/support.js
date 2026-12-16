// Ganti dengan URL video final sesuai role (jangan tertukar).
export const SUPPORT_LINKS = {
  whatsapp: "https://wa.me/6282228874637",
  buyerTutorial: "https://youtu.be/QFoOWRlKjWU",
  artistTutorial: "https://youtu.be/J9yjjXMLKJ4",
}

export function customerServiceLink(user) {
  const role = user?.role === "artist" ? "Artist" : "Buyer"
  const lines = ["Halo Admin Pickarya, saya ingin meminta bantuan."]
  if (user?.username) lines.push("Username: " + user.username, "Role: " + role)
  lines.push("", "Kendala:")
  return `${SUPPORT_LINKS.whatsapp}?text=${encodeURIComponent(lines.join("\n"))}`
}

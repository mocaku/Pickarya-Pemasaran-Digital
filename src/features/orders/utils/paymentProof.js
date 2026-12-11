export async function savePaymentProof(id, file, replacing) {
  const allowed = ["image/png", "image/jpeg", "application/pdf"]

  if (
    !file ||
    !allowed.includes(file.type) ||
    !file.size ||
    file.size > 5 * 1024 * 1024
  ) {
    throw new Error("Pilih JPG, PNG, atau PDF, maksimal 5 MB.")
  }

  const base = import.meta.env.VITE_API_URL
  if (!base) return { name: file.name, file }

  const session = JSON.parse(localStorage.getItem("pickarya_session"))
  const response = await fetch(
    `${base}/orders/${encodeURIComponent(id)}/proof-file`,
    {
      method: replacing ? "PUT" : "POST",
      headers: {
        Authorization: `Bearer ${session?.token}`,
        "Content-Type": file.type,
        "X-File-Name": encodeURIComponent(file.name),
      },
      body: file,
    }
  )

  if (!response.ok) {
    const data = await response.json().catch(() => ({}))
    throw new Error(data.message || "Bukti gagal disimpan. Muat ulang pesanan.")
  }

  return (await response.json()).paymentProof
}
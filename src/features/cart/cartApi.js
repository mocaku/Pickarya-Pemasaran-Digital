async function request(path, options = {}, binary = false) {
  const base = import.meta.env.VITE_API_URL;
  if (!base) throw new Error("VITE_API_URL belum diatur.");
  const session = JSON.parse(
    localStorage.getItem("pickarya_session") || "null",
  );
  const response = await fetch(base + "/cart" + path, {
    ...options,
    headers: {
      Authorization: "Bearer " + session?.token,
      ...(options.body && { "Content-Type": "application/json" }),
    },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(
      body.message || "Permintaan gagal. Periksa koneksi ke backend Pickarya.",
    );
  }
  if (response.status === 204) return;
  return binary ? response.blob() : response.json();
}
export const listCart = () => request("");
export const deleteItem = (item) =>
  request("/" + item.id + "?version=" + item.version, { method: "DELETE" });
export const submitItem = (item) =>
  request("/" + item.id + "/submit", {
    method: "POST",
    body: JSON.stringify({ version: item.version }),
  });
export const getFile = (id, file) =>
  request("/files/" + id + "/" + file.id, {}, true);

export function encode(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Lampiran gagal dibaca."));
    reader.onload = () =>
      resolve({ name: file.name, data: reader.result.split(",")[1] });
    reader.readAsDataURL(file);
  });
}
export async function sendBrief(draft, files, mode, key, item) {
  const body = JSON.stringify({
    ...draft,
    version: item?.version,
    files: await Promise.all(files.map(encode)),
  });
  if (item) return request("/" + item.id, { method: "PUT", body });
  return request("/" + mode + "/" + key, { method: "POST", body });
}

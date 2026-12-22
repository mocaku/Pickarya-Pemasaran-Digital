import { useState } from "react";
import { getFile } from "./cartApi";

export default function OrderFiles({ order, files }) {
  const [error, setError] = useState("");
  async function download(file) {
    try {
      setError("");
      const blob = await getFile(order._id || order.id, file, order);
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.href = url;
      link.download = file.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      setError(err.message);
    }
  }
  const list = files || order?.briefFiles;
  if (!list?.length) return null;
  return (
    <div>

      {list.map((file) => (
        <p key={file.id}>
          <button
            type="button"
            className="pk-order-link"
            onClick={() => download(file)}
          >
            Unduh {file.name}
          </button>
        </p>
      ))}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

import { useEffect, useRef, useState } from "react";

function Preview({ file, onRemove }) {
  const anchor = useRef(null);
  const image = useRef(null);
  useEffect(() => {
    const src = URL.createObjectURL(file);
    anchor.current.href = src;
    if (image.current) image.current.src = src;
    return () => URL.revokeObjectURL(src);
  }, [file]);
  const isImage = /\.(jpe?g|png)$/i.test(file.name);
  const canPreview = isImage || /\.pdf$/i.test(file.name);
  return (
    <div className="brief-file">
      <a
        className="brief-file-preview"
        ref={anchor}
        target={canPreview ? "_blank" : undefined}
        rel="noreferrer"
        download={canPreview ? undefined : file.name}
        title={file.name}
        aria-label={(canPreview ? "Buka " : "Unduh ") + file.name}
      >
        {isImage ? (
          <img ref={image} alt={file.name} />
        ) : (
          <>
            <strong>{file.name.split(".").pop().toUpperCase()}</strong>
            <span className="brief-file-name">{file.name}</span>
          </>
        )}
      </a>
      <button
        type="button"
        className="brief-file-remove"
        onClick={onRemove}
        aria-label={"Hapus " + file.name}
      >
        ×
      </button>
    </div>
  );
}

export default function BriefFiles({ files, onChange, label = "Lampiran brief (opsional)", disabled = false }) {
  const input = useRef(null);
  const replace = useRef(false);
  const [error, setError] = useState("");
  function choose(replacing) {
    replace.current = replacing;
    input.current.click();
  }
  function change(event) {
    const added = Array.from(event.target.files);
    event.target.value = "";
    if (!added.length) return;
    const next = replace.current ? added : [...files, ...added];
    if (next.length > 3) return setError("Maksimal 3 lampiran.");
    if (added.some((f) => !/\.(jpe?g|png|pdf|pptx?|docx?)$/i.test(f.name)))
      return setError("Pilih gambar, PDF, Word, atau PowerPoint.");
    if (added.some((f) => f.size > 5 * 1024 * 1024))
      return setError("Ukuran tiap lampiran maksimal 5 MB.");
    setError("");
    onChange(next);
  }
  return (
    <fieldset disabled={disabled} style={{border:0,padding:0,margin:0,minWidth:0}}>
      <label className="pk-label" htmlFor="brief-references">
        {label}
      </label>
      <p className="brief-file-help">
        Tambahkan gambar referensi atau dokumen brief. Maks. 3 file · 5 MB per
        file · JPG, PNG, PDF, Word, PowerPoint.
      </p>
      <input
        id="brief-references"
        ref={input}
        type="file"
        accept=".jpg,.jpeg,.png,.pdf,.ppt,.pptx,.doc,.docx"
        multiple
        hidden
        onChange={change}
      />
      <div className="brief-files">
        {files.map((file, index) => (
          <Preview
            key={index + "-" + file.name}
            file={file}
            onRemove={() => {
              onChange(files.filter((_, i) => i !== index));
              setError("");
            }}
          />
        ))}
      </div>
      <div className="brief-file-actions">
        {files.length < 3 && (
          <button type="button" onClick={() => choose(false)}>
            + Tambah file
          </button>
        )}
        {!!files.length && (
          <button type="button" onClick={() => choose(true)}>
            Ganti semua
          </button>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
    </fieldset>
  );
}

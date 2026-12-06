import { useEffect, useState } from "react";
import { apiSend } from "../api";
import { useLang } from "../i18n/useLang";
import "./AlbumDialog.css";

const TEXT = {
  ar: {
    title: "ألبوم جديد",
    name: "اسم الألبوم",
    description: "الوصف (اختياري)",
    date: "تاريخ الحدث (اختياري)",
    save: "إنشاء",
    saving: "جارٍ الإنشاء...",
    cancel: "إلغاء",
    required: "اسم الألبوم مطلوب.",
    error: "تعذّر إنشاء الألبوم. تأكد من البيانات وحاول مرة أخرى.",
  },
  en: {
    title: "New album",
    name: "Album name",
    description: "Description (optional)",
    date: "Event date (optional)",
    save: "Create",
    saving: "Creating...",
    cancel: "Cancel",
    required: "The album name is required.",
    error: "Could not create the album. Check the details and try again.",
  },
};

export default function AlbumDialog({ onClose, onCreated }) {
  const { lang } = useLang();
  const text = TEXT[lang] || TEXT.ar;
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    function onKey(event) {
      if (event.key === "Escape" && !busy) onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  async function submit(event) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError(text.required);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await apiSend("POST", "/api/albums/create/", {
        name: trimmed,
        description: description.trim(),
        event_date: date || null,
      });
      onCreated(result);
    } catch {
      setError(text.error);
      setBusy(false);
    }
  }

  return (
    <div
      className="ad-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <form className="ad-box" onSubmit={submit}>
        <h3 className="ad-title">{text.title}</h3>

        <label className="ad-field">
          <span>{text.name}</span>
          <input
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={120}
            autoFocus
          />
        </label>

        <label className="ad-field">
          <span>{text.description}</span>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={3}
          />
        </label>

        <label className="ad-field">
          <span>{text.date}</span>
          <input
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
        </label>

        {error && <p className="ad-error">{error}</p>}

        <div className="ad-actions">
          <button type="submit" className="upload-btn" disabled={busy}>
            {busy ? text.saving : text.save}
          </button>
          <button
            type="button"
            className="upload-btn ghost"
            onClick={onClose}
            disabled={busy}
          >
            {text.cancel}
          </button>
        </div>
      </form>
    </div>
  );
}
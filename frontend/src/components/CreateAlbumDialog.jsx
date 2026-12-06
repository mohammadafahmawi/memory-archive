import { useState } from "react";
import { apiSend } from "../api";
import { useLang } from "../i18n/useLang";
import "./CreateAlbumDialog.css";
import "./UploadDialog.css";

export default function CreateAlbumDialog({ onClose, onCreated }) {
  const { t } = useLang();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || busy) return;

    const body = { name: trimmed, description: description.trim() };
    if (eventDate) body.event_date = eventDate;

    setBusy(true);
    setError("");
    try {
      const album = await apiSend("POST", "/api/albums/create/", body);
      onCreated(album);
    } catch {
      setError(t("albumCreateError"));
      setBusy(false);
    }
  }

  return (
    <div className="dialog-overlay" role="dialog" aria-modal="true">
      <form className="dialog-box" onSubmit={handleSubmit}>
        <h3>{t("newAlbum")}</h3>

        <label className="dialog-label" htmlFor="album-name">
          {t("albumName")}
        </label>
        <input
          id="album-name"
          className="dialog-field"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
          required
        />

        <label className="dialog-label" htmlFor="album-desc">
          {t("albumDescription")}
        </label>
        <textarea
          id="album-desc"
          className="dialog-field"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        <label className="dialog-label" htmlFor="album-date">
          {t("albumDate")}
        </label>
        <input
          id="album-date"
          type="date"
          className="dialog-field"
          value={eventDate}
          onChange={(e) => setEventDate(e.target.value)}
        />

        {error && <p className="dialog-error">{error}</p>}

        <div className="dialog-actions">
          <button
            type="button"
            className="upload-btn ghost"
            onClick={onClose}
            disabled={busy}
          >
            {t("cancel")}
          </button>
          <button type="submit" className="upload-btn" disabled={busy}>
            {t("create")}
          </button>
        </div>
      </form>
    </div>
  );
}
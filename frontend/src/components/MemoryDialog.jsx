import { useEffect, useState } from "react";
import { apiGet, apiSend, mediaPath } from "../api";
import { useLang } from "../i18n/useLang";
import "./PersonDialog.css";
import "./TermDialog.css";
import "./MemoryDialog.css";

export default function MemoryDialog({ memory, onClose, onSaved }) {
  const { t } = useLang();
  const [title, setTitle] = useState(memory ? memory.title : "");
  const [story, setStory] = useState(memory ? memory.story : "");
  const [start, setStart] = useState(memory && memory.start_date ? memory.start_date : "");
  const [end, setEnd] = useState(memory && memory.end_date ? memory.end_date : "");
  const [selected, setSelected] = useState(memory ? memory.photos : []);
  const [allPhotos, setAllPhotos] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    function onKey(event) {
      if (event.key === "Escape" && !busy) onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  useEffect(() => {
    apiGet("/api/photos/")
      .then((data) => setAllPhotos(Array.isArray(data) ? data : []))
      .catch(() => setAllPhotos([]));
  }, []);

  function toggle(id) {
    setSelected((previous) =>
      previous.includes(id)
        ? previous.filter((photoId) => photoId !== id)
        : [...previous, id],
    );
  }

  async function submit(event) {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle || busy) return;

    setBusy(true);
    setError("");
    try {
      const saved = await apiSend(
        memory ? "PATCH" : "POST",
        memory ? `/api/memories/${memory.id}/update/` : "/api/memories/create/",
        {
          title: trimmedTitle,
          story: story.trim(),
          start_date: start || null,
          end_date: end || null,
          photos: selected,
        },
      );
      onSaved(saved);
    } catch (err) {
      setError(
        err.errors && err.errors.end_date
          ? t("memoryDateError")
          : t("memorySaveError"),
      );
      setBusy(false);
    }
  }

  return (
    <div
      className="pd-backdrop"
      onClick={() => {
        if (!busy) onClose();
      }}
    >
      <form
        className="pd-box md-box"
        role="dialog"
        aria-modal="true"
        onClick={(event) => event.stopPropagation()}
        onSubmit={submit}
      >
        <h2 className="pd-title">
          {memory ? t("editMemory") : t("newMemory")}
        </h2>

        <label className="pd-field" htmlFor="memory-title">
          <span className="pd-label">{t("memoryTitle")}</span>
          <input
            id="memory-title"
            className="pd-input"
            value={title}
            maxLength={200}
            onChange={(event) => setTitle(event.target.value)}
            autoFocus
          />
        </label>

        <label className="pd-field" htmlFor="memory-story">
          <span className="pd-label">{t("memoryStory")}</span>
          <textarea
            id="memory-story"
            className="pd-input pd-textarea"
            value={story}
            rows={4}
            onChange={(event) => setStory(event.target.value)}
          />
        </label>

        <div className="md-dates">
          <label className="pd-field" htmlFor="memory-start">
            <span className="pd-label">{t("memoryStart")}</span>
            <input
              id="memory-start"
              className="pd-input"
              type="date"
              value={start}
              onChange={(event) => setStart(event.target.value)}
            />
          </label>
          <label className="pd-field" htmlFor="memory-end">
            <span className="pd-label">{t("memoryEnd")}</span>
            <input
              id="memory-end"
              className="pd-input"
              type="date"
              value={end}
              onChange={(event) => setEnd(event.target.value)}
            />
          </label>
        </div>

        <div className="pd-field">
          <span className="pd-label">
            {t("memoryPhotos")} · {t("memorySelected")}: {selected.length}
          </span>
          <span className="md-hint">{t("memoryPickHint")}</span>
          {allPhotos === null && <p className="md-hint">{t("loading")}</p>}
          {allPhotos && (
            <div className="md-picker">
              {allPhotos.map((photo) => {
                const src = photo.thumbnail || photo.image;
                const on = selected.includes(photo.id);
                return (
                  <button
                    key={photo.id}
                    type="button"
                    className={on ? "md-photo on" : "md-photo"}
                    onClick={() => toggle(photo.id)}
                    aria-pressed={on}
                  >
                    {src ? (
                      <img src={mediaPath(src)} alt="" />
                    ) : (
                      <span className="md-video">▶</span>
                    )}
                    {on && <span className="md-check">✓</span>}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {error && <p className="pd-error">{error}</p>}

        <div className="pd-actions">
          <button
            type="button"
            className="pd-btn ghost"
            onClick={onClose}
            disabled={busy}
          >
            {t("cancel")}
          </button>
          <button
            type="submit"
            className="pd-btn primary"
            disabled={busy || !title.trim()}
          >
            {memory ? t("save") : t("create")}
          </button>
        </div>
      </form>
    </div>
  );
}
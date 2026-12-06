import { useEffect, useState } from "react";
import { apiGet, apiSend } from "../api";
import { useLang } from "../i18n/useLang";
import "./PersonDialog.css";
import "./TermDialog.css";
import "./MemoryDialog.css";
import "./BookDialog.css";

export default function BookDialog({ onClose, onSaved }) {
  const { t } = useLang();
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [perChapter, setPerChapter] = useState(6);
  const [memories, setMemories] = useState(null);
  const [selected, setSelected] = useState([]);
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
    apiGet("/api/memories/")
      .then((data) => setMemories(Array.isArray(data) ? data : []))
      .catch(() => setMemories([]));
  }, []);

  function toggle(id) {
    setSelected((previous) =>
      previous.includes(id)
        ? previous.filter((memoryId) => memoryId !== id)
        : [...previous, id],
    );
  }

  async function submit(event) {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle || selected.length === 0 || busy) return;

    setBusy(true);
    setError("");
    try {
      const saved = await apiSend("POST", "/api/books/create/", {
        title: trimmedTitle,
        subtitle: subtitle.trim(),
        memories: selected,
        photos_per_chapter: Math.min(30, Math.max(1, Number(perChapter) || 6)),
      });
      onSaved(saved);
    } catch {
      setError(t("bookCreateError"));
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
        <h2 className="pd-title">{t("newBook")}</h2>

        <label className="pd-field" htmlFor="book-title">
          <span className="pd-label">{t("bookName")}</span>
          <input
            id="book-title"
            className="pd-input"
            value={title}
            maxLength={200}
            onChange={(event) => setTitle(event.target.value)}
            autoFocus
          />
        </label>

        <label className="pd-field" htmlFor="book-subtitle">
          <span className="pd-label">{t("bookSubtitle")}</span>
          <input
            id="book-subtitle"
            className="pd-input"
            value={subtitle}
            maxLength={200}
            onChange={(event) => setSubtitle(event.target.value)}
          />
        </label>

        <label className="pd-field" htmlFor="book-per">
          <span className="pd-label">{t("bookPerChapter")}</span>
          <input
            id="book-per"
            className="pd-input"
            type="number"
            min={1}
            max={30}
            value={perChapter}
            onChange={(event) => setPerChapter(event.target.value)}
          />
        </label>

        <div className="pd-field">
          <span className="pd-label">
            {t("bookPickMemories")} · {t("memorySelected")}: {selected.length}
          </span>
          {memories === null && <p className="md-hint">{t("loading")}</p>}
          {memories && memories.length === 0 && (
            <p className="md-hint">{t("bookNoMemories")}</p>
          )}
          {memories && memories.length > 0 && (
            <div className="bk-memories">
              {memories.map((memory) => {
                const on = selected.includes(memory.id);
                return (
                  <button
                    key={memory.id}
                    type="button"
                    className={on ? "bk-memory on" : "bk-memory"}
                    onClick={() => toggle(memory.id)}
                    aria-pressed={on}
                  >
                    <span className="bk-check">{on ? "✓" : ""}</span>
                    <span className="bk-memory-title">{memory.title}</span>
                    <span className="bk-memory-count">
                      {memory.photo_count} {t("memoryPhotosCount")}
                    </span>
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
            disabled={busy || !title.trim() || selected.length === 0}
          >
            {t("create")}
          </button>
        </div>
      </form>
    </div>
  );
}
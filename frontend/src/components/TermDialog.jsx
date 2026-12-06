import { useEffect, useState } from "react";
import { apiSend } from "../api";
import { useLang } from "../i18n/useLang";
import "./PersonDialog.css";
import "./TermDialog.css";

export default function TermDialog({ term, people, onClose, onSaved }) {
  const { t } = useLang();
  const [word, setWord] = useState(term ? term.word : "");
  const [meaning, setMeaning] = useState(term ? term.meaning : "");
  const [origin, setOrigin] = useState(term ? term.origin_story : "");
  const [firstSaidBy, setFirstSaidBy] = useState(
    term && term.first_said_by ? String(term.first_said_by) : "",
  );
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
    const trimmedWord = word.trim();
    const trimmedMeaning = meaning.trim();
    if (!trimmedWord || !trimmedMeaning || busy) return;

    setBusy(true);
    setError("");
    try {
      const saved = await apiSend(
        term ? "PATCH" : "POST",
        term ? `/api/terms/${term.id}/update/` : "/api/terms/create/",
        {
          word: trimmedWord,
          meaning: trimmedMeaning,
          origin_story: origin.trim(),
          first_said_by: firstSaidBy ? Number(firstSaidBy) : null,
        },
      );
      onSaved(saved);
    } catch (err) {
      setError(
        err.errors && err.errors.word ? t("termExists") : t("termSaveError"),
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
        className="pd-box"
        role="dialog"
        aria-modal="true"
        onClick={(event) => event.stopPropagation()}
        onSubmit={submit}
      >
        <h2 className="pd-title">{term ? t("editTerm") : t("newTerm")}</h2>

        <label className="pd-field" htmlFor="term-word">
          <span className="pd-label">{t("termWord")}</span>
          <input
            id="term-word"
            className="pd-input"
            value={word}
            maxLength={100}
            onChange={(event) => setWord(event.target.value)}
            autoFocus
          />
        </label>

        <label className="pd-field" htmlFor="term-meaning">
          <span className="pd-label">{t("termMeaning")}</span>
          <textarea
            id="term-meaning"
            className="pd-input pd-textarea"
            value={meaning}
            rows={3}
            onChange={(event) => setMeaning(event.target.value)}
          />
        </label>

        <label className="pd-field" htmlFor="term-origin">
          <span className="pd-label">{t("termOrigin")}</span>
          <textarea
            id="term-origin"
            className="pd-input pd-textarea"
            value={origin}
            rows={3}
            onChange={(event) => setOrigin(event.target.value)}
          />
        </label>

        <label className="pd-field" htmlFor="term-first-said">
          <span className="pd-label">{t("termFirstSaidBy")}</span>
          <select
            id="term-first-said"
            className="pd-input"
            value={firstSaidBy}
            onChange={(event) => setFirstSaidBy(event.target.value)}
          >
            <option value="">{t("nobody")}</option>
            {people.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name}
              </option>
            ))}
          </select>
        </label>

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
            disabled={busy || !word.trim() || !meaning.trim()}
          >
            {term ? t("save") : t("create")}
          </button>
        </div>
      </form>
    </div>
  );
}
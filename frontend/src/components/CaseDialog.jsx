import { useEffect, useState } from "react";
import { apiSend } from "../api";
import { useLang } from "../i18n/useLang";
import "./PersonDialog.css";
import "./TermDialog.css";

export default function CaseDialog({ people, onClose, onSaved }) {
  const { t } = useLang();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [accused, setAccused] = useState("");
  const [sentence, setSentence] = useState("");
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
    const trimmedTitle = title.trim();
    if (!trimmedTitle || busy) return;

    setBusy(true);
    setError("");
    try {
      const saved = await apiSend("POST", "/api/cases/create/", {
        title: trimmedTitle,
        description: description.trim(),
        accused: accused ? Number(accused) : null,
        sentence: sentence.trim(),
      });
      onSaved(saved);
    } catch {
      setError(t("caseSaveError"));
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
        <h2 className="pd-title">{t("newCase")}</h2>

        <label className="pd-field" htmlFor="case-title">
          <span className="pd-label">{t("caseTitle")}</span>
          <input
            id="case-title"
            className="pd-input"
            value={title}
            maxLength={200}
            onChange={(event) => setTitle(event.target.value)}
            autoFocus
          />
        </label>

        <label className="pd-field" htmlFor="case-accused">
          <span className="pd-label">{t("caseAccused")}</span>
          <select
            id="case-accused"
            className="pd-input"
            value={accused}
            onChange={(event) => setAccused(event.target.value)}
          >
            <option value="">{t("caseNoAccused")}</option>
            {people.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name}
              </option>
            ))}
          </select>
        </label>

        <label className="pd-field" htmlFor="case-description">
          <span className="pd-label">{t("caseDescription")}</span>
          <textarea
            id="case-description"
            className="pd-input pd-textarea"
            value={description}
            rows={3}
            onChange={(event) => setDescription(event.target.value)}
          />
        </label>

        <label className="pd-field" htmlFor="case-sentence">
          <span className="pd-label">{t("caseSentence")}</span>
          <textarea
            id="case-sentence"
            className="pd-input pd-textarea"
            value={sentence}
            rows={2}
            onChange={(event) => setSentence(event.target.value)}
          />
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
            disabled={busy || !title.trim()}
          >
            {t("create")}
          </button>
        </div>
      </form>
    </div>
  );
}
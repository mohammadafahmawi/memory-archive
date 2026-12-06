import { useEffect, useRef, useState } from "react";
import { apiGet, apiSendForm, mediaPath } from "../api";
import { useLang } from "../i18n/useLang";
import "./PersonDialog.css";

const ACCOUNT_TEXT = {
  ar: { label: "الحساب (اختياري)", none: "بدون حساب" },
  en: { label: "Account (optional)", none: "No account" },
};

const SECRET_TEXT = {
  ar: {
    label: "الرسالة السرية (تظهر له فقط في المقدمة)",
    placeholder: "اكتب رسالة خاصة لهذا الصديق...",
  },
  en: {
    label: "Secret message (shown only to him in the intro)",
    placeholder: "Write a private message for this friend...",
  },
};

export default function PersonDialog({ person, onClose, onSaved }) {
  const { t, lang } = useLang();
  const accountText = ACCOUNT_TEXT[lang] || ACCOUNT_TEXT.ar;
  const secretText = SECRET_TEXT[lang] || SECRET_TEXT.ar;
  const fileInput = useRef(null);
  const [name, setName] = useState(person ? person.name : "");
  const [nickname, setNickname] = useState(person ? person.nickname : "");
  const [secret, setSecret] = useState(
    person && person.secret_message ? person.secret_message : "",
  );
  const [userId, setUserId] = useState(
    person && person.user ? String(person.user) : "",
  );
  const [accounts, setAccounts] = useState(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(
    person && person.avatar ? mediaPath(person.avatar) : "",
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

  useEffect(() => {
    let cancelled = false;
    apiGet("/api/users/")
      .then((data) => {
        if (!cancelled) setAccounts(Array.isArray(data) ? data : []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (preview.startsWith("blob:")) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  function onFileChange(event) {
    const chosen = event.target.files && event.target.files[0];
    if (!chosen) return;
    setFile(chosen);
    setPreview(URL.createObjectURL(chosen));
  }

  async function submit(event) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || busy) return;

    const form = new FormData();
    form.append("name", trimmed);
    form.append("nickname", nickname.trim());
    form.append("secret_message", secret.trim());
    if (accounts !== null) form.append("user", userId);
    if (file) form.append("avatar", file);

    setBusy(true);
    setError("");
    try {
      const saved = await apiSendForm(
        person ? "PATCH" : "POST",
        person ? `/api/people/${person.id}/update/` : "/api/people/create/",
        form,
      );
      onSaved(saved);
    } catch {
      setError(t("personSaveError"));
      setBusy(false);
    }
  }

  const initial = name.trim().charAt(0);

  const freeAccounts = (accounts || []).filter(
    (account) =>
      !account.person_id || (person && account.person_id === person.id),
  );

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
        <h2 className="pd-title">
          {person ? t("editPerson") : t("newPerson")}
        </h2>

        <div className="pd-avatar-row">
          {preview ? (
            <img className="pd-avatar" src={preview} alt="" />
          ) : (
            <div className="pd-avatar fallback">{initial || "؟"}</div>
          )}
          <div className="pd-avatar-info">
            <span className="pd-label">{t("personAvatar")}</span>
            <button
              type="button"
              className="pd-choose"
              onClick={() => fileInput.current && fileInput.current.click()}
            >
              {t("chooseImage")}
            </button>
            <input
              ref={fileInput}
              id="person-avatar"
              type="file"
              accept="image/*"
              hidden
              onChange={onFileChange}
            />
          </div>
        </div>

        <label className="pd-field" htmlFor="person-name">
          <span className="pd-label">{t("personName")}</span>
          <input
            id="person-name"
            className="pd-input"
            value={name}
            maxLength={100}
            onChange={(event) => setName(event.target.value)}
            autoFocus
          />
        </label>

        <label className="pd-field" htmlFor="person-nickname">
          <span className="pd-label">{t("personNickname")}</span>
          <input
            id="person-nickname"
            className="pd-input"
            value={nickname}
            maxLength={100}
            onChange={(event) => setNickname(event.target.value)}
          />
        </label>

        <label className="pd-field" htmlFor="person-secret">
          <span className="pd-label">{secretText.label}</span>
          <textarea
            id="person-secret"
            className="pd-input"
            value={secret}
            maxLength={600}
            rows={5}
            placeholder={secretText.placeholder}
            style={{ resize: "vertical", minHeight: "110px", fontFamily: "inherit" }}
            onChange={(event) => setSecret(event.target.value)}
          />
        </label>

        {accounts !== null && (
          <label className="pd-field" htmlFor="person-user">
            <span className="pd-label">{accountText.label}</span>
            <select
              id="person-user"
              className="pd-input"
              style={{ colorScheme: "dark" }}
              value={userId}
              onChange={(event) => setUserId(event.target.value)}
            >
              <option value="">{accountText.none}</option>
              {freeAccounts.map((account) => (
                <option key={account.id} value={String(account.id)}>
                  {account.username}
                </option>
              ))}
            </select>
          </label>
        )}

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
            disabled={busy || !name.trim()}
          >
            {person ? t("save") : t("create")}
          </button>
        </div>
      </form>
    </div>
  );
}
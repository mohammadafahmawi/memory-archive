import { useState } from "react";
import { apiPost, saveToken } from "../api";
import { useLang } from "../i18n/useLang";
import "./LoginPage.css";

const TEXT = {
  ar: {
    wrongLogin: "اسم المستخدم أو كلمة السر أو كود الدعوة غير صحيح",
    wrongChange: "اسم المستخدم أو كلمة السر الحالية أو كود الدعوة غير صحيح",
    changeLink: "تغيير كلمة السر",
    backLink: "الرجوع لتسجيل الدخول",
    changeTitle: "تغيير كلمة السر",
    current: "كلمة السر الحالية",
    next: "كلمة السر الجديدة",
    confirm: "تأكيد كلمة السر الجديدة",
    saveButton: "حفظ كلمة السر",
    mismatch: "تأكيد كلمة السر غير مطابق",
    same: "يجب أن تختلف كلمة السر الجديدة عن الحالية",
    short: "كلمة السر قصيرة جداً (8 أحرف على الأقل)",
    common: "كلمة السر شائعة جداً، اختر غيرها",
    numeric: "لا يجوز أن تتكون كلمة السر من أرقام فقط",
    similar: "كلمة السر تشبه اسم المستخدم كثيراً",
    success: "تم تغيير كلمة السر، ادخل الآن بكلمة السر الجديدة",
  },
  en: {
    wrongLogin: "Wrong username, password or invite code",
    wrongChange: "Wrong username, current password or invite code",
    changeLink: "Change password",
    backLink: "Back to login",
    changeTitle: "Change password",
    current: "Current password",
    next: "New password",
    confirm: "Confirm new password",
    saveButton: "Save password",
    mismatch: "Password confirmation does not match",
    same: "The new password must be different from the current one",
    short: "The password is too short (at least 8 characters)",
    common: "That password is too common, choose another",
    numeric: "The password cannot be only numbers",
    similar: "The password is too similar to your username",
    success: "Password changed, now log in with the new password",
  },
};

function describeLoginError(err, t, text) {
  if (err.status === undefined) return t("errorNetwork");
  if (err.status === 401) return text.wrongLogin;
  return t("errorGeneric");
}

function describeChangeError(err, t, text) {
  if (err.status === undefined) return t("errorNetwork");
  if (err.status === 401) return text.wrongChange;

  const list = (err.errors && err.errors.new_password) || [];
  const joined = list.join(" ").toLowerCase();
  if (joined.includes("same")) return text.same;
  if (joined.includes("too short") || joined.includes("at least")) return text.short;
  if (joined.includes("too common")) return text.common;
  if (joined.includes("entirely numeric")) return text.numeric;
  if (joined.includes("too similar")) return text.similar;
  return t("errorGeneric");
}

export default function LoginPage({ onLoggedIn }) {
  const { t, lang, toggleLang } = useLang();
  const text = TEXT[lang] || TEXT.ar;
  const [mode, setMode] = useState("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const isChange = mode === "change";

  function switchMode() {
    setError("");
    setNotice("");
    setPassword("");
    setNewPassword("");
    setConfirm("");
    setMode(isChange ? "login" : "change");
  }

  async function handleLogin() {
    const data = await apiPost("/api/auth/login/", {
      username,
      password,
      invite_code: inviteCode,
    });
    saveToken(data.token);
    onLoggedIn(data);
  }

  async function handleChange() {
    if (newPassword !== confirm) {
      setError(text.mismatch);
      return;
    }
    await apiPost("/api/auth/change-password/", {
      username,
      old_password: password,
      new_password: newPassword,
      invite_code: inviteCode,
    });
    setPassword("");
    setNewPassword("");
    setConfirm("");
    setMode("login");
    setNotice(text.success);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      if (isChange) await handleChange();
      else await handleLogin();
    } catch (err) {
      setError(
        isChange ? describeChangeError(err, t, text) : describeLoginError(err, t, text),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-page">
      <button
        type="button"
        onClick={toggleLang}
        className="login-lang"
        style={{
          position: "fixed",
          top: 20,
          insetInlineEnd: 20,
          zIndex: 2,
          padding: "8px 18px",
          borderRadius: 999,
          border: "1px solid var(--glass-border)",
          background: "var(--glass)",
          color: "var(--text)",
          fontFamily: "inherit",
          fontSize: "1rem",
          cursor: "pointer",
        }}
      >
        {t("switchTo")}
      </button>

      <div className="login-backdrop" aria-hidden="true" />

      <form className="login-card" onSubmit={handleSubmit}>
        <h1>{t("appName")}</h1>
        <p className="login-subtitle">
          {isChange ? text.changeTitle : t("loginSubtitle")}
        </p>

        <input
          className="login-field"
          placeholder={t("username")}
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
          required
        />
        <input
          className="login-field"
          type="password"
          placeholder={isChange ? text.current : t("password")}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />
        {isChange && (
          <>
            <input
              className="login-field"
              type="password"
              placeholder={text.next}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
            />
            <input
              className="login-field"
              type="password"
              placeholder={text.confirm}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
            />
          </>
        )}
        <input
          className="login-field"
          placeholder={t("inviteCode")}
          value={inviteCode}
          onChange={(e) => setInviteCode(e.target.value)}
          autoComplete="off"
          required
        />

        {notice && (
          <p className="login-subtitle" style={{ color: "#5be3a0" }}>
            {notice}
          </p>
        )}
        {error && <p className="login-error">{error}</p>}

        <button className="login-submit" type="submit" disabled={busy}>
          {isChange ? text.saveButton : t("login")}
        </button>

        <p className="login-switch">
          <button type="button" onClick={switchMode}>
            {isChange ? text.backLink : text.changeLink}
          </button>
        </p>
      </form>
    </div>
  );
}
import { useEffect, useState } from "react";
import { apiGet } from "../api";
import "./SecretNotesPage.css";

export default function SecretNotesPage() {
  const [notes, setNotes] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiGet("/api/secret-notes/")
      .then((data) => setNotes(data))
      .catch((err) => {
        setError(err?.status === 403 ? "هذه الصفحة لصاحب الموقع فقط." : "تعذّر تحميل الرسائل.");
      });
  }, []);

  if (error) return <div className="sn-page"><p className="sn-empty">{error}</p></div>;
  if (!notes) return <div className="sn-page"><p className="sn-empty">جارٍ التحميل...</p></div>;

  return (
    <div className="sn-page">
      <h1 className="sn-title">الرسائل السرّية</h1>
      {notes.length === 0 && <p className="sn-empty">لا توجد رسائل بعد.</p>}
      <div className="sn-list">
        {notes.map((n) => (
          <article key={n.id} className="sn-card">
            <header className="sn-head">
              <strong>{n.name}</strong>
              <span>{new Date(n.created_at).toLocaleString("ar")}</span>
            </header>
            <p className="sn-text">{n.text}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { apiGet, apiSend } from "../api";
import "./AskPage.css";

const KINDS = {
  photo: { label: "صورة", to: "/photos" },
  memory: { label: "ذكرى", to: "/memories" },
  term: { label: "كلمة", to: "/dictionary" },
};

const MAX_LENGTH = 500;

function parseSource(id) {
  const [kind, num] = String(id).split(":");
  const info = KINDS[kind];
  return info ? { key: id, num, ...info } : null;
}

export default function AskPage() {
  const [enabled, setEnabled] = useState(null);
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    apiGet("/api/chat/")
      .then((data) => setEnabled(Boolean((data?.data ?? data)?.enabled)))
      .catch(() => setEnabled(false));
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  async function handleSubmit(event) {
    event.preventDefault();
    const text = question.trim();
    if (!text || busy) return;
    setMessages((prev) => [...prev, { role: "user", text }]);
    setQuestion("");
    setBusy(true);
    try {
      const data = await apiSend("POST", "/api/chat/", { question: text });
      const result = data?.data ?? data;
      setMessages((prev) => [
        ...prev,
        { role: "bot", text: result.answer, sources: result.sources || [] },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "bot", text: "تعذّر الحصول على جواب. حاول مرة أخرى لاحقاً.", sources: [] },
      ]);
    } finally {
      setBusy(false);
    }
  }

  if (enabled === null) {
    return <div className="ask-page"><p className="ask-note">جارٍ التحميل...</p></div>;
  }

  if (!enabled) {
    return (
      <div className="ask-page">
        <h1 className="ask-title">اسأل الأرشيف</h1>
        <p className="ask-note">هذه الميزة غير مفعّلة على هذا الموقع.</p>
      </div>
    );
  }

  return (
    <div className="ask-page">
      <h1 className="ask-title">اسأل الأرشيف</h1>
      <div className="ask-thread">
        {messages.length === 0 && (
          <p className="ask-note">اسأل عن أي ذكرى أو صورة أو كلمة من الأرشيف.</p>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`ask-msg ask-${m.role}`}>
            <p className="ask-text">{m.text}</p>
            {m.sources?.length > 0 && (
              <div className="ask-sources">
                {m.sources.map(parseSource).filter(Boolean).map((s) => (
                  <Link key={s.key} to={s.to} className="ask-chip">
                    {s.label} {s.num}
                  </Link>
                ))}
              </div>
            )}
          </div>
        ))}
        {busy && <p className="ask-note">جارٍ التفكير...</p>}
        <div ref={endRef} />
      </div>
      <form className="ask-form" onSubmit={handleSubmit}>
        <input
          className="ask-input"
          value={question}
          maxLength={MAX_LENGTH}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="اكتب سؤالك..."
        />
        <button type="submit" className="ask-send" disabled={busy || !question.trim()}>
          إرسال
        </button>
      </form>
    </div>
  );
}
import { useEffect, useMemo, useRef, useState } from "react";
import { apiSend, mediaPath } from "../../api";
import "./ReplySegment.css";

const PHOTO = "/group.jpg";
const MAX = 1000;
const FLY_MS = 700;
const DONE_MS = 2300;

const hrr = (n) => {
  const x = Math.sin(n * 91.7) * 43758.5;
  return x - Math.floor(x);
};

const IMG_RE = /\.(jpe?g|png|webp|gif|avif)(\?|$)/i;
const isVideo = (s) => /\.(mp4|mov|webm|m4v)(\?|$)/i.test(s);

const pickSrc = (it, depth = 0) => {
  if (typeof it === "string") return IMG_RE.test(it) ? it : "";
  if (!it || typeof it !== "object" || depth > 2) return "";
  const keys = ["thumbnail", "thumb", "url", "file", "image", "src", "path"];
  for (const k of keys) {
    const v = pickSrc(it[k], depth + 1);
    if (v) return v;
  }
  for (const v of Object.values(it)) {
    const r = pickSrc(v, depth + 1);
    if (r) return r;
  }
  return "";
};
const resolve = (s) => {
  if (/^https?:/i.test(s)) return mediaPath(s);
  return s.startsWith("/") ? s : `/media/${s}`;
};

export default function ReplySegment({ items, onDone }) {
  const [text, setText] = useState("");
  const [phase, setPhase] = useState("write");
  const [error, setError] = useState("");
  const [fails, setFails] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const timers = useRef([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const photos = useMemo(() => {
    const pool = (Array.isArray(items) ? items : [])
      .map((it) => pickSrc(it))
      .filter((s) => s && !isVideo(s))
      .map(resolve);
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const list = [];
    for (let i = 0; i < 12; i += 1) {
      list.push({
        src: pool.length ? pool[i % pool.length] : PHOTO,
        left: hrr(i + 1) * 88,
        w: 74 + (i % 4) * 14,
        dur: 28 + (i % 5) * 7,
        delay: -hrr(i + 9) * 40,
        r0: ((i * 43) % 50) - 25,
        r1: ((i * 43) % 50) - 25 + ((i % 3) - 1) * 40,
      });
    }
    return list;
  }, [items]);

  const sparks = useMemo(
    () =>
      Array.from({ length: 14 }).map((_, i) => {
        const a = (i / 14) * Math.PI * 2;
        return { dx: Math.cos(a) * 110, dy: Math.sin(a) * 80 };
      }),
    [],
  );

  const send = async () => {
    const v = text.trim();
    if (!v || phase !== "write") return;
    setPhase("sending");
    setError("");
    try {
      await apiSend("POST", "/api/secret-notes/", { text: v });
      setPhase("fold");
      timers.current.push(setTimeout(() => setPhase("fly"), FLY_MS));
      timers.current.push(setTimeout(() => setPhase("done"), DONE_MS));
    } catch (e) {
      setError(e?.message || "تعذّر الإرسال، حاول مرة ثانية.");
      setFails((n) => n + 1);
      setPhase("write");
    }
  };

  const enter = () => {
    setLeaving(true);
    timers.current.push(setTimeout(() => onDone?.(), 450));
  };

  const showCard = phase === "write" || phase === "sending" || phase === "fold";
  const empty = text.trim().length === 0;

  return (
    <div className={leaving ? "intro-stage rp leaving" : "intro-stage rp"}>
      <div className="rp-photos">
        {photos.map((p, i) => (
          <div
            key={i}
            className="rp-photo"
            style={{
              left: `${p.left}%`,
              width: p.w,
              height: p.w * 1.18,
              animationDuration: `${p.dur}s`,
              animationDelay: `${p.delay}s`,
              "--r0": `${p.r0}deg`,
              "--r1": `${p.r1}deg`,
            }}
          >
            <div className="rp-photo-img" style={{ backgroundImage: `url(${p.src})` }} />
          </div>
        ))}
      </div>

      <div className="rp-center">
        {showCard && (
          <div className={phase === "fold" ? "rp-card fold" : "rp-card"}>
            <h2 className="rp-title">اكتب رسالة سرّية</h2>
            <p className="rp-sub">ما حدا رح يقرأها غيري.</p>
            <textarea
              className="rp-ta"
              dir="rtl"
              rows={6}
              maxLength={MAX}
              value={text}
              disabled={phase !== "write"}
              placeholder="اكتب هون..."
              onChange={(e) => setText(e.target.value)}
            />
            <div className="rp-row">
              <button type="button" className="rp-send" disabled={empty || phase !== "write"} onClick={send}>
                {phase === "sending" ? "جاري الإرسال..." : "أرسلها بسرّية ✦"}
              </button>
              <span className="rp-count">
                {text.length} / {MAX}
              </span>
            </div>
            {error && <div className="rp-error">{error}</div>}
            {fails >= 2 && (
              <button type="button" className="rp-fallback" onClick={enter}>
                ادخل الموقع بدون إرسال
              </button>
            )}
          </div>
        )}

        {(phase === "fold" || phase === "fly") && (
          <div className={phase === "fly" ? "rp-env fly" : "rp-env"}>
            <div className="rp-env-back" />
            <div className="rp-env-flap" />
            <div className="rp-env-front" />
            <div className="rp-env-seal">♥</div>
          </div>
        )}

        {phase === "fly" &&
          sparks.map((s, i) => (
            <span key={i} className="rp-spark" style={{ "--dx": `${s.dx}px`, "--dy": `${s.dy}px` }} />
          ))}

        {phase === "done" && (
          <div className="rp-done">
            <div className="rp-ok">وصلت</div>
            <div className="rp-ok-sub">ما حدا شافها غيره</div>
            <button type="button" className="rp-enter" onClick={enter}>
              يلا ادخل الموقع ✦
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
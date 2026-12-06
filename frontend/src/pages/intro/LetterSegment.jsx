import { useEffect, useRef, useState } from "react";
import { SPEED } from "./introSpeed";
import "./LetterSegment.css";

const T_PRE = 0.4;
const T_ENV = 3.2;
const T_OPEN = 4.2;
const T_LETTER = 5.0;
const T_TYPE = 6.6;
const CPS = 12;
const HOLD = 4.2;
const PRE_TEXT = "وفي كلمة خاصة... بس إلك.";

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const prog = (t, a, d) => clamp((t - a) / d);
const outCubic = (x) => 1 - (1 - x) ** 3;
const hr = (n) => {
  const x = Math.sin(n * 91.7) * 43758.5;
  return x - Math.floor(x);
};

export default function LetterSegment({ username, personal, onDone }) {
  const msg = String(personal?.message ?? personal?.secret_message ?? "").trim();
  const who = personal?.name || username || "";

  const typeDur = clamp(msg.length / CPS, 4, 60);
  const typeEnd = T_TYPE + typeDur;
  const SIG_AT = typeEnd + 0.6;
  const LEAVE_AT = typeEnd + HOLD + clamp(msg.length / 80, 0, 6);
  const END = LEAVE_AT + 0.6;

  const [t, setT] = useState(0);
  const doneRef = useRef(onDone);
  const boxRef = useRef(null);
  const caretRef = useRef(null);

  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    if (!msg) doneRef.current?.();
  }, [msg]);

  useEffect(() => {
    const box = boxRef.current;
    const c = caretRef.current;
    if (!box || !c) return;
    const target = c.offsetTop - box.clientHeight + c.offsetHeight * 2;
    if (target > box.scrollTop) box.scrollTop += (target - box.scrollTop) * 0.25 + 0.5;
  });

  useEffect(() => {
    if (!msg) return undefined;
    const start = performance.now();
    let raf = 0;
    let finished = false;
    const loop = (now) => {
      const tt = (now - start) / 1000 / SPEED;
      setT(tt);
      if (tt >= END) {
        if (!finished) {
          finished = true;
          doneRef.current?.();
        }
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [msg, END]);

  if (!msg) return null;

  const pu = t - T_PRE;
  const preOp = t >= T_PRE && t < T_ENV ? prog(pu, 0, 0.9) * (1 - prog(pu, 1.7, 0.8)) : 0;

  const ep = prog(t, T_ENV, 0.8);
  const open = prog(t, T_OPEN, 0.8);
  const envOp = ep * (1 - prog(t, T_LETTER + 1.0, 0.6));

  const lp = prog(t, T_LETTER, 1.1);
  const cn = Math.floor(clamp((t - T_TYPE) / typeDur) * msg.length);
  const typed = msg.slice(0, cn);
  const rest = msg.slice(cn);
  const caret = t >= T_TYPE && t < typeEnd && Math.floor(t * 2) % 2 === 0;

  return (
    <div className={t >= LEAVE_AT ? "intro-stage lt leaving" : "intro-stage lt"}>
      {Array.from({ length: 22 }).map((_, i) => (
        <span
          key={i}
          className="lt-ff"
          style={{
            opacity: prog(t, 0.4, 1.5) * (0.35 + 0.65 * Math.abs(Math.sin(t * 1.3 + i))),
            left: `calc(${hr(i) * 100}% + ${Math.sin(t * 0.6 + i * 2) * 24}px)`,
            top: `${(((hr(i + 40) * 100 - t * (1 + hr(i + 5) * 1.4)) % 100) + 100) % 100}%`,
          }}
        />
      ))}

      <div className="lt-pre" style={{ opacity: preOp }}>
        {PRE_TEXT}
      </div>

      <div className="lt-env-wrap" style={{ opacity: envOp, transform: `translateY(${(1 - outCubic(ep)) * 30}px)` }}>
        <div className="lt-env">
          <div className="lt-env-back" />
          <div className="lt-env-flap" style={{ transform: `rotateX(${open * 180}deg)` }} />
          <div className="lt-env-front" />
          <div className="lt-env-seal" style={{ opacity: 1 - open }}>♥</div>
        </div>
      </div>

      <div className="lt-letter-wrap">
        <div
          className="lt-letter"
          style={{
            opacity: lp,
            transform: `translateY(${(1 - outCubic(lp)) * 60}px) scale(${0.9 + 0.1 * outCubic(lp)})`,
          }}
        >
          <div className="lt-to">إلى {who}،</div>
          <div className="lt-msg" ref={boxRef}>
            <span>{typed}</span>
            <span ref={caretRef} className="lt-caret" style={{ opacity: caret ? 1 : 0 }}>│</span>
            <span className="lt-rest">{rest}</span>
          </div>
          <div className="lt-sig" style={{ opacity: prog(t, SIG_AT, 0.8) }}>
            — رسالتك السرّية من ذاكرة الشلة ♥
          </div>
        </div>
      </div>
    </div>
  );
}
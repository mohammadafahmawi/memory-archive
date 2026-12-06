import { useEffect, useRef, useState } from "react";
import { AWARDS } from "./ComedySegment";
import { SPEED } from "./introSpeed";
import "./FreezeSegment.css";

const MOMENTS = 100;

const T_FREEZE = 0.8;
const T_SPIN_IN = 1.0;
const T_GLITCH = 1.4;
const T_DIALOG = 2.4;
const T_RED = 4.0;
const T_BLACK = 6.8;
const T_OK = 8.2;
const LEAVE_AT = 11.8;
const END = 12.4;

const FILES = [
  "IMG_0001.jpg",
  "IMG_0047.jpg",
  "VID_0012.mp4",
  "رحلة_الصيف.jpg",
  "IMG_0099.jpg",
  "جلسة_المساء.mp4",
  "IMG_0123.jpg",
  "IMG_0150.jpg",
];

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const prog = (t, a, d) => clamp((t - a) / d);
const outCubic = (x) => 1 - (1 - x) ** 3;
const pseudo = (n) => {
  const x = Math.sin(n * 91.7) * 43758.5453;
  return x - Math.floor(x);
};

export default function FreezeSegment({ onDone }) {
  const [t, setT] = useState(0);
  const doneRef = useRef(onDone);

  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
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
  }, []);

  const award = AWARDS[AWARDS.length - 1];
  const dateText = new Date().toLocaleDateString("ar", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const frozen = t >= T_FREEZE;
  const glitch = t >= T_GLITCH && t < T_RED ? 1 : t >= T_RED && t < T_BLACK ? 2 : 0;
  const fn = Math.floor(t * 24);
  const fade = prog(t, T_FREEZE, 0.6);

  const del = prog(t, T_RED + 0.3, 2.4);
  const delCount = Math.round(MOMENTS * (1 - del));
  const lineEnd = Math.floor(del * 30);
  const lines = [];
  for (let i = Math.max(0, lineEnd - 9); i <= lineEnd; i += 1) {
    lines.push(`rm ${FILES[i % FILES.length]} ... OK`);
  }

  const okOp = prog(t, T_OK, 0.8);
  const okCount = Math.round(MOMENTS * outCubic(prog(t, T_OK + 0.6, 1.6)));

  return (
    <div className={t >= LEAVE_AT ? "intro-stage fz leaving" : "intro-stage fz"}>
      <div
        className="fz-base"
        style={{
          filter: frozen
            ? `grayscale(${0.8 * fade}) brightness(${1 - 0.35 * fade})`
            : "none",
          transform: glitch
            ? `translate(${(pseudo(fn) - 0.5) * (glitch === 2 ? 18 : 7)}px, ${(pseudo(fn + 3) - 0.5) * 4}px)`
            : "none",
        }}
      >
        <div className="fz-cert">
          <div className="cm-paper">
            <span className="cm-orn tl">❖</span>
            <span className="cm-orn tr">❖</span>
            <span className="cm-orn bl">❖</span>
            <span className="cm-orn br">❖</span>
            <div className="cm-cert-title">شهادة تقدير</div>
            <div className="cm-cert-rule" />
            <div className="cm-cert-to">تُمنح هذه الشهادة بكل فخر إلى</div>
            <div className="cm-cert-name">{award.name}</div>
            <div className="cm-cert-award">{award.title}</div>
            <div className="cm-cert-line">{award.line}</div>
            <div className="cm-cert-foot">
              <span>{dateText}</span>
              <span className="cm-seal">★</span>
              <span>المجلس الأعلى للمجموعة</span>
            </div>
          </div>
        </div>
      </div>

      {Array.from({ length: 9 }).map((_, i) => {
        const on = glitch > 0 && pseudo(fn * 3 + i) > (glitch === 2 ? 0.3 : 0.65);
        return (
          <div
            key={i}
            className="fz-bar"
            style={{
              opacity: on ? 0.55 : 0,
              top: `${pseudo(fn + i * 7) * 100}%`,
              background: i % 2 ? "rgba(0,255,255,.45)" : "rgba(255,0,60,.45)",
              transform: `translateX(${(pseudo(fn * 2 + i) - 0.5) * (glitch === 2 ? 160 : 70)}px)`,
            }}
          />
        );
      })}
      <div className="fz-scan" style={{ opacity: frozen && t < T_OK ? 1 : 0 }} />

      <div
        className="fz-spin"
        style={{
          opacity: t >= T_SPIN_IN && t < T_DIALOG ? 1 : 0,
          transform: `rotate(${t * 420}deg)`,
        }}
      />

      <div
        className="fz-dialog"
        style={{ opacity: t >= T_DIALOG && t < T_RED ? prog(t, T_DIALOG, 0.2) : 0 }}
      >
        <div className="fz-dialog-head">ذاكرة الشلة</div>
        <div className="fz-dialog-body">
          الصفحة لا تستجيب.
          <small>يمكنك الانتظار حتى تعود للعمل أو إغلاقها.</small>
        </div>
        <div className="fz-dialog-btns">
          <span>انتظار</span>
          <span className="danger">إغلاق الصفحة</span>
        </div>
      </div>

      <div
        className="fz-red"
        style={{ opacity: t >= T_RED && t < T_BLACK ? prog(t, T_RED, 0.12) : 0 }}
      >
        <div className="fz-red-title">FATAL ERROR</div>
        <pre className="fz-red-log">{lines.join("\n")}</pre>
        <div className="fz-red-bar">
          <div style={{ width: `${(1 - del) * 100}%` }} />
        </div>
        <div className="fz-red-count">
          DELETING MEMORIES... {delCount} / {MOMENTS}
        </div>
      </div>

      <div className="fz-black" style={{ opacity: t >= T_BLACK && t < T_OK ? 1 : 0 }} />

      <div className="fz-ok" style={{ opacity: okOp }}>
        <h2>الذكريات بخير</h2>
        <div className="fz-ok-count">{okCount} ذكرى</div>
        <p>لحظة محفوظة، ولا شي راح يضيع</p>
      </div>
    </div>
  );
}
import { useEffect, useMemo, useRef, useState } from "react";
import "./SadSegment.css";

const PHOTO = "/group.jpg";

const SLOW = 1.5;

const LEAVE_AT = 61.9;
const END = 62.5;

const NAMES = ["سامي", "ليلى", "رامي", "نور", "كريم"];
const COLS = ["#ff9a62", "#9b8cff", "#7fb6e6", "#ff7ab0", "#5be3a0"];

const LINES = [
  { t: 1.0, d: 4.6, x: "sad", txt: "في يوم من الأيام، رح أسمع اسم واحد منكم... وبعرف إنه صار بس اسم.", hi: [11, 12, 13], ex: "smash" },
  { t: 5.6, d: 4.6, x: "sad", txt: 'رح نقول لبعض "لازم نتجمع"، وكلنا بنعرف إنها أحلى كذبة بيننا.', hi: [8, 9], ex: "drop" },
  { t: 10.2, d: 4.6, x: "sad", txt: 'رح تصير أصواتكم رسائل، والرسائل رسالة وحدة بالسنة، وبعدها "كل عام وأنتم بخير".', hi: [], ex: "smash" },
  { t: 14.8, d: 4.6, x: "sad", txt: "وبيجي يوم أفتح هالصور، وما أعرف أضحك... بس أطلع.", hi: [7, 8], ex: "drop" },
  { t: 19.4, d: 4.6, x: "sad", txt: "وبتذكر إني كنت قاعد معكم، وما حسبتها هي الحياة.", hi: [], ex: "smash" },
  { t: 24.0, d: 4.6, x: "sad", txt: "ولا حدا قال لنا إنه هالأيام أغلى شي بنملكه.", hi: [], ex: "drop" },
  { t: 28.6, d: 4.6, x: "sad", txt: "ولا حدا قال لنا إنها بتخلص من غير جرس.", hi: [6, 7, 8], ex: "smash" },
  { t: 34.8, d: 3.2, x: "big", txt: "أنا ما بدي هاد اليوم بالمرة.", hi: [], ex: "soft", big: true },
  { t: 38.2, d: 3.3, x: "warm", txt: "بدي نضل هيك... حتى لما نكبر، حتى لما نتعب.", hi: [], ex: "soft" },
  { t: 41.6, d: 3.3, x: "warm", txt: "بدي إذا غاب واحد فينا، الباقيين يسألوا عنه.", hi: [], ex: "soft" },
  { t: 45.0, d: 3.3, x: "warm", txt: "وإذا صار لحدا شي، نكون أول ناس بتوصله.", hi: [], ex: "soft" },
  { t: 48.4, d: 3.5, x: "warm", txt: "نتغير؟ ... نبعد؟ ممكن. بس ما ننسى.", hi: [], ex: "soft" },
  { t: 52.2, d: 4.4, x: "warm", txt: "لأنكم مش ذكرى... أنتو أحلى اشي بحياتي.", hi: [], ex: "soft", big: true },
].map((l) => ({ ...l, words: l.txt.split(" ") }));

const IMPACTS = [];
LINES.forEach((l) => {
  if (l.x !== "sad") return;
  const n = l.words.length;
  const step = Math.min(0.3, 2.9 / n);
  for (let k = 0; k < n; k += 1) {
    const hi = l.hi.includes(k);
    IMPACTS.push([l.t + k * step + 0.1, hi ? 18 : 6, hi]);
  }
  IMPACTS.push([l.t + l.d - 0.9, 10, false]);
});
IMPACTS.push([19.4, 24, false]);

const T_SHATTER = 19.4;
const T_REBUILD = 36.0;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const prog = (t, a, d) => clamp((t - a) / d);
const outCubic = (x) => 1 - (1 - x) ** 3;
const inOut = (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
const hrr = (n) => {
  const x = Math.sin(n * 127.1) * 43758.5;
  return x - Math.floor(x);
};

function useSize() {
  const get = () => ({ W: window.innerWidth, H: window.innerHeight });
  const [s, setS] = useState(get);
  useEffect(() => {
    const on = () => setS(get());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return s;
}

export default function SadSegment({ onDone }) {
  const { W, H } = useSize();
  const lap = W >= 700;
  const [t, setT] = useState(0);
  const [aspect, setAspect] = useState(1.6);
  const [photoOk, setPhotoOk] = useState(true);
  const doneRef = useRef(onDone);

  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth && img.naturalHeight) setAspect(img.naturalWidth / img.naturalHeight);
    };
    img.onerror = () => setPhotoOk(false);
    img.src = PHOTO;
  }, []);

  useEffect(() => {
    const start = performance.now();
    let raf = 0;
    let finished = false;
    const loop = (now) => {
      const tt = (now - start) / 1000 / SLOW;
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

  let pw;
  let ph;
  if (lap) {
    ph = Math.min(H * 0.42, 560 / aspect);
    pw = ph * aspect;
  } else {
    pw = W * 0.88;
    ph = pw / aspect;
    if (ph > H * 0.36) {
      ph = H * 0.36;
      pw = ph * aspect;
    }
  }
  const px = (W - pw) / 2;
  const py = lap ? 80 : 90;

  const NC = lap ? 8 : 6;
  const NR = lap ? 5 : 4;
  const tw = pw / NC;
  const th = ph / NR;
  const tiles = useMemo(() => {
    const out = [];
    for (let i = 0; i < NR; i += 1) {
      for (let j = 0; j < NC; j += 1) {
        const k = i * NC + j;
        out.push({
          i,
          j,
          delayF: hrr(k + 1) * 7,
          fallY: H * (0.45 + 0.5 * hrr(k + 9)),
          dxF: (hrr(k + 3) - 0.5) * pw * 0.8,
          rotF: (hrr(k + 5) - 0.5) * 220,
          delayR: hrr(k + 11) * 2.4,
          sx: (hrr(k + 21) - 0.5) * W * 1.1,
          sy: (hrr(k + 23) - 0.5) * H,
          sr: (hrr(k + 25) - 0.5) * 300,
        });
      }
    }
    return out;
  }, [NC, NR, W, H, pw]);

  const cracks = useMemo(() => {
    const out = [];
    for (let k = 0; k < 7; k += 1) {
      const a = (k / 7) * Math.PI * 2 + 0.4;
      let x = pw * 0.5;
      let y = ph * 0.5;
      const pts = [[x, y]];
      for (let j = 1; j <= 8; j += 1) {
        const aa = a + Math.sin(k * 5 + j * 2.3) * 0.5;
        const lg = (lap ? 34 : 20) * (0.8 + 0.5 * Math.abs(Math.sin(k + j)));
        x += Math.cos(aa) * lg;
        y += Math.sin(aa) * lg;
        pts.push([x, y]);
      }
      let len = 0;
      for (let i = 1; i < pts.length; i += 1) {
        len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      }
      out.push({ pts: pts.map((p) => p.join(",")).join(" "), len });
    }
    return out;
  }, [pw, ph, lap]);

  const T = lap
    ? [[0.08, 0.22], [0.92, 0.18], [0.06, 0.94], [0.94, 0.95], [0.5, 0.04]]
    : [[0.1, 0.1], [0.9, 0.14], [0.08, 0.95], [0.92, 0.95], [0.5, 0.04]];
  const drift = prog(t, 1, 31);
  const fadeOut = prog(t, 31.6, 1.3);
  const back = prog(t, 34.8, 2.6);
  const fin = prog(t, 38.4, 1.0);
  const sz = lap ? 9 : 7;

  const dots = NAMES.map((n, i) => {
    const s = [W / 2 + (i - 2) * (lap ? 26 : 16), H * (lap ? 0.46 : 0.5)];
    const tg = [T[i][0] * W, T[i][1] * H];
    let x;
    let y;
    let op;
    if (t < 34.8) {
      const d = inOut(drift);
      x = s[0] + (tg[0] - s[0]) * d;
      y = s[1] + (tg[1] - s[1]) * d;
      op = prog(t, 0.5, 0.7) * (1 - 0.55 * drift) * (1 - fadeOut);
    } else {
      const b = inOut(back);
      const tx = px + pw * (0.15 + i * 0.175);
      const ty = py + ph * 0.5;
      x = tg[0] + (tx - tg[0]) * b;
      y = tg[1] + (ty - tg[1]) * b;
      op = prog(t, 34.8, 0.6) * (1 - fin);
    }
    return { n, x, y, op, c: COLS[i] };
  });

  const pin = prog(t, 13.0, 2.0);
  const colorBack = prog(t, 37.6, 3);
  const photoOp = pin * (t < 34.3 ? 0.7 : 0.7 + 0.3 * colorBack);
  const bright = t < 34.3 ? 0.55 + 0.1 * (1 - prog(t, 15, 3)) : 0.55 + 0.45 * colorBack;
  const cg = prog(t, 15.0, 4);
  const crackOp = 1 - prog(t, T_SHATTER, 0.8);
  const seam = prog(t, 38.6, 2.4);

  let shk = 0;
  let red = 0;
  let wht = 0;
  IMPACTS.forEach((m) => {
    const d = t - m[0];
    if (d >= 0 && d < 1.2) {
      const e = Math.exp(-d * 9);
      shk += m[1] * e;
      wht += 0.1 * e * (m[1] > 8 ? 2 : 1);
      if (m[2]) red += 0.55 * Math.exp(-d * 5);
    }
  });
  const f60 = Math.floor(t * 60);
  const shake =
    shk > 0.2
      ? `translate(${(hrr(f60) - 0.5) * 2 * shk}px, ${(hrr(f60 + 7) - 0.5) * 2 * shk}px) rotate(${(hrr(f60 + 3) - 0.5) * shk * 0.06}deg)`
      : "none";

  const bu = prog(t, 34.4, 0.5);
  const bigOp = t >= 34.4 && t < 35.7 ? bu * (1 - prog(t, 35.2, 0.5)) : 0;

  const lineEls = LINES.map((l, li) => {
    const u = t - l.t;
    if (u < 0 || u > l.d) return null;
    const n = l.words.length;
    const sad = l.x === "sad";
    const step = sad ? Math.min(0.3, 2.9 / n) : 0.07;
    const exStart = l.d - (sad ? 0.9 : 1.0);
    const fs = l.big ? (lap ? 42 : 26) : lap ? 30 : 19;
    return (
      <div
        key={li}
        className="sd-line"
        style={{
          fontSize: fs,
          color: l.x === "warm" ? "#ffd9a8" : "#e7e3da",
          fontWeight: l.big ? 700 : 400,
        }}
      >
        {l.words.map((w, k) => {
          const uw = u - k * step;
          let x = 0;
          let y = 0;
          let sc = 1;
          let op = 0;
          let r = 0;
          let color;
          let tsh;
          if (sad) {
            const p = prog(uw, 0, 0.12);
            op = uw >= 0 ? 1 : 0;
            sc = 1 + 1.7 * (1 - outCubic(p));
            const isHi = l.hi.includes(k);
            const hit =
              uw > 0.12 && uw < 0.5
                ? (hrr(f60 + k) - 0.5) * (isHi ? 10 : 3) * Math.exp(-(uw - 0.12) * 8)
                : 0;
            x = hit;
            y = hit * 0.6;
            if (uw >= 0 && uw < 0.12) op = p + 0.15;
            if (u > exStart) {
              const e = prog(u, exStart, 0.55);
              const jr = hrr(li * 31 + k);
              if (l.ex === "smash") {
                const dir = (jr - 0.5) * 2;
                x += dir * e * e * 520;
                y += (hrr(li * 17 + k) - 0.6) * e * e * 320;
                r = dir * e * e * 260;
                sc *= 1 + e * 0.4;
              } else {
                y += e * e * e * 380;
                x += (jr - 0.5) * 40 * e;
                r = (jr - 0.5) * 60 * e * e;
              }
              op *= 1 - prog(u, exStart + 0.3, 0.3);
            }
            if (isHi) {
              color = uw > 0.1 ? "#ff4d4d" : "#fff";
              tsh = "0 0 18px rgba(255,60,60,.8)";
            }
          } else {
            const en = prog(uw, 0, 0.7);
            op = en;
            y = (1 - outCubic(en)) * 18;
            if (u > exStart) {
              const e = prog(u, exStart, 1.0);
              op = en * (1 - e);
              y -= e * 14;
            }
            tsh = `0 0 ${12 + 8 * Math.sin(t * 2 + k)}px rgba(255,217,168,.45)`;
          }
          return (
            <span
              key={k}
              className="sd-word"
              style={{
                opacity: clamp(op),
                color,
                textShadow: tsh,
                transform: `translate(${x}px, ${y}px) scale(${sc}) rotate(${r}deg)`,
              }}
            >
              {w}
            </span>
          );
        })}
      </div>
    );
  });

  return (
    <div className={t >= LEAVE_AT ? "intro-stage sd leaving" : "intro-stage sd"}>
      <div className="sd-wrap" style={{ transform: shake }}>
        <div
          className="sd-glow"
          style={{
            left: px - 40,
            top: py - 40,
            width: pw + 80,
            height: ph + 80,
            opacity: colorBack * (0.8 + 0.2 * Math.sin(t * 2)),
          }}
        />

        <div
          className="sd-photo"
          style={{
            left: px,
            top: py,
            width: pw,
            height: ph,
            opacity: photoOp,
            filter: `grayscale(${1 - colorBack}) brightness(${bright}) contrast(${1 + 0.2 * (1 - colorBack)})`,
          }}
        >
          {tiles.map((tl) => {
            let x = 0;
            let y = 0;
            let r = 0;
            let op = 1;
            if (t >= T_REBUILD) {
              const v = prog(t, T_REBUILD + tl.delayR, 2.4);
              const e = outCubic(v);
              x = tl.sx * (1 - e);
              y = tl.sy * (1 - e);
              r = tl.sr * (1 - e);
              op = prog(v, 0, 0.25);
            } else if (t >= T_SHATTER) {
              const u = prog(t, T_SHATTER + tl.delayF, 3.6);
              const e = u * u * u;
              y = e * tl.fallY;
              x = tl.dxF * u;
              r = tl.rotF * e;
              op = 1 - prog(u, 0.55, 0.45);
            }
            return (
              <div
                key={`${tl.i}-${tl.j}`}
                className="sd-tile"
                style={{
                  left: tl.j * tw,
                  top: tl.i * th,
                  width: tw + 0.6,
                  height: th + 0.6,
                  backgroundImage: photoOk
                    ? `url(${PHOTO})`
                    : "linear-gradient(135deg, #3a2f5b 0%, #ff9a62 100%)",
                  backgroundSize: `${pw}px ${ph}px`,
                  backgroundPosition: `${-tl.j * tw}px ${-tl.i * th}px`,
                  opacity: op,
                  boxShadow: `inset 0 0 0 1.5px rgba(255,217,168,${0.9 * seam}), 0 0 ${10 * seam}px rgba(255,217,168,${0.5 * seam})`,
                  transform: `translate(${x}px, ${y}px) rotate(${r}deg)`,
                }}
              />
            );
          })}
        </div>

        <svg
          className="sd-cracks"
          viewBox={`0 0 ${pw} ${ph}`}
          style={{ left: px, top: py, width: pw, height: ph, opacity: pin * crackOp }}
        >
          {cracks.map((cr, k) => {
            const f = clamp(cg * 1.3 - k * 0.05);
            return (
              <g key={k}>
                <polyline
                  points={cr.pts}
                  fill="none"
                  stroke="#000"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={cr.len}
                  strokeDashoffset={cr.len * (1 - f)}
                />
                <polyline
                  points={cr.pts}
                  fill="none"
                  stroke="#fff"
                  strokeWidth="1.2"
                  strokeOpacity="0.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={cr.len}
                  strokeDashoffset={cr.len * (1 - f)}
                />
              </g>
            );
          })}
        </svg>

        {dots.map((d) => (
          <div key={d.n}>
            <div
              className="sd-dot"
              style={{
                left: d.x - sz,
                top: d.y - sz,
                width: sz * 2,
                height: sz * 2,
                background: d.c,
                boxShadow: `0 0 16px 6px ${d.c}99`,
                opacity: d.op,
              }}
            />
            <div
              className="sd-dot-name"
              style={{
                left: d.x - 14,
                top: d.y + sz + 6,
                fontSize: lap ? 15 : 11,
                opacity: d.op * 0.8,
              }}
            >
              {d.n}
            </div>
          </div>
        ))}

        <div
          className="sd-cap"
          style={{ left: lap ? 70 : 16, right: lap ? 70 : 16, top: lap ? "66%" : "64%" }}
        >
          {lineEls}
        </div>

        <div
          className="sd-big"
          style={{
            top: lap ? "38%" : "40%",
            fontSize: lap ? 96 : 54,
            opacity: bigOp,
            transform: `scale(${0.9 + 0.1 * bu})`,
          }}
        >
          بس لا.
        </div>

        <div className="sd-final" style={{ top: lap ? "36%" : "38%", opacity: prog(t, 57.6, 1.2) }}>
          <div className="sd-title" style={{ fontSize: lap ? 58 : 32 }}>
            ما بنتفرق
            <br />
            لو شو ما صار
          </div>
          <div className="sd-sub" style={{ fontSize: lap ? 22 : 15 }}>
            ذاكرة الشلة
          </div>
        </div>
      </div>

      <div className="sd-flash-w" style={{ opacity: Math.min(0.5, wht) }} />
      <div className="sd-flash-r" style={{ opacity: Math.min(0.7, red) }} />
    </div>
  );
}
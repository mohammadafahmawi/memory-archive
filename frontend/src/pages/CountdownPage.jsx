import { useEffect, useRef, useState } from "react";
import { SPEED } from "./intro/introSpeed";
import "./CountdownPage.css";

const STATS = [
  { label: "لحظات", value: 100 },
  { label: "فيديوهات", value: 50 },
  { label: "كتب", value: 5 },
  { label: "ضحكات", value: "∞" },
];

const MESSAGES = [
  [0, "الاتصال بالقلوب..."],
  [8, "ينتظر أحدهم الرد على الرسالة... (عملية صعبة)"],
  [22, "ترتيب النكت حسب درجة السخافة"],
  [36, "البحث عن آخر مرة وصل فيها الجميع بالموعد... لم يُعثر عليها"],
  [50, "ضغط ١٠٠ لحظة داخل الشاشة"],
  [64, "تنظيف الصور من العيون المغمّضة"],
  [77, "تحضير المفاجأة... لا تغمض عينيك"],
  [89, "تحذير: قد تبكي أو تضحك أو الاثنين"],
  [98, "ثانية وحدة بس..."],
];

const KEYPOINTS = [
  [0, 0], [1, 3], [3, 12], [5, 25], [7, 38], [9.5, 52], [12, 66],
  [14, 78], [15.5, 90], [16.6, 98], [18.4, 98], [18.6, 100],
];

const FINALE = 18.6;
const FADE_AT = 19.7;
const END = 20.4;
const COLORS = ["#ff9a62", "#5be3a0", "#ff7ab0", "#7fb6e6", "#ffd9a8", "#9b8cff"];
const PARTICLES = 64;

function percentAt(t) {
  for (let i = 1; i < KEYPOINTS.length; i += 1) {
    if (t <= KEYPOINTS[i][0]) {
      const [t0, p0] = KEYPOINTS[i - 1];
      const [t1, p1] = KEYPOINTS[i];
      return p0 + ((p1 - p0) * (t - t0)) / (t1 - t0);
    }
  }
  return 100;
}

function pseudo(n) {
  const x = Math.sin(n * 91.7) * 43758.5;
  return x - Math.floor(x);
}

export default function CountdownPage({ onDone }) {
  const [pct, setPct] = useState(0);
  const [msgIndex, setMsgIndex] = useState(0);
  const [phase, setPhase] = useState("loading");

  const fillRef = useRef(null);
  const shineRef = useRef(null);
  const trackRef = useRef(null);
  const flashRef = useRef(null);
  const particleRefs = useRef([]);
  const doneRef = useRef(onDone);

  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const start = performance.now();
    let raf = 0;
    let finished = false;

    const loop = (now) => {
      const t = (now - start) / 1000 / SPEED;
      const p = percentAt(t);

      if (fillRef.current) fillRef.current.style.width = `${p}%`;
      if (shineRef.current) {
        const w = (fillRef.current?.offsetWidth || 0) + 60;
        shineRef.current.style.left = `${((t * 140) % w) - 60}px`;
      }
      if (trackRef.current) {
        const stall = t > 16.6 && t < 18.4;
        const jx = stall ? (pseudo(Math.floor(t * 30)) - 0.5) * 6 : 0;
        trackRef.current.style.transform = `translateX(${jx}px)`;
      }

      setPct(t >= FINALE ? 100 : Math.floor(p));

      let mi = 0;
      MESSAGES.forEach((m, i) => {
        if (p >= m[0]) mi = i;
      });
      setMsgIndex(mi);

      const fu = t - FINALE;
      if (flashRef.current) {
        flashRef.current.style.opacity = fu > 0 ? String(Math.max(0, 1 - fu / 0.9)) : "0";
      }
      const reach = Math.max(window.innerWidth, window.innerHeight) * 0.55;
      particleRefs.current.forEach((el, i) => {
        if (!el) return;
        if (fu < 0) {
          el.style.opacity = "0";
          return;
        }
        const a = (i / PARTICLES) * Math.PI * 2 + pseudo(i) * 0.5;
        const u = Math.min(1, fu / 1.3);
        const r = (1 - (1 - u) ** 3) * reach * (0.4 + 0.6 * pseudo(i + 3));
        el.style.opacity = String(Math.max(0, 1 - fu / 1.4));
        el.style.transform = `translate(${Math.cos(a) * r}px, ${Math.sin(a) * r * 0.75}px)`;
      });

      if (t >= FINALE) setPhase((cur) => (cur === "leaving" ? cur : "done"));
      if (t >= FADE_AT) setPhase("leaving");

      if (t >= END) {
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

  const factor = Math.min(1, pct / 95);
  const ending = phase !== "loading";

  return (
    <div className={`cd ${phase === "leaving" ? "leaving" : ""}`} dir="rtl">
      <div className={`cd-main ${ending ? "hide" : ""}`}>
        <div className="cd-brand">ذاكرة الشلة</div>
        <h1 className="cd-title">جاري سحب الذكريات من القلوب</h1>

        <div className="cd-pct" aria-live="off">{pct}%</div>

        <div className="cd-track" ref={trackRef}>
          <div className="cd-fill" ref={fillRef}>
            <span className="cd-shine" ref={shineRef} />
          </div>
        </div>

        <p className="cd-msg" key={msgIndex} role="status">
          {MESSAGES[msgIndex][1]}
        </p>

        <div className="cd-stats">
          {STATS.map((s) => (
            <div className="cd-stat" key={s.label}>
              <strong>
                {typeof s.value === "number"
                  ? Math.round(s.value * factor)
                  : pct > 40
                    ? s.value
                    : "—"}
              </strong>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="cd-flash" ref={flashRef} />
      <div className="cd-burst">
        {Array.from({ length: PARTICLES }).map((_, i) => (
          <i
            key={i}
            ref={(el) => {
              particleRefs.current[i] = el;
            }}
            style={{
              background: COLORS[i % COLORS.length],
              boxShadow: `0 0 8px 3px ${COLORS[i % COLORS.length]}aa`,
              width: i % 3 ? 5 : 8,
              height: i % 3 ? 5 : 8,
            }}
          />
        ))}
      </div>

      <div className={`cd-done ${phase === "done" || phase === "leaving" ? "show" : ""}`}>تم!</div>
    </div>
  );
}
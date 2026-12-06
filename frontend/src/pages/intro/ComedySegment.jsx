import { useEffect, useState } from "react";
import { SPEED } from "./introSpeed";
import "./ComedySegment.css";


const WEATHER = [
  { kind: "sun", title: "الضحك", text: "مشمس بكثافة، احتمالية الضحك ١٠٠٪" },
  { kind: "rain", title: "وعود الحضور", text: "غائم جزئياً مع أمطار من الاعتذارات" },
  { kind: "wind", title: "رياح قوية", text: "ردود فعل الأصدقاء المتوقّعة (لا يُعتمد عليها)" },
];

const TICKER =
  "عاجل: ارتفاع نسبة الذكريات إلى 100 لحظة   ✦   توقعات بمزيد من الضحك مساءً   ✦   ينصح بعدم الاعتماد على أي وعد بالحضور   ✦   ";

export const AWARDS = [
  { name: "سامي", title: "المصوّر الرسمي للمجموعة", line: "يطلب منكم الوقوف بالصف كل مرة" },
  { name: "ليلى", title: "منظّمة الرحلات الأولى", line: "خطة محكمة لا يلتزم بها أحد" },
  { name: "رامي", title: "ملك المواعيد", line: "يصل دائماً بعد أن تنتهي القصة" },
  { name: "نور", title: "صانعة الأجواء", line: "تحوّل أي جلسة إلى حفلة" },
  { name: "كريم", title: "الحكيم", line: "عنده رأي في كل موضوع" },
];

const WEATHER_IN = 1.2 * SPEED;
const WEATHER_STEP = 2.0 * SPEED;
const WEATHER_OUT = 8.4 * SPEED;
const AWARDS_IN = 8.8 * SPEED;
const AWARDS_START = 9.2 * SPEED;
const STEP = 3.4 * SPEED;
const FADE_AT = 999;
const END = 28.5 * SPEED;

const CONFETTI = Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * Math.PI * 2;
  const r = 140 + ((i * 53) % 90);
  return {
    dx: Math.cos(a) * r,
    dy: Math.sin(a) * r * 0.7 + 40,
    rot: ((i * 71) % 360) + 180,
    color: ["#ff9a62", "#5be3a0", "#ff7ab0", "#7fb6e6", "#ffd9a8", "#9b8cff"][i % 6],
  };
});

function WeatherIcon({ kind }) {
  if (kind === "sun") {
    return <span className="cm-icon cm-sun" aria-hidden="true" />;
  }
  if (kind === "rain") {
    return (
      <span className="cm-icon cm-cloud" aria-hidden="true">
        <i className="c1" />
        <i className="c2" />
        <i className="c3" />
        <b className="r r1" />
        <b className="r r2" />
        <b className="r r3" />
      </span>
    );
  }
  return (
    <span className="cm-icon cm-wind" aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}

export default function ComedySegment({ onDone }) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const timers = [
      setTimeout(() => setLeaving(true), FADE_AT * 1000),
      setTimeout(onDone, END * 1000),
    ];
    return () => timers.forEach(clearTimeout);
  }, [onDone]);

  const dateText = new Date().toLocaleDateString("ar", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div
      className={leaving ? "intro-stage cm leaving" : "intro-stage cm"}
      style={{
        "--wx-in": `${WEATHER_IN}s`,
        "--wx-step": `${WEATHER_STEP}s`,
        "--wx-out": `${WEATHER_OUT}s`,
        "--aw-in": `${AWARDS_IN}s`,
      }}
    >
      <section className="cm-weather">
        <header className="cm-wx-head">
          <span className="cm-live">مباشر</span>
          <h2>نشرة طقس المجموعة</h2>
          <p>توقعات هذا المساء</p>
        </header>

        <div className="cm-tiles">
          {WEATHER.map((w, i) => (
            <div className="cm-tile" key={w.title} style={{ "--i": i }}>
              <WeatherIcon kind={w.kind} />
              <div>
                <strong>{w.title}</strong>
                <span>{w.text}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="cm-ticker">
          <div className="cm-ticker-text">{TICKER}</div>
        </div>
      </section>

      <section className="cm-awards">
        {AWARDS.map((a, i) => {
          const start = AWARDS_START + i * STEP;
          const isLast = i === AWARDS.length - 1;
          return (
            <div className="cm-cert-wrap" key={a.name}>
              <div
                className={isLast ? "cm-cert last" : "cm-cert"}
                style={{
                  "--s": `${start}s`,
                  "--e": `${start + STEP - 0.35}s`,
                  "--r0": `${i % 2 ? 9 : -9}deg`,
                  "--r1": `${i % 2 ? 1.2 : -1.2}deg`,
                }}
              >
                <div className="cm-paper">
                  <span className="cm-orn tl">❖</span>
                  <span className="cm-orn tr">❖</span>
                  <span className="cm-orn bl">❖</span>
                  <span className="cm-orn br">❖</span>

                  <div className="cm-cert-title">شهادة تقدير</div>
                  <div className="cm-cert-rule" />
                  <div className="cm-cert-to">تُمنح هذه الشهادة بكل فخر إلى</div>
                  <div className="cm-cert-name">{a.name}</div>
                  <div className="cm-cert-award">{a.title}</div>
                  <div className="cm-cert-line">{a.line}</div>

                  <div className="cm-cert-foot">
                    <span>{dateText}</span>
                    <span className="cm-seal">★</span>
                    <span>المجلس الأعلى للمجموعة</span>
                  </div>
                </div>

                {CONFETTI.map((c, k) => (
                  <i
                    className="cm-conf"
                    key={k}
                    style={{
                      "--dx": `${c.dx}px`,
                      "--dy": `${c.dy}px`,
                      "--rot": `${c.rot}deg`,
                      background: c.color,
                    }}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
import { useEffect, useState } from "react";
import { useLang } from "../../i18n/useLang";
import { Corners, Sparkle } from "./IntroParts";
import { SPEED } from "./introSpeed";

const LEAVE_MS = 3500 * SPEED;
const END_MS = 4000 * SPEED;

export default function OpeningSegment({ username, onDone }) {
  const { t } = useLang();
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const timers = [
      setTimeout(() => setLeaving(true), LEAVE_MS),
      setTimeout(onDone, END_MS),
    ];
    return () => timers.forEach(clearTimeout);
  }, [onDone]);

  return (
    <div className={leaving ? "intro-stage leaving" : "intro-stage"}>
      <div className="intro-text" key="welcome">
        <div className="intro-card">
          <Corners />
          <div className="intro-small">{t("introWelcome")}</div>
          <div className="intro-divider">
            <Sparkle />
          </div>
          <div className="intro-big">{username}</div>
        </div>
      </div>
    </div>
  );
}
import { useCallback, useEffect, useRef, useState } from "react";
import { apiGet } from "../api";
import Sky from "../components/Sky";
import { useLang } from "../i18n/useLang";
import OpeningSegment from "./intro/OpeningSegment";
import { SpeakerIcon } from "./intro/IntroParts";
import "./IntroPage.css";
import ComedySegment from "./intro/ComedySegment";
import FreezeSegment from "./intro/FreezeSegment";
import SadSegment from "./intro/SadSegment";
import LetterSegment from "./intro/LetterSegment";
import ReplySegment from "./intro/ReplySegment";
import { SPEED } from "./intro/introSpeed";
import { fadeOutAndStop, playTrack, setMuted, stopAll, stopTrack } from "./intro/introAudio";

const WEATHER_TO_CERTS_AT = 8.4;

const STAGE_MAP = {
  opening: OpeningSegment,
  comedy: ComedySegment,
  freeze: FreezeSegment,
  sad: SadSegment,
  letter: LetterSegment,
  reply: ReplySegment,
};
const ALL_STAGES = [OpeningSegment, ComedySegment, FreezeSegment, SadSegment, LetterSegment, ReplySegment];

const TRACK_OF = new Map([
  [OpeningSegment, null],
  [ComedySegment, "weather"],
  [FreezeSegment, null],
  [SadSegment, "sad"],
  [LetterSegment, "warm"],
  [ReplySegment, "warm"],
]);

const ONLY = new URLSearchParams(window.location.search).get("stage");
const STAGES = ONLY && STAGE_MAP[ONLY] ? [STAGE_MAP[ONLY]] : ALL_STAGES;

export default function IntroPage({ username, onDone }) {
  const { t } = useLang();
  const [stage, setStage] = useState(0);
  const [items, setItems] = useState([]);
  const [personal, setPersonal] = useState(null);
  const [muted, setMutedState] = useState(false);
  const finishedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    apiGet("/api/intro/")
      .then((data) => {
        if (!cancelled) setItems(Array.isArray(data) ? data : []);
      })
      .catch(() => {});
    apiGet("/api/intro/me/")
      .then((data) => {
        if (!cancelled) setPersonal(data || {});
      })
      .catch(() => {
        if (!cancelled) setPersonal({});
      });
    const fallback = setTimeout(() => {
      if (!cancelled) setPersonal((p) => p || {});
    }, 4000);
    return () => {
      cancelled = true;
      clearTimeout(fallback);
    };
  }, []);

  useEffect(() => () => stopAll(), []);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    fadeOutAndStop(1000, onDone);
  }, [onDone]);

  const next = useCallback(() => setStage((i) => i + 1), []);

  useEffect(() => {
    if (stage >= STAGES.length) finish();
  }, [stage, finish]);

  useEffect(() => {
    const C = STAGES[stage];
    if (!C || !TRACK_OF.has(C)) return undefined;
    const want = TRACK_OF.get(C);
    if (want === null) {
      stopTrack(0);
      return undefined;
    }
    playTrack(want, want === "weather" ? 1000 : 2500);
    if (C === ComedySegment) {
      const id = setTimeout(() => playTrack("certs", 1200), WEATHER_TO_CERTS_AT * SPEED * 1000);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [stage]);

  function toggleMute() {
    const nextMuted = !muted;
    setMutedState(nextMuted);
    setMuted(nextMuted);
  }

  const Current = STAGES[stage];

  return (
    <div className="intro">
      <Sky />

      {Current !== ReplySegment && (
        <button type="button" className="intro-skip" onClick={onDone}>
          {t("introSkip")}
        </button>
      )}

      <button
        type="button"
        className="intro-mute"
        onClick={toggleMute}
        aria-label={muted ? t("introUnmute") : t("introMute")}
        title={muted ? t("introUnmute") : t("introMute")}
      >
        <SpeakerIcon muted={muted} />
      </button>

      {personal !== null && Current && (
        <Current
          key={stage}
          username={username}
          items={items}
          personal={personal}
          onDone={next}
        />
      )}
    </div>
  );
}
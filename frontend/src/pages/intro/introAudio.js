
export const TRACKS = {
  weather: { src: "/intro/weather.mp3", start: 0, vol: 0.8 },
  certs: { src: "/intro/certs.mp3", start: 0, vol: 0.8 },
  sad: { src: "/intro/sad.mp3", start: 0, vol: 0.8 },
  warm: { src: "/intro/warm.mp3", start: 0, vol: 0.8 },
};

const nodes = {};
const fades = new Map();
let created = false;
let fadeOK = true;
let current = null;
let wanted = null;
let muted = false;

function ensure() {
  if (created) return;
  created = true;
  const probe = new Audio();
  probe.volume = 0.5;
  fadeOK = probe.volume === 0.5;
  Object.entries(TRACKS).forEach(([name, cfg]) => {
    const audio = new Audio();
    audio.preload = "auto";
    audio.loop = true;
    audio.setAttribute("playsinline", "");
    audio.src = cfg.src;
    audio.muted = muted;
    nodes[name] = { audio, ready: false, unlocking: false };
  });
}

function fade(audio, to, ms, onEnd) {
  const old = fades.get(audio);
  if (old) {
    clearInterval(old);
    fades.delete(audio);
  }
  if (!fadeOK || ms <= 0) {
    if (fadeOK) audio.volume = to;
    onEnd?.();
    return;
  }
  const from = audio.volume;
  const t0 = performance.now();
  const id = setInterval(() => {
    const k = Math.min(1, (performance.now() - t0) / ms);
    audio.volume = Math.max(0, Math.min(1, from + (to - from) * k));
    if (k >= 1) {
      clearInterval(id);
      fades.delete(audio);
      onEnd?.();
    }
  }, 50);
  fades.set(audio, id);
}

function start(name, ms) {
  const n = nodes[name];
  const cfg = TRACKS[name];
  const a = n.audio;
  current = name;
  try {
    a.currentTime = cfg.start;
  } catch {
  }
  a.muted = muted;
  if (fadeOK) a.volume = 0;
  a.play()
    .then(() => fade(a, cfg.vol, ms))
    .catch(() => {});
}

function stopCurrent(ms) {
  const name = current;
  current = null;
  if (!name) return;
  const a = nodes[name].audio;
  const eff = fadeOK ? ms : 0;
  if (eff <= 0) {
    const old = fades.get(a);
    if (old) {
      clearInterval(old);
      fades.delete(a);
    }
    a.pause();
    return;
  }
  fade(a, 0, eff, () => a.pause());
}

function tryWanted() {
  if (wanted && current !== wanted.name && nodes[wanted.name]?.ready) {
    start(wanted.name, wanted.ms);
  }
}

export function unlockIntroAudio() {
  ensure();
  Object.entries(nodes).forEach(([name, n]) => {
    if (n.ready || n.unlocking) return;
    n.unlocking = true;
    const a = n.audio;
    a.muted = true;
    const p = a.play();
    if (!p || !p.then) return;
    p.then(() => {
      n.ready = true;
      n.unlocking = false;
      a.pause();
      try {
        a.currentTime = 0;
      } catch {
      }
      a.muted = muted;
      tryWanted();
    }).catch(() => {
      n.unlocking = false;
      a.muted = muted;
    });
  });
}

export function playTrack(name, ms = 2000) {
  ensure();
  wanted = { name, ms };
  if (current === name) return;
  stopCurrent(ms);
  tryWanted();
}

export function stopTrack(ms = 0) {
  wanted = null;
  stopCurrent(ms);
}

export function fadeOutAndStop(ms, cb) {
  wanted = null;
  stopCurrent(ms);
  setTimeout(() => cb?.(), fadeOK ? ms : 0);
}

export function stopAll() {
  wanted = null;
  current = null;
  fades.forEach((id) => clearInterval(id));
  fades.clear();
  Object.values(nodes).forEach((n) => n.audio.pause());
}

export function setMuted(m) {
  muted = m;
  Object.values(nodes).forEach((n) => {
    n.audio.muted = m;
  });
}

if (typeof window !== "undefined") {
  ["pointerdown", "touchend", "click", "keydown"].forEach((ev) =>
    window.addEventListener(ev, unlockIntroAudio, { capture: true, passive: true }),
  );
}
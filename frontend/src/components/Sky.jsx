import { useEffect, useRef } from "react";
import "./Sky.css";

function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const COLORS = ["255,255,255", "255,255,255", "255,255,255", "207,200,255", "255,230,176"];

function makeStars() {
  const random = mulberry32(7);
  const stars = [];
  for (let i = 0; i < 170; i += 1) {
    const size = i < 120 ? 0 : i < 155 ? 1 : 2;
    stars.push({
      x: random(),
      y: random(),
      color: COLORS[Math.floor(random() * COLORS.length)],
      radius: [0.7, 1.1, 1.6][size],
      base: [0.55, 0.75, 0.9][size],
      twinkle: size > 0,
      speed: 0.4 + random() * 0.8,
      phase: random() * Math.PI * 2,
    });
  }
  return stars;
}

const STARS = makeStars();

export default function Sky() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const context = canvas.getContext("2d");
    if (!context) return undefined;

    const reduce =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let frame = 0;
    let last = 0;

    function resize() {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw(performance.now());
    }

    function draw(time) {
      context.clearRect(0, 0, width, height);
      const seconds = time / 1000;
      STARS.forEach((star) => {
        let alpha = star.base;
        if (star.twinkle && !reduce) {
          alpha = star.base * (0.55 + 0.45 * Math.sin(seconds * star.speed + star.phase));
        }
        context.fillStyle = `rgba(${star.color},${alpha.toFixed(3)})`;
        context.beginPath();
        context.arc(star.x * width, star.y * height, star.radius, 0, Math.PI * 2);
        context.fill();
      });
    }

    function loop(time) {
      if (time - last > 100) {
        last = time;
        draw(time);
      }
      frame = requestAnimationFrame(loop);
    }

    resize();
    window.addEventListener("resize", resize);
    if (!reduce) frame = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(frame);
    };
  }, []);

  return <canvas ref={canvasRef} className="sky-canvas" aria-hidden="true" />;
}
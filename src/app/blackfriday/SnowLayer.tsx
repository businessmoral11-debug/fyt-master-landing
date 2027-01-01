import { CM_ON } from "@/app/data/cybermonday";
import { NY_ON } from "@/app/data/newyear";

const FLAKES = Array.from({ length: 34 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
  return { left: r(1) * 100, size: 2 + r(2) * 3.2, dur: 11 + r(3) * 12, delay: -r(4) * 20, drift: (r(5) - 0.5) * 60, op: 0.35 + r(6) * 0.45 };
});

/** Soft falling snow for the Christmas test. Decorative only; off for reduced motion. */
export function SnowLayer() {
  if (!CM_ON || NY_ON) return null; // Christmas snow stops with the New Year offer
  return (
    <div aria-hidden="true" className="fyt-snow" style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 30, overflow: "hidden" }}>
      <style>{`.fyt-snow i{position:absolute;top:-10px;border-radius:50%;background:#fff;filter:blur(.4px);animation:fyt-snow-fall linear infinite}
@keyframes fyt-snow-fall{to{transform:translate3d(var(--dx),108vh,0)}}
@media (prefers-reduced-motion:reduce){.fyt-snow{display:none}}`}</style>
      {FLAKES.map((f, i) => (
        <i key={i} style={{ left: `${f.left}%`, width: f.size, height: f.size, opacity: f.op, animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s`, ["--dx" as string]: `${f.drift}px` }} />
      ))}
    </div>
  );
}

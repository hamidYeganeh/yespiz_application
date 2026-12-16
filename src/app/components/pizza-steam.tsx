import { useEffect, useRef } from "react";

// Both scenes use an 852 × 380 drawing area. The intro shows the lower crust.
const intro = [
  { x: 52, y: 100, drift: 58, height: 194 },
  { x: 131, y: 166, drift: -42, height: 152 },
  { x: 204, y: 214, drift: 40, height: 129 },
  { x: 305, y: 251, drift: -51, height: 101 },
  { x: 505, y: 261, drift: 31, height: 94 },
  { x: 589, y: 234, drift: 46, height: 121 },
  { x: 702, y: 178, drift: -64, height: 153 },
  { x: 777, y: 122, drift: -26, height: 162 },
];

// The tilted pizza releases steam upwards, starting just inside the far crust.
const dish = [
  { x: 89, y: 275, drift: -34, height: -183 },
  { x: 166, y: 208, drift: 49, height: -163 },
  { x: 260, y: 162, drift: -51, height: -144 },
  { x: 368, y: 154, drift: 35, height: -116 },
  { x: 502, y: 143, drift: -40, height: -137 },
  { x: 574, y: 191, drift: 62, height: -161 },
  { x: 696, y: 209, drift: -22, height: -171 },
  { x: 744, y: 275, drift: 48, height: -192 },
];

function drawSteam(ctx: CanvasRenderingContext2D, time: number, plumes: typeof intro) {
  ctx.clearRect(0, 0, 852, 380);
  plumes.forEach(({ x, y, height, drift }, index) => {
    const phase = time * (1.25 + .16 * (index % 4)) + index * 3.8;
    const intensity = .68 + .32 * Math.sin(phase * 1.2);
    // Flow travels along each wisp. Adjacent strands fold over each other,
    // creating brighter threads where the vapor is densest.
    const fade = ctx.createLinearGradient(0, y, 0, y + height);
    fade.addColorStop(0, "transparent");
    fade.addColorStop(.24, "rgba(255,255,200,.085)");
    fade.addColorStop(.64, "rgba(245,255,213,.044)");
    fade.addColorStop(1, "transparent");
    ctx.strokeStyle = fade;
    ctx.globalAlpha = intensity;
    for (let strand = -4; strand <= 4; strand++) {
      const spread = strand / 4;
      ctx.lineWidth = 5.5 + 7.5 * (1 - Math.abs(spread));
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const d = i / 24;
        const wave = phase - d * 6 + spread * .8;
        const swirl = Math.sin(wave) * 29 + Math.cos(2.3 * wave + d * 4) * 9;
        const offset = (12 + d * 25) * spread + d * (drift + swirl);
        ctx.lineTo(x + offset, y + height * d);
      }
      ctx.stroke();
    }
  });
}

export function PizzaSteam({ active = true, scene, className }: {
  active?: boolean;
  scene: "intro" | "dish";
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || !active) return;
    ctx.setTransform(.5, 0, 0, .5, 0, 0);
    const isDish = scene === "dish";
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      if (now - last >= 1000 / 30) {
        drawSteam(ctx, now / 1000 * (isDish ? .78 : 1), isDish ? dish : intro);
        last = now;
      }
      frame = requestAnimationFrame(tick);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      if (!reduce.matches && !document.hidden) frame = requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, 852, 380);
    };
    sync();
    reduce.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelAnimationFrame(frame);
      reduce.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [active, scene]);

  return <canvas ref={canvas} className={className} aria-hidden="true" width={426} height={190} />;
}

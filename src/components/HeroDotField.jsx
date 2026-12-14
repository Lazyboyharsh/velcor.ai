import { useEffect, useRef } from "react";

/* Hero background, in the style of workflows.io:
   - a halftone field of small blue dots that appears around the cursor
     (dots grow and are gently pushed away near the pointer), and
   - a few soft blue specks of dust drifting slowly upward.
   Sits behind the hero content and never blocks clicks. Only animates while
   the hero is on screen. The cursor spotlight is desktop-only; with reduced
   motion the dust is drawn once and nothing moves. */

const GRID = 13; // px between halftone dots
const RADIUS = 230; // px, size of the cursor spotlight
const PUSH = 5; // px, how far dots move away from the cursor
const DUST_COUNT = 38;
const DOT_COLOR = "37, 99, 235"; // blue-600
const DUST_COLORS = ["59, 130, 246", "96, 165, 250", "147, 197, 253"]; // blue-500, 400, 300

export default function HeroDotField() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    let width = 0;
    let height = 0;
    let frame = 0;
    let visible = false;
    let lastTime = 0;

    // cursor: target position (from events) and smoothed position (drawn)
    const target = { x: 0, y: 0, inside: false };
    const pos = { x: 0, y: 0 };
    let strength = 0; // 0..1, fades the spotlight in and out

    const dust = [];
    const makeDust = (anywhere) => ({
      x: Math.random() * width,
      y: anywhere ? Math.random() * height : height + 10,
      vx: (Math.random() - 0.5) * 6,
      vy: -(4 + Math.random() * 10),
      r: 0.6 + Math.random() * 1.1,
      a: 0.18 + Math.random() * 0.3,
      phase: Math.random() * Math.PI * 2,
      color: DUST_COLORS[(Math.random() * DUST_COLORS.length) | 0],
    });

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!dust.length) for (let i = 0; i < DUST_COUNT; i++) dust.push(makeDust(true));
      if (reduced) draw(0, true);
    };

    const drawSpotlight = () => {
      if (strength < 0.01) return;
      const x0 = Math.max(0, Math.floor((pos.x - RADIUS) / GRID) * GRID);
      const x1 = Math.min(width, pos.x + RADIUS);
      const y0 = Math.max(0, Math.floor((pos.y - RADIUS) / GRID) * GRID);
      const y1 = Math.min(height, pos.y + RADIUS);

      for (let gx = x0 + GRID / 2; gx < x1; gx += GRID) {
        for (let gy = y0 + GRID / 2; gy < y1; gy += GRID) {
          const dx = gx - pos.x;
          const dy = gy - pos.y;
          const dist = Math.hypot(dx, dy);
          if (dist >= RADIUS) continue;
          const t = 1 - dist / RADIUS;
          const f = t * t * (3 - 2 * t); // smooth falloff
          const push = (PUSH * f) / (dist || 1);
          ctx.beginPath();
          ctx.arc(gx + dx * push, gy + dy * push, 0.35 + 1.35 * f, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${DOT_COLOR}, ${0.42 * f * strength})`;
          ctx.fill();
        }
      }
    };

    const drawDust = (dt, time) => {
      for (let i = 0; i < dust.length; i++) {
        const p = dust[i];
        if (dt) {
          p.x += (p.vx + Math.sin(time / 1400 + p.phase) * 4) * dt;
          p.y += p.vy * dt;
          // drift away from the cursor a little
          if (strength > 0.01) {
            const dx = p.x - pos.x;
            const dy = p.y - pos.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < 140 * 140) {
              const k = (1 - Math.sqrt(d2) / 140) * 40 * dt * strength;
              const d = Math.sqrt(d2) || 1;
              p.x += (dx / d) * k;
              p.y += (dy / d) * k;
            }
          }
          if (p.y < -10 || p.x < -10 || p.x > width + 10) dust[i] = makeDust(false);
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.color}, ${p.a})`;
        ctx.fill();
      }
    };

    function draw(time, once = false) {
      const dt = once ? 0 : Math.min((time - lastTime) / 1000, 0.05);
      lastTime = time;

      pos.x += (target.x - pos.x) * 0.14;
      pos.y += (target.y - pos.y) * 0.14;
      strength += ((target.inside ? 1 : 0) - strength) * 0.08;

      ctx.clearRect(0, 0, width, height);
      drawSpotlight();
      drawDust(dt, time);

      frame = !once && visible ? requestAnimationFrame(draw) : 0;
    }

    const start = () => {
      if (frame || reduced || !visible || document.hidden) return;
      lastTime = performance.now();
      frame = requestAnimationFrame(draw);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    const onMove = (e) => {
      if (e.pointerType !== "mouse") return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const inside = x >= 0 && y >= 0 && x <= rect.width && y <= rect.height;
      if (inside && !target.inside && strength < 0.01) {
        pos.x = x; // start the spotlight where the cursor enters
        pos.y = y;
      }
      target.x = x;
      target.y = y;
      target.inside = inside;
    };
    const onLeave = () => {
      target.inside = false;
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });
    const ro = new ResizeObserver(resize);
    const onVisibility = () => (document.hidden ? stop() : start());

    resize();
    io.observe(canvas);
    ro.observe(canvas);
    document.addEventListener("visibilitychange", onVisibility);
    if (finePointer && !reduced) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }

    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}

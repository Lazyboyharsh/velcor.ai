import { useEffect, useRef } from "react";

/* Soft blue glow that follows the mouse on every page, in two layers:
   - a small core that stays close to the cursor, and
   - a wide halo that trails behind and stretches slightly with speed.
   The core grows a little over links and buttons.
   It sits above page content (sections have solid backgrounds) but below the
   navbar and popups, and never blocks clicks. Only `transform` and `opacity`
   change, so React never re-renders, and the loop stops when the mouse rests.
   Off on touch devices and when the visitor prefers reduced motion.
   To make it lighter or darker, change the alpha values passed to glow(). */
const HALO_SIZE = 640; // px
const CORE_SIZE = 300; // px
const CORE_SPEED = 16; // higher = follows the cursor more tightly
const HALO_SPEED = 6;
const MAX_STRETCH = 0.22;
const CLICKABLE = "a, button, summary, [role='button']";

const glow = (rgb, alpha) =>
  `radial-gradient(circle closest-side, rgba(${rgb}, ${alpha}), rgba(${rgb}, ${alpha * 0.72}) 25%, rgba(${rgb}, ${alpha * 0.34}) 55%, rgba(${rgb}, ${alpha * 0.09}) 80%, transparent)`;
const HALO = glow("59, 130, 246", 0.14);
const CORE = glow("37, 99, 235", 0.15);

export default function CursorGlow() {
  const wrapRef = useRef(null);
  const haloRef = useRef(null);
  const coreRef = useRef(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const haloEl = haloRef.current;
    const coreEl = coreRef.current;
    const allowed = window.matchMedia(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)"
    );

    const target = { x: 0, y: 0, scale: 1 };
    const core = { x: 0, y: 0, scale: 1 };
    const halo = { x: 0, y: 0, stretch: 0, angle: 0 };
    let frame = 0;
    let last = 0;
    let shown = false;

    const draw = (time) => {
      // time-based easing: same feel on 60Hz and 144Hz screens
      const dt = Math.min(Math.max((time - last) / 1000, 0), 0.05);
      last = time;
      const coreEase = 1 - Math.exp(-CORE_SPEED * dt);
      const haloEase = 1 - Math.exp(-HALO_SPEED * dt);

      core.x += (target.x - core.x) * coreEase;
      core.y += (target.y - core.y) * coreEase;
      core.scale += (target.scale - core.scale) * haloEase;

      const dx = target.x - halo.x;
      const dy = target.y - halo.y;
      const lag = Math.hypot(dx, dy);
      halo.x += dx * haloEase;
      halo.y += dy * haloEase;
      if (lag > 4) halo.angle = Math.atan2(dy, dx);
      halo.stretch += (Math.min(lag / 900, MAX_STRETCH) - halo.stretch) * coreEase;

      coreEl.style.transform = `translate3d(${core.x - CORE_SIZE / 2}px, ${core.y - CORE_SIZE / 2}px, 0) scale(${core.scale})`;
      haloEl.style.transform = `translate3d(${halo.x - HALO_SIZE / 2}px, ${halo.y - HALO_SIZE / 2}px, 0) rotate(${halo.angle}rad) scale(${1 + halo.stretch}, ${1 - halo.stretch * 0.5})`;

      const resting =
        lag < 0.3 && halo.stretch < 0.002 && Math.abs(target.scale - core.scale) < 0.002;
      frame = resting ? 0 : requestAnimationFrame(draw);
    };

    const hide = () => {
      shown = false;
      wrap.style.opacity = "0";
    };

    const onMove = (e) => {
      if (e.pointerType !== "mouse") return;
      if (!allowed.matches) {
        if (shown) hide();
        return;
      }
      target.x = e.clientX;
      target.y = e.clientY;
      target.scale = e.target instanceof Element && e.target.closest(CLICKABLE) ? 1.3 : 1;
      if (!shown) {
        shown = true;
        // appear at the cursor instead of sliding in from the last position
        core.x = halo.x = target.x;
        core.y = halo.y = target.y;
        wrap.style.opacity = "1";
      }
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(draw);
      }
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", hide);

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", hide);
    };
  }, []);

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      data-cursor-glow
      className="pointer-events-none fixed inset-0 z-[45] overflow-hidden opacity-0 transition-opacity duration-500"
    >
      <div
        ref={haloRef}
        className="absolute left-0 top-0 will-change-transform"
        style={{ width: HALO_SIZE, height: HALO_SIZE, background: HALO }}
      />
      <div
        ref={coreRef}
        className="absolute left-0 top-0 will-change-transform"
        style={{ width: CORE_SIZE, height: CORE_SIZE, background: CORE }}
      />
    </div>
  );
}

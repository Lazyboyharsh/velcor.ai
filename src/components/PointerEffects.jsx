import { useEffect } from "react";

const MAGNET_STRENGTH = 0.18;
const MAGNET_MAX_PX = 8;

const clamp = (n) => Math.max(-MAGNET_MAX_PX, Math.min(MAGNET_MAX_PX, n));

/* Cursor effects for `.fx-card` (soft glow) and `.fx-magnetic` (slight pull).
   One shared listener writing CSS variables, so React never re-renders.
   Off on touch devices and when the visitor prefers reduced motion. */
export default function PointerEffects() {
  useEffect(() => {
    const allowed = window.matchMedia(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)"
    );

    let frame = 0;
    let last = null;
    let magnet = null;

    const releaseMagnet = () => {
      if (!magnet) return;
      magnet.style.removeProperty("--fx-mx");
      magnet.style.removeProperty("--fx-my");
      magnet = null;
    };

    const apply = () => {
      frame = 0;
      const { target, clientX, clientY } = last;

      const card = target.closest(".fx-card");
      if (card) {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--fx-x", `${clientX - r.left}px`);
        card.style.setProperty("--fx-y", `${clientY - r.top}px`);
      }

      const next = target.closest(".fx-magnetic");
      if (next !== magnet) releaseMagnet();
      if (next) {
        magnet = next;
        const r = next.getBoundingClientRect();
        const dx = (clientX - r.left - r.width / 2) * MAGNET_STRENGTH;
        const dy = (clientY - r.top - r.height / 2) * MAGNET_STRENGTH;
        next.style.setProperty("--fx-mx", `${clamp(dx)}px`);
        next.style.setProperty("--fx-my", `${clamp(dy)}px`);
      }
    };

    const onMove = (e) => {
      if (!allowed.matches || !(e.target instanceof Element)) return;
      last = e;
      if (!frame) frame = requestAnimationFrame(apply);
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", releaseMagnet);

    return () => {
      cancelAnimationFrame(frame);
      releaseMagnet();
      document.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", releaseMagnet);
    };
  }, []);

  return null;
}

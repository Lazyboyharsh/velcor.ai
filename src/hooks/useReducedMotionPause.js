import { useEffect } from "react";

/**
 * Pauses an autoplaying <video> for visitors who have asked their OS to
 * reduce motion. Everyone else sees exactly the same autoplaying video.
 * Pass `dep` when the video element is swapped (e.g. a new `key`).
 */
export default function useReducedMotionPause(videoRef, dep) {
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const video = videoRef.current;
    if (!video) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      video.removeAttribute("autoplay");
      video.pause();
    }
  }, [videoRef, dep]);
}

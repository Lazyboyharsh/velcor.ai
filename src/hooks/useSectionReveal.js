import { useEffect } from "react";

/* Fades up the direct child sections of `ref` as they scroll into view.
   Sections are only hidden by JavaScript, and only when still below the screen,
   so prerendered HTML and search engines always get visible content. */
export default function useSectionReveal(ref) {
  useEffect(() => {
    const root = ref.current;
    if (
      !root ||
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const sections = [...root.querySelectorAll(":scope > section")].filter(
      (el) => el.getBoundingClientRect().top > window.innerHeight
    );
    const timers = [];

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(({ target, isIntersecting, boundingClientRect }) => {
          // Also reveal anything already scrolled past (fast jumps).
          if (!isIntersecting && boundingClientRect.top > 0) return;
          observer.unobserve(target);
          target.setAttribute("data-reveal", "in");
          timers.push(
            setTimeout(() => target.removeAttribute("data-reveal"), 900)
          );
        });
      },
      { rootMargin: "0px 0px -8% 0px" }
    );

    sections.forEach((el) => {
      el.setAttribute("data-reveal", "wait");
      observer.observe(el);
    });

    return () => {
      observer.disconnect();
      timers.forEach(clearTimeout);
      sections.forEach((el) => el.removeAttribute("data-reveal"));
    };
  }, [ref]);
}

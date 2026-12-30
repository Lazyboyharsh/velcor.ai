import { useEffect, useRef, useState } from "react";
import { Volume2 } from "lucide-react";

// Intro video. Plays by itself, muted, once it scrolls into view (browsers
// block autoplay with sound). The file only loads at that point, so it does
// not slow the first page load.
export default function IntroVideo() {
  const videoRef = useRef(null);
  const [soundOn, setSoundOn] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;
    // Visitors who ask for less motion get the cover image and play button.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return undefined;
    }

    let pausedByScroll = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          // Only resume what scrolling paused, never a visitor's own pause.
          if (pausedByScroll) {
            pausedByScroll = false;
            video.play().catch(() => {});
          }
        } else if (!video.paused && video.muted) {
          pausedByScroll = true;
          video.pause();
        }
      },
      { threshold: 0.35 }
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  const turnOnSound = () => {
    const video = videoRef.current;
    video.muted = false;
    video.volume = 1;
    video.currentTime = 0;
    video.play().catch(() => {});
    video.focus({ preventScroll: true });
  };

  return (
    <section
      aria-labelledby="intro-video-title"
      className="bg-[#F6F1E8] px-4 py-14 md:px-6 md:py-20"
    >
      <div className="mx-auto max-w-5xl">
        <h2
          id="intro-video-title"
          className="text-center text-3xl font-semibold tracking-[-0.045em] text-black md:text-5xl"
        >
          See how Velcor{" "}
          <span className="font-serif font-normal italic">works</span>
        </h2>

        <div className="relative mt-8 aspect-video overflow-hidden rounded-[20px] border border-black/10 bg-black shadow-xl shadow-black/10 md:mt-10 md:rounded-[32px]">
          <video
            ref={videoRef}
            src="/videos/velcor-intro.mp4"
            poster="/videos/velcor-intro-poster.webp"
            muted
            loop={!soundOn}
            controls
            playsInline
            preload="none"
            onVolumeChange={(e) =>
              setSoundOn(!e.currentTarget.muted && e.currentTarget.volume > 0)
            }
            aria-label="Velcor.ai introduction video, 66 seconds, with music and on-screen text"
            className="absolute inset-0"
            // Inline because AnimatedWorkflow sets a page-wide video aspect ratio.
            style={{ width: "100%", height: "100%", aspectRatio: "16 / 9" }}
          />

          {!soundOn && (
            <button
              type="button"
              onClick={turnOnSound}
              className="absolute right-2.5 top-2.5 flex items-center gap-2 whitespace-nowrap rounded-full bg-blue-600 px-3 py-1.5 text-[11px] font-semibold text-white shadow-lg shadow-blue-600/40 transition duration-300 hover:scale-105 hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:right-5 sm:top-5 sm:px-5 sm:py-3 sm:text-sm"
            >
              <Volume2 size={16} className="shrink-0" aria-hidden="true" />
              Turn on sound
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

import { useRef } from "react";
import useReducedMotionPause from "../hooks/useReducedMotionPause";

export default function HeroVideoSection() {
  const videoRef = useRef(null);
  useReducedMotionPause(videoRef);

  return (
    <section className="relative bg-[#F6F1E8] py-6 md:py-10 overflow-hidden">
      <div className="max-w-7xl mx-auto px-3 md:px-6">
        {/* Video Container */}
        <div className="relative overflow-hidden rounded-[20px] md:rounded-[40px] border border-gray-200 bg-black">
          
          {/* Video */}
          <video
            ref={videoRef}
            className="w-full h-auto"
            src="/videos/workflow.mp4"
            poster="/videos/workflow-poster.webp"
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            aria-label="Velcor.ai revenue platform connecting outreach, CRM and AI tools"
          />

        
        </div>
      </div>

      <style>{`
        video {
          display: block;
          width: 100%;
          height: auto;
          aspect-ratio: 1920 / 1440;
          object-fit: contain;
        }

        @media (max-width: 768px) {
          video {
            width: 100%;
            height: auto;
          }
        }
      `}</style>
    </section>
  );
}
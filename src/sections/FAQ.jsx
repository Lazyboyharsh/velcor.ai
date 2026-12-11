import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus, ArrowRight } from "lucide-react";
import { faqs } from "../data/faqs";

export default function FAQ() {
  const [open, setOpen] = useState(0);

  return (
    <section id="resources" className="bg-[#f6f1e8] px-5 py-24 md:py-32">
      <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <p className="mb-5 w-fit rounded-full border border-black/10 bg-white/60 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-black/55">
            Questions
          </p>

          <h2 className="text-5xl font-semibold tracking-[-0.06em] text-black md:text-7xl">
            Before we build
            <span className="block font-serif italic font-normal">
              your GTM system
            </span>
          </h2>

          <p className="mt-7 max-w-md text-lg leading-8 text-black/60">
            Straight answers on how Velcor.ai works, who it is for, the industries
            we serve, and what we can automate.
          </p>

          <Link
            to="/schedule-meeting"
            className="group mt-8 inline-flex items-center gap-2 rounded-xl bg-black px-6 py-3.5 text-sm font-semibold text-white transition-all duration-300 hover:bg-blue-600"
          >
            Still have a question? Book a call
            <ArrowRight
              size={15}
              className="transition-transform duration-300 group-hover:translate-x-1"
            />
          </Link>
        </div>

        <div className="space-y-4">
          {faqs.map((item, index) => (
            <div
              key={item.q}
              className="fx-card overflow-hidden rounded-3xl border border-black/10 bg-white/60 shadow-lg shadow-black/5 backdrop-blur"
            >
              <button
                onClick={() => setOpen(open === index ? null : index)}
                aria-expanded={open === index}
                className="flex w-full items-center justify-between gap-5 px-6 py-6 text-left"
              >
                <span className="text-lg font-semibold tracking-tight text-black">
                  {item.q}
                </span>

                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black text-white">
                  <Plus
                    size={18}
                    className={`transition duration-300 ${open === index ? "rotate-45" : ""}`}
                  />
                </span>
              </button>

              <div className="fx-collapse" data-open={open === index}>
                <div>
                  <p className="px-6 pb-6 text-base leading-7 text-black/60">
                    {item.a}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

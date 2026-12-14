import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Loader2 } from "lucide-react";

// Prefer an env variable; the fallback keeps the current behaviour.
const WEB3FORMS_ACCESS_KEY =
  import.meta.env?.VITE_WEB3FORMS_KEY ||
  "c70b2c7c-243d-44d8-adc5-dcfcef157e6f";

// Throwaway inboxes used almost only by spammers. Gmail, Yahoo etc. are allowed.
const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com",
  "10minutemail.com",
  "guerrillamail.com",
  "tempmail.com",
  "temp-mail.org",
  "yopmail.com",
  "trashmail.com",
  "sharklasers.com",
  "getnada.com",
  "throwawaymail.com",
  "maildrop.cc",
  "dispostable.com",
  "fakeinbox.com",
  "mohmal.com",
]);

// Personal mail providers. Allowed as email, but not accepted as a "company website",
// and used to label leads as personal vs work.
const PERSONAL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "yahoo.co.in",
  "outlook.com",
  "hotmail.com",
  "icloud.com",
  "aol.com",
  "proton.me",
  "protonmail.com",
  "live.com",
  "msn.com",
  "rediffmail.com",
  "gmx.com",
  "zoho.com",
]);

const MIN_FILL_TIME_MS = 3000;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const getEmailDomain = (email) =>
  email.split("@")[1]?.toLowerCase().trim();

const normalizeWebsite = (value) => {
  const trimmed = value.trim();
  if (!trimmed) return null;

  try {
    const url = new URL(
      /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
    );

    if (!url.hostname.includes(".")) return null;
    if (PERSONAL_DOMAINS.has(url.hostname.replace(/^www\./, ""))) {
      return null;
    }

    return url.hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
};

export default function Hero() {
  const navigate = useNavigate();
  const words = [
    "pipeline",
    "revenue",
    "sales systems",
    "GTM workflows",
  ];

  const [wordIndex, setWordIndex] = useState(0);

  const [mousePos, setMousePos] = useState({
    x: 50,
    y: 50,
  });

  const sectionRef = useRef(null);
  const mountTime = useRef(0);
  useEffect(() => {
    // start the "too fast to be human" timer once the form is on screen
    mountTime.current = Date.now();
  }, []);

  const [quickForm, setQuickForm] = useState({
    name: "",
    email: "",
    website: "",
  });

  // Honeypot: real visitors never see or fill this field.
  const [honeypot, setHoneypot] = useState("");

  const [quickLoading, setQuickLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const interval = setInterval(() => {
      setWordIndex((prev) => (prev + 1) % words.length);
    }, 1800);

    return () => clearInterval(interval);
  }, [words.length]);

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!sectionRef.current) return;

      const rect = sectionRef.current.getBoundingClientRect();

      setMousePos({
        x: ((e.clientX - rect.left) / rect.width) * 100,
        y: ((e.clientY - rect.top) / rect.height) * 100,
      });
    };

    window.addEventListener("mousemove", handleMouseMove);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, []);

  const longestWord = words.reduce((a, b) =>
    a.length >= b.length ? a : b
  );

  const handleQuickChange = (e) => {
    const { name, value } = e.target;

    if (error) setError("");

    setQuickForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleQuickSubmit = async (e) => {
    e.preventDefault();

    if (quickLoading) return;

    setError("");

    // Bot checks. Pretend success so bots don't learn what failed.
    if (
      honeypot ||
      Date.now() - mountTime.current < MIN_FILL_TIME_MS
    ) {
      navigate("/schedule-meeting");
      return;
    }

    const email = quickForm.email.trim();
    const emailDomain = getEmailDomain(email);

    if (!EMAIL_REGEX.test(email) || !emailDomain) {
      setError("Enter a valid email address.");
      return;
    }

    if (DISPOSABLE_DOMAINS.has(emailDomain)) {
      setError(
        "Temporary email addresses aren't accepted. Use a different email."
      );
      return;
    }

    // Names containing links or digits-only text are almost always spam.
    const cleanName = quickForm.name.trim();
    if (
      cleanName.length < 2 ||
      /https?:\/\/|www\.|<|>/i.test(cleanName) ||
      /^[\d\W]+$/.test(cleanName)
    ) {
      setError("Enter your real name.");
      return;
    }

    const siteDomain = normalizeWebsite(quickForm.website);

    if (!siteDomain) {
      setError(
        "Enter your company website, for example velcor.ai."
      );
      return;
    }

    setQuickLoading(true);

    try {
      const response = await fetch(
        "https://api.web3forms.com/submit",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },

          body: JSON.stringify({
            access_key: WEB3FORMS_ACCESS_KEY,
            subject: "New Quick Call Request - Velcor.ai",
            from_name: "Velcor.ai Website",
            name: quickForm.name.trim(),
            email,
            company_website: siteDomain,
            email_type: PERSONAL_DOMAINS.has(emailDomain)
              ? "personal"
              : "work",
            email_matches_website:
              emailDomain === siteDomain ||
              emailDomain.endsWith("." + siteDomain)
                ? "yes"
                : "no",
            request_type: "Strategy Call Request",
            source: "Velcor.ai Homepage Hero",
            botcheck: "", // Web3Forms' own honeypot field
            message:
              "New strategy call request from the Velcor.ai homepage.",
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to send request."
        );
      }

      setQuickForm({
        name: "",
        email: "",
        website: "",
      });

      navigate("/schedule-meeting");
    } catch (err) {
      setError(
        err.message ||
          "Unable to send request. Please try again."
      );
    } finally {
      setQuickLoading(false);
    }
  };

  const fieldClass =
    "h-[48px] w-full min-w-0 rounded-lg border border-black/10 bg-white/80 px-4 text-xs text-black shadow-sm outline-none placeholder:text-black/35 focus:border-blue-400 md:rounded-none md:border-0 md:bg-transparent md:shadow-none";

  return (
    <section
      ref={sectionRef}
      className="relative min-h-screen overflow-hidden bg-[#f6f1e8] px-5 pb-32 pt-[6.5rem] md:pt-32"
    >
      <style>
        {`
          @keyframes fadeUp {
            from {
              opacity: 0;
              transform: translateY(32px);
            }

            to {
              opacity: 1;
              transform: translateY(0);
            }
          }

          @keyframes orbDrift {
            0%,
            100% {
              transform: translate(0, 0) scale(1);
            }

            40% {
              transform: translate(24px, -18px) scale(1.04);
            }

            70% {
              transform: translate(-16px, 12px) scale(0.97);
            }
          }

          @keyframes pulseRing {
            0%,
            100% {
              box-shadow: 0 0 0 0 rgba(59, 130, 246, 0);
            }

            50% {
              box-shadow: 0 0 0 8px rgba(59, 130, 246, 0.18);
            }
          }

          @keyframes bgWave {
            0% {
              background-position: 0% 50%;
            }

            50% {
              background-position: 100% 50%;
            }

            100% {
              background-position: 0% 50%;
            }
          }

          @keyframes softGlow {
            0%,
            100% {
              opacity: 0.15;
              transform: scale(1);
            }

            50% {
              opacity: 0.25;
              transform: scale(1.05);
            }
          }

          /* the pill fades in, then keeps a soft dark-blue glow */
          .fu-0 {
            animation:
              fadeUp 0.8s 0.05s ease both,
              pilotGlow 3s 1s ease-in-out infinite;
          }

          @keyframes pilotGlow {
            0%,
            100% {
              box-shadow:
                0 4px 14px -4px rgba(30, 58, 138, 0.18),
                0 0 0 0 rgba(30, 58, 138, 0);
            }

            50% {
              box-shadow:
                0 6px 20px -4px rgba(30, 58, 138, 0.28),
                0 0 0 5px rgba(30, 58, 138, 0.08);
            }
          }

          /* light sweep across the pill every few seconds */
          .pilot-pill::after {
            content: "";
            position: absolute;
            inset: 0;
            pointer-events: none;
            background: linear-gradient(
              105deg,
              transparent 40%,
              rgba(255, 255, 255, 0.55) 50%,
              transparent 60%
            );
            transform: translateX(-120%);
            animation: pilotShine 4s 1.4s ease-in-out infinite;
          }

          @keyframes pilotShine {
            0% {
              transform: translateX(-120%);
            }

            45%,
            100% {
              transform: translateX(120%);
            }
          }

          @media (prefers-reduced-motion: reduce) {
            .fu-0 {
              animation: fadeUp 0.8s 0.05s ease both;
            }

            .pilot-pill::after {
              display: none;
            }
          }

          .fu-1 {
            animation: fadeUp 0.8s 0.18s ease both;
          }

          .fu-2 {
            animation: fadeUp 0.8s 0.38s ease both;
          }

          .fu-3 {
            animation: fadeUp 0.8s 0.58s ease both;
          }

          .orb-a {
            animation: orbDrift 9s ease-in-out infinite;
          }

          .orb-b {
            animation: orbDrift 12s 2s ease-in-out infinite reverse;
          }

          .btn-pulse {
            animation: pulseRing 2.8s ease-in-out infinite;
          }

          .bg-wave {
            background: linear-gradient(
              -45deg,
              #f6f1e8,
              #f0e9df,
              #f5ede2,
              #faf5ec
            );

            background-size: 400% 400%;
            animation: bgWave 15s ease infinite;
          }

          .glow-orb {
            transition: all 0.6s cubic-bezier(0.23, 1, 0.32, 1);
          }

          .glow-orb:hover {
            animation: softGlow 3s ease-in-out infinite;
          }

          .hero-container:hover .hover-gradient-bg {
            opacity: 0.4;
          }
        `}
      </style>

      <div className="pointer-events-none absolute inset-0 bg-wave" />

      <div className="hero-container absolute inset-0">
        <div className="hover-gradient-bg absolute inset-0 bg-gradient-to-tr from-amber-100/0 via-orange-100/0 to-blue-100/0 transition-all duration-700 hover:from-amber-100/30 hover:via-orange-100/20 hover:to-blue-100/20" />
      </div>

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="glow-orb absolute -left-20 top-10 h-[400px] w-[400px] rounded-full bg-gradient-to-br from-amber-200/20 to-orange-200/20 blur-3xl" />

        <div className="glow-orb absolute -right-20 bottom-10 h-[450px] w-[450px] rounded-full bg-gradient-to-tl from-blue-100/15 to-indigo-100/15 blur-3xl" />
      </div>

      <div
        className="pointer-events-none absolute inset-0 transition-all duration-700"
        style={{
          background:
            "radial-gradient(640px circle at " +
            mousePos.x +
            "% " +
            mousePos.y +
            "%, rgba(59,130,246,0.06), transparent 65%)",
        }}
      />

      <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_1px_1px,rgba(0,0,0,0.08)_1px,transparent_0)] bg-[size:24px_24px]" />

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="orb-a absolute -left-32 top-20 h-[560px] w-[560px] rounded-full bg-white/30 blur-3xl" />

        <div className="orb-b absolute -right-40 top-28 h-[660px] w-[660px] rounded-full bg-white/35 blur-3xl" />
      </div>

      <div className="relative z-10 mx-auto max-w-4xl text-center">
        {/* Pilot announcement. The section's top padding was reduced by this
            pill's height, so the headline sits where it did before. */}
        {/* Size + margin add up to the same space as before (40+16 on phones,
            48+16 on desktop), so the headline does not move. */}
        <Link
          to="/apply-pilot"
          className="pilot-pill fu-0 group relative mx-auto mb-4 inline-flex h-10 items-center gap-3 overflow-hidden rounded-full border border-blue-900/15 bg-white/85 pl-4 pr-1.5 text-[13px] font-semibold text-black/80 backdrop-blur transition-colors duration-300 hover:border-blue-900/30 hover:bg-white md:h-12 md:gap-3.5 md:pl-5 md:pr-2 md:text-[15px]"
        >
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-800 opacity-70 motion-reduce:hidden" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-green-900 ring-2 ring-blue-900/15" />
          </span>
          <span className="tracking-[-0.01em]">
            <span className="hidden sm:inline">Now accepting </span>
            <span className="sm:hidden">Now open: </span>
            <span className="text-blue-900">pilot applications</span>
          </span>
          <span className="flex h-7 items-center gap-1 rounded-full bg-black px-3 text-xs font-semibold text-white transition-colors duration-300 group-hover:bg-blue-900 md:h-8 md:px-3.5 md:text-[13px]">
            Apply
            <ArrowRight size={13} className="transition-transform duration-300 group-hover:translate-x-0.5" />
          </span>
        </Link>

        <h1 className="fu-1 mx-auto max-w-3xl font-semibold tracking-[-0.045em] text-black">
          <span className="block text-[1.8rem] leading-[1.3] sm:text-4xl md:text-5xl lg:text-[3.5rem]">
            Go-to-market systems
          </span>

          <span className="mt-3 block font-serif text-[1.8rem] font-normal italic leading-[1.3] tracking-[-0.04em] sm:text-4xl md:text-5xl lg:text-[3.5rem]">
            for predictable
          </span>

          <span className="relative mt-4 block text-[1.8rem] leading-[1.3] sm:text-4xl md:text-5xl lg:text-[3.5rem]">
            <span className="invisible font-serif font-normal italic tracking-[-0.04em] text-blue-600">
              {longestWord}
            </span>

            {words.map((word, index) => (
              <span
                key={word}
                className="absolute inset-0 flex items-center justify-center font-serif font-normal italic tracking-[-0.04em] text-blue-600 transition-all duration-[400ms] ease-out"
                style={{
                  opacity: index === wordIndex ? 1 : 0,

                  transform:
                    index === wordIndex
                      ? "translateY(0)"
                      : "translateY(14px)",
                }}
              >
                {word}
              </span>
            ))}
          </span>
        </h1>

        <p className="fu-2 mx-auto mt-8 max-w-xl text-sm leading-6 text-black/50 sm:text-base sm:leading-7">
          Combining AI workflows with human expertise to implement
          end-to-end outbound, RevOps and content systems that create
          qualified pipeline.
        </p>

        <div className="fu-3 mx-auto mt-12 w-full max-w-2xl">
          <form
            onSubmit={handleQuickSubmit}
            noValidate
            className="flex flex-col gap-3"
          >
            {/* Honeypot field, hidden from people and screen readers */}
            <input
              type="text"
              name="company_fax"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="absolute -left-[9999px] h-0 w-0 opacity-0"
            />

            <div className="flex flex-col gap-3 md:grid md:grid-cols-3 md:gap-0 md:divide-x md:divide-black/10 md:overflow-hidden md:rounded-xl md:border md:border-black/10 md:bg-white/80 md:shadow-lg md:shadow-black/5 md:ring-1 md:ring-white/50 md:backdrop-blur-sm md:transition-all md:duration-500 md:focus-within:border-blue-200 md:focus-within:bg-white/90 md:hover:shadow-xl">
              <input
                type="text"
                name="name"
                required
                autoComplete="name"
                value={quickForm.name}
                onChange={handleQuickChange}
                placeholder="Full name"
                className={fieldClass}
              />

              <input
                type="email"
                name="email"
                required
                autoComplete="email"
                value={quickForm.email}
                onChange={handleQuickChange}
                placeholder="Email"
                className={fieldClass}
              />

              <input
                type="text"
                name="website"
                required
                autoComplete="url"
                inputMode="url"
                value={quickForm.website}
                onChange={handleQuickChange}
                placeholder="Company website"
                className={fieldClass}
              />
            </div>

            <button
              type="submit"
              disabled={quickLoading}
              className="btn-pulse group/btn mx-auto flex h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-blue-500 px-8 text-xs font-semibold text-white shadow-md shadow-blue-500/15 transition-all duration-300 hover:scale-[1.02] hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-70 md:w-auto"
            >
              {quickLoading ? (
                <>
                  <Loader2
                    size={14}
                    className="animate-spin"
                  />

                  Sending...
                </>
              ) : (
                <>
                  Request call

                  <ArrowRight
                    size={12}
                    className="transition-transform duration-300 group-hover/btn:translate-x-1"
                  />
                </>
              )}
            </button>

            {error && (
              <p
                role="alert"
                className="text-xs text-red-600"
              >
                {error}
              </p>
            )}
          </form>
        </div>
      </div>
    </section>
  );
}
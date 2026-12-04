import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  CalendarDays,
  RotateCcw,
} from "lucide-react";
import Seo from "../components/Seo";
import Navbar from "../components/Navbar";
import Footer from "../sections/Footer";

/* ================================================================== */
/* Config                                                              */
/* ================================================================== */

// Same Web3Forms key as the other forms, so applications land in the same Gmail.
const WEB3FORMS_ACCESS_KEY =
  import.meta.env?.VITE_WEB3FORMS_KEY ||
  "c70b2c7c-243d-44d8-adc5-dcfcef157e6f";

const CALENDLY_URL = "https://calendly.com/velcor-ai-team/30min";
const LINKEDIN_URL = "https://www.linkedin.com/company/velcor";
const CONTACT_EMAIL = "team@velcor.ai";
const MIN_FILL_TIME_MS = 8000;

const REVENUE_OPTIONS = ["Under $250K", "$250K–$1M", "$1M–$5M", "$5M+"];
const DEAL_VALUE_OPTIONS = ["Under $2K", "$2K–$10K", "$10K–$50K", "$50K+"];
const FOCUS_OPTIONS = [
  "Outbound lead generation",
  "CRM & RevOps automation",
  "AI sales workflows",
  "Full GTM system",
  "Others"
];
const BUDGET_OPTIONS = ["$0K–$2K", "$2K–$4K", "$4K–$6K","$6K–$10K", "$10K+"];
const TIMELINE_OPTIONS = ["ASAP", "Within 30 days", "1–3 months", "Just exploring"];

/**
 * QUALIFICATION RULES
 * An applicant is a fit only if every rule passes. Only qualified applications
 * are emailed. To change who qualifies, edit the REJECTED_* lists below.
 * Each value must match an option above exactly (copy-paste it, the dashes are "–").
 */
const REJECTED_REVENUE = ["Under $250K"];
const REJECTED_BUDGETS = ["$0K–$2K"];

const QUALIFICATION_RULES = [
  (a) => a.b2b === "Yes",
  (a) => !REJECTED_REVENUE.includes(a.revenue),
  (a) => !REJECTED_BUDGETS.includes(a.budget),
];

// Safety net: if an option is renamed, a rule pointing at the old name would
// silently stop rejecting anyone. Warn in the browser console when that happens.
if (typeof window !== "undefined") {
  [
    [REJECTED_REVENUE, REVENUE_OPTIONS, "REJECTED_REVENUE"],
    [REJECTED_BUDGETS, BUDGET_OPTIONS, "REJECTED_BUDGETS"],
  ].forEach(([rejected, options, name]) =>
    rejected
      .filter((value) => !options.includes(value))
      .forEach((value) =>
        console.warn(`[ApplyPilot] ${name} contains "${value}", which is not an answer option, so it rejects nobody.`)
      )
  );
}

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
]);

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

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const STEPS = [
  {
    label: "Your business",
    title: "Tell us about your business",
    subtitle: "Three quick questions so we know if a pilot is the right fit.",
  },
  {
    label: "Your goals",
    title: "What should the pilot achieve?",
    subtitle: "This helps us scope a pilot around your pipeline goals.",
  },
  {
    label: "About you",
    title: "Good news, you qualify. Who should we contact?",
    subtitle: "We review every application personally within 24 hours.",
  },
  {
    label: "Your company",
    title: "Last step: your company and ideal customer",
    subtitle: "The more specific you are, the sharper your pilot plan.",
  },
];

const INITIAL_ANSWERS = {
  b2b: "",
  revenue: "",
  dealValue: "",
  focus: "",
  budget: "",
  timeline: "",
  firstName: "",
  lastName: "",
  email: "",
  title: "",
  company: "",
  website: "",
  icp: "",
  notes: "",
};

/* ================================================================== */
/* Helpers                                                             */
/* ================================================================== */

const getEmailDomain = (email) => email.split("@")[1]?.toLowerCase().trim();

const cleanHost = (value) => {
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    if (!url.hostname.includes(".")) return null;
    return url.hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
};

const hasLinkOrTags = (text) => /https?:\/\/|www\.|<|>/i.test(text);

const isQualified = (answers) => QUALIFICATION_RULES.every((rule) => rule(answers));

const inputClass =
  "h-[52px] w-full min-w-0 rounded-xl border border-black/10 bg-white px-4 text-sm text-black outline-none transition placeholder:text-black/30 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15";

const labelClass = "mb-1.5 block text-xs font-semibold text-black/80";

const chipClass = (active) =>
  "rounded-full border px-4 py-2.5 text-xs font-medium transition focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/20 " +
  (active
    ? "border-blue-600 bg-blue-600 text-white shadow-md shadow-blue-600/20"
    : "border-black/10 bg-white text-black/70 hover:border-blue-300 hover:text-black");

/* One question with chip answers */
function ChipQuestion({ legend, options, value, onSelect }) {
  return (
    <fieldset>
      <legend className={labelClass}>{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            aria-pressed={value === opt}
            onClick={() => onSelect(opt)}
            className={chipClass(value === opt)}
          >
            {opt}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/* ================================================================== */
/* Page                                                                */
/* ================================================================== */

export default function ApplyPilot() {
  const [step, setStep] = useState(0);
  // "form" | "notFit" | "done"
  const [stage, setStage] = useState("form");
  const [answers, setAnswers] = useState(INITIAL_ANSWERS);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [honeypot, setHoneypot] = useState("");
  const startedAt = useRef(0);
  const cardRef = useRef(null);
  const firstRender = useRef(true);

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  // Keep the card in view when moving between steps (matters on phones).
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const card = cardRef.current;
    if (card && card.getBoundingClientRect().top < 80) {
      card.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [step, stage]);

  const update = (name, value) => {
    if (error) setError("");
    setAnswers((a) => ({ ...a, [name]: value }));
  };

  const handleChange = (e) => update(e.target.name, e.target.value);

  const validateStep = () => {
    const a = answers;
    if (step === 0) {
      if (!a.b2b) return "Tell us whether you sell to businesses.";
      if (!a.revenue) return "Pick your annual revenue range.";
      if (!a.dealValue) return "Pick your average customer value.";
    }
    if (step === 1) {
      if (!a.focus) return "Pick what you want the pilot to focus on.";
      if (!a.budget) return "Pick a monthly budget range.";
      if (!a.timeline) return "Pick when you'd like to start.";
    }
    if (step === 2) {
      const first = a.firstName.trim();
      if (first.length < 2 || a.lastName.trim().length < 1)
        return "Enter your first and last name.";
      if (hasLinkOrTags(first + a.lastName) || /^[\d\W]+$/.test(first))
        return "Enter your real name.";
      const email = a.email.trim();
      const domain = getEmailDomain(email);
      if (!EMAIL_REGEX.test(email) || !domain) return "Enter a valid email address.";
      if (DISPOSABLE_DOMAINS.has(domain))
        return "Temporary email addresses aren't accepted. Use your work email.";
      if (a.title.trim().length < 2) return "Enter your job title.";
    }
    if (step === 3) {
      if (a.company.trim().length < 2) return "Enter your company name.";
      if (hasLinkOrTags(a.company)) return "Company name can't contain links.";
      if (!cleanHost(a.website))
        return "Enter your company website, for example velcor.ai.";
      if (a.icp.trim().length < 10)
        return "Describe your ideal customer in a sentence or two.";
      if (hasLinkOrTags(a.icp) || hasLinkOrTags(a.notes))
        return "Please remove links from your answers.";
    }
    return "";
  };

  const submit = async () => {
    // Bot checks: hidden field filled, or the whole form done faster than a human could.
    // Pretend success so bots learn nothing.
    if (honeypot || Date.now() - startedAt.current < MIN_FILL_TIME_MS) {
      setStage("done");
      return;
    }

    const a = answers;
    const email = a.email.trim();
    const emailDomain = getEmailDomain(email);
    const siteDomain = cleanHost(a.website);
    const name = `${a.firstName.trim()} ${a.lastName.trim()}`;

    setLoading(true);
    try {
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          access_key: WEB3FORMS_ACCESS_KEY,
          subject: `New Pilot Application (Qualified) - ${a.company.trim()} - Velcor.ai`,
          from_name: "Velcor.ai Pilot Application",
          name,
          email,
          job_title: a.title.trim(),
          company: a.company.trim(),
          company_website: siteDomain,
          sells_b2b: a.b2b,
          annual_revenue: a.revenue,
          average_customer_value: a.dealValue,
          pilot_focus: a.focus,
          monthly_budget: a.budget,
          start_timeline: a.timeline,
          ideal_customer: a.icp.trim(),
          additional_notes: a.notes.trim() || "None",
          email_type: PERSONAL_DOMAINS.has(emailDomain) ? "personal" : "work",
          email_matches_website:
            emailDomain === siteDomain || emailDomain.endsWith("." + siteDomain)
              ? "yes"
              : "no",
          qualification: "Pre-approved (meets all pilot criteria)",
          source: "Velcor.ai Apply for Pilot page",
          botcheck: "",
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to send your application.");
      }
      setStage("done");
    } catch (err) {
      setError(err.message || "Unable to send your application. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleNext = (e) => {
    e.preventDefault();
    if (loading) return;

    const problem = validateStep();
    if (problem) {
      setError(problem);
      return;
    }
    setError("");

    // Eligibility is decided after the two qualification steps.
    if (step === 1 && !isQualified(answers)) {
      setStage("notFit");
      return;
    }

    if (step < STEPS.length - 1) {
      setStep((s) => s + 1);
      return;
    }

    submit();
  };

  const handleBack = () => {
    setError("");
    setStep((s) => Math.max(0, s - 1));
  };

  const restart = () => {
    setStage("form");
    setStep(0);
    setError("");
  };

  const calendlyUrl =
    `${CALENDLY_URL}?hide_gdpr_banner=1&background_color=ffffff&text_color=111111&primary_color=3b82f6` +
    `&name=${encodeURIComponent(`${answers.firstName.trim()} ${answers.lastName.trim()}`.trim())}` +
    `&email=${encodeURIComponent(answers.email.trim())}`;

  const current = STEPS[step];

  return (
    <main className="min-h-screen bg-[#f6f1e8] text-black">
      <Seo
        title="Apply for a Pilot Campaign"
        description="Apply for a Velcor.ai proof-of-value pilot: a focused 30-45 day campaign built around your offer and ICP. Answer a few questions to see if you qualify."
        path="/apply-pilot"
        breadcrumbs={[{ name: "Apply for a Pilot", path: "/apply-pilot" }]}
      />
      <Navbar />

      <section className="relative overflow-hidden px-5 pb-20 pt-32 md:pt-40">
        <div className="absolute inset-0 opacity-[0.35] bg-[radial-gradient(circle_at_1px_1px,rgba(0,0,0,0.12)_1px,transparent_0)] bg-[size:22px_22px]" />

        <div className="relative z-10 mx-auto max-w-7xl">
          <Link
            to="/"
            className="mb-7 inline-flex items-center gap-2 text-sm font-medium text-black/55 transition hover:text-black"
          >
            <ArrowLeft size={16} /> Back to home
          </Link>

          <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
            {/* ---------------- LEFT: pitch ---------------- */}
            <div className="lg:sticky lg:top-28">
              <p className="mb-5 w-fit rounded-full border border-black/10 bg-white/60 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-black/55">
                Pilot Campaign
              </p>

              <h1 className="text-[clamp(2.6rem,5.5vw,5rem)] font-semibold leading-[.95] tracking-[-0.06em]">
                Apply for a
                <span className="block font-serif font-normal italic">
                  pilot campaign.
                </span>
              </h1>

              <p className="mt-6 max-w-lg text-base leading-8 text-black/60">
                A focused 30–45 day proof-of-value pilot built around your offer
                and ICP, so you see the system work before any long-term
                commitment. We take on a limited number of pilots each month.
              </p>

              {/* phones: the form sits below this column, so offer a shortcut */}
              <a
                href="#pilot-application"
                className="group mt-7 inline-flex min-h-12 items-center gap-2 rounded-xl bg-black px-6 text-sm font-semibold text-white transition hover:bg-blue-500 lg:hidden"
              >
                Start my application
                <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
              </a>

              {/* how it works */}
              <ol className="mt-9 grid gap-3">
                {[
                  ["01", "Apply", "2 minutes. Answer a few questions about your business."],
                  ["02", "Strategy call", "30 minutes to map your ICP, offer and pilot plan."],
                  ["03", "Pilot goes live", "We build and launch your campaign and report weekly."],
                ].map(([num, title, text]) => (
                  <li
                    key={num}
                    className="flex gap-4 rounded-2xl border border-black/10 bg-white/60 p-4 backdrop-blur"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black text-xs font-semibold text-white">
                      {num}
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-black">{title}</span>
                      <span className="mt-0.5 block text-sm leading-6 text-black/55">{text}</span>
                    </span>
                  </li>
                ))}
              </ol>

              <div className="mt-6 rounded-3xl border border-black/10 bg-white/60 p-2 backdrop-blur">
                <p className="px-4 pb-1 pt-3 text-xs font-semibold uppercase tracking-[0.15em] text-black/40">
                  Your pilot includes
                </p>
                <ul className="divide-y divide-black/5">
                  {[
                    "Signal-based lead list built for your ICP",
                    "AI-personalized outbound sequence",
                    "CRM workflow and pipeline tracking",
                    "Weekly optimization and reporting",
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-3 px-4 py-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-500 text-white">
                        <Check size={13} />
                      </span>
                      <span className="text-[15px] font-medium text-black/75">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* ---------------- RIGHT: application card ---------------- */}
            <div
              ref={cardRef}
              id="pilot-application"
              className="scroll-mt-28 rounded-[2rem] border border-black/10 bg-white/70 p-6 shadow-2xl shadow-black/10 backdrop-blur sm:p-10"
            >
              {stage === "form" && (
                <form onSubmit={handleNext} noValidate className="relative flex flex-col">
                  {/* honeypot */}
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

                  {/* progress */}
                  <div className="flex items-center gap-4">
                    <div
                      className="flex flex-1 gap-1.5"
                      role="progressbar"
                      aria-label="Application progress"
                      aria-valuemin={1}
                      aria-valuemax={STEPS.length}
                      aria-valuenow={step + 1}
                    >
                      {STEPS.map((s, i) => (
                        <span
                          key={s.label}
                          className={
                            "h-1 flex-1 rounded-full transition-colors duration-500 " +
                            (i <= step ? "bg-blue-600" : "bg-black/10")
                          }
                        />
                      ))}
                    </div>
                    <span className="text-xs tabular-nums text-black/45">
                      {step + 1} / {STEPS.length}
                    </span>
                  </div>

                  <p className="mt-7 text-xs font-semibold uppercase tracking-[0.15em] text-blue-600">
                    Step {step + 1} · {current.label}
                  </p>

                  <h2 className="mt-2 max-w-lg text-[1.65rem] font-semibold leading-[1.2] tracking-[-0.035em] text-black sm:text-[2rem]">
                    {current.title}
                  </h2>
                  <p className="mt-3 max-w-lg text-sm leading-6 text-black/55">
                    {current.subtitle}
                  </p>

                  <div key={step} className="mt-8 animate-[pilotStep_0.35s_ease_both]">
                    {step === 0 && (
                      <div className="space-y-7">
                        <ChipQuestion
                          legend="Do you sell to other businesses (B2B)?"
                          options={["Yes", "No"]}
                          value={answers.b2b}
                          onSelect={(v) => update("b2b", v)}
                        />
                        <ChipQuestion
                          legend="What is your annual revenue?"
                          options={REVENUE_OPTIONS}
                          value={answers.revenue}
                          onSelect={(v) => update("revenue", v)}
                        />
                        <ChipQuestion
                          legend="What is your average customer value (lifetime)?"
                          options={DEAL_VALUE_OPTIONS}
                          value={answers.dealValue}
                          onSelect={(v) => update("dealValue", v)}
                        />
                      </div>
                    )}

                    {step === 1 && (
                      <div className="space-y-7">
                        <ChipQuestion
                          legend="What should the pilot focus on?"
                          options={FOCUS_OPTIONS}
                          value={answers.focus}
                          onSelect={(v) => update("focus", v)}
                        />
                        <ChipQuestion
                          legend="What monthly budget can you put behind growth?"
                          options={BUDGET_OPTIONS}
                          value={answers.budget}
                          onSelect={(v) => update("budget", v)}
                        />
                        <ChipQuestion
                          legend="When would you like to start?"
                          options={TIMELINE_OPTIONS}
                          value={answers.timeline}
                          onSelect={(v) => update("timeline", v)}
                        />
                      </div>
                    )}

                    {step === 2 && (
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label htmlFor="ap-first" className={labelClass}>First name</label>
                          <input id="ap-first" name="firstName" type="text" autoComplete="given-name" value={answers.firstName} onChange={handleChange} placeholder="Sara" className={inputClass} />
                        </div>
                        <div>
                          <label htmlFor="ap-last" className={labelClass}>Last name</label>
                          <input id="ap-last" name="lastName" type="text" autoComplete="family-name" value={answers.lastName} onChange={handleChange} placeholder="Bennett" className={inputClass} />
                        </div>
                        <div>
                          <label htmlFor="ap-email" className={labelClass}>Work email</label>
                          <input id="ap-email" name="email" type="email" autoComplete="email" value={answers.email} onChange={handleChange} placeholder="sara@yourcompany.com" className={inputClass} />
                        </div>
                        <div>
                          <label htmlFor="ap-title" className={labelClass}>Job title</label>
                          <input id="ap-title" name="title" type="text" autoComplete="organization-title" value={answers.title} onChange={handleChange} placeholder="Head of Sales" className={inputClass} />
                        </div>
                      </div>
                    )}

                    {step === 3 && (
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label htmlFor="ap-company" className={labelClass}>Company</label>
                          <input id="ap-company" name="company" type="text" autoComplete="organization" value={answers.company} onChange={handleChange} placeholder="Acme SaaS" className={inputClass} />
                        </div>
                        <div>
                          <label htmlFor="ap-site" className={labelClass}>Company website</label>
                          <input id="ap-site" name="website" type="text" inputMode="url" autoComplete="url" value={answers.website} onChange={handleChange} placeholder="acme.com" className={inputClass} />
                        </div>
                        <div className="sm:col-span-2">
                          <label htmlFor="ap-icp" className={labelClass}>
                            Who is your ideal customer? Roles, industries, company size
                          </label>
                          <textarea id="ap-icp" name="icp" rows={3} value={answers.icp} onChange={handleChange} placeholder="e.g. CROs and VPs of Sales at US B2B SaaS companies with 50–500 employees" className={inputClass + " h-auto resize-none py-3.5 leading-6"} />
                        </div>
                        <div className="sm:col-span-2">
                          <label htmlFor="ap-notes" className={labelClass}>
                            Anything else we should know? <span className="font-normal text-black/40">(optional)</span>
                          </label>
                          <textarea id="ap-notes" name="notes" rows={3} value={answers.notes} onChange={handleChange} placeholder="Current tools, what you've tried, targets for the pilot..." className={inputClass + " h-auto resize-none py-3.5 leading-6"} />
                        </div>
                      </div>
                    )}
                  </div>

                  {error && (
                    <p role="alert" className="mt-5 text-xs text-red-600">
                      {error}
                    </p>
                  )}

                  <div className="mt-9 flex items-center gap-3">
                    {step > 0 && (
                      <button
                        type="button"
                        onClick={handleBack}
                        disabled={loading}
                        className="flex h-12 items-center gap-2 rounded-full bg-black/5 px-6 text-sm font-semibold text-black/70 transition hover:bg-black/10 disabled:opacity-60"
                      >
                        <ArrowLeft size={14} />
                        Back
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={loading}
                      className="group/btn flex h-12 items-center gap-2 rounded-full bg-blue-600 px-7 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      {loading ? (
                        <>
                          <Loader2 size={14} className="animate-spin" />
                          Sending...
                        </>
                      ) : (
                        <>
                          {step === 1
                            ? "Check eligibility"
                            : step === STEPS.length - 1
                              ? "Submit application"
                              : "Next"}
                          <ArrowRight size={14} className="transition-transform group-hover/btn:translate-x-1" />
                        </>
                      )}
                    </button>
                  </div>

                  <p className="mt-6 text-xs text-black/40">
                    No commitment. Your details are only used to review your application.
                  </p>
                </form>
              )}

              {stage === "notFit" && (
                <div className="animate-[pilotStep_0.35s_ease_both] py-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.15em] text-black/40">
                    Thanks for applying
                  </p>
                  <h2 className="mt-3 max-w-lg text-[1.65rem] font-semibold leading-[1.2] tracking-[-0.035em] text-black sm:text-[2rem]">
                    A pilot isn&apos;t the right fit just yet.
                  </h2>
                  <p className="mt-4 max-w-lg text-sm leading-7 text-black/55">
                    Based on your answers, we can&apos;t run a pilot that would
                    deliver real results for you right now. In the meantime, we
                    share our best outbound and RevOps playbooks for free.
                  </p>

                  <div className="mt-8 flex flex-wrap gap-3">
                    <Link
                      to="/blog"
                      className="group/btn flex h-12 items-center gap-2 rounded-full bg-blue-600 px-7 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700"
                    >
                      Read our playbooks
                      <ArrowRight size={14} className="transition-transform group-hover/btn:translate-x-1" />
                    </Link>
                    <a
                      href={LINKEDIN_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex h-12 items-center rounded-full bg-black/5 px-7 text-sm font-semibold text-black/70 transition hover:bg-black/10"
                    >
                      Follow us on LinkedIn
                    </a>
                  </div>

                  <div className="mt-8 border-t border-black/10 pt-6 text-sm text-black/55">
                    Think we got it wrong? Email{" "}
                    <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-black underline underline-offset-2">
                      {CONTACT_EMAIL}
                    </a>{" "}
                    and we&apos;ll take a second look.
                    <button
                      type="button"
                      onClick={restart}
                      className="mt-4 flex items-center gap-2 text-sm font-semibold text-black/70 transition hover:text-black"
                    >
                      <RotateCcw size={14} />
                      Change my answers
                    </button>
                  </div>
                </div>
              )}

              {stage === "done" && (
                <div className="animate-[pilotStep_0.35s_ease_both]">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-600 text-white">
                    <Check size={22} />
                  </span>
                  <h2 className="mt-5 max-w-lg text-[1.65rem] font-semibold leading-[1.2] tracking-[-0.035em] text-black sm:text-[2rem]">
                    Your application is pre-approved.
                  </h2>
                  <p className="mt-3 max-w-lg text-sm leading-7 text-black/55">
                    Last step: book your 30-minute pilot strategy call below. We&apos;ll
                    come prepared with a first draft of your pilot plan
                    {answers.company.trim() ? ` for ${answers.company.trim()}` : ""}.
                  </p>



                  <div className="mt-7 overflow-hidden rounded-2xl border border-black/10 bg-white">
                    <iframe
                      title="Book your Velcor.ai pilot strategy call"
                      src={calendlyUrl}
                      className="h-[700px] w-full border-0"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <Footer />

      <style>
        {`
          @keyframes pilotStep {
            from { opacity: 0; transform: translateX(14px); }
            to { opacity: 1; transform: translateX(0); }
          }
          @media (prefers-reduced-motion: reduce) {
            [class*="pilotStep"] { animation: none !important; }
          }
        `}
      </style>
    </main>
  );
}

import { useParams, Link, Navigate } from "react-router-dom";
import { Fragment, useEffect, useMemo, useState } from "react";

import Navbar from "../components/Navbar";
import Footer from "../sections/Footer";
import Seo, { SITE_URL } from "../components/Seo";
import { blogPosts } from "../data/blogData";
import { parseArticle, parseInline, readTime, relatedTo } from "../utils/blog";

// Article text with its links; internal links stay inside the app.
function RichText({ text }) {
  return parseInline(text).map((part, i) => {
    if (!part.href) return part.text;
    const className =
      "font-medium text-blue-600 underline decoration-blue-600/30 underline-offset-4 transition hover:decoration-blue-600";
    return part.href.startsWith("/") ? (
      <Link key={i} to={part.href} className={className}>
        {part.text}
      </Link>
    ) : (
      <a key={i} href={part.href} target="_blank" rel="noopener noreferrer" className={className}>
        {part.text}
      </a>
    );
  });
}

// Convert a loose "May 2026" style date into an ISO date for structured data.
const MONTHS = {
  january: "01", february: "02", march: "03", april: "04", may: "05", june: "06",
  july: "07", august: "08", september: "09", october: "10", november: "11", december: "12",
};
function toIsoDate(dateStr) {
  if (!dateStr) return undefined;
  const parts = String(dateStr).trim().toLowerCase().split(/\s+/);
  const month = parts.find((p) => MONTHS[p]);
  const year = parts.find((p) => /^\d{4}$/.test(p));
  if (year && month) return `${year}-${MONTHS[month]}-01`;
  if (year) return `${year}-01-01`;
  return undefined;
}

// "2026-12-28" -> "December 2026"
function monthYear(iso) {
  const [year, month] = iso.split("-");
  const name = Object.keys(MONTHS).find((m) => MONTHS[m] === month);
  return `${name[0].toUpperCase()}${name.slice(1)} ${year}`;
}

import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Calendar,
  Calculator,
  Check,
  ChevronDown,
  Lightbulb,
  Link2,
  Info,
} from "lucide-react";

const CALLOUT_ICONS = { Tip: Lightbulb, Formula: Calculator };

// Mid-article call to action, matched to the article's topic.
const TOPIC_CTA = {
  Outbound: {
    title: "Want to test outbound for your offer?",
    text: "Apply for a 30-day pilot. We build the list, sequences and CRM workflow, then report weekly.",
    to: "/apply-pilot",
    label: "Apply for a pilot",
  },
  "CRM & RevOps": {
    title: "Not sure your CRM is ready for automation?",
    text: "Book a free revenue audit and we'll review your pipeline, data and workflows with you.",
    to: "/schedule-meeting",
    label: "Book a free audit",
  },
  default: {
    title: "Building your own deal flow?",
    text: "Talk to us about founder-direct sourcing systems, from market mapping to CRM.",
    to: "/schedule-meeting",
    label: "Book a strategy call",
  },
};

function LinkedInIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.23 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.46c.98 0 1.77-.77 1.77-1.73V1.73C24 .77 23.21 0 22.23 0Z" />
    </svg>
  );
}

function XIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18.9 1.15h3.68l-8.04 9.19L24 22.85h-7.4l-5.8-7.58-6.63 7.58H.49l8.6-9.83L0 1.15h7.59l5.24 6.93 6.07-6.93Zm-1.29 19.5h2.04L6.48 3.24H4.3L17.6 20.65Z" />
    </svg>
  );
}

function ShareButtons({ url, title }) {
  const [copied, setCopied] = useState(false);
  const button =
    "flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-white/70 text-black/60 transition hover:border-black hover:bg-black hover:text-white";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked; nothing to do */
    }
  };

  return (
    <div className="flex items-center gap-2">
      <span className="mr-1 text-sm text-black/45">Share</span>
      <a
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on LinkedIn"
        className={button}
      >
        <LinkedInIcon />
      </a>
      <a
        href={`https://x.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on X"
        className={button}
      >
        <XIcon />
      </a>
      <button
        type="button"
        onClick={copy}
        aria-label="Copy link"
        className={button}
      >
        {copied ? <Check size={15} /> : <Link2 size={15} />}
      </button>
      <span role="status" className="sr-only">
        {copied ? "Link copied" : ""}
      </span>
      {copied && <span className="text-xs text-black/50">Copied</span>}
    </div>
  );
}

export default function BlogPost() {
  const { slug } = useParams();

  const [progress, setProgress] = useState(0);
  const [activeId, setActiveId] = useState("");

  const post = blogPosts.find((p) => p.slug === slug);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  useEffect(() => {
    const updateProgress = () => {
      const scrollTop = window.scrollY;

      const docHeight =
        document.documentElement.scrollHeight -
        window.innerHeight;

      const progressValue =
        docHeight > 0
          ? (scrollTop / docHeight) * 100
          : 0;

      setProgress(progressValue);

      // Highlight the contents entry for the section being read:
      // the last heading that has passed the top third of the screen.
      let current = "";
      for (const heading of document.querySelectorAll("article h2[id]")) {
        if (heading.getBoundingClientRect().top > window.innerHeight * 0.3) break;
        current = heading.id;
      }
      setActiveId(current);
    };

    updateProgress();

    window.addEventListener("scroll", updateProgress);

    return () =>
      window.removeEventListener(
        "scroll",
        updateProgress
      );
  }, []);

  const blocks = useMemo(
    () => (post ? parseArticle(post.content) : []),
    [post]
  );

  if (!post) {
    return <Navigate to="/blog" replace />;
  }

  const sections = blocks.filter((block) => block.type === "h2");
  const midHeading = sections[Math.floor(sections.length / 2)];
  const cta = TOPIC_CTA[post.category] || TOPIC_CTA.default;
  const pageUrl = `${SITE_URL}/blog/${post.slug}`;
  const relatedPosts = relatedTo(post, blogPosts);

  return (
    <main className="min-h-screen bg-[#f6f1e8] text-black">
      <Seo
        title={post.title}
        description={post.excerpt}
        path={`/blog/${post.slug}`}
        image={`${SITE_URL}${post.ogImage}`}
        type="article"
        article={{
          publishedTime: toIsoDate(post.date),
          modifiedTime: post.updated,
          section: post.category,
          wordCount: post.content.split(/\s+/).filter(Boolean).length,
        }}
        breadcrumbs={[
          { name: "Blog", path: "/blog" },
          { name: post.title, path: `/blog/${post.slug}` },
        ]}
      />
      {/* Reading Progress */}
      <div className="fixed left-0 top-0 z-[9999] h-[3px] w-full bg-black/5">
        <div
          className="h-full bg-blue-500 transition-all duration-150"
          style={{
            width: `${progress}%`,
          }}
        />
      </div>

      <Navbar />

      {/* HERO */}

      <section className="relative overflow-hidden border-b border-black/10 pt-40 pb-20">
        <div className="absolute inset-0 opacity-[0.25] bg-[radial-gradient(circle_at_1px_1px,rgba(0,0,0,0.12)_1px,transparent_0)] bg-[size:22px_22px]" />

        <div className="relative z-10 mx-auto max-w-6xl px-6">
          <Link
            to="/blog"
            className="inline-flex items-center gap-2 text-sm text-black/50 transition hover:text-black"
          >
            <ArrowLeft size={14} />
            Back to Blog
          </Link>

          <div className="mt-10">
            <span className="inline-flex rounded-full border border-black/10 bg-white/70 px-4 py-2 text-xs font-semibold uppercase tracking-[0.15em] text-black/70">
              {post.category}
            </span>

            <h1 className="mt-8 max-w-5xl text-5xl font-semibold tracking-[-0.06em] text-black md:text-7xl">
              {post.title}
            </h1>

            <p className="mt-8 max-w-3xl text-lg leading-8 text-black/60">
              {post.excerpt}
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-6">
            <div className="flex flex-wrap gap-6 text-sm text-black/45">
              <span className="flex items-center gap-2">
                <Clock size={14} />
                {readTime(post)}
              </span>

              <span className="flex items-center gap-2">
                <Calendar size={14} />
                {post.updated ? `Updated ${monthYear(post.updated)}` : post.date}
              </span>
            </div>

            <ShareButtons url={pageUrl} title={post.title} />
            </div>
          </div>
        </div>
      </section>

      {/* CONTENT */}

      <section className="px-6 py-20">
        <div className="mx-auto grid max-w-6xl gap-16 lg:grid-cols-[260px_1fr]">
          {/* TOC */}

          <aside className="hidden lg:block">
            <div className="sticky top-28 rounded-[2rem] border border-black/10 bg-white/60 p-6 shadow-xl shadow-black/5 backdrop-blur-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-black/40">
                Contents
              </p>

              <div className="mt-6 flex flex-col gap-4">
                {sections.map((section) => (
                  <a
                    key={section.id}
                    href={`#${section.id}`}
                    aria-current={activeId === section.id ? "location" : undefined}
                    className={`-ml-3 border-l-2 pl-3 text-sm transition ${
                      activeId === section.id
                        ? "border-blue-500 font-medium text-black"
                        : "border-transparent text-black/55 hover:text-black"
                    }`}
                  >
                    {section.text}
                  </a>
                ))}
              </div>
            </div>
          </aside>

          {/* ARTICLE */}

          <article className="min-w-0 max-w-3xl">
            {/* Contents, phones and tablets */}
            <details className="group mb-6 rounded-3xl border border-black/10 bg-white/60 px-6 py-5 lg:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-black [&::-webkit-details-marker]:hidden">
                Contents
                <ChevronDown
                  size={16}
                  className="transition-transform duration-300 group-open:rotate-180"
                />
              </summary>

              <div className="mt-4 flex flex-col gap-3">
                {sections.map((section) => (
                  <a
                    key={section.id}
                    href={`#${section.id}`}
                    className="text-sm text-black/60"
                  >
                    {section.text}
                  </a>
                ))}
              </div>
            </details>

            <div className="rounded-[2rem] border border-black/10 bg-white/70 p-6 shadow-xl shadow-black/5 backdrop-blur-xl sm:p-8 md:p-12">
              {/* KEY TAKEAWAYS */}
              <div className="mb-10 rounded-3xl border border-blue-500/15 bg-blue-50/70 p-6 md:p-7">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-600">
                  Key takeaways
                </p>

                <ul className="mt-4 space-y-3">
                  {post.takeaways.map((item) => (
                    <li
                      key={item}
                      className="flex gap-3 text-base leading-7 text-black/75"
                    >
                      <Check size={18} className="mt-1 shrink-0 text-blue-600" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              {blocks.map((block, index) => {
                if (block.type === "h2") {
                  return (
                    <Fragment key={index}>
                    {block === midHeading && (
                      <aside className="my-10 flex flex-col gap-5 rounded-3xl bg-black p-6 text-white sm:flex-row sm:items-center sm:justify-between md:p-7">
                        <div>
                          <p className="text-lg font-semibold tracking-tight">
                            {cta.title}
                          </p>
                          <p className="mt-1.5 max-w-md text-sm leading-6 text-white/60">
                            {cta.text}
                          </p>
                        </div>
                        <Link
                          to={cta.to}
                          className="group inline-flex shrink-0 items-center gap-2 self-start rounded-xl bg-blue-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-400 sm:self-center"
                        >
                          {cta.label}
                          <ArrowRight
                            size={14}
                            className="transition-transform group-hover:translate-x-1"
                          />
                        </Link>
                      </aside>
                    )}
                    <h2
                      key={index}
                      id={block.id}
                      className="mb-4 mt-12 scroll-mt-28 text-2xl font-semibold tracking-tight text-black md:text-3xl"
                    >
                      {block.text}
                    </h2>
                    </Fragment>
                  );
                }

                if (block.type === "callout") {
                  const Icon = CALLOUT_ICONS[block.label] || Info;
                  return (
                    <div
                      key={index}
                      className="my-7 flex gap-4 rounded-2xl border border-blue-500/15 border-l-4 border-l-blue-500 bg-blue-50/70 p-5"
                    >
                      <Icon size={20} className="mt-0.5 shrink-0 text-blue-600" />
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-600">
                          {block.label}
                        </p>
                        <p
                          className={`mt-1.5 text-base leading-7 text-black/80 ${
                            block.label === "Formula" ? "font-semibold" : ""
                          }`}
                        >
                          <RichText text={block.text} />
                        </p>
                      </div>
                    </div>
                  );
                }

                if (block.type === "h3") {
                  return (
                    <h3
                      key={index}
                      className="mb-2 mt-7 text-xl font-semibold text-black"
                    >
                      {block.text}
                    </h3>
                  );
                }

                if (block.type === "ul") {
                  return (
                    <ul
                      key={index}
                      className="mb-5 ml-5 list-disc space-y-1.5 marker:text-blue-500"
                    >
                      {block.items.map((item) => (
                        <li
                          key={item}
                          className="pl-1 text-lg leading-8 text-black/70"
                        >
                          <RichText text={item} />
                        </li>
                      ))}
                    </ul>
                  );
                }

                return (
                  <p key={index} className="mb-4 text-lg leading-8 text-black/70">
                    <RichText text={block.text} />
                  </p>
                );
              })}

              {/* AUTHOR */}
              <div className="mt-12 flex items-center gap-4 border-t border-black/10 pt-8">
                <img
                  src="/apple-touch-icon.png"
                  alt=""
                  width="48"
                  height="48"
                  loading="lazy"
                  className="h-12 w-12 rounded-full border border-black/10"
                />
                <div>
                  <p className="text-sm font-semibold text-black">
                    Written by the Velcor.ai team
                  </p>
                  <p className="mt-1 text-sm leading-6 text-black/55">
                    We build AI outbound systems, CRM automation and revenue
                    infrastructure for B2B companies.
                  </p>
                </div>
              </div>
            </div>

            {/* CTA */}

            <div className="mt-16 rounded-[2rem] border border-black/10 bg-black p-10 text-white shadow-2xl shadow-black/20">
              <h3 className="text-3xl font-semibold tracking-tight md:text-4xl">
                Build Revenue Infrastructure
                <span className="mt-2 block font-serif italic font-normal text-blue-400">
                  that compounds
                </span>
              </h3>

              <p className="mt-5 max-w-2xl text-lg leading-8 text-white/65">
                Want a system like this working for your team? Book a
                call and we&apos;ll map out what it would take.
              </p>

              <a
                href="/schedule-meeting"
                className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-black transition hover:bg-blue-400"
              >
                Book Strategy Call
                <ArrowRight size={14} />
              </a>
            </div>

            {/* RELATED ARTICLES */}

            {relatedPosts.length > 0 && (
              <div className="mt-20">
                <h3 className="text-3xl font-semibold tracking-tight text-black">
                  Related Articles
                </h3>

                <div className="mt-8 grid gap-6 md:grid-cols-3">
                  {relatedPosts.map((article) => (
                    <Link
                      key={article.slug}
                      to={`/blog/${article.slug}`}
                      className="fx-card group rounded-[2rem] border border-black/10 bg-white/70 p-6 shadow-lg shadow-black/5 transition duration-300 hover:-translate-y-1 hover:bg-white"
                    >
                      <span className="text-xs font-semibold uppercase tracking-[0.15em] text-blue-500">
                        {article.category}
                      </span>

                      <h4 className="mt-4 text-lg font-semibold text-black">
                        {article.title}
                      </h4>

                      <p className="mt-3 text-sm leading-7 text-black/60">
                        {article.excerpt}
                      </p>

                      <div className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-blue-500">
                        Read Article
                        <ArrowRight
                          size={14}
                          className="transition group-hover:translate-x-1"
                        />
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </article>
        </div>
      </section>

      {/* FOOTER */}

      <Footer />
    </main>
  );
}
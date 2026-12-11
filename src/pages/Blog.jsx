import { useState } from "react";
import Navbar from "../components/Navbar";
import Seo from "../components/Seo";
import Footer from "../sections/Footer";
import { ArrowRight, Clock } from "lucide-react";
import { Link } from "react-router-dom";
import { blogPosts } from "../data/blogData";
import { readTime } from "../utils/blog";
import BlogCover from "../components/BlogCover";

const TOPICS = ["All", ...new Set(blogPosts.map((post) => post.category))];

export default function Blog() {
  const [topic, setTopic] = useState("All");

  // The large featured card only shows when no topic filter is on.
  const featured =
    topic === "All" ? blogPosts.find((post) => post.featured) : undefined;
  const rest = blogPosts.filter(
    (post) => post !== featured && (topic === "All" || post.category === topic)
  );

  return (
    <main className="min-h-screen bg-[#f6f1e8] text-black">
      <Seo
        title="Blog: B2B Outbound, CRM & RevOps Guides"
        description="Practical guides on B2B outbound, buying signals, CRM automation, RevOps and deal flow from the Velcor.ai team. Learn how to build predictable pipeline."
        path="/blog"
        breadcrumbs={[{ name: "Blog", path: "/blog" }]}
      />
      <Navbar />

      <style>
        {`
          @keyframes fadeUp {
            from {
              opacity: 0;
              transform: translateY(24px);
            }

            to {
              opacity: 1;
              transform: translateY(0);
            }
          }

          .fade-up {
            animation: fadeUp 0.7s ease forwards;
          }

          .fade-delay-1 {
            animation: fadeUp 0.7s 0.1s ease forwards;
            opacity: 0;
          }

          .fade-delay-2 {
            animation: fadeUp 0.7s 0.2s ease forwards;
            opacity: 0;
          }

          .post-card {
            transition:
              transform 0.3s ease,
              box-shadow 0.3s ease;
          }

          .post-card:hover {
            transform: translateY(-6px);
            box-shadow: 0 24px 48px rgba(0, 0, 0, 0.1);
          }
        `}
      </style>

      {/* HERO */}

      <section className="relative overflow-hidden px-5 pb-12 pt-44 text-center">
        <div className="absolute inset-0 opacity-[0.3] bg-[radial-gradient(circle_at_1px_1px,rgba(0,0,0,0.12)_1px,transparent_0)] bg-[size:22px_22px]" />

        <div className="absolute left-1/2 top-32 h-[360px] w-[600px] -translate-x-1/2 rounded-full bg-blue-200/20 blur-[90px]" />

        <div className="relative z-10 mx-auto max-w-5xl">
          <p className="fade-up mx-auto mb-6 w-fit rounded-full border border-black/10 bg-white/60 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-black/55">
            Revenue Infrastructure Insights
          </p>

          <h1 className="fade-delay-1 text-5xl font-semibold tracking-[-0.06em] md:text-7xl lg:text-8xl">
            Revenue infrastructure

            <span className="block font-serif font-normal italic">
              for modern B2B teams
            </span>
          </h1>

          <p className="fade-delay-2 mx-auto mt-7 max-w-3xl text-lg leading-8 text-black/60">
            Practical guides on outbound, buying signals, CRM automation and
            deal flow from the Velcor.ai team.
          </p>
        </div>
      </section>

      {/* TOPIC FILTERS */}

      <section className="px-5 pb-10">
        <div
          role="group"
          aria-label="Filter articles by topic"
          className="mx-auto flex max-w-7xl flex-wrap justify-center gap-2"
        >
          {TOPICS.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={topic === name}
              onClick={() => setTopic(name)}
              className={`rounded-full border px-5 py-2.5 text-sm font-semibold transition ${
                topic === name
                  ? "border-black bg-black text-white"
                  : "border-black/10 bg-white/60 text-black/60 hover:border-black/30 hover:text-black"
              }`}
            >
              {name}
            </button>
          ))}
        </div>
      </section>

      {/* FEATURED POST */}

      {featured && (
        <section className="px-5 pb-10">
          <div className="mx-auto max-w-7xl">
            <Link
              to={`/blog/${featured.slug}`}
              className="fx-card post-card group grid overflow-hidden rounded-[2rem] border border-black/10 bg-white/60 shadow-xl shadow-black/5 lg:grid-cols-2"
            >
              <div className="relative min-h-[320px] overflow-hidden bg-[#e6dfd2] lg:min-h-[460px]">
                <BlogCover post={featured} size="lg" />

                <div className="absolute bottom-6 left-6">
                  <span className="inline-block rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white backdrop-blur-md">
                    Featured
                  </span>
                </div>
              </div>

              <div className="flex flex-col justify-center p-8 md:p-12">
                <div className="flex items-center gap-4">
                  <span className="text-xs font-medium uppercase tracking-[0.12em] text-blue-500">
                    {featured.category}
                  </span>

                  <span className="text-xs text-black/40">
                    {featured.date}
                  </span>
                </div>

                <h2 className="mt-5 text-3xl font-semibold leading-tight tracking-[-0.04em] md:text-5xl">
                  {featured.title}
                </h2>

                <p className="mt-6 text-base leading-8 text-black/60">
                  {featured.excerpt}
                </p>

                <div className="mt-8 flex items-center justify-between border-t border-black/10 pt-5">
                  <div className="flex items-center gap-2 text-xs text-black/45">
                    <Clock size={13} />
                    {readTime(featured)}
                  </div>

                  <div className="flex items-center gap-2 text-sm font-semibold text-blue-600">
                    Read article

                    <ArrowRight
                      size={15}
                      className="transition-transform group-hover:translate-x-1"
                    />
                  </div>
                </div>
              </div>
            </Link>
          </div>
        </section>
      )}

      {/* POST GRID */}

      <section className="px-5 pb-24">
        <div className="mx-auto grid max-w-7xl gap-6 md:grid-cols-2 lg:grid-cols-3">
          {rest.map((post) => (
            <Link
              to={`/blog/${post.slug}`}
              key={post.slug}
              className="fx-card post-card group overflow-hidden rounded-[2rem] border border-black/10 bg-white/60 shadow-xl shadow-black/5"
            >
              <div className="relative h-52 overflow-hidden bg-[#e6dfd2]">
                <BlogCover post={post} />
              </div>

              <div className="p-6">
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-xs font-medium uppercase tracking-[0.12em] text-blue-500">
                    {post.category}
                  </span>

                  <span className="text-xs text-black/40">
                    {post.date}
                  </span>
                </div>

                <h3 className="text-xl font-semibold leading-tight tracking-tight text-black">
                  {post.title}
                </h3>

                <p className="mt-4 text-sm leading-7 text-black/60">
                  {post.excerpt}
                </p>

                <div className="mt-6 flex items-center justify-between border-t border-black/10 pt-4">
                  <div className="flex items-center gap-2 text-xs text-black/45">
                    <Clock size={11} />
                    {readTime(post)}
                  </div>

                  <div className="flex items-center gap-2 text-sm font-semibold text-blue-600">
                    Read

                    <ArrowRight
                      size={14}
                      className="transition-transform group-hover:translate-x-1"
                    />
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* CTA */}

      <section className="px-5 pb-24">
        <div className="mx-auto max-w-5xl rounded-[2rem] bg-black p-12 text-center text-white shadow-2xl shadow-black/20 md:p-16">
          <h2 className="text-4xl font-semibold tracking-[-0.05em] md:text-6xl">
            Build Revenue Infrastructure

            <span className="block font-serif font-normal italic text-blue-400">
              that compounds
            </span>
          </h2>

          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-white/65">
            Want a system like this working for your team? Book a call and
            we&apos;ll map out what it would take.
          </p>

          <div className="mt-10">
            <Link
              to="/schedule-meeting"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-7 py-4 text-sm font-semibold text-black transition hover:bg-blue-400"
            >
              Book Strategy Call
              <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
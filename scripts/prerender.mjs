// Build-time static prerender: renders every known route to static HTML so that
// crawlers and AI systems (which do not run JavaScript) receive real content and
// per-page meta/JSON-LD. Client hydrates on top. Pure Node — no headless browser.
import fs from "node:fs";
import path from "node:path";
import url from "node:url";

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const distDir = path.join(root, "dist");

const { render } = await import(
  url.pathToFileURL(path.join(root, "dist-server", "entry-server.js")).href
);

const template = fs.readFileSync(path.join(distDir, "index.html"), "utf-8");

// Collect dynamic slugs straight from source (no build needed for data).
const readSlugs = (file) => {
  const txt = fs.readFileSync(path.join(root, file), "utf-8");
  return [...txt.matchAll(/slug:\s*["'`]([^"'`]+)["'`]/g)].map((m) => m[1]);
};
const blogSlugs = readSlugs("src/data/blogData.js");
const caseSlugs = readSlugs("src/pages/CaseStudiesPage.jsx");

const routes = [
  "/",
  "/services",
  "/process",
  "/infrastructure",
  "/case-studies",
  "/blog",
  "/about",
  "/contact",
  "/schedule-meeting",
  "/apply-pilot",
  "/privacy-policy",
  "/terms-of-service",
  "/reviews",
  ...blogSlugs.map((s) => `/blog/${s}`),
  ...caseSlugs.map((s) => `/case-studies/${s}`),
];

let ok = 0;
for (const route of routes) {
  try {
    const { html, head } = await render(route);
    const page = template
      // remove the fallback <title> so the per-page one from Helmet is the only title
      .replace(/<title>[\s\S]*?<\/title>\s*/i, "")
      .replace("<!--app-head-->", head || "")
      .replace("<!--app-html-->", html || "");

    const outPath =
      route === "/"
        ? path.join(distDir, "index.html")
        : path.join(distDir, route, "index.html");

    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, page);
    ok++;
    console.log(`  prerendered ${route}`);
  } catch (err) {
    console.error(`  FAILED ${route}:`, err.message);
    process.exitCode = 1;
  }
}

// Branded 404 page. Vercel serves dist/404.html (with a real 404 status) for any
// address that doesn't exist, instead of its plain "NOT_FOUND" text.
{
  const { html, head } = await render("/404");
  const page = template
    .replace(/<title>[\s\S]*?<\/title>\s*/i, "")
    .replace("<!--app-head-->", head || "")
    .replace("<!--app-html-->", html || "");
  fs.writeFileSync(path.join(distDir, "404.html"), page);
  console.log("  wrote 404.html");
}

// Keep sitemap.xml perfectly in sync with the routes we actually ship.
const SITE = "https://www.velcor.ai";
const { blogPosts } = await import(url.pathToFileURL(path.join(root, "src/data/blogData.js")).href);
const { faqs } = await import(url.pathToFileURL(path.join(root, "src/data/faqs.js")).href);

// "December 2026" -> "2026-12-01", used as the blog post's lastmod date.
const MONTHS = ["january","february","march","april","may","june","july","august","september","october","november","december"];
const isoMonth = (date = "") => {
  const [month, year] = date.toLowerCase().split(/\s+/);
  const m = MONTHS.indexOf(month);
  return m >= 0 && /^\d{4}$/.test(year) ? `${year}-${String(m + 1).padStart(2, "0")}-01` : "";
};
const lastmodFor = (r) => {
  const post = blogPosts.find((p) => r === `/blog/${p.slug}`);
  const iso = post && (post.updated || isoMonth(post.date));
  return iso ? `<lastmod>${iso}</lastmod>` : "";
};
const priorityFor = (r) => (r === "/" ? "1.0" : r === "/schedule-meeting" || r === "/apply-pilot" ? "0.9" : "0.7");
const sitemap =
  `<?xml version="1.0" encoding="UTF-8"?>\n` +
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  routes
    .map(
      (r) =>
        `  <url><loc>${SITE}${r === "/" ? "/" : r}</loc>${lastmodFor(r)}<priority>${priorityFor(
          r
        )}</priority></url>`
    )
    .join("\n") +
  `\n</urlset>\n`;
fs.writeFileSync(path.join(distDir, "sitemap.xml"), sitemap);
console.log(`  wrote sitemap.xml (${routes.length} urls)`);

// llms.txt: a plain-text guide to the site for AI assistants and AI search.
const llms = `# Velcor.ai

> Velcor.ai builds AI-powered outbound systems, CRM automation, RevOps workflows and revenue infrastructure for B2B companies, including B2B SaaS, AI and deep tech, M&A and private equity, and financial services.

Contact: team@velcor.ai, +1 929 674 7572. Based in Delaware, United States; works with clients worldwide.

## Main pages

- [Home](${SITE}/): what Velcor.ai does and who it is for
- [Services](${SITE}/services): outbound systems, AI RevOps, CRM workflows and content engines
- [Process](${SITE}/process): how systems are designed, built and optimized
- [Infrastructure](${SITE}/infrastructure): the tools and data stack behind the systems
- [Case studies](${SITE}/case-studies): examples of systems built for clients
- [Apply for a pilot](${SITE}/apply-pilot): a focused outbound pilot campaign, with an eligibility check
- [Book a strategy call](${SITE}/schedule-meeting): 30-minute call with the team
- [About](${SITE}/about) and [Contact](${SITE}/contact)

## Blog

${blogPosts.map((p) => `- [${p.title}](${SITE}/blog/${p.slug}): ${p.excerpt}`).join("\n")}

## Frequently asked questions

${faqs.map((f) => `- ${f.q} ${f.a}`).join("\n")}
`;
fs.writeFileSync(path.join(distDir, "llms.txt"), llms);
console.log("  wrote llms.txt");

console.log(`\nPrerendered ${ok}/${routes.length} routes.`);

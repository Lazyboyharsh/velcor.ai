// Creates the 1200x630 share images used when a blog post is shared on
// LinkedIn, X, Slack, etc. Run it after adding or renaming a post:
//
//   npm install --no-save sharp
//   node scripts/blog-og-images.mjs
//
// Images are written to public/blog/og/<slug>.png and committed with the site.
import fs from "node:fs";
import path from "node:path";
import { blogPosts } from "../src/data/blogData.js";

const { default: sharp } = await import(process.env.SHARP_PATH || "sharp").catch(() => {
  console.error("This script needs sharp. Run: npm install --no-save sharp");
  process.exit(1);
});

const THEMES = {
  Outbound: { bg: "#000000", dots: "#ffffff1f", glow: "#3b82f6", text: "#ffffff", sub: "#ffffff99", accent: "#3b82f6" },
  "CRM & RevOps": { bg: "#2563eb", dots: "#ffffff29", glow: "#93c5fd", text: "#ffffff", sub: "#ffffffbf", accent: "#ffffff" },
  default: { bg: "#ebe3d6", dots: "#0000001a", glow: "#60a5fa", text: "#000000", sub: "#00000080", accent: "#2563eb" },
};

const escape = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function wrap(text, max) {
  const lines = [];
  let line = "";
  for (const word of text.split(" ")) {
    if ((line + " " + word).trim().length > max) {
      lines.push(line.trim());
      line = word;
    } else line += " " + word;
  }
  lines.push(line.trim());
  return lines;
}

const outDir = path.resolve("public/blog/og");
fs.mkdirSync(outDir, { recursive: true });

for (const post of blogPosts) {
  const t = THEMES[post.category] || THEMES.default;
  let lines = wrap(post.title, 30);
  const size = lines.length > 3 ? 54 : 64;
  if (lines.length > 4) lines = [...lines.slice(0, 3), lines.slice(3).join(" ")];
  const top = 300 - ((lines.length - 1) * size * 1.15) / 2;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <defs>
    <pattern id="d" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r="1.5" fill="${t.dots}"/></pattern>
    <radialGradient id="g" cx="1" cy="0" r="0.8"><stop offset="0" stop-color="${t.glow}" stop-opacity="0.45"/><stop offset="1" stop-color="${t.glow}" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1200" height="630" fill="${t.bg}"/>
  <rect width="1200" height="630" fill="url(#d)"/>
  <rect width="1200" height="630" fill="url(#g)"/>
  <text x="80" y="100" font-family="Segoe UI, Arial, sans-serif" font-size="22" font-weight="700" letter-spacing="4" fill="${t.sub}">VELCOR.AI · ${escape(post.category.toUpperCase())}</text>
  ${lines
    .map(
      (l, i) =>
        `<text x="80" y="${top + i * size * 1.15}" font-family="Segoe UI, Arial, sans-serif" font-size="${size}" font-weight="700" fill="${t.text}">${escape(l)}</text>`
    )
    .join("\n  ")}
  <rect x="80" y="520" width="56" height="6" rx="3" fill="${t.accent}"/>
  <text x="80" y="570" font-family="Segoe UI, Arial, sans-serif" font-size="24" fill="${t.sub}">velcor.ai/blog</text>
</svg>`;

  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(path.join(outDir, `${post.slug}.png`));
  console.log(`  wrote public/blog/og/${post.slug}.png`);
}

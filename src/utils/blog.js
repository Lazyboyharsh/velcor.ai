const WORDS_PER_MINUTE = 200;

const slugify = (text) =>
  text
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

// Real reading time, worked out from the article itself.
export function readTime(post) {
  const words = post.content.split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.round(words / WORDS_PER_MINUTE))} min read`;
}

/* Turns an article's markdown-style text into blocks:
   { type: "h2" | "h3" | "p", text, id }, { type: "ul", items }
   or { type: "callout", label, text } from lines like "> Tip: ...". 
   The "# Title" line is dropped because the page already shows the title. */
export function parseArticle(content) {
  const blocks = [];
  for (const raw of content.split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("# ")) continue;

    if (line.startsWith("- ")) {
      const last = blocks[blocks.length - 1];
      if (last?.type === "ul") last.items.push(line.slice(2));
      else blocks.push({ type: "ul", items: [line.slice(2)] });
      continue;
    }

    if (line.startsWith("> ")) {
      const callout = line.slice(2).match(/^(Tip|Formula|Key point|Note): (.+)$/);
      blocks.push({
        type: "callout",
        label: callout ? callout[1] : "Note",
        text: callout ? callout[2] : line.slice(2),
      });
      continue;
    }

    const heading = line.match(/^(#{2,3}) (.+)$/);
    if (heading) {
      const text = heading[2];
      blocks.push({ type: `h${heading[1].length}`, text, id: slugify(text) });
    } else {
      blocks.push({ type: "p", text: line });
    }
  }
  return blocks;
}

/* Splits text into plain strings and links, from [text](url) markup.
   Returns [{ text }, { text, href }, ...]. */
export function parseInline(text) {
  const parts = [];
  const pattern = /\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    if (match.index > last) parts.push({ text: text.slice(last, match.index) });
    parts.push({ text: match[1], href: match[2] });
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}

// Same topic first, then the other articles, so there is always something next.
export function relatedTo(post, posts, count = 3) {
  const others = posts.filter((p) => p.slug !== post.slug);
  return [
    ...others.filter((p) => p.category === post.category),
    ...others.filter((p) => p.category !== post.category),
  ].slice(0, count);
}

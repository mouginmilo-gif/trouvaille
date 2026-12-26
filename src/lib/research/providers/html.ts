import { Parser } from "htmlparser2";

export interface Page { text: string; title: string | null; publishedAt: string | null; image: string | null }
const SKIP = new Set(["script", "style", "noscript", "svg", "iframe", "nav", "footer", "form", "template"]);
const BLOCK = new Set(["br", "p", "li", "h1", "h2", "h3", "h4", "h5", "tr", "div", "section", "article", "dd", "dt"]);

/** Reads the page as a stream. No tree is built, so hostile markup cannot exhaust memory or the stack. */
export function parsePage(html: string, url: string): Page {
  const metas = new Map<string, string>(), body: string[] = [], ld: string[] = [], head: string[] = [];
  let depth = 0, skipFrom = 0, mode: "ld" | "title" | null = null, titled = false, time: string | undefined;
  const parser = new Parser({
    onopentag(tag, a) {
      depth++;
      if (tag === "meta") {
        const k = a.property ?? a.name ?? a.itemprop;
        if (k && a.content && !metas.has(k)) metas.set(k, a.content);
      } else if (tag === "script" && a.type === "application/ld+json") mode = "ld";
      else if (tag === "title" && !titled && !skipFrom) { mode = "title"; titled = true; }
      else if (tag === "time" && a.datetime) time ??= a.datetime;
      if (!skipFrom && (SKIP.has(tag) || a["aria-hidden"] === "true")) skipFrom = depth;
      if (!skipFrom && BLOCK.has(tag)) body.push("\n");
    },
    ontext(t) {
      if (mode === "ld") ld.push(t);
      else if (mode === "title") head.push(t);
      else if (!skipFrom) body.push(t);
    },
    onclosetag(tag) {
      if (tag === "script" || tag === "title") mode = null;
      if (!skipFrom) {
        if (tag === "td" || tag === "th") body.push(" | ");
        else if (BLOCK.has(tag)) body.push("\n");
      }
      if (skipFrom === depth) skipFrom = 0;
      depth--;
    },
  }, { decodeEntities: true });
  // Real pages nest a few dozen levels deep. Give up early on markup built to slow the parser down.
  for (let i = 0; i < html.length && depth < 2000; i += 32_768) parser.write(html.slice(i, i + 32_768));
  parser.end();

  const meta = (...names: string[]) => names.map((n) => metas.get(n)).find(Boolean) ?? null, data = ld.join("\n");
  const rawDate = meta("article:modified_time", "article:published_time", "datePublished", "date") ?? (data.match(/"dateModified"\s*:\s*"([^"]+)"/) ?? data.match(/"datePublished"\s*:\s*"([^"]+)"/))?.[1] ?? time;
  const date = rawDate ? new Date(rawDate) : null;
  let image: string | null = null;
  try {
    const src = meta("og:image", "twitter:image");
    if (src) { const u = new URL(src, url); if (u.protocol === "https:") image = u.href; }
  } catch {}
  // Shops often render the price only in structured data; keep it readable.
  const price = data.match(/"price"\s*:\s*"?([\d.,]+)"?/)?.[1], currency = data.match(/"priceCurrency"\s*:\s*"([A-Z]{3})"/)?.[1];
  const readable = body.join("").replace(/[^\S\n]+/g, " ").split("\n").map((l) => l.trim()).filter(Boolean).join("\n");
  const text = [meta("description", "og:description"), price && currency ? `Listed price: ${price} ${currency}` : null, readable].filter(Boolean).join("\n");
  return { text, title: head.join("").trim() || meta("og:title"), publishedAt: date && !isNaN(+date) ? date.toISOString().slice(0, 10) : null, image };
}

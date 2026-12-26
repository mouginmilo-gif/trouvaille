import { env, searchBackend } from "../../env";
import { anthropic, PermanentError, type ClaudeLlm } from "../llm";
import { cached } from "../cache";
import { fetchJson } from "../http";

export interface Hit { url: string; title: string; excerpt: string; publishedAt: string | null; /** Full text supplied by the search provider. */ text?: string }
export interface SearchProvider { name: string; search(query: string, country: string): Promise<Hit[]> }

const strip = (s: string) => s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"');
const isoDate = (s?: string | null) => { const d = s ? new Date(s) : null; return d && !isNaN(+d) ? d.toISOString().slice(0, 10) : null; };

async function tavily(query: string): Promise<Hit[]> {
  const r = await fetchJson("https://api.tavily.com/search", {
    method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${env.tavilyKey}` },
    body: JSON.stringify({ query, search_depth: "advanced", max_results: 8, include_raw_content: "markdown" }),
  });
  return (r.results ?? []).map((x: any) => ({ url: x.url, title: x.title ?? x.url, excerpt: x.content ?? "", publishedAt: isoDate(x.published_date), text: x.raw_content ?? undefined }));
}

async function brave(query: string, country: string): Promise<Hit[]> {
  const q = new URLSearchParams({ q: query, count: "10", extra_snippets: "true", country });
  const r = await fetchJson(`https://api.search.brave.com/res/v1/web/search?${q}`, { headers: { accept: "application/json", "x-subscription-token": env.braveKey! } }, { gapMs: 1100 });
  return (r.web?.results ?? []).map((x: any) => ({ url: x.url, title: strip(x.title ?? x.url), excerpt: strip([x.description, ...(x.extra_snippets ?? [])].filter(Boolean).join("\n")), publishedAt: isoDate(x.page_age) }));
}

async function claude(query: string, llm: ClaudeLlm): Promise<Hit[]> {
  const message = await anthropic().messages.create({
    model: env.extractionModel, max_tokens: 8000, output_config: { effort: "low" },
    tools: [{ type: "web_search_20260318", name: "web_search", max_uses: 1, allowed_callers: ["direct"] }],
    messages: [{ role: "user", content: `Run one web search for exactly this query, then list the concrete facts and figures the results contain, citing each one.\n\nQuery: ${query}` }],
  });
  llm.record(message.model, message.usage);
  const hits = new Map<string, Hit>();
  for (const block of message.content) {
    if (block.type === "web_search_tool_result") {
      if (!Array.isArray(block.content)) {
        if (block.content.error_code === "too_many_requests" || block.content.error_code === "unavailable") throw new Error(`web search: ${block.content.error_code}`);
        continue;
      }
      for (const r of block.content) hits.set(r.url, { url: r.url, title: r.title, excerpt: "", publishedAt: isoDate(r.page_age) });
    }
    // cited_text is the site's own wording, so it can serve as an excerpt. The model's prose cannot.
    if (block.type === "text") for (const c of block.citations ?? []) {
      if (c.type !== "web_search_result_location") continue;
      const hit = hits.get(c.url);
      if (hit && !hit.excerpt.includes(c.cited_text)) hit.excerpt += (hit.excerpt ? "\n" : "") + c.cited_text;
    }
  }
  return [...hits.values()];
}

export function searchProvider(llm: ClaudeLlm): SearchProvider {
  const kind = searchBackend();
  if (!kind) throw new PermanentError("No web search provider is configured. Set TAVILY_API_KEY, BRAVE_API_KEY or ANTHROPIC_API_KEY.");
  const run = { tavily: (q: string) => tavily(q), brave, claude: (q: string) => claude(q, llm) }[kind];
  return { name: { tavily: "Tavily", brave: "Brave Search", claude: "Claude web search" }[kind], search: (q, c) => cached(`search-${kind}`, `${c}|${q}`, 24 * 7, () => run(q, c)) };
}

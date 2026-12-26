import { env } from "../../env";
import { cached } from "../cache";
import { fetchJson } from "../http";
import type { Series, Topic } from "../types";

/** A data provider answer written out as plain text, so facts from it go through the same quote check as web pages. */
export interface DataDoc { url: string; title: string; text: string; topic: Topic; via: string; series?: Omit<Series, "sourceKey">[] }
export interface DataOutcome { name: string; status: "used" | "no_data" | "unavailable"; note: string; docs: DataDoc[] }
export interface DataProviders { fetch(product: string, keywords: string[], country: string): Promise<DataOutcome[]> }

const AMAZON: Record<string, string> = { FR: "amazon.fr", US: "amazon.com" }, LOCATION: Record<string, number> = { FR: 2250, US: 2840 };
const serp = (params: Record<string, string>) => cached("serpapi", JSON.stringify(params), 24 * 3, () => fetchJson(`https://serpapi.com/search.json?${new URLSearchParams({ ...params, api_key: env.serpApiKey! })}`, {}, { timeoutMs: 60_000 }));

async function trends(keyword: string, geo: string): Promise<DataDoc[]> {
  const r = await serp({ engine: "google_trends", q: keyword, geo, date: "today 5-y", data_type: "TIMESERIES" });
  const points = (r.interest_over_time?.timeline_data ?? []).filter((p: any) => !p.partial_data)
    .map((p: any) => ({ date: new Date(Number(p.timestamp) * 1000).toISOString().slice(0, 10), value: Number(p.values?.[0]?.extracted_value) })).filter((p: any) => Number.isFinite(p.value));
  if (points.length < 20) return [];
  const mean = (a: { value: number }[]) => Math.round((a.reduce((t, p) => t + p.value, 0) / a.length) * 10) / 10;
  const byYear = [5, 4, 3, 2, 1].map((n) => points.slice(-52 * n, n === 1 ? undefined : -52 * (n - 1))).filter((a) => a.length > 10);
  const months = Array.from({ length: 12 }, (_, m) => ({ m: new Date(2000, m).toLocaleString("en", { month: "long" }), v: points.filter((p: any) => Number(p.date.slice(5, 7)) === m + 1) })).filter((x) => x.v.length).map((x) => `${x.m} average: ${mean(x.v)}`);
  return [{
    url: `https://trends.google.com/trends/explore?${new URLSearchParams({ q: keyword, geo, date: "today 5-y" })}`, title: `Google Trends: "${keyword}" (${geo}, 5 years)`, topic: "demand", via: "SerpApi",
    text: [`Google Trends interest index (0 to 100) for "${keyword}" in ${geo}, averaged by us from weekly values:`,
      ...byYear.map((a) => `Average interest from ${a[0].date} to ${a.at(-1).date}: ${mean(a)}`), ...months].join("\n"),
    series: [{ id: `trends:${keyword}`, title: `Search interest for "${keyword}"`, unit: "Google Trends index, 0–100", points }],
  }];
}
async function shopping(product: string, gl: string): Promise<DataDoc[]> {
  const r = await serp({ engine: "google_shopping", q: product, gl: gl.toLowerCase() });
  const rows = (r.shopping_results ?? []).filter((x: any) => x.extracted_price).slice(0, 30);
  return rows.length ? [{ url: `https://www.google.com/search?${new URLSearchParams({ tbm: "shop", q: product, gl: gl.toLowerCase() })}`, title: `Google Shopping: "${product}" (${gl})`, topic: "pricing", via: "SerpApi",
    text: rows.map((x: any) => `${x.title} | sold by ${x.source} | price ${x.price}${x.rating ? ` | rated ${x.rating} from ${x.reviews ?? "?"} reviews` : ""}`).join("\n") }] : [];
}
async function amazon(product: string, geo: string): Promise<DataDoc[]> {
  const domain = AMAZON[geo] ?? "amazon.com";
  const r = await serp({ engine: "amazon", k: product, amazon_domain: domain });
  const rows = (r.organic_results ?? []).slice(0, 25);
  return rows.length ? [{ url: `https://www.${domain}/s?${new URLSearchParams({ k: product })}`, title: `Amazon listings: "${product}" (${domain})`, topic: "competition", via: "SerpApi",
    text: rows.map((x: any) => `${x.title} | price ${x.price ?? "not shown"} | rated ${x.rating ?? "?"} from ${x.reviews ?? "?"} reviews${x.bought_last_month ? ` | ${x.bought_last_month}` : ""}`).join("\n") }] : [];
}
async function volumes(keywords: string[], geo: string): Promise<DataDoc[]> {
  const { login, password } = env.dataForSeo!;
  const body = [{ keywords: keywords.slice(0, 20), location_code: LOCATION[geo] ?? 2840 }];
  const r = await cached("dataforseo", JSON.stringify(body), 24 * 14, () => fetchJson("https://api.dataforseo.com/v3/keywords_data/google_ads/search_volume/live", { method: "POST", headers: { "content-type": "application/json", authorization: `Basic ${Buffer.from(`${login}:${password}`).toString("base64")}` }, body: JSON.stringify(body) }, { timeoutMs: 60_000 }));
  const rows = (r.tasks?.[0]?.result ?? []).filter((x: any) => x.search_volume);
  if (!rows.length) return [];
  const top = [...rows].sort((a: any, b: any) => b.search_volume - a.search_volume)[0];
  const points = (top.monthly_searches ?? []).map((m: any) => ({ date: `${m.year}-${String(m.month).padStart(2, "0")}-01`, value: m.search_volume })).reverse();
  return [{ url: "https://ads.google.com/home/tools/keyword-planner/", title: `Google Ads search volumes (${geo})`, topic: "demand", via: "DataForSEO",
    text: rows.map((x: any) => `"${x.keyword}": ${x.search_volume} searches per month on average${x.cpc ? `, cost per click ${x.cpc} USD` : ""}${x.competition ? `, advertiser competition ${x.competition}` : ""}`).join("\n"),
    series: points.length > 5 ? [{ id: `volume:${top.keyword}`, title: `Monthly Google searches for "${top.keyword}"`, unit: "searches per month", points }] : [] }];
}
async function youtube(product: string): Promise<DataDoc[]> {
  const api = (p: string, q: Record<string, string>) => fetchJson(`https://www.googleapis.com/youtube/v3/${p}?${new URLSearchParams({ ...q, key: env.youtubeKey! })}`);
  return cached("youtube", product, 24 * 3, async () => {
    const found = await api("search", { part: "snippet", q: `${product} review`, type: "video", maxResults: "15", order: "relevance" });
    const ids = (found.items ?? []).map((x: any) => x.id.videoId).filter(Boolean);
    if (!ids.length) return [];
    const { items } = await api("videos", { part: "snippet,statistics", id: ids.join(",") });
    return [{ url: `https://www.youtube.com/results?${new URLSearchParams({ search_query: `${product} review` })}`, title: `YouTube reviews: "${product}"`, topic: "demand" as const, via: "YouTube Data API",
      text: items.map((v: any) => `"${v.snippet.title}" by ${v.snippet.channelTitle}, published ${v.snippet.publishedAt.slice(0, 10)}: ${v.statistics.viewCount ?? "?"} views, ${v.statistics.commentCount ?? "?"} comments`).join("\n") }];
  });
}

export const dataProviders: DataProviders = {
  async fetch(product, keywords, country) {
    const jobs: [string, boolean, string, () => Promise<DataDoc[]>][] = [
      ["Google Trends", !!env.serpApiKey, "SERPAPI_KEY is not set", () => trends(keywords[0] ?? product, country)],
      ["Google Shopping", !!env.serpApiKey, "SERPAPI_KEY is not set", () => shopping(product, country)],
      ["Amazon listings", !!env.serpApiKey, "SERPAPI_KEY is not set", () => amazon(product, country)],
      ["Google search volumes", !!env.dataForSeo, "DATAFORSEO_LOGIN and DATAFORSEO_PASSWORD are not set", () => volumes([product, ...keywords], country)],
      ["YouTube", !!env.youtubeKey, "YOUTUBE_API_KEY is not set", () => youtube(product)],
    ];
    return Promise.all(jobs.map(async ([name, on, missing, run]): Promise<DataOutcome> => {
      if (!on) return { name, status: "unavailable", note: missing, docs: [] };
      try { const docs = await run(); return { name, docs, status: docs.length ? "used" : "no_data", note: docs.length ? "Queried directly" : "The provider had no data for this product" }; }
      catch (e) { return { name, status: "unavailable", note: `The provider failed: ${(e as Error).message.slice(0, 120)}`, docs: [] }; }
    }));
  },
};

/** European Central Bank reference rates, per 1 EUR. */
export async function ecbRates(): Promise<{ date: string; rates: Record<string, number> } | null> {
  try {
    return await cached("fx", "ecb", 12, async () => {
      const res = await fetch("https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml", { signal: AbortSignal.timeout(10_000) });
      if (!res.ok) throw new Error(String(res.status));
      const xml = await res.text(), date = xml.match(/time='([\d-]+)'/)?.[1];
      const rates = Object.fromEntries([...xml.matchAll(/currency='([A-Z]{3})' rate='([\d.]+)'/g)].map((m) => [m[1], Number(m[2])]));
      if (!date || !rates.USD) throw new Error("unexpected format");
      return { date, rates: { EUR: 1, ...rates } };
    });
  } catch { return null; }
}

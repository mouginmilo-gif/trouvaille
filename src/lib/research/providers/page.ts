import { lookup } from "node:dns/promises";
import ipaddr from "ipaddr.js";
import { Agent, fetch as ufetch } from "undici";
import { env } from "../../env";
import { cached } from "../cache";
import { paced } from "../http";
import { parsePage, type Page } from "./html";

export { parsePage, type Page };
const UA = () => `TrouvailleBot/0.1 (+${env.appUrl})`;
const MAX_BYTES = 3_000_000;

/** Sites whose terms rule out automated page access. We use only licensed APIs or search excerpts for these. */
const NO_DIRECT = ["amazon", "alibaba", "aliexpress", "etsy", "ebay", "facebook", "instagram", "tiktok", "linkedin", "pinterest", "reddit", "youtube", "statista", "euromonitor", "similarweb", "google", "trustpilot"];
export const directAllowed = (url: string) => { const labels = new URL(url).hostname.split("."); return !labels.slice(0, -1).some((l) => NO_DIRECT.includes(l)); };

export const isPublicIp = (ip: string) => { try { return ipaddr.process(ip).range() === "unicast"; } catch { return false; } };

/** The address is checked at connection time, so a hostname cannot switch to an internal IP after validation. */
const agent = new Agent({
  connect: {
    timeout: 10_000,
    lookup: (host, opts, cb) => {
      lookup(host, { all: true }).then((all) => {
        const ok = all.filter((a) => isPublicIp(a.address));
        if (!ok.length) return cb(new Error("address not allowed"), "", 4);
        if ((opts as { all?: boolean }).all) (cb as any)(null, ok); else cb(null, ok[0].address, ok[0].family);
      }, (e) => cb(e, "", 4));
    },
  },
});

async function get(url: string, accept: string, redirects = 4): Promise<{ status: number; type: string; body: string; url: string }> {
  const u = new URL(url);
  if (!/^https?:$/.test(u.protocol) || (u.port && !["80", "443"].includes(u.port)) || (ipaddr.isValid(u.hostname.replace(/^\[|\]$/g, "")) && !isPublicIp(u.hostname.replace(/^\[|\]$/g, "")))) throw new Error("address not allowed");
  const res = await ufetch(url, { dispatcher: agent, redirect: "manual", headers: { "user-agent": UA(), accept }, signal: AbortSignal.timeout(20_000) });
  const next = res.headers.get("location");
  if (res.status >= 300 && res.status < 400 && next) {
    await res.body?.cancel();
    if (!redirects) throw new Error("too many redirects");
    const target = new URL(next, url).href;
    if (!directAllowed(target)) throw new Error("redirected to a site we do not crawl");
    return get(target, accept, redirects - 1);
  }
  const chunks: Buffer[] = []; let size = 0;
  if (res.body) for await (const c of res.body) { size += c.length; if (size > MAX_BYTES) break; chunks.push(Buffer.from(c)); }
  return { status: res.status, type: res.headers.get("content-type") ?? "", body: Buffer.concat(chunks).toString("utf8"), url };
}

/** Minimal robots.txt check: longest matching rule for our agent, else for "*". */
export function robotsAllows(txt: string, path: string, agentName = "trouvaillebot"): boolean {
  const groups: { agents: string[]; rules: { allow: boolean; path: string }[] }[] = [];
  let cur: (typeof groups)[number] | null = null, inRules = false;
  for (const line of txt.split(/\r?\n/)) {
    const m = line.replace(/#.*/, "").match(/^\s*([a-z-]+)\s*:\s*(.*?)\s*$/i);
    if (!m) continue;
    const key = m[1].toLowerCase();
    if (key === "user-agent") { if (!cur || inRules) { cur = { agents: [], rules: [] }; groups.push(cur); inRules = false; } cur.agents.push(m[2].toLowerCase()); }
    else if ((key === "allow" || key === "disallow") && cur) { inRules = true; if (m[2]) cur.rules.push({ allow: key === "allow", path: m[2] }); }
  }
  const own = groups.filter((g) => g.agents.some((a) => a !== "*" && agentName.includes(a)));
  const rules = (own.length ? own : groups.filter((g) => g.agents.includes("*"))).flatMap((g) => g.rules);
  const hit = rules.filter((r) => new RegExp("^" + r.path.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\\\$$/, "$")).test(path))
    .sort((a, b) => b.path.length - a.path.length || Number(b.allow) - Number(a.allow))[0];
  return hit?.allow ?? true;
}

/** Opens a page if the site allows it. Returns null when it does not, or when there is nothing readable. */
export async function readPage(url: string): Promise<Page | null> {
  if (!directAllowed(url)) return null;
  const { origin, host, pathname, search } = new URL(url);
  return cached("page", url, 24 * 14, async () => {
    const robots = await cached("robots", origin, 24, async () => {
      try { const r = await get(`${origin}/robots.txt`, "text/plain"); return r.status < 400 ? r.body.slice(0, 200_000) : r.status >= 500 ? "User-agent: *\nDisallow: /" : ""; }
      catch { return "User-agent: *\nDisallow: /"; }
    });
    if (!robotsAllows(robots, pathname + search)) return null;
    const r = await paced(host, 1000, () => get(url, "text/html,application/xhtml+xml"));
    if (r.status === 429 || r.status >= 500) throw new Error("temporarily unavailable"); // not cached
    if (r.status !== 200 || !/html/.test(r.type)) return null;
    const page = parsePage(r.body, r.url);
    return page.text.length > 200 ? page : null;
  }).catch(() => null);
}

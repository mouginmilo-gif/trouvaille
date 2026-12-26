import { createServer } from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";
import { directAllowed, isPublicIp, parsePage, readPage, robotsAllows } from "@/lib/research/providers/page";
import { relevantText } from "@/lib/research/collector";
import { setDb, connect, migrate } from "@/lib/db";

describe("page access", () => {
  it("never reaches internal addresses", async () => {
    for (const ip of ["127.0.0.1", "10.1.2.3", "169.254.169.254", "192.168.0.1", "::1", "::ffff:127.0.0.1", "fd00::1", "0.0.0.0", "100.64.0.1"]) expect(isPublicIp(ip)).toBe(false);
    expect(isPublicIp("93.184.216.34")).toBe(true);
    const db = await connect({}); await migrate(db); setDb(db);
    let hits = 0; const s = createServer((_, r) => { hits++; r.end("<p>secret</p>"); }); await new Promise<void>((r) => s.listen(0, r));
    const port = (s.address() as any).port;
    for (const u of [`http://127.0.0.1:${port}/`, `http://localhost:${port}/`, "http://localhost/", "http://[::1]/"]) expect(await readPage(u)).toBeNull();
    expect(hits).toBe(0); s.close();
  });
  it("does not open sites whose terms forbid it", () => { expect(directAllowed("https://www.amazon.co.uk/x")).toBe(false); expect(directAllowed("https://m.alibaba.com/")).toBe(false); expect(directAllowed("https://shaktimat.de/")).toBe(true); });
  it("follows robots.txt", () => {
    const t = "User-agent: *\nDisallow: /private\nAllow: /private/ok\n\nUser-agent: badbot\nDisallow: /";
    expect(robotsAllows(t, "/a")).toBe(true); expect(robotsAllows(t, "/private/x")).toBe(false); expect(robotsAllows(t, "/private/ok")).toBe(true);
    expect(robotsAllows("User-agent: TrouvailleBot\nDisallow: /", "/")).toBe(false); expect(robotsAllows("User-agent: *\nDisallow:", "/")).toBe(true); expect(robotsAllows("User-agent: *\nDisallow: /*.pdf$", "/a.pdf")).toBe(false);
  });
  it("extracts text, date, price and image", () => {
    const p = parsePage(`<title>Mat</title><meta property="og:image" content="/i.jpg"><script type="application/ld+json">{"datePublished":"2020-01-01","dateModified":"2025-03-04","price":"69.90","priceCurrency":"EUR"}</script><script>evil()</script><p>Hello</p><table><tr><td>A</td><td>1</td></tr></table>`, "https://x.com/p");
    expect(p).toMatchObject({ title: "Mat", publishedAt: "2025-03-04", image: "https://x.com/i.jpg" }); expect(p.text).toContain("Listed price: 69.90 EUR"); expect(p.text).not.toContain("evil");
  });
  it("skips menus and hidden parts, keeps lines apart, and survives hostile nesting", () => {
    const p = parsePage(`<nav>Menu <img src=x> item</nav><div aria-hidden="true">secret<br>x</div><p>One &euro;5<br>Two<p>Three<svg><title>icon</title></svg><footer>legal</footer> end`, "https://x.com");
    expect(p.text).toBe("One \u20ac5\nTwo\nThree\nend"); expect(p.title).toBeNull();
    const t = Date.now(); parsePage("<div>".repeat(600_000), "https://x.com"); expect(Date.now() - t).toBeLessThan(1500);
  });
  it("keeps the relevant part of long pages", () => { const t = relevantText(["intro", ...Array(3000).fill("lorem ipsum dolor"), "acupressure costs €40"].join("\n"), ["acupressure"], 2000); expect(t).toContain("€40"); expect(t.length).toBeLessThanOrEqual(2000); });
});

describe("Claude client against a mock API", () => {
  const bodies: any[] = []; let replies: { text: string; stop: string }[] = [], status = 200; let server: ReturnType<typeof createServer>;
  beforeAll(async () => {
    server = createServer((req, res) => { let b = ""; req.on("data", (c) => (b += c)).on("end", () => {
      bodies.push({ ...JSON.parse(b), __beta: req.headers["anthropic-beta"] });
      if (status !== 200) { res.writeHead(status, { "content-type": "application/json" }); return res.end(JSON.stringify({ type: "error", error: { type: "authentication_error", message: "bad key" } })); }
      const r = replies.shift()!; res.writeHead(200, { "content-type": "text/event-stream" });
      const send = (type: string, d: object) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...d })}\n\n`);
      send("message_start", { message: { id: "m", type: "message", role: "assistant", model: "claude-opus-5-6", content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1000, output_tokens: 1 } } });
      send("content_block_start", { index: 0, content_block: { type: "text", text: "" } }); send("content_block_delta", { index: 0, delta: { type: "text_delta", text: r.text } }); send("content_block_stop", { index: 0 });
      send("message_delta", { delta: { stop_reason: r.stop, stop_sequence: null }, usage: { output_tokens: 100 } }); send("message_stop", {}); res.end();
    }); });
    await new Promise<void>((r) => server.listen(0, r));
    process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${(server.address() as any).port}`; process.env.ANTHROPIC_API_KEY = "test"; process.env.ANTHROPIC_MODEL = "claude-opus-5-6";
  });
  afterAll(() => { server.close(); });
  const schema = z.object({ n: z.number() }), req = { name: "t", system: "s", prompt: "p", schema };
  it("sends the documented shape, retries bad output and counts cost", async () => {
    const { ClaudeLlm } = await import("@/lib/research/llm"); let cost = 0;
    replies = [{ text: '{"n":', stop: "schema_enforcement_failed" }, { text: '{"n":"x"}', stop: "end_turn" }, { text: '{"n":4}', stop: "end_turn" }];
    expect(await new ClaudeLlm((u) => (cost += u.costUsd)).generate(req)).toEqual({ n: 4 });
    expect(bodies[0]).toMatchObject({ model: "claude-opus-5-6", stream: true, fallbacks: "default", output_config: { effort: "medium", format: { type: "json_schema" } }, __beta: expect.stringContaining("server-side-fallback-2026-07-01") });
    expect(cost).toBeCloseTo(3 * (1000 * 4 + 100 * 20) / 1e6);
  });
  it("stops at once on refusals and bad keys", async () => {
    const { ClaudeLlm, PermanentError } = await import("@/lib/research/llm"); const llm = new ClaudeLlm(() => {});
    replies = [{ text: "", stop: "refusal" }]; await expect(llm.generate(req)).rejects.toThrow(PermanentError);
    status = 401; await expect(llm.generate(req)).rejects.toThrow(/rejected the API key/);
  });
});

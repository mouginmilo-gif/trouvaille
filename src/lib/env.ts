/** Server configuration. Never import this from a client component. */
const get = (k: string) => process.env[k]?.trim() || undefined;

export const env = {
  get anthropicKey() { return get("ANTHROPIC_API_KEY"); },
  get model() { return get("ANTHROPIC_MODEL") ?? "claude-opus-5-6"; },
  get extractionModel() { return get("ANTHROPIC_EXTRACTION_MODEL") ?? env.model; },
  get searchProvider() { return get("SEARCH_PROVIDER") ?? "auto"; },
  get tavilyKey() { return get("TAVILY_API_KEY"); },
  get braveKey() { return get("BRAVE_API_KEY"); },
  get serpApiKey() { return get("SERPAPI_KEY"); },
  get dataForSeo() {
    const login = get("DATAFORSEO_LOGIN"), password = get("DATAFORSEO_PASSWORD");
    return login && password ? { login, password } : undefined;
  },
  get youtubeKey() { return get("YOUTUBE_API_KEY"); },
  get databaseUrl() { return get("DATABASE_URL"); },
  get supabase() {
    const url = get("NEXT_PUBLIC_SUPABASE_URL"), anonKey = get("NEXT_PUBLIC_SUPABASE_ANON_KEY");
    return url && anonKey ? { url, anonKey } : undefined;
  },
  get appUrl() { return get("APP_URL") ?? "http://localhost:3000"; },
  get localDbDir() { return get("LOCAL_DB_DIR") ?? ".data/pg"; },
  get embeddedWorker() {
    const v = get("EMBEDDED_WORKER");
    return v ? v === "true" : !env.databaseUrl;
  },
  get workerConcurrency() { return Math.max(1, Number(get("WORKER_CONCURRENCY") ?? 2) || 2); },
  get maxRunCostUsd() { return Number(get("MAX_RUN_COST_USD") ?? 25) || 25; },
  get defaultPlan() {
    const p = get("DEFAULT_PLAN");
    return p === "free" || p === "pro" || p === "premium" ? p : env.databaseUrl ? "free" : "premium";
  },
};

export type Integration = { id: string; name: string; provides: string; configured: boolean; required: boolean; envVars: string[] };

/** What the engine can and cannot reach right now. Shown to users so gaps are never hidden. */
export function integrations(): Integration[] {
  const search = searchBackend();
  return [
    { id: "claude", name: "Claude API", provides: "Analysis and fact extraction", configured: !!env.anthropicKey, required: true, envVars: ["ANTHROPIC_API_KEY"] },
    { id: "search", name: search ? { tavily: "Tavily", brave: "Brave Search", claude: "Claude web search" }[search] : "Web search", provides: "Live web search", configured: !!search, required: true, envVars: ["TAVILY_API_KEY", "BRAVE_API_KEY", "ANTHROPIC_API_KEY"] },
    { id: "serpapi", name: "SerpApi", provides: "Google Trends history, Google Shopping and Amazon listings", configured: !!env.serpApiKey, required: false, envVars: ["SERPAPI_KEY"] },
    { id: "dataforseo", name: "DataForSEO", provides: "Google keyword search volumes", configured: !!env.dataForSeo, required: false, envVars: ["DATAFORSEO_LOGIN", "DATAFORSEO_PASSWORD"] },
    { id: "youtube", name: "YouTube Data API", provides: "Video interest and view counts", configured: !!env.youtubeKey, required: false, envVars: ["YOUTUBE_API_KEY"] },
  ];
}

export function searchBackend(): "tavily" | "brave" | "claude" | undefined {
  const has = { tavily: !!env.tavilyKey, brave: !!env.braveKey, claude: !!env.anthropicKey };
  const want = env.searchProvider;
  if (want === "tavily" || want === "brave" || want === "claude") return has[want] ? want : undefined;
  return (["tavily", "brave", "claude"] as const).find((p) => has[p]);
}

export const engineReady = () => integrations().every((i) => i.configured || !i.required);

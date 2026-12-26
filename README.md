# Trouvaille

AI-assisted market research for e-commerce. Two entry points share one research engine:

- **Find my 3 products**: seven questions, then 15 to 20 candidate products are proposed, filtered, researched and scored. The best three are returned with full reports.
- **Research one product**: the same report for a product, category or niche the user names.

## Run it locally

```bash
npm install
```

```bash
cp .env.example .env.local
```

Set `ANTHROPIC_API_KEY` in `.env.local`, then:

```bash
npm run check:providers
```

```bash
npm run dev
```

Only the Claude key is mandatory. Without other settings the app uses an embedded Postgres (`.data/pg`), local email and password accounts, Claude's web search, and a worker inside the web process.

## Credentials

| Variable | Needed | Gives |
|---|---|---|
| `ANTHROPIC_API_KEY` | Yes | Analysis, fact extraction, and web search if no other search key is set |
| `TAVILY_API_KEY` or `BRAVE_API_KEY` | No | Dedicated web search, preferred over Claude's when set |
| `SERPAPI_KEY` | No | Google Trends history, Google Shopping, Amazon listings |
| `DATAFORSEO_LOGIN`, `DATAFORSEO_PASSWORD` | No | Google keyword search volumes |
| `YOUTUBE_API_KEY` | No | YouTube views and comments |
| `DATABASE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Production | Supabase database and sign-in |

A missing optional source is reported as unavailable in every report. It is never replaced by a guess.

The default model needs 30-day data retention on the Anthropic organisation. `ANTHROPIC_MODEL` changes it. Requests also opt into server-side model fallback for refusals.

## How a figure earns its place

1. **Extraction**: the model copies a quote and value from a source. `ledger.ts` and `verify.ts` keep it only if both appear in the source text.
2. **Writing**: report sentences cite fact IDs. `gate.ts` deletes sentences containing a figure that is in neither a cited fact nor a calculation.
3. **Calculation**: `finance.ts`, `market.ts` and `scoring.ts` do all arithmetic. The model proposes inputs, each labelled as sourced or as an assumption.
4. **Uncertainty**: weak evidence pulls ratings above 35 down and never raises one. Profitability is calculated, and a product that loses money in the base case cannot get a "worth entering" verdict.

These checks prove that a source said something, not that the source is right.

## Code map

| Path | Role |
|---|---|
| `src/lib/research/engine.ts` | Research stages, iteration, selection of the final three |
| `src/lib/research/queue.ts` | Jobs, leases, retries, checkpoints, cost cap |
| `src/lib/research/providers/` | Search, page reader (robots.txt, pacing, private-address blocking), data APIs |
| `src/lib/runs.ts`, `src/lib/plans.ts` | Access control and plan limits |
| `src/app/`, `src/components/` | Interface |
| `supabase/migrations/` | Schema, with row-level security on every table |
| `src/content/example.ts` | The public example, researched by hand from search excerpts |

## Deploy

1. Create a Supabase project and set the three database and sign-in variables, plus `APP_URL`.
2. Run `npm run migrate`.
3. Host the web app (`npm run build`, `npm start`).
4. Run `npm run worker` as a separate long-lived process with the same variables. Runs take minutes, so serverless functions are not suitable.

`MAX_RUN_COST_USD` (25 by default) stops a run that gets too expensive. Set `DEFAULT_PLAN=free` before opening sign-up to the public.

## Plans and payments

`plans.ts` defines Free, Pro and Premium limits, enforced on the server. No payment is implemented. To add Stripe, have a webhook update `profiles.plan`; nothing else needs to change.

## Tests

```bash
npm test
```

Set `TEST_DATABASE_URL` to a **disposable** database to run the engine tests on real Postgres: its `public` schema is dropped. `tests/stub.ts` and `tests/qa-worker.ts` hold stand-ins for the model and the web. The app never imports them.

## Not covered

- Meta Ad Library, TikTok Creative Center, Pinterest Trends, Similarweb, Statista and Euromonitor have no direct integration. They can appear only as web-search excerpts.
- Sites whose terms forbid automated access (Amazon, Alibaba, Etsy, Trustpilot and others in `page.ts`) are never opened directly.
- VAT, duty and freight are planning values. Check them for your country and product.

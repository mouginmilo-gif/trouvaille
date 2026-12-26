import { log } from "../log";

export class HttpError extends Error {
  constructor(public host: string, public status: number, detail = "") { super(`${host} answered ${status}${detail ? `: ${detail}` : ""}`); }
}
export const sleep = (ms: number, signal?: AbortSignal) => new Promise<void>((res, rej) => {
  const t = setTimeout(res, ms);
  signal?.addEventListener("abort", () => { clearTimeout(t); rej(signal.reason); }, { once: true });
});

/** Runs calls to one host in order with a minimum gap, so we stay under provider and site rate limits. */
const lanes = new Map<string, Promise<unknown>>();
export function paced<T>(host: string, gapMs: number, fn: () => Promise<T>): Promise<T> {
  const prev = lanes.get(host) ?? Promise.resolve();
  const start = prev.catch(() => {});
  const run = start.then(fn);
  lanes.set(host, start.then(() => sleep(gapMs)));
  return run;
}

export async function fetchJson<T = any>(url: string, init: RequestInit = {}, opts: { tries?: number; timeoutMs?: number; gapMs?: number } = {}): Promise<T> {
  const { tries = 3, timeoutMs = 30_000, gapMs = 150 } = opts, host = new URL(url).host;
  for (let n = 1; ; n++) {
    try {
      const res = await paced(host, gapMs, () => fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) }));
      if (res.ok) return (await res.json()) as T;
      const err = new HttpError(host, res.status, (await res.text()).slice(0, 200));
      if ((res.status !== 429 && res.status < 500) || n >= tries) throw err;
      const after = Number(res.headers.get("retry-after"));
      await sleep(after > 0 ? Math.min(after, 60) * 1000 : 800 * 2 ** n);
    } catch (e) {
      if (e instanceof HttpError || n >= tries) throw e;
      log.warn({ host, attempt: n, err: (e as Error).message }, "request failed, retrying");
      await sleep(800 * 2 ** n);
    }
  }
}
export const parallel = async <T, R>(items: T[], limit: number, fn: (x: T, i: number) => Promise<R>): Promise<R[]> => {
  const out: R[] = new Array(items.length); let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => { while (next < items.length) { const i = next++; out[i] = await fn(items[i], i); } }));
  return out;
};

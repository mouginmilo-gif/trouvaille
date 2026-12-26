import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { env } from "../env";
import { log } from "../log";

export type Usage = { inputTokens: number; outputTokens: number; searches: number; calls: number; costUsd: number };
export interface LlmRequest<T> { name: string; system: string; prompt: string; schema: z.ZodType<T>; effort?: "low" | "medium" | "high"; role?: "analysis" | "extraction" }
export interface Llm { generate<T>(req: LlmRequest<T>): Promise<T> }

/** Problems retrying cannot fix. The job stops and the message is shown to the user. */
export class PermanentError extends Error {}

// USD per million tokens: input, output, cache read. An unlisted model is costed at the highest rate so the cap stays safe.
const PRICES: Record<string, [number, number, number]> = {
  "claude-opus-5-6": [4, 20, 0.2], "claude-opus-5-5": [4, 20, 0.2], "claude-sonnet-5-6": [2, 10, 0.1], "claude-sonnet-5-5": [2, 10, 0.1], "claude-haiku-5-5": [0.5, 2.5, 0.05],
};
export function costOf(model: string, u: { input_tokens: number; output_tokens: number; cache_read_input_tokens?: number | null; cache_creation_input_tokens?: number | null; server_tool_use?: { web_search_requests?: number | null } | null }) {
  const [i, o, r] = PRICES[model] ?? [10, 50, 1];
  return (u.input_tokens * i + (u.cache_creation_input_tokens ?? 0) * i * 1.25 + (u.cache_read_input_tokens ?? 0) * r + u.output_tokens * o) / 1e6 + (u.server_tool_use?.web_search_requests ?? 0) * 0.01;
}

let client: Anthropic | undefined;
export function anthropic() {
  if (!env.anthropicKey) throw new PermanentError("ANTHROPIC_API_KEY is not set.");
  return (client ??= new Anthropic({ apiKey: env.anthropicKey, maxRetries: 4, timeout: 15 * 60_000 }));
}

export class ClaudeLlm implements Llm {
  constructor(private onUsage: (u: Usage) => void, private signal?: AbortSignal) {}

  record(model: string, usage: any) {
    this.onUsage({
      inputTokens: usage.input_tokens + (usage.cache_read_input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0),
      outputTokens: usage.output_tokens, searches: usage.server_tool_use?.web_search_requests ?? 0, calls: 1, costUsd: costOf(model, usage),
    });
  }

  async generate<T>(req: LlmRequest<T>): Promise<T> {
    const model = req.role === "extraction" ? env.extractionModel : env.model;
    let useFormat = true, correction = "", last = "";
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        // Only the plain schema is sent. The helper's own parser throws on bad output before we can count what the call cost.
        const { type, schema } = betaZodOutputFormat(req.schema);
        const schemaNote = useFormat ? "" : `\n\nReply with one JSON object and nothing else. It must match this JSON Schema:\n${JSON.stringify(z.toJSONSchema(req.schema))}`;
        const message = await anthropic().beta.messages.stream({
          model, max_tokens: 64_000, system: req.system,
          messages: [{ role: "user", content: req.prompt + schemaNote + correction }],
          output_config: { effort: req.effort ?? "medium", ...(useFormat ? { format: { type, schema } } : {}) },
          // If a safety classifier declines, the API reruns the request on a suitable model.
          betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
        }, { signal: this.signal }).finalMessage();
        this.record(message.model, message.usage);
        const stop = message.stop_reason as string;
        if (stop === "refusal") throw new PermanentError("The AI model declined this topic. Try a different product or wording.");
        if (stop !== "end_turn") { last = `stopped early (${stop})`; continue; }
        const text = message.content.filter((b) => b.type === "text").at(-1)?.text ?? "";
        const parsed = req.schema.safeParse(JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)));
        if (parsed.success) return parsed.data;
        last = z.prettifyError(parsed.error).slice(0, 1500);
        correction = `\n\nA previous answer did not fit the format:\n${last}\nReturn a corrected full answer.`;
      } catch (e) {
        if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) throw new PermanentError("The Claude API rejected the API key. Check ANTHROPIC_API_KEY.");
        if (e instanceof Anthropic.NotFoundError) throw new PermanentError(`The Claude API does not know the model "${model}". Check ANTHROPIC_MODEL.`);
        if (e instanceof Anthropic.BadRequestError) {
          if (/credit balance/i.test(e.message)) throw new PermanentError("The Claude API account is out of credit.");
          if (useFormat && /schema|output_config|grammar|format/i.test(e.message)) { useFormat = false; last = "schema rejected"; continue; }
          throw new PermanentError(`The Claude API rejected the request (${req.name}): ${e.message.slice(0, 200)}`);
        }
        if (e instanceof SyntaxError || (e instanceof Anthropic.AnthropicError && !(e instanceof Anthropic.APIError))) { last = "invalid JSON"; continue; }
        throw e; // rate limits, 5xx and network errors were already retried by the SDK: let the job retry later
      }
      log.warn({ step: req.name, attempt, last }, "model output rejected, retrying");
    }
    throw new Error(`The model did not return a usable answer for "${req.name}": ${last}`);
  }
}

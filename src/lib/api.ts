import "server-only";
import { currentUser, type User } from "./auth";
import { env } from "./env";
import { log } from "./log";
import { UserError } from "./runs";

/** Shared route wrapper: same-origin check, sign-in check, and safe error messages. */
export function handler<C>(fn: (req: Request, user: User, ctx: C) => Promise<Response>) {
  return async (req: Request, ctx: C) => {
    try {
      if (req.method !== "GET") {
        const origin = req.headers.get("origin");
        if (origin && new URL(origin).host !== req.headers.get("host") && origin !== new URL(env.appUrl).origin) return Response.json({ error: "Request blocked." }, { status: 403 });
        if (req.method !== "DELETE" && !req.headers.get("content-type")?.startsWith("application/json")) return Response.json({ error: "Expected JSON." }, { status: 415 });
      }
      const user = await currentUser();
      if (!user) return Response.json({ error: "Sign in to continue." }, { status: 401 });
      return await fn(req, user, ctx);
    } catch (e) {
      if (e instanceof UserError) return Response.json({ error: e.message }, { status: e.status });
      if (e instanceof SyntaxError) return Response.json({ error: "Invalid JSON." }, { status: 400 });
      log.error({ err: (e as Error).message, stack: (e as Error).stack }, "request failed");
      return Response.json({ error: "Something went wrong on our side. Try again." }, { status: 500 });
    }
  };
}

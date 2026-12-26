import { handler } from "@/lib/api";
import { getDb } from "@/lib/db";
import { runStatus, UserError } from "@/lib/runs";

type Ctx = { params: Promise<{ id: string }> };
export const GET = handler<Ctx>(async (_, user, { params }) => {
  const run = await runStatus(user.id, (await params).id);
  if (!run) throw new UserError("Research not found.", 404);
  return Response.json(run, { headers: { "cache-control": "no-store" } });
});
/** Cancels a run in progress. Finished research is kept. */
export const DELETE = handler<Ctx>(async (_, user, { params }) => {
  const { id } = await params;
  if (!(await runStatus(user.id, id))) throw new UserError("Research not found.", 404);
  await (await getDb()).query("update research_runs set status='cancelled', finished_at=now(), lease_until=null where id=$1 and user_id=$2 and status in ('queued','running')", [id, user.id]);
  return Response.json({ ok: true });
});

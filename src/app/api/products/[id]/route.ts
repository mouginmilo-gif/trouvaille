import { z } from "zod";
import { handler } from "@/lib/api";
import { getDb } from "@/lib/db";
import { getProduct, UserError } from "@/lib/runs";

export const PATCH = handler<{ params: Promise<{ id: string }> }>(async (req, user, { params }) => {
  const body = z.object({ saved: z.boolean() }).safeParse(await req.json()), { id } = await params;
  if (!body.success) throw new UserError("Expected { saved: true | false }.");
  if (!(await getProduct(user, id))) throw new UserError("Product not found.", 404);
  await (await getDb()).query("update products set saved=$3 where id=$1 and user_id=$2", [id, user.id, body.data.saved]);
  return Response.json({ ok: true });
});

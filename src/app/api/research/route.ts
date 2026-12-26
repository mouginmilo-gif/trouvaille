import { handler } from "@/lib/api";
import { RunInput } from "@/lib/research/profile";
import { createRun, UserError } from "@/lib/runs";

export const POST = handler(async (req, user) => {
  const parsed = RunInput.safeParse(await req.json());
  if (!parsed.success) throw new UserError(parsed.error.issues[0].message);
  return Response.json({ id: await createRun(user, parsed.data) }, { status: 201 });
});

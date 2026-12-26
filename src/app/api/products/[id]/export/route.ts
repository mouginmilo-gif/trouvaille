import { handler } from "@/lib/api";
import { getProduct, UserError } from "@/lib/runs";
import { toCsv, toMarkdown } from "@/lib/export";

export const GET = handler<{ params: Promise<{ id: string }> }>(async (req, user, { params }) => {
  if (!user.entitlements.export) throw new UserError("Report export is part of the Premium plan.", 403);
  const product = await getProduct(user, (await params).id);
  if (!product) throw new UserError("Product not found.", 404);
  const csv = new URL(req.url).searchParams.get("format") === "csv", slug = product.report.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "report";
  return new Response(csv ? toCsv(product.report) : toMarkdown(product.report), { headers: { "content-type": csv ? "text/csv; charset=utf-8" : "text/markdown; charset=utf-8", "content-disposition": `attachment; filename="${slug}.${csv ? "csv" : "md"}"`, "cache-control": "private, no-store" } });
});

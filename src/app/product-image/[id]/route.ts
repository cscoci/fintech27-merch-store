import { eq } from "drizzle-orm";
import { db } from "@/db";
import { productImages } from "@/db/schema";

export async function GET(_req: Request, ctx: RouteContext<"/product-image/[id]">) {
  const { id } = await ctx.params;
  const [img] = await db.select().from(productImages).where(eq(productImages.productId, Number(id))).limit(1);
  if (!img) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(img.data), {
    headers: {
      "Content-Type": img.contentType,
      // URLs include ?v=<version>, so a new photo gets a new URL.
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}

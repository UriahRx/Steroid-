import { getVisibleByIds } from "@/lib/products";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const ids = (new URL(req.url).searchParams.get("ids") || "").split(",").map(Number).slice(0, 100);
  const products = (await getVisibleByIds(ids)).map((p) => ({ id: p.id, name: p.name, price: p.price, stock: p.stock, image: p.image }));
  return Response.json({ products });
}

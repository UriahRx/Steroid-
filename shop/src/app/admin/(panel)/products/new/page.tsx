import Flash from "@/components/Flash";
import { requireUser } from "@/lib/auth";
import { listCategories } from "@/lib/products";
import ProductForm from "../ProductForm";

export default async function NewProduct({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser("admin");
  const sp = await searchParams;
  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-xl font-bold">新增商品</h1>
      <Flash err={sp.err} />
      <ProductForm images={[]} categories={await listCategories()} />
    </div>
  );
}

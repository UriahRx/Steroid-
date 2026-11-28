import { notFound } from "next/navigation";
import { getSettings } from "@/lib/settings";

const PAGES = {
  notice: ["購物須知", "purchase_notice"],
  returns: ["退換貨政策", "return_policy"],
  privacy: ["隱私權政策", "privacy_policy"],
} as const;

export default async function InfoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = PAGES[slug as keyof typeof PAGES];
  if (!page) notFound();
  const s = await getSettings();
  return (
    <div className="card mx-auto max-w-3xl">
      <h1 className="mb-4 text-xl font-bold text-brand-dark">{page[0]}</h1>
      <div className="whitespace-pre-line leading-relaxed text-gray-700">{s[page[1]]}</div>
    </div>
  );
}

import { redirect } from "next/navigation";

interface LegacyPurchaseDetailPageProps {
  params: Promise<{ id: string }>;
}

/** Legacy route kept for bookmarks and shared links. */
export default async function SellerPurchaseDetailRedirectPage({
  params,
}: LegacyPurchaseDetailPageProps) {
  const { id } = await params;
  redirect(`/dashboard/seller/orders/${encodeURIComponent(id)}`);
}

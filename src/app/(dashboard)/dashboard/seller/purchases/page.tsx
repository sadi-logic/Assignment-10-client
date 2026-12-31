import { redirect } from "next/navigation";

/** Legacy route kept for bookmarks and shared links. */
export default function SellerPurchasesRedirectPage() {
  redirect("/dashboard/seller/orders");
}

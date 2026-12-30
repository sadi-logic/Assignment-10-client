import { redirect } from "next/navigation";

/** Legacy route kept for bookmarks and shared links. */
export default function UserBecomeSellerRedirectPage() {
  redirect("/become-seller");
}

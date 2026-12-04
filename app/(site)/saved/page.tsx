import { redirect } from "next/navigation";

// The "Saved tours" feature was removed; keep this route alive as a redirect
// in case it's bookmarked anywhere.
export default function SavedToursPage() {
  redirect("/tours");
}

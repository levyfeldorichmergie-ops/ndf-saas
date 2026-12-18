import { redirect } from "next/navigation";
import { homeFor, requireUser } from "@/lib/auth";

// L'accueil renvoie chacun vers son espace.
export default async function Home() {
  const user = await requireUser();
  redirect(homeFor(user.role));
}

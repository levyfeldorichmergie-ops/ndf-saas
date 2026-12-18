import Link from "next/link";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { ROLES, type Role } from "@/lib/constants";
import { logout } from "@/app/actions";

export async function Header() {
  const session = await getSession();
  const user = session.userId ? await prisma.user.findUnique({ where: { id: session.userId } }) : null;
  const role = user?.role as Role | undefined;

  return (
    <header className="border-b bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link href="/" className="font-semibold">
          NDF Express
        </Link>
        {user && (
          <nav className="flex items-center gap-4 text-sm">
            {(role === "SALARIE" || role === "PATRON" || role === "ADMIN") && <Link href="/notes">Mes notes</Link>}
            {(role === "PATRON" || role === "ADMIN") && <Link href="/validation">Validation et versements</Link>}
            {role === "COMPTABLE" && <Link href="/comptabilite">Comptabilité</Link>}
            <span className="text-gray-500">
              {user.name} · {ROLES[role!]}
            </span>
            <form action={logout}>
              <button className="text-gray-500 underline">Déconnexion</button>
            </form>
          </nav>
        )}
      </div>
    </header>
  );
}

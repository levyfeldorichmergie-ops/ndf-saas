import "server-only";
import { redirect } from "next/navigation";
import { prisma } from "./db";
import { getSession } from "./session";
import { STATUTS_COMPTABLE, type Role, type Statut } from "./constants";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  companyId: string;
};

// Renvoie l'utilisateur connecté, ou redirige vers la page de connexion.
export async function requireUser(): Promise<CurrentUser> {
  const session = await getSession();
  if (!session.userId) redirect("/login");
  const user = await prisma.user.findUnique({ where: { id: session.userId } });
  if (!user) redirect("/login");
  return { id: user.id, name: user.name, email: user.email, role: user.role as Role, companyId: user.companyId };
}

export async function requireRole(...roles: Role[]): Promise<CurrentUser> {
  const user = await requireUser();
  if (!roles.includes(user.role)) redirect("/");
  return user;
}

type ReportForAccess = { companyId: string; employeeId: string; status: string };

// Règle centrale : qui peut voir une note de frais.
export function canView(user: CurrentUser, report: ReportForAccess): boolean {
  if (report.companyId !== user.companyId) return false;
  switch (user.role) {
    case "SALARIE":
      return report.employeeId === user.id;
    case "PATRON":
    case "ADMIN":
      // Le patron voit tout sauf les brouillons des salariés.
      return report.status !== "BROUILLON" || report.employeeId === user.id;
    case "COMPTABLE":
      // Le comptable ne voit rien tant que le patron n'a pas validé.
      return STATUTS_COMPTABLE.includes(report.status as Statut);
  }
}

// Page d'accueil selon le rôle.
export function homeFor(role: Role): string {
  switch (role) {
    case "SALARIE":
      return "/notes";
    case "PATRON":
    case "ADMIN":
      return "/validation";
    case "COMPTABLE":
      return "/comptabilite";
  }
}

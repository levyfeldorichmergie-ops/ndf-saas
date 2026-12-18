import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { canView, type CurrentUser } from "@/lib/auth";
import type { Role } from "@/lib/constants";
import { readReceipt } from "@/lib/uploads";

const TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  heic: "image/heic",
  pdf: "application/pdf",
};

// Affiche un justificatif, seulement si l'utilisateur a le droit de voir la note.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session.userId) return new Response("Non connecté", { status: 401 });
  const dbUser = await prisma.user.findUnique({ where: { id: session.userId } });
  const expense = await prisma.expense.findUnique({ where: { id }, include: { report: true } });
  if (!dbUser || !expense?.receiptPath) return new Response("Introuvable", { status: 404 });

  const user: CurrentUser = { ...dbUser, role: dbUser.role as Role };
  if (!canView(user, expense.report)) return new Response("Introuvable", { status: 404 });

  const file = await readReceipt(expense.receiptPath);
  const ext = expense.receiptPath.split(".").pop() ?? "";
  return new Response(new Uint8Array(file), { headers: { "Content-Type": TYPES[ext] ?? "application/octet-stream" } });
}

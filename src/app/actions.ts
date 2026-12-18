"use server";

// Toutes les actions du site (formulaires). Chaque action vérifie qui est connecté
// et si la note de frais est dans le bon statut avant de modifier quoi que ce soit.

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { homeFor, requireRole, requireUser, type CurrentUser } from "@/lib/auth";
import { CATEGORIES, MODES_PAIEMENT, type Role } from "@/lib/constants";
import { parseEuros } from "@/lib/format";
import { saveReceipt } from "@/lib/uploads";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 Mo
const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/heic": "heic",
  "application/pdf": "pdf",
};

function text(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

async function log(reportId: string, userId: string, action: string, detail?: string) {
  await prisma.auditLog.create({ data: { reportId, userId, action, detail } });
}

// Charge une note de la société de l'utilisateur, ou renvoie à l'accueil.
async function loadReport(user: CurrentUser, id: string) {
  const report = await prisma.expenseReport.findFirst({ where: { id, companyId: user.companyId } });
  if (!report) redirect(homeFor(user.role));
  return report;
}

// ---------- Connexion ----------

export async function login(formData: FormData) {
  const email = text(formData, "email").toLowerCase();
  const password = text(formData, "password");
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    redirect("/login?erreur=identifiants");
  }
  const session = await getSession();
  session.userId = user.id;
  await session.save();
  redirect(homeFor(user.role as Role));
}

export async function logout() {
  const session = await getSession();
  session.destroy();
  redirect("/login");
}

// ---------- Salarié ----------

export async function createReport(formData: FormData) {
  const user = await requireRole("SALARIE", "PATRON", "ADMIN");
  const title = text(formData, "title") || "Note de frais";
  const report = await prisma.$transaction(async (tx) => {
    const last = await tx.expenseReport.findFirst({
      where: { companyId: user.companyId },
      orderBy: { number: "desc" },
    });
    return tx.expenseReport.create({
      data: { title, number: (last?.number ?? 0) + 1, employeeId: user.id, companyId: user.companyId },
    });
  });
  await log(report.id, user.id, "Création");
  redirect(`/notes/${report.id}`);
}

// Le salarié ne peut modifier que ses notes en brouillon ou refusées.
async function loadEditableReport(user: CurrentUser, id: string) {
  const report = await loadReport(user, id);
  if (report.employeeId !== user.id || !["BROUILLON", "REFUSEE"].includes(report.status)) {
    redirect(`/notes/${id}?erreur=non-modifiable`);
  }
  return report;
}

export async function addExpense(formData: FormData) {
  const user = await requireUser();
  const reportId = text(formData, "reportId");
  await loadEditableReport(user, reportId);

  const back = `/notes/${reportId}`;
  const date = new Date(text(formData, "date"));
  const supplier = text(formData, "supplier");
  const category = text(formData, "category");
  const amountTTC = parseEuros(text(formData, "amountTTC"));
  const vatAmount = text(formData, "vatAmount") ? parseEuros(text(formData, "vatAmount")) : 0;
  const vatRate = text(formData, "vatRate") ? Number(text(formData, "vatRate")) : null;

  if (isNaN(date.getTime()) || !supplier || !(category in CATEGORIES)) redirect(`${back}?erreur=champs`);
  if (amountTTC === null || amountTTC <= 0 || vatAmount === null || vatAmount > amountTTC) {
    redirect(`${back}?erreur=montant`);
  }

  // Enregistrement du justificatif (photo ou PDF)
  let receiptPath: string | null = null;
  const file = formData.get("receipt");
  if (file instanceof File && file.size > 0) {
    const ext = ALLOWED_TYPES[file.type];
    if (!ext || file.size > MAX_FILE_SIZE) redirect(`${back}?erreur=fichier`);
    receiptPath = await saveReceipt(user.companyId, ext, Buffer.from(await file.arrayBuffer()));
  }

  await prisma.expense.create({
    data: {
      reportId,
      date,
      supplier,
      category,
      amountTTC,
      vatAmount,
      vatRate,
      receiptPath,
      note: text(formData, "note") || null,
    },
  });
  revalidatePath(back);
  redirect(back);
}

export async function deleteExpense(formData: FormData) {
  const user = await requireUser();
  const expenseId = text(formData, "expenseId");
  const expense = await prisma.expense.findUnique({ where: { id: expenseId } });
  if (!expense) redirect("/notes");
  await loadEditableReport(user, expense.reportId);
  await prisma.expense.delete({ where: { id: expenseId } });
  revalidatePath(`/notes/${expense.reportId}`);
}

export async function submitReport(formData: FormData) {
  const user = await requireUser();
  const reportId = text(formData, "reportId");
  await loadEditableReport(user, reportId);
  const count = await prisma.expense.count({ where: { reportId } });
  if (count === 0) redirect(`/notes/${reportId}?erreur=vide`);
  await prisma.expenseReport.update({
    where: { id: reportId },
    data: { status: "SOUMISE", submittedAt: new Date(), refusalReason: null },
  });
  await log(reportId, user.id, "Soumise au patron");
  revalidatePath(`/notes/${reportId}`);
}

// ---------- Patron ----------

export async function validateReport(formData: FormData) {
  const user = await requireRole("PATRON", "ADMIN");
  const report = await loadReport(user, text(formData, "reportId"));
  if (report.status !== "SOUMISE") redirect(`/notes/${report.id}?erreur=statut`);
  await prisma.expenseReport.update({
    where: { id: report.id },
    data: { status: "VALIDEE", validatedAt: new Date() },
  });
  await log(report.id, user.id, "Validée par le patron");
  revalidatePath("/validation");
  redirect("/validation");
}

export async function refuseReport(formData: FormData) {
  const user = await requireRole("PATRON", "ADMIN");
  const report = await loadReport(user, text(formData, "reportId"));
  const reason = text(formData, "reason");
  if (report.status !== "SOUMISE") redirect(`/notes/${report.id}?erreur=statut`);
  if (!reason) redirect(`/notes/${report.id}?erreur=motif`);
  await prisma.expenseReport.update({
    where: { id: report.id },
    data: { status: "REFUSEE", refusalReason: reason },
  });
  await log(report.id, user.id, "Refusée par le patron", reason);
  revalidatePath("/validation");
  redirect("/validation");
}

// « Versé » : uniquement sur une note déjà validée.
export async function markPaid(formData: FormData) {
  const user = await requireRole("PATRON", "ADMIN");
  const report = await loadReport(user, text(formData, "reportId"));
  if (!["VALIDEE", "CONTROLEE", "EXPORTEE"].includes(report.status)) {
    redirect(`/notes/${report.id}?erreur=statut`);
  }
  const paidAt = new Date(text(formData, "paidAt") || Date.now());
  const method = text(formData, "paidMethod");
  if (isNaN(paidAt.getTime()) || !MODES_PAIEMENT.includes(method)) redirect(`/notes/${report.id}?erreur=paiement`);
  await prisma.expenseReport.update({ where: { id: report.id }, data: { paidAt, paidMethod: method } });
  await log(report.id, user.id, "Marquée versée", `${method} le ${paidAt.toLocaleDateString("fr-FR")}`);
  revalidatePath("/validation");
  revalidatePath(`/notes/${report.id}`);
}

export async function unmarkPaid(formData: FormData) {
  const user = await requireRole("PATRON", "ADMIN");
  const report = await loadReport(user, text(formData, "reportId"));
  await prisma.expenseReport.update({ where: { id: report.id }, data: { paidAt: null, paidMethod: null } });
  await log(report.id, user.id, "Versement annulé");
  revalidatePath("/validation");
  revalidatePath(`/notes/${report.id}`);
}

// ---------- Comptable ----------

export async function markControlled(formData: FormData) {
  const user = await requireRole("COMPTABLE");
  const report = await loadReport(user, text(formData, "reportId"));
  if (report.status !== "VALIDEE") redirect(`/notes/${report.id}?erreur=statut`);
  await prisma.expenseReport.update({
    where: { id: report.id },
    data: { status: "CONTROLEE", controlledAt: new Date() },
  });
  await log(report.id, user.id, "Écritures contrôlées par le comptable");
  revalidatePath("/comptabilite");
  redirect("/comptabilite");
}

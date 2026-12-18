import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { ReportTable, reportRowInclude } from "@/components/report-table";
import { euros } from "@/lib/format";

// Espace patron : notes à valider, notes à verser, notes déjà versées.
export default async function ValidationPage() {
  const user = await requireRole("PATRON", "ADMIN");
  const base = { companyId: user.companyId };
  const validated = { in: ["VALIDEE", "CONTROLEE", "EXPORTEE"] };

  const [aValider, aVerser, versees] = await Promise.all([
    prisma.expenseReport.findMany({
      where: { ...base, status: "SOUMISE" },
      include: reportRowInclude,
      orderBy: { submittedAt: "asc" },
    }),
    prisma.expenseReport.findMany({
      where: { ...base, status: validated, paidAt: null },
      include: reportRowInclude,
      orderBy: { validatedAt: "asc" },
    }),
    prisma.expenseReport.findMany({
      where: { ...base, status: validated, paidAt: { not: null } },
      include: reportRowInclude,
      orderBy: { paidAt: "desc" },
      take: 50,
    }),
  ]);
  const resteAVerser = aVerser.flatMap((r) => r.expenses).reduce((s, e) => s + e.amountTTC, 0);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-semibold">Validation et versements</h1>
        <p className="text-sm text-gray-600">Reste à verser aux salariés : {euros(resteAVerser)}</p>
      </div>
      <ReportTable title="À valider" reports={aValider} />
      <ReportTable title="Validées, à verser" reports={aVerser} showPaid />
      <ReportTable title="Déjà versées (50 dernières)" reports={versees} showPaid />
    </div>
  );
}

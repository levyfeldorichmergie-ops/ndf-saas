import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { ReportTable, reportRowInclude } from "@/components/report-table";

// Espace comptable : uniquement les notes validées par le patron.
export default async function ComptabilitePage() {
  const user = await requireRole("COMPTABLE");
  const base = { companyId: user.companyId };

  const [aControler, controlees] = await Promise.all([
    prisma.expenseReport.findMany({
      where: { ...base, status: "VALIDEE" },
      include: reportRowInclude,
      orderBy: { validatedAt: "asc" },
    }),
    prisma.expenseReport.findMany({
      where: { ...base, status: { in: ["CONTROLEE", "EXPORTEE"] } },
      include: reportRowInclude,
      orderBy: { controlledAt: "desc" },
      take: 50,
    }),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-semibold">Comptabilité</h1>
        <p className="text-sm text-gray-600">
          Seules les notes validées par le patron apparaissent ici. L&apos;export FEC arrive en phase 3.
        </p>
      </div>
      <ReportTable title="À contrôler" reports={aControler} />
      <ReportTable title="Contrôlées" reports={controlees} />
    </div>
  );
}

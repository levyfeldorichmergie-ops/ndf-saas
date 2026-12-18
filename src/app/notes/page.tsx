import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { createReport } from "@/app/actions";
import { PaidBadge, StatusBadge, btn, input } from "@/components/ui";
import { dateFr, euros, numeroNdf } from "@/lib/format";

// Espace salarié : ses notes de frais et la création d'une nouvelle note.
export default async function MesNotesPage() {
  const user = await requireRole("SALARIE", "PATRON", "ADMIN");
  const reports = await prisma.expenseReport.findMany({
    where: { employeeId: user.id },
    include: { expenses: { select: { amountTTC: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Mes notes de frais</h1>

      <form action={createReport} className="flex gap-2 rounded-lg border bg-white p-4">
        <input name="title" placeholder="Titre (ex. Déplacements décembre 2026)" className={input} />
        <button className={`${btn} whitespace-nowrap`}>Nouvelle note</button>
      </form>

      <table className="w-full rounded-lg border bg-white text-sm">
        <thead className="bg-gray-100 text-left">
          <tr>
            <th className="p-2">N°</th>
            <th className="p-2">Titre</th>
            <th className="p-2">Créée le</th>
            <th className="p-2 text-right">Total TTC</th>
            <th className="p-2">Statut</th>
            <th className="p-2">Remboursement</th>
          </tr>
        </thead>
        <tbody>
          {reports.length === 0 && (
            <tr>
              <td colSpan={6} className="p-4 text-center text-gray-500">
                Aucune note pour l&apos;instant.
              </td>
            </tr>
          )}
          {reports.map((r) => (
            <tr key={r.id} className="border-t">
              <td className="p-2">
                <Link href={`/notes/${r.id}`} className="text-blue-600 underline">
                  {numeroNdf(r.number)}
                </Link>
              </td>
              <td className="p-2">{r.title}</td>
              <td className="p-2">{dateFr(r.createdAt)}</td>
              <td className="p-2 text-right">{euros(r.expenses.reduce((s, e) => s + e.amountTTC, 0))}</td>
              <td className="p-2">
                <StatusBadge status={r.status} />
              </td>
              <td className="p-2">
                {["VALIDEE", "CONTROLEE", "EXPORTEE"].includes(r.status) && <PaidBadge paidAt={r.paidAt} />}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

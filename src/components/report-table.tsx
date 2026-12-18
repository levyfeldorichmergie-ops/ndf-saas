import Link from "next/link";
import { PaidBadge, StatusBadge } from "@/components/ui";
import { dateFr, euros, numeroNdf } from "@/lib/format";

export type ReportRow = {
  id: string;
  number: number;
  title: string;
  status: string;
  submittedAt: Date | null;
  paidAt: Date | null;
  employee: { name: string };
  expenses: { amountTTC: number; vatAmount: number }[];
};

// Tableau de notes réutilisé dans les espaces patron et comptable.
export function ReportTable({ title, reports, showPaid }: { title: string; reports: ReportRow[]; showPaid?: boolean }) {
  return (
    <section>
      <h2 className="mb-2 font-medium">
        {title} <span className="text-gray-500">({reports.length})</span>
      </h2>
      <table className="w-full rounded-lg border bg-white text-sm">
        <thead className="bg-gray-100 text-left">
          <tr>
            <th className="p-2">N°</th>
            <th className="p-2">Salarié</th>
            <th className="p-2">Titre</th>
            <th className="p-2">Soumise le</th>
            <th className="p-2 text-right">TTC</th>
            <th className="p-2 text-right">TVA</th>
            <th className="p-2">Statut</th>
            {showPaid && <th className="p-2">Remboursement</th>}
          </tr>
        </thead>
        <tbody>
          {reports.length === 0 && (
            <tr>
              <td colSpan={8} className="p-4 text-center text-gray-500">
                Rien pour l&apos;instant.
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
              <td className="p-2">{r.employee.name}</td>
              <td className="p-2">{r.title}</td>
              <td className="p-2">{dateFr(r.submittedAt)}</td>
              <td className="p-2 text-right">{euros(r.expenses.reduce((s, e) => s + e.amountTTC, 0))}</td>
              <td className="p-2 text-right">{euros(r.expenses.reduce((s, e) => s + e.vatAmount, 0))}</td>
              <td className="p-2">
                <StatusBadge status={r.status} />
              </td>
              {showPaid && (
                <td className="p-2">
                  <PaidBadge paidAt={r.paidAt} />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export const reportRowInclude = {
  employee: { select: { name: true } },
  expenses: { select: { amountTTC: true, vatAmount: true } },
} as const;

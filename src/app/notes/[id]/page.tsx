import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { canView, requireUser } from "@/lib/auth";
import { CATEGORIES, MODES_PAIEMENT, TAUX_TVA, type Categorie } from "@/lib/constants";
import { dateFr, euros, numeroNdf } from "@/lib/format";
import {
  addExpense,
  deleteExpense,
  markControlled,
  markPaid,
  refuseReport,
  submitReport,
  unmarkPaid,
  validateReport,
} from "@/app/actions";
import { ErrorBanner, PaidBadge, StatusBadge, btn, btnDanger, btnSecondary, input } from "@/components/ui";

export default async function NotePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ erreur?: string }>;
}) {
  const [{ id }, { erreur }] = await Promise.all([params, searchParams]);
  const user = await requireUser();
  const report = await prisma.expenseReport.findUnique({
    where: { id },
    include: {
      employee: { select: { name: true } },
      expenses: { orderBy: { date: "asc" } },
      logs: { include: { user: { select: { name: true } } }, orderBy: { createdAt: "asc" } },
    },
  });
  if (!report || !canView(user, report)) notFound();

  const isOwner = report.employeeId === user.id;
  const editable = isOwner && ["BROUILLON", "REFUSEE"].includes(report.status);
  const isPatron = user.role === "PATRON" || user.role === "ADMIN";
  const validated = ["VALIDEE", "CONTROLEE", "EXPORTEE"].includes(report.status);
  const totalTTC = report.expenses.reduce((s, e) => s + e.amountTTC, 0);
  const totalTVA = report.expenses.reduce((s, e) => s + e.vatAmount, 0);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold">
          {numeroNdf(report.number)} · {report.title}
        </h1>
        <StatusBadge status={report.status} />
        {validated && <PaidBadge paidAt={report.paidAt} />}
      </div>
      <p className="text-sm text-gray-600">
        Salarié : {report.employee.name} · Soumise le {dateFr(report.submittedAt)} · Validée le{" "}
        {dateFr(report.validatedAt)}
      </p>
      <ErrorBanner code={erreur} />
      {report.status === "REFUSEE" && report.refusalReason && (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          Motif du refus : {report.refusalReason}
        </p>
      )}

      {/* Dépenses */}
      <section className="rounded-lg border bg-white">
        <table className="w-full text-sm">
          <thead className="bg-gray-100 text-left">
            <tr>
              <th className="p-2">Date</th>
              <th className="p-2">Fournisseur</th>
              <th className="p-2">Catégorie</th>
              <th className="p-2 text-right">TTC</th>
              <th className="p-2 text-right">TVA</th>
              <th className="p-2">Justificatif</th>
              {editable && <th className="p-2" />}
            </tr>
          </thead>
          <tbody>
            {report.expenses.length === 0 && (
              <tr>
                <td colSpan={7} className="p-4 text-center text-gray-500">
                  Aucune dépense.
                </td>
              </tr>
            )}
            {report.expenses.map((e) => (
              <tr key={e.id} className="border-t">
                <td className="p-2">{dateFr(e.date)}</td>
                <td className="p-2">{e.supplier}</td>
                <td className="p-2">{CATEGORIES[e.category as Categorie]}</td>
                <td className="p-2 text-right">{euros(e.amountTTC)}</td>
                <td className="p-2 text-right">{euros(e.vatAmount)}</td>
                <td className="p-2">
                  {e.receiptPath ? (
                    <a href={`/justificatifs/${e.id}`} target="_blank" className="text-blue-600 underline">
                      Voir
                    </a>
                  ) : (
                    <span className="text-gray-400">Aucun</span>
                  )}
                </td>
                {editable && (
                  <td className="p-2 text-right">
                    <form action={deleteExpense}>
                      <input type="hidden" name="expenseId" value={e.id} />
                      <button className="text-red-600 underline">Supprimer</button>
                    </form>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t font-medium">
              <td className="p-2" colSpan={3}>
                Total
              </td>
              <td className="p-2 text-right">{euros(totalTTC)}</td>
              <td className="p-2 text-right">{euros(totalTVA)}</td>
              <td colSpan={2} />
            </tr>
          </tfoot>
        </table>
      </section>

      {/* Salarié : ajout d'une dépense et soumission */}
      {editable && (
        <>
          <form action={addExpense} className="grid gap-3 rounded-lg border bg-white p-4 sm:grid-cols-2">
            <h2 className="font-medium sm:col-span-2">Ajouter une dépense</h2>
            <input type="hidden" name="reportId" value={report.id} />
            <label className="text-sm">
              Date
              <input name="date" type="date" defaultValue={today} required className={input} />
            </label>
            <label className="text-sm">
              Fournisseur
              <input name="supplier" placeholder="Restaurant Le Bistrot" required className={input} />
            </label>
            <label className="text-sm">
              Catégorie
              <select name="category" required className={input}>
                {Object.entries(CATEGORIES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              Montant TTC (€)
              <input name="amountTTC" inputMode="decimal" placeholder="60,00" required className={input} />
            </label>
            <label className="text-sm">
              Taux de TVA
              <select name="vatRate" className={input}>
                {TAUX_TVA.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              Montant de TVA (€)
              <input name="vatAmount" inputMode="decimal" placeholder="5,45" className={input} />
            </label>
            <label className="text-sm">
              Justificatif (photo ou PDF)
              <input name="receipt" type="file" accept="image/*,application/pdf" className={input} />
            </label>
            <label className="text-sm">
              Commentaire
              <input name="note" placeholder="Client, objet du déplacement…" className={input} />
            </label>
            <div className="sm:col-span-2">
              <button className={btn}>Ajouter</button>
              <span className="ml-3 text-xs text-gray-500">
                La lecture automatique du justificatif par l&apos;IA arrive en phase 2.
              </span>
            </div>
          </form>
          <form action={submitReport}>
            <input type="hidden" name="reportId" value={report.id} />
            <button className={btn}>Soumettre au patron pour validation</button>
          </form>
        </>
      )}

      {/* Patron : validation */}
      {isPatron && report.status === "SOUMISE" && (
        <section className="flex flex-wrap items-end gap-4 rounded-lg border bg-white p-4">
          <form action={validateReport}>
            <input type="hidden" name="reportId" value={report.id} />
            <button className={btn}>Valider la note</button>
          </form>
          <form action={refuseReport} className="flex flex-1 gap-2">
            <input type="hidden" name="reportId" value={report.id} />
            <input name="reason" placeholder="Motif du refus" className={input} />
            <button className={btnDanger}>Refuser</button>
          </form>
        </section>
      )}

      {/* Patron : suivi du versement (seulement après validation) */}
      {isPatron && validated && (
        <section className="rounded-lg border bg-white p-4">
          <h2 className="mb-2 font-medium">Remboursement au salarié</h2>
          {report.paidAt ? (
            <form action={unmarkPaid} className="flex items-center gap-3 text-sm">
              <input type="hidden" name="reportId" value={report.id} />
              <span>
                Versée le {dateFr(report.paidAt)} par {report.paidMethod?.toLowerCase()}.
              </span>
              <button className={btnSecondary}>Annuler le versement</button>
            </form>
          ) : (
            <form action={markPaid} className="flex flex-wrap items-end gap-2 text-sm">
              <input type="hidden" name="reportId" value={report.id} />
              <label>
                Date
                <input name="paidAt" type="date" defaultValue={today} className={input} />
              </label>
              <label>
                Mode
                <select name="paidMethod" className={input}>
                  {MODES_PAIEMENT.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </label>
              <button className={btn}>Cocher « versé »</button>
            </form>
          )}
        </section>
      )}

      {/* Comptable : contrôle */}
      {user.role === "COMPTABLE" && report.status === "VALIDEE" && (
        <section className="rounded-lg border bg-white p-4 text-sm">
          <p className="mb-2 text-gray-600">
            Les écritures proposées par l&apos;IA et leur correction arrivent en phase 2. Pour l&apos;instant, vérifie
            les dépenses et les justificatifs.
          </p>
          <form action={markControlled}>
            <input type="hidden" name="reportId" value={report.id} />
            <button className={btn}>Marquer les écritures comme contrôlées</button>
          </form>
        </section>
      )}

      {/* Historique */}
      <section className="rounded-lg border bg-white p-4">
        <h2 className="mb-2 font-medium">Historique</h2>
        <ul className="space-y-1 text-sm text-gray-700">
          {report.logs.map((l) => (
            <li key={l.id}>
              {l.createdAt.toLocaleString("fr-FR")} · {l.user.name} · {l.action}
              {l.detail && <span className="text-gray-500"> ({l.detail})</span>}
            </li>
          ))}
        </ul>
      </section>

      <Link href="/" className="text-sm text-blue-600 underline">
        ← Retour
      </Link>
    </div>
  );
}

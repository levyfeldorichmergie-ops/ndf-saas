import { STATUTS, type Statut } from "@/lib/constants";

const COULEURS: Record<Statut, string> = {
  BROUILLON: "bg-gray-100 text-gray-700",
  SOUMISE: "bg-amber-100 text-amber-800",
  REFUSEE: "bg-red-100 text-red-800",
  VALIDEE: "bg-green-100 text-green-800",
  CONTROLEE: "bg-blue-100 text-blue-800",
  EXPORTEE: "bg-purple-100 text-purple-800",
};

export function StatusBadge({ status }: { status: string }) {
  const s = status as Statut;
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${COULEURS[s]}`}>{STATUTS[s]}</span>;
}

export function PaidBadge({ paidAt }: { paidAt: Date | null }) {
  return paidAt ? (
    <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-xs font-medium text-white">Versée</span>
  ) : (
    <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs font-medium text-orange-800">À verser</span>
  );
}

const ERREURS: Record<string, string> = {
  identifiants: "E-mail ou mot de passe incorrect.",
  champs: "Merci de remplir la date, le fournisseur et la catégorie.",
  montant: "Montant invalide (exemple : 12,50). La TVA ne peut pas dépasser le TTC.",
  fichier: "Justificatif refusé : formats acceptés JPG, PNG, HEIC ou PDF, 10 Mo maximum.",
  vide: "Ajoute au moins une dépense avant de soumettre.",
  statut: "Cette action n'est pas possible dans le statut actuel de la note.",
  motif: "Indique le motif du refus.",
  paiement: "Date ou mode de paiement invalide.",
  "non-modifiable": "Cette note ne peut plus être modifiée.",
};

export function ErrorBanner({ code }: { code?: string }) {
  if (!code) return null;
  return (
    <p className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
      {ERREURS[code] ?? "Une erreur est survenue."}
    </p>
  );
}

export const btn = "rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700";
export const btnSecondary = "rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm hover:bg-gray-50";
export const btnDanger = "rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700";
export const input = "w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm";

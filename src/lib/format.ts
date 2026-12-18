// Affichage des montants (stockés en centimes) et des dates en français.

export function euros(centimes: number): string {
  return (centimes / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
}

// "12,50" ou "12.50" -> 1250 centimes. Renvoie null si la saisie n'est pas un montant.
export function parseEuros(saisie: string): number | null {
  const propre = saisie.replace(/\s/g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(propre)) return null;
  return Math.round(parseFloat(propre) * 100);
}

export function dateFr(d: Date | null | undefined): string {
  return d ? d.toLocaleDateString("fr-FR") : "—";
}

export function numeroNdf(n: number): string {
  return `NDF-${String(n).padStart(4, "0")}`;
}

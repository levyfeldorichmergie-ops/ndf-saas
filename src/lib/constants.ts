// Libellés affichés à l'écran. Les codes (clés) sont ceux stockés en base.

export const ROLES = {
  SALARIE: "Salarié",
  PATRON: "Patron",
  COMPTABLE: "Comptable",
  ADMIN: "Administrateur",
} as const;
export type Role = keyof typeof ROLES;

export const STATUTS = {
  BROUILLON: "Brouillon",
  SOUMISE: "En attente de validation",
  REFUSEE: "Refusée",
  VALIDEE: "Validée",
  CONTROLEE: "Écritures contrôlées",
  EXPORTEE: "Exportée (FEC)",
} as const;
export type Statut = keyof typeof STATUTS;

// Statuts visibles par le comptable : uniquement après validation du patron.
export const STATUTS_COMPTABLE: Statut[] = ["VALIDEE", "CONTROLEE", "EXPORTEE"];

export const CATEGORIES = {
  REPAS_AFFAIRES: "Repas d'affaires / réception",
  REPAS_MISSION: "Repas en déplacement",
  HOTEL: "Hôtel",
  TRANSPORT: "Train, avion, taxi",
  CARBURANT_VP: "Carburant véhicule de tourisme",
  CARBURANT_VU: "Carburant véhicule utilitaire",
  PEAGE_PARKING: "Péage, parking",
  FOURNITURES: "Fournitures, petit matériel",
  AUTRE: "Autre",
} as const;
export type Categorie = keyof typeof CATEGORIES;

export const TAUX_TVA = [
  { value: "", label: "Pas de TVA" },
  { value: "200", label: "20 %" },
  { value: "100", label: "10 %" },
  { value: "55", label: "5,5 %" },
  { value: "21", label: "2,1 %" },
];

export const MODES_PAIEMENT = ["Virement", "Chèque", "Espèces", "Avec le salaire"];

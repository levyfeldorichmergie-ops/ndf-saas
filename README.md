# NDF Express – SaaS de notes de frais

Le salarié dépose ses notes de frais, le patron les valide, le comptable contrôle les écritures puis exporte un fichier FEC. Le patron coche « versé » quand il a remboursé le salarié.

Cahier des charges complet : voir le document du projet sur Claude.

## Où en est le projet

| Phase | Contenu | État |
| --- | --- | --- |
| 1 | Connexion, rôles, dépôt des NDF, validation patron, accès comptable, « versé », historique | Fait |
| 2 | Lecture des justificatifs par IA et génération des écritures comptables | À faire |
| 3 | Export FEC | À faire |
| 4 | Application mobile | À faire |

## Lancer le projet sur ton Mac (première fois)

1. **Installe Node.js** (version LTS) depuis [nodejs.org](https://nodejs.org/fr). Vérifie dans le Terminal : `node -v` doit afficher v22 ou plus.
2. **Récupère le code** (dans le Terminal) :
   ```bash
   git clone https://github.com/levyfeldorichmergie-ops/ndf-saas.git
   cd ndf-saas
   ```
3. **Installe les dépendances** : `npm install`
4. **Crée ton fichier de configuration** : `cp .env.example .env`, puis ouvre `.env` et remplace `SESSION_PASSWORD` par une longue phrase secrète (32 caractères minimum).
5. **Crée la base de données et les comptes de démo** :
   ```bash
   npx prisma migrate dev
   npx prisma db seed
   ```
6. **Démarre le site** : `npm run dev`, puis ouvre [http://localhost:3000](http://localhost:3000).

Comptes de démo (mot de passe `demo1234`) : `salarie@demo.fr`, `patron@demo.fr`, `comptable@demo.fr`.

## Commandes utiles

| Commande | À quoi ça sert |
| --- | --- |
| `npm run dev` | Lance le site en mode développement (se recharge à chaque modification) |
| `npx prisma studio` | Ouvre une interface pour voir et modifier la base de données |
| `npx prisma migrate dev --name mon_changement` | Applique une modification de `prisma/schema.prisma` à la base |
| `npm run build` | Vérifie que tout compile, comme en production |
| `npm run lint` | Vérifie la qualité du code |

## Organisation du code

```
prisma/schema.prisma        Tables : sociétés, utilisateurs, notes, dépenses, historique
prisma/seed.ts              Données de démo
src/lib/auth.ts             Qui est connecté, qui a le droit de voir quoi (règle centrale)
src/lib/constants.ts        Rôles, statuts, catégories, taux de TVA
src/app/actions.ts          Toutes les actions : déposer, soumettre, valider, refuser, verser, contrôler
src/app/notes/              Espace salarié et page détail d'une note
src/app/validation/         Espace patron : à valider, à verser, versées
src/app/comptabilite/       Espace comptable (uniquement les notes validées)
src/app/justificatifs/      Affichage sécurisé des justificatifs
```

## Règles métier déjà en place

- Une note passe par : brouillon → soumise → validée (ou refusée avec motif, puis corrigée et resoumise) → écritures contrôlées → exportée.
- Le comptable ne voit aucune note tant que le patron ne l'a pas validée (y compris les justificatifs).
- Le bouton « versé » n'existe que sur une note validée ; on enregistre la date et le mode de paiement.
- Chaque action est enregistrée dans l'historique de la note (qui, quoi, quand).
- Les montants sont stockés en centimes pour éviter les erreurs d'arrondi.

// Données de démonstration : une société et un utilisateur par rôle.
// Lancer avec : npx prisma db seed
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaBetterSqlite3({ url: process.env.DATABASE_URL ?? "file:./dev.db" }),
});

async function main() {
  const existing = await prisma.company.findFirst({ where: { siren: "123456789" } });
  if (existing) {
    console.log("Données de démo déjà présentes.");
    return;
  }
  const passwordHash = await bcrypt.hash("demo1234", 10);
  const company = await prisma.company.create({
    data: { name: "Démo SAS", siren: "123456789" },
  });
  const users = [
    { email: "salarie@demo.fr", name: "Paul Martin", role: "SALARIE", auxAccount: "MARTINP" },
    { email: "patron@demo.fr", name: "Sophie Durand", role: "PATRON", auxAccount: null },
    { email: "comptable@demo.fr", name: "Cabinet Compta", role: "COMPTABLE", auxAccount: null },
  ];
  for (const u of users) {
    await prisma.user.create({ data: { ...u, passwordHash, companyId: company.id } });
  }
  console.log("Société Démo SAS créée. Comptes : salarie@demo.fr, patron@demo.fr, comptable@demo.fr (mot de passe demo1234)");
}

main().finally(() => prisma.$disconnect());

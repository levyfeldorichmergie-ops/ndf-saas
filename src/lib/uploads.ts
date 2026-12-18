import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

// Stockage local des justificatifs dans le dossier /uploads du projet.
// En production, on remplacera ce fichier par un stockage cloud (S3, Scaleway…).
const UPLOAD_DIR = path.join(/*turbopackIgnore: true*/ process.cwd(), "uploads");

export async function saveReceipt(companyId: string, ext: string, data: Buffer): Promise<string> {
  const relative = `${companyId}/${randomUUID()}.${ext}`;
  await mkdir(path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, companyId), { recursive: true });
  await writeFile(path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, relative), data);
  return relative;
}

export async function readReceipt(relative: string): Promise<Buffer> {
  return readFile(path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, relative));
}

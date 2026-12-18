import "server-only";
import { cookies } from "next/headers";
import { getIronSession } from "iron-session";

export type SessionData = { userId?: string };

const password = process.env.SESSION_PASSWORD;
if (!password || password.length < 32) {
  throw new Error("SESSION_PASSWORD manquant ou trop court (32 caractères minimum) dans .env");
}

// Session stockée dans un cookie chiffré (personne ne peut le lire ni le modifier).
export async function getSession() {
  return getIronSession<SessionData>(await cookies(), {
    password: password!,
    cookieName: "ndf_session",
    cookieOptions: { secure: process.env.NODE_ENV === "production", httpOnly: true, sameSite: "lax" },
  });
}

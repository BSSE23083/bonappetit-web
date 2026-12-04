import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { timingSafeEqual, createHash } from "node:crypto";

/**
 * Admin sign-in for the baker. One account, set with environment variables:
 *   ADMIN_EMAIL, ADMIN_PASSWORD, AUTH_SECRET
 * On your laptop, if they're not set, it falls back to
 *   admin@bonappetit.local / bakery123   (never used in production)
 */
export const SESSION_COOKIE = "ba_admin";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

const isProd = process.env.NODE_ENV === "production";

function secret() {
  const s = process.env.AUTH_SECRET || (isProd ? "" : "dev-only-secret-change-me-dev-only-secret");
  if (!s || s.length < 32) throw new Error("AUTH_SECRET must be set to a random string of at least 32 characters");
  return new TextEncoder().encode(s);
}

export function adminCredentials() {
  const email = process.env.ADMIN_EMAIL || (isProd ? "" : "admin@bonappetit.local");
  const password = process.env.ADMIN_PASSWORD || (isProd ? "" : "bakery123");
  return { email: email.toLowerCase().trim(), password };
}

const hash = (s: string) => createHash("sha256").update(s).digest();

export function checkCredentials(email: string, password: string) {
  const c = adminCredentials();
  if (!c.email || !c.password) return false;
  const okEmail = timingSafeEqual(hash(email.toLowerCase().trim()), hash(c.email));
  const okPass = timingSafeEqual(hash(password), hash(c.password));
  return okEmail && okPass;
}

export async function createSession(email: string) {
  const token = await new SignJWT({ role: "admin", email })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function getSession(): Promise<{ email: string } | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload.role === "admin" ? { email: String(payload.email) } : null;
  } catch {
    return null;
  }
}

/** Call at the top of every admin page and admin action. */
export async function requireAdmin() {
  const s = await getSession();
  if (!s) redirect("/admin/login");
  return s;
}

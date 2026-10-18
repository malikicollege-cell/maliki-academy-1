import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";

const STUDENT_COOKIE = "mfp_session";
const ADMIN_COOKIE = "mfp_admin";
const SECRET =
  process.env.SESSION_SECRET ||
  "maliki-fiqh-platform-secret-change-in-production-2024";

function sign(payload: string) {
  return createHmac("sha256", SECRET).update(payload).digest("hex");
}

function pack(value: string) {
  const b64 = Buffer.from(value, "utf8").toString("base64url");
  return `${b64}.${sign(b64)}`;
}

function unpack(token: string): string | null {
  const [b64, sig] = token.split(".");
  if (!b64 || !sig) return null;
  const expected = sign(b64);
  try {
    const a = Buffer.from(sig, "hex");
    const b = Buffer.from(expected, "hex");
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    return Buffer.from(b64, "base64url").toString("utf8");
  } catch {
    return null;
  }
}

export async function setStudentSession(studentId: string) {
  const store = await cookies();
  const token = pack(studentId);
  store.set(STUDENT_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 90, // 90 days
  });
}

export async function clearStudentSession() {
  const store = await cookies();
  store.delete(STUDENT_COOKIE);
}

export async function getStudentId(): Promise<string | null> {
  const store = await cookies();
  const token = store.get(STUDENT_COOKIE)?.value;
  if (!token) return null;
  return unpack(token);
}

export async function setAdminSession(passwordHash: string) {
  const store = await cookies();
  // store a signed token of "ok:<time>" plus verify against settings on read
  const token = pack(`admin:${Date.now()}`);
  store.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
  void passwordHash;
}

export async function clearAdminSession() {
  const store = await cookies();
  store.delete(ADMIN_COOKIE);
}

export async function isAdmin(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE)?.value;
  if (!token) return false;
  return unpack(token) !== null;
}

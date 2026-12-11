import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "genxcode_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours
const DEFAULT_ADMIN_PASSWORD = "genx.code.26";

declare global {
  var __genxcodeEphemeralSecret: string | undefined;
}

interface SessionPayload {
  role: "admin";
  iat: number;
  exp: number;
}

function sha256Buffer(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

function getSessionSecret(): string {
  const configured = process.env.ADMIN_SESSION_SECRET;
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (!globalThis.__genxcodeEphemeralSecret) {
    globalThis.__genxcodeEphemeralSecret = randomBytes(32).toString("hex");
  }
  return globalThis.__genxcodeEphemeralSecret;
}

function getExpectedAdminPassword(): string {
  const configured = process.env.ADMIN_PASSWORD;
  return configured && configured.length > 0
    ? configured
    : DEFAULT_ADMIN_PASSWORD;
}

export function isAdminAuthConfigured(): boolean {
  return Boolean(getExpectedAdminPassword() && getSessionSecret());
}

export function verifyAdminPassword(submittedPassword: string): boolean {
  const expectedPassword = getExpectedAdminPassword();
  if (!expectedPassword || !submittedPassword) {
    return false;
  }
  const submittedDigest = sha256Buffer(submittedPassword);
  const expectedDigest = sha256Buffer(expectedPassword);
  return timingSafeEqual(submittedDigest, expectedDigest);
}

function signPayload(payloadB64: string, secret: string): string {
  return createHmac("sha256", secret).update(payloadB64).digest("base64url");
}

export function createAdminSessionToken(): string {
  const secret = getSessionSecret();

  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    role: "admin",
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
  };

  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const signature = signPayload(payloadB64, secret);
  return `${payloadB64}.${signature}`;
}

export function verifyAdminSessionToken(token: string | undefined): boolean {
  const secret = getSessionSecret();
  if (!token || !secret || secret.length < 16) {
    return false;
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return false;
  }

  const [payloadB64, providedSig] = parts;
  if (!payloadB64 || !providedSig) {
    return false;
  }

  const expectedSig = signPayload(payloadB64, secret);
  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");

  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }
  if (!timingSafeEqual(providedBuf, expectedBuf)) {
    return false;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as Partial<SessionPayload>;
    const now = Math.floor(Date.now() / 1000);
    return (
      decoded.role === "admin" &&
      typeof decoded.exp === "number" &&
      decoded.exp > now
    );
  } catch {
    return false;
  }
}

export async function verifyAdminSession(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}

export function getAdminCookieOptions(maxAge = SESSION_TTL_SECONDS) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

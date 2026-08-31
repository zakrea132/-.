import { timingSafeEqual } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { ENV } from "./_core/env";

export const STORE_OWNER_COOKIE = "rajih-store-owner";
const OWNER_SESSION_DURATION_SECONDS = 60 * 60 * 12;

function ownerKey() {
  return new TextEncoder().encode(`${ENV.cookieSecret}:rajih-store-owner`);
}

function safeEquals(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

export function verifyOwnerCredentials(username: string, password: string) {
  if (!ENV.storeAdminUsername || !ENV.storeAdminPassword) return false;
  return safeEquals(username, ENV.storeAdminUsername) && safeEquals(password, ENV.storeAdminPassword);
}

export async function createOwnerSession() {
  return new SignJWT({ scope: "store-owner" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer("rajih-shal-store")
    .setIssuedAt()
    .setExpirationTime(`${OWNER_SESSION_DURATION_SECONDS}s`)
    .sign(ownerKey());
}

export async function verifyOwnerSession(token?: string) {
  if (!token || !ENV.cookieSecret) return false;
  try {
    const { payload } = await jwtVerify(token, ownerKey(), { issuer: "rajih-shal-store" });
    return payload.scope === "store-owner";
  } catch {
    return false;
  }
}

export const OWNER_SESSION_MAX_AGE_MS = OWNER_SESSION_DURATION_SECONDS * 1000;

// Session token helpers. No Node-only imports: also used by src/proxy.ts.
import { jwtVerify, SignJWT } from "jose";

export const SESSION_COOKIE = "rsa_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 hours

export type SessionClaims = { userId: number; version: number };

function key() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters");
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(claims: SessionClaims): Promise<string> {
  return new SignJWT({ ver: claims.version })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(claims.userId))
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(key());
}

export async function verifySessionToken(token: string | undefined): Promise<SessionClaims | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    const userId = Number(payload.sub);
    const version = Number(payload.ver);
    return Number.isSafeInteger(userId) && Number.isSafeInteger(version) ? { userId, version } : null;
  } catch {
    return null;
  }
}

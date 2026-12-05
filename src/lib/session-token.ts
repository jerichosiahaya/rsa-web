// Token helpers shared by the proxy and server code (no Node-only imports).
import { jwtVerify, SignJWT } from "jose";

export const SESSION_COOKIE = "rsa_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 hours

function key() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must be set to at least 32 characters");
  }
  return new TextEncoder().encode(secret);
}

export async function signSession(username: string): Promise<string> {
  return new SignJWT({ sub: username })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(key());
}

export async function verifySession(token: string | undefined): Promise<{ username: string } | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    return typeof payload.sub === "string" ? { username: payload.sub } : null;
  } catch {
    return null;
  }
}

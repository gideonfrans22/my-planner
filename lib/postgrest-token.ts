import { SignJWT } from "jose";

const encoder = new TextEncoder();

export async function createPostgrestJwt(userId: string, role = "authenticated") {
  const secret = process.env.PGRST_JWT_SECRET;
  if (!secret) {
    throw new Error("Missing PGRST_JWT_SECRET");
  }

  return new SignJWT({ role })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime("30m")
    .sign(encoder.encode(secret));
}

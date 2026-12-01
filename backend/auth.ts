import { adminAuth } from "./firebase/admin.ts";
import { HttpError } from "./http.ts";

type VerifyToken = (token: string) => Promise<{ directoryAdmin?: unknown }>;

export async function requireDirectoryAdmin(
  request: Request,
  verify: VerifyToken = async (token) => ({ directoryAdmin: (await adminAuth().verifyIdToken(token, true)).directoryAdmin }),
) {
  const match = /^Bearer ([^\s]+)$/i.exec(request.headers.get("authorization") ?? "");
  if (!match) throw new HttpError(401, "A Firebase ID token is required");
  let claims;
  try { claims = await verify(match[1]); }
  catch { throw new HttpError(401, "The sign-in token is invalid or expired"); }
  if (claims.directoryAdmin !== true) throw new HttpError(403, "Directory administrator access is required");
}

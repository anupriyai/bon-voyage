import { ZodError } from "zod";
import { BackendUnavailable } from "./firebase/admin.ts";

export class HttpError extends Error {
  readonly status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

export function publicJson(data: unknown) {
  return Response.json(data, { headers: { "Cache-Control": "public, max-age=60, s-maxage=300" } });
}

export function errorResponse(error: unknown) {
  if (error instanceof HttpError) return Response.json({ error: error.message }, { status: error.status, headers: { "Cache-Control": "no-store" } });
  if (error instanceof ZodError) return Response.json({ error: "Invalid request data", issues: error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) }, { status: 400 });
  if (error instanceof BackendUnavailable) return Response.json({ error: "The provider directory is not connected yet. Please try again later." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  // Never return credentials, tokens or raw SDK messages to a caller.
  console.error("Directory backend request failed", error instanceof Error ? error.name : "UnknownError");
  return Response.json({ error: "The provider directory is temporarily unavailable." }, { status: 503, headers: { "Cache-Control": "no-store" } });
}

export async function readJson(request: Request, maxBytes = 512_000): Promise<unknown> {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) throw new HttpError(415, "Use application/json");
  if (Number(request.headers.get("content-length")) > maxBytes) throw new HttpError(413, "Import is too large");
  const reader = request.body?.getReader();
  if (!reader) throw new HttpError(400, "A JSON body is required");
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) { await reader.cancel(); throw new HttpError(413, "Import is too large"); }
    chunks.push(value);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); }
  catch { throw new HttpError(400, "Malformed JSON"); }
}

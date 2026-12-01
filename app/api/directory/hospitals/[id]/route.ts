import { directoryHandlers } from "@/backend/catalog/handlers";

export const runtime = "nodejs";
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return directoryHandlers.hospital((await params).id);
}

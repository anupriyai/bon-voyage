import { directoryHandlers } from "@/backend/catalog/handlers";

export const runtime = "nodejs";
export const GET = (request: Request) => directoryHandlers.list(request, "hospitals");

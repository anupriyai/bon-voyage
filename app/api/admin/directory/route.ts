import { directoryHandlers } from "@/backend/catalog/handlers";

export const runtime = "nodejs";
export const POST = (request: Request) => directoryHandlers.import(request);

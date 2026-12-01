import { requireDirectoryAdmin } from "../auth.ts";
import { errorResponse, HttpError, publicJson, readJson } from "../http.ts";
import { catalog, type CatalogKind, type CatalogRepository } from "./repository.ts";
import { decodeCursor } from "./pagination.ts";
import { idSchema, importSchema, parseQuery } from "./schema.ts";

export function createCatalogHandlers(
  repository: Pick<CatalogRepository, "list" | "hospital" | "upsert"> = catalog,
  authorize: (request: Request) => Promise<void> = requireDirectoryAdmin,
) {
  return {
    async list(request: Request, kind: CatalogKind) {
      try {
        let query;
        try { query = parseQuery(request.url, kind); decodeCursor(query); }
        catch { throw new HttpError(400, "Invalid directory filters or page token"); }
        return publicJson(await repository.list(kind, query));
      } catch (error) { return errorResponse(error); }
    },
    async hospital(id: string) {
      try {
        const validId = idSchema.safeParse(id);
        if (!validId.success) throw new HttpError(400, "Invalid hospital ID");
        const hospital = await repository.hospital(validId.data);
        if (!hospital) throw new HttpError(404, "Hospital not found");
        return publicJson({ hospital });
      } catch (error) { return errorResponse(error); }
    },
    async import(request: Request) {
      try {
        await authorize(request);
        const data = importSchema.parse(await readJson(request));
        let result;
        try { result = await repository.upsert(data); }
        catch (error) {
          // Validation and SDK errors are distinct; only known integrity messages are client errors.
          if (error instanceof Error && /^(Published providers require|A hospital's country|Unpublish the hospital's providers)/.test(error.message)) {
            throw new HttpError(400, error.message);
          }
          throw error;
        }
        return Response.json(result, { headers: { "Cache-Control": "no-store" } });
      } catch (error) { return errorResponse(error); }
    },
  };
}

export const directoryHandlers = createCatalogHandlers();

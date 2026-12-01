import type { DirectoryHospital, DirectoryProvider } from "../../lib/directory-types.ts";
import { idSchema, type CatalogQuery } from "./schema.ts";

export function filterKey(query: Pick<CatalogQuery, "country" | "specialty" | "condition" | "hospitalId">): string {
  return [query.country ?? "*", query.specialty ?? "*", query.condition ?? "*", query.hospitalId ?? "*"].join("|");
}

/** Materialized filter combinations allow bounded queries using one Firestore array index. */
export function searchKeys(record: DirectoryHospital | DirectoryProvider): string[] {
  if (!record.published) return [];
  const keys = new Set<string>();
  const hospitals = "hospitalId" in record ? [undefined, record.hospitalId] : [undefined];
  for (const country of [undefined, record.country])
    for (const specialty of [undefined, ...record.specialties])
      for (const condition of [undefined, ...record.conditions])
        for (const hospitalId of hospitals) keys.add(filterKey({ country, specialty, condition, hospitalId }));
  return [...keys];
}

export function encodeCursor(id: string, query: CatalogQuery): string {
  return Buffer.from(JSON.stringify({ id, key: filterKey(query) })).toString("base64url");
}

export function decodeCursor(query: CatalogQuery): string | null {
  if (!query.pageToken) return null;
  try {
    const parsed = JSON.parse(Buffer.from(query.pageToken, "base64url").toString("utf8"));
    if (parsed.key !== filterKey(query)) throw new Error();
    return idSchema.parse(parsed.id);
  } catch {
    throw new Error("Invalid page token for these filters");
  }
}

import { z } from "zod";
import { CONDITIONS, COUNTRIES, SPECIALTIES } from "../../lib/directory-types.ts";

export const idSchema = z.string().regex(/^[a-z0-9][a-z0-9-]{0,99}$/);
export const countrySchema = z.enum(Object.keys(COUNTRIES) as [keyof typeof COUNTRIES, ...Array<keyof typeof COUNTRIES>]);
export const specialtySchema = z.enum(Object.keys(SPECIALTIES) as [keyof typeof SPECIALTIES, ...Array<keyof typeof SPECIALTIES>]);
export const conditionSchema = z.enum(Object.keys(CONDITIONS) as [keyof typeof CONDITIONS, ...Array<keyof typeof CONDITIONS>]);
const text = z.string().trim().min(1).max(250);
const url = z.url().max(2048).refine((value) => {
  const parsed = new URL(value);
  return parsed.protocol === "https:" && !parsed.username && !parsed.password;
}, "Use an HTTPS source URL without credentials");
const source = z.object({
  url, title: text, publisher: text,
  reviewedAt: z.iso.date().refine((date) => date <= new Date().toISOString().slice(0, 10), "Review date cannot be in the future"),
  kind: z.enum(["official-hospital", "regulator", "partner"]),
  reuse: z.enum(["factual-summary-with-link", "open-license", "partner-permission"]),
}).strict();
const common = {
  id: idSchema, name: text, country: countrySchema,
  specialties: z.array(specialtySchema).min(1).max(6),
  conditions: z.array(conditionSchema).max(7),
  sources: z.array(source).min(1).max(10), published: z.boolean(),
};
export const hospitalSchema = z.object({ ...common, city: text, website: url }).strict();
export const providerSchema = z.object({
  ...common, title: text, hospitalId: idSchema, languages: z.array(text).max(20),
}).strict();

export const importSchema = z.object({
  hospitals: z.array(hospitalSchema).max(100),
  providers: z.array(providerSchema).max(200),
}).strict().superRefine((data, ctx) => {
  for (const records of [data.hospitals, data.providers]) {
    if (new Set(records.map((record) => record.id)).size !== records.length) {
      ctx.addIssue({ code: "custom", message: "Duplicate IDs in import" });
    }
  }
});
export type CatalogImport = z.infer<typeof importSchema>;

export const querySchema = z.object({
  country: countrySchema.optional(), specialty: specialtySchema.optional(), condition: conditionSchema.optional(),
  hospitalId: idSchema.optional(), pageSize: z.coerce.number().int().min(1).max(50).default(12),
  pageToken: z.string().max(1024).optional(),
}).strict();
export type CatalogQuery = z.infer<typeof querySchema>;

export function parseQuery(url: string, kind: "hospitals" | "providers"): CatalogQuery {
  const params = new URL(url).searchParams;
  if (new Set(params.keys()).size !== [...params.keys()].length) throw new Error("Duplicate query parameters");
  const query = querySchema.parse(Object.fromEntries(params));
  if (kind === "hospitals" && query.hospitalId) throw new Error("hospitalId is only supported for providers");
  return query;
}

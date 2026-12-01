import { createHash } from "node:crypto";
import { z } from "zod";
import { COUNTRIES, type Country } from "../../lib/directory-types.ts";

const countryNames: Record<Country, string[]> = {
  AE: ["United Arab Emirates"], SA: ["Saudi Arabia"], JO: ["Jordan"], QA: ["Qatar"],
  LB: ["Lebanon"], EG: ["Egypt"], BH: ["Bahrain"], KW: ["Kuwait"], OM: ["Oman"],
  IQ: ["Iraq"], PS: ["Palestine", "Palestinian Territories", "Palestinian Territory, Occupied"], IL: ["Israel"],
  TR: ["Turkey", "Türkiye", "Turkiye"], IR: ["Iran", "Iran, Islamic Republic of"], SY: ["Syria", "Syrian Arab Republic"], YE: ["Yemen"],
};
const locationSchema = z.object({ facility: z.string().optional(), city: z.string().optional(), country: z.string().optional(), status: z.string().optional() });
const responseSchema = z.object({
  nextPageToken: z.string().optional(),
  studies: z.array(z.object({ protocolSection: z.object({
    identificationModule: z.object({ nctId: z.string().regex(/^NCT\d{8}$/), briefTitle: z.string() }),
    statusModule: z.object({ overallStatus: z.string().optional(), lastUpdatePostDateStruct: z.object({ date: z.string() }).optional() }).optional(),
    conditionsModule: z.object({ conditions: z.array(z.string()).optional() }).optional(),
    contactsLocationsModule: z.object({ locations: z.array(locationSchema).optional() }).optional(),
  }) })),
});

export interface TrialSite {
  id: string;
  nctId: string;
  studyTitle: string;
  facility: string;
  city: string | null;
  country: Country;
  recruitmentStatus: string | null;
  studyStatus: string | null;
  conditions: string[];
  studyUpdatedAt: string | null;
  sourceUrl: string;
  retrievedAt: string;
  evidenceType: "trial-location-reported-by-study-sponsor";
}

/** Trial participation is evidence about a research site, not a provider credential or treatment recommendation. */
export function normalizeTrialSites(input: unknown, country: Country, retrievedAt = new Date().toISOString()): { sites: TrialSite[]; nextPageToken: string | null } {
  const page = responseSchema.parse(input);
  const sites = new Map<string, TrialSite>();
  for (const { protocolSection: study } of page.studies) {
    const { nctId, briefTitle } = study.identificationModule;
    // Search results can contain broader related conditions (for example PCOS).
    // Require explicit oncology terminology instead of labeling every hit as cancer care.
    const conditions = study.conditionsModule?.conditions ?? [];
    if (!conditions.some((condition) => /cancer|carcinoma|neoplasm|tumou?r|lymphoma|leuk[ae]mia|myeloma|sarcoma|melanoma|glioma|glioblastoma|malignan/i.test(condition))) continue;
    for (const location of study.contactsLocationsModule?.locations ?? []) {
      if (!location.country || !countryNames[country].some((name) => name.toLowerCase() === location.country!.toLowerCase()) || !location.facility?.trim()) continue;
      const identity = [nctId, country, location.city?.trim().toLowerCase() ?? "", location.facility.trim().toLowerCase()].join("|");
      const id = `${nctId.toLowerCase()}-${createHash("sha256").update(identity).digest("hex").slice(0, 24)}`;
      sites.set(id, {
        id, nctId, studyTitle: briefTitle, facility: location.facility.trim(), city: location.city ?? null, country,
        recruitmentStatus: location.status ?? null, studyStatus: study.statusModule?.overallStatus ?? null,
        conditions, studyUpdatedAt: study.statusModule?.lastUpdatePostDateStruct?.date ?? null,
        sourceUrl: `https://clinicaltrials.gov/study/${nctId}`, retrievedAt,
        evidenceType: "trial-location-reported-by-study-sponsor",
      });
    }
  }
  return { sites: [...sites.values()], nextPageToken: page.nextPageToken ?? null };
}

export async function fetchTrialSites(country: Country, maxPages = 1, fetcher: typeof fetch = fetch) {
  if (!(country in COUNTRIES) || !Number.isInteger(maxPages) || maxPages < 1 || maxPages > 5) throw new Error("Use a supported country and 1–5 pages");
  let nextPageToken: string | null = null;
  const sites = new Map<string, TrialSite>();
  let pages = 0;
  do {
    const url = new URL("https://clinicaltrials.gov/api/v2/studies");
    url.searchParams.set("query.cond", "cancer");
    url.searchParams.set("query.locn", countryNames[country][0]);
    url.searchParams.set("format", "json");
    url.searchParams.set("pageSize", "50");
    if (nextPageToken) url.searchParams.set("pageToken", nextPageToken);
    const response = await fetcher(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(20_000) });
    if (!response.ok) throw new Error(`ClinicalTrials.gov returned HTTP ${response.status}; no data was written`);
    const normalized = normalizeTrialSites(await response.json(), country);
    for (const site of normalized.sites) sites.set(site.id, site);
    nextPageToken = normalized.nextPageToken;
    pages++;
  } while (nextPageToken && pages < maxPages);
  return { sites: [...sites.values()], pages, hasMore: !!nextPageToken };
}

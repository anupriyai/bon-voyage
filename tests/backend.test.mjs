import assert from "node:assert/strict";
import test from "node:test";
import { requireDirectoryAdmin } from "../backend/auth.ts";
import { BackendUnavailable } from "../backend/firebase/admin.ts";
import { createCatalogHandlers } from "../backend/catalog/handlers.ts";
import { CatalogRepository } from "../backend/catalog/repository.ts";
import { importSchema, parseQuery } from "../backend/catalog/schema.ts";
import { filterKey, searchKeys, encodeCursor, decodeCursor } from "../backend/catalog/pagination.ts";
import { starterDirectory } from "../backend/data/starter-directory.ts";
import { fetchTrialSites, normalizeTrialSites } from "../backend/importers/clinical-trials.ts";
import { readJson } from "../backend/http.ts";

const request = (path = "", init) => new Request(`http://localhost/api/directory/hospitals${path}`, init);
const payloadRequest = (body, headers = {}) => request("", { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) });

function memoryFirestore() {
  const store = new Map();
  const doc = (path) => ({
    id: path.split("/").at(-1), exists: store.has(path),
    data: () => store.get(path), get: (key) => store.get(path)?.[key],
  });
  class Query {
    constructor(name, predicates = [], after = null, count = Infinity) { Object.assign(this, { name, predicates, after, count }); }
    where(field, op, value) { return new Query(this.name, [...this.predicates, [field, op, value]], this.after, this.count); }
    orderBy() { return this; }
    startAfter(after) { return new Query(this.name, this.predicates, after, this.count); }
    limit(count) { return new Query(this.name, this.predicates, this.after, count); }
    doc(id) { const path = `${this.name}/${id}`; return { path, get: async () => doc(path) }; }
    async get() {
      const docs = [...store.keys()].filter((path) => path.startsWith(`${this.name}/`)).sort()
        .filter((path) => !this.after || path.split("/").at(-1) > this.after)
        .filter((path) => this.predicates.every(([field, op, value]) => op === "array-contains" ? store.get(path)[field]?.includes(value) : store.get(path)[field] === value))
        .slice(0, this.count).map(doc);
      return { docs, size: docs.length };
    }
  }
  const db = {
    collection: (name) => new Query(name),
    async runTransaction(run) {
      const pending = [];
      await run({ getAll: async (...refs) => refs.map((ref) => doc(ref.path)), get: (query) => query.get(), set: (ref, value) => pending.push([ref.path, value]) });
      for (const [path, value] of pending) store.set(path, value);
    },
  };
  return { db, store, repository: new CatalogRepository(() => db) };
}

test("starter records are sourced and schemas reject invented price fields or missing provenance", () => {
  assert.equal(importSchema.parse(starterDirectory).hospitals.length, 4);
  assert.throws(() => importSchema.parse({ ...starterDirectory, hospitals: [{ ...starterDirectory.hospitals[0], baseTreatment: 25000 }] }));
  assert.throws(() => importSchema.parse({ ...starterDirectory, hospitals: [{ ...starterDirectory.hospitals[0], sources: [] }] }));
  assert.throws(() => importSchema.parse({ ...starterDirectory, providers: [starterDirectory.providers[0], starterDirectory.providers[0]] }));
  assert.throws(() => importSchema.parse({ ...starterDirectory, hospitals: [{ ...starterDirectory.hospitals[0], sources: [{ ...starterDirectory.hospitals[0].sources[0], url: "javascript:alert(1)" }] }] }));
});

test("filter keys index only published records and only stated specialties", () => {
  const hospital = starterDirectory.hospitals[1];
  assert.ok(searchKeys(hospital).includes(filterKey({ country: "AE", condition: "breast" })));
  assert.equal(searchKeys(hospital).includes(filterKey({ country: "AE", condition: "leukemia" })), false);
  assert.deepEqual(searchKeys({ ...hospital, published: false }), []);
});

test("pagination is bound to filters; malformed and cross-filter cursors fail", () => {
  const query = parseQuery("http://localhost/?country=AE&pageSize=1", "hospitals");
  const token = encodeCursor("cleveland-clinic-abu-dhabi", query);
  assert.equal(decodeCursor({ ...query, pageToken: token }), "cleveland-clinic-abu-dhabi");
  assert.throws(() => decodeCursor({ ...query, country: "JO", pageToken: token }));
  assert.throws(() => decodeCursor({ ...query, pageToken: "bad-token" }));
});

test("repository imports idempotently and paginates without overlap", async () => {
  const { repository, store } = memoryFirestore();
  await repository.upsert(starterDirectory);
  await repository.upsert(starterDirectory);
  assert.equal(store.size, 8);
  const query = { pageSize: 2 };
  const first = await repository.list("hospitals", query);
  const second = await repository.list("hospitals", { ...query, pageToken: first.nextPageToken });
  assert.equal(first.items.length, 2);
  assert.equal(second.items.length, 2);
  assert.equal(new Set([...first.items, ...second.items].map((h) => h.id)).size, 4);
  assert.equal(second.nextPageToken, null);
  const breast = await repository.list("hospitals", { pageSize: 12, country: "AE", condition: "breast" });
  assert.deepEqual(breast.items.map((h) => h.id), ["cleveland-clinic-abu-dhabi"]);
  assert.equal("searchKeys" in breast.items[0], false);
});

test("invalid provider affiliations cause no partial writes", async () => {
  const { repository, store } = memoryFirestore();
  await assert.rejects(repository.upsert({ hospitals: starterDirectory.hospitals, providers: [{ ...starterDirectory.providers[0], country: "JO" }] }), /same country/);
  assert.equal(store.size, 0);
  await assert.rejects(repository.upsert({ hospitals: [], providers: [starterDirectory.providers[0]] }), /published hospital/);
  assert.equal(store.size, 0);
});

test("unpublishing a hospital requires unpublishing its providers atomically", async () => {
  const { repository } = memoryFirestore();
  await repository.upsert(starterDirectory);
  const hospital = { ...starterDirectory.hospitals[1], published: false };
  await assert.rejects(repository.upsert({ hospitals: [hospital], providers: [] }), /Unpublish/);
  assert.ok(await repository.hospital(hospital.id));
  await repository.upsert({ hospitals: [hospital], providers: starterDirectory.providers.filter((p) => p.hospitalId === hospital.id).map((p) => ({ ...p, published: false })) });
  assert.equal(await repository.hospital(hospital.id), null);
  assert.equal((await repository.list("providers", { pageSize: 12, country: "AE" })).items.length, 0);
});

test("public API validates filters and IDs before database access", async () => {
  const calls = [];
  const handlers = createCatalogHandlers({ list: async (...args) => { calls.push(args); return { items: [], nextPageToken: null }; }, hospital: async () => null, upsert: async () => ({}) });
  for (const suffix of ["?country=ZZ", "?pageSize=500", "?country=AE&country=JO", "?q=test", "?hospitalId=abc", "?pageToken=bad"]) {
    assert.equal((await handlers.list(request(suffix), "hospitals")).status, 400);
  }
  assert.equal(calls.length, 0);
  const valid = await handlers.list(request("?country=JO"), "hospitals");
  assert.equal(valid.status, 200);
  assert.match(valid.headers.get("cache-control"), /s-maxage=300/);
  assert.equal((await handlers.hospital("missing-hospital")).status, 404);
  assert.equal((await handlers.hospital("../private")).status, 400);
});

test("admin authentication rejects missing, invalid and non-admin tokens", async () => {
  await assert.rejects(requireDirectoryAdmin(request(), async () => ({ directoryAdmin: true })), { status: 401 });
  const signed = request("", { headers: { Authorization: "Bearer example-token" } });
  await assert.rejects(requireDirectoryAdmin(signed, async () => { throw new Error("expired"); }), { status: 401 });
  await assert.rejects(requireDirectoryAdmin(signed, async () => ({ directoryAdmin: "true" })), { status: 403 });
  await requireDirectoryAdmin(signed, async () => ({ directoryAdmin: true }));
});

test("admin endpoint denies unauthorized writes and rejects invalid payloads", async () => {
  let writes = 0;
  const repository = { list: async () => ({}), hospital: async () => null, upsert: async () => { writes++; return { hospitals: 4, providers: 4 }; } };
  assert.equal((await createCatalogHandlers(repository).import(payloadRequest(starterDirectory))).status, 401);
  const handlers = createCatalogHandlers(repository, async () => {});
  assert.equal((await handlers.import(payloadRequest({ hospitals: [], providers: [{ name: "unknown" }] }))).status, 400);
  assert.equal(writes, 0);
  assert.equal((await handlers.import(payloadRequest(starterDirectory))).status, 200);
  assert.equal(writes, 1);
});

test("JSON imports enforce streaming size and content type limits", async () => {
  await assert.rejects(readJson(new Request("http://localhost", { method: "POST", body: "text" })), { status: 415 });
  await assert.rejects(readJson(payloadRequest({ data: "1234567890" }), 5), { status: 413 });
});

test("configuration errors return 503 without leaking server configuration", async () => {
  const handlers = createCatalogHandlers({ list: async () => { throw new BackendUnavailable("secret-project-name"); }, hospital: async () => null, upsert: async () => ({}) });
  const response = await handlers.list(request(), "hospitals");
  assert.equal(response.status, 503);
  assert.equal((await response.text()).includes("secret-project-name"), false);
});

const trialPage = {
  studies: [{ protocolSection: {
    identificationModule: { nctId: "NCT01234567", briefTitle: "Oncology study" },
    statusModule: { overallStatus: "RECRUITING", lastUpdatePostDateStruct: { date: "2026-10-01" } },
    conditionsModule: { conditions: ["Breast Cancer"] },
    contactsLocationsModule: { locations: [
      { facility: "Research Site", city: "Amman", country: "Jordan", status: "RECRUITING" },
      { facility: "Research Site", city: "Amman", country: "Jordan", status: "RECRUITING" },
      { facility: "Other Site", city: "London", country: "United Kingdom" },
    ] },
  } }],
};

test("trial importer deduplicates in-country sites and preserves evidence provenance", () => {
  const { sites } = normalizeTrialSites(trialPage, "JO");
  assert.equal(sites.length, 1);
  assert.equal(sites[0].sourceUrl, "https://clinicaltrials.gov/study/NCT01234567");
  assert.equal(sites[0].evidenceType, "trial-location-reported-by-study-sponsor");
  assert.equal(sites[0].recruitmentStatus, "RECRUITING");
  assert.equal("specialties" in sites[0], false);
  const nonCancer = structuredClone(trialPage);
  nonCancer.studies[0].protocolSection.conditionsModule.conditions = ["Polycystic Ovary Syndrome"];
  assert.equal(normalizeTrialSites(nonCancer, "JO").sites.length, 0);
});

test("trial importer bounds pagination and fails cleanly on upstream errors", async () => {
  let calls = 0;
  const result = await fetchTrialSites("JO", 2, async (url) => {
    calls++;
    assert.equal(url.hostname, "clinicaltrials.gov");
    assert.equal(url.searchParams.get("query.cond"), "cancer");
    assert.equal(url.searchParams.get("query.locn"), "Jordan");
    return Response.json({ ...trialPage, nextPageToken: "more-results" });
  });
  assert.equal(calls, 2);
  assert.equal(result.sites.length, 1);
  assert.equal(result.hasMore, true);
  await assert.rejects(fetchTrialSites("JO", 1, async () => new Response("limited", { status: 429 })), /HTTP 429/);
  await assert.rejects(fetchTrialSites("JO", 6), /1–5 pages/);
});

import { FieldPath, type Firestore } from "firebase-admin/firestore";
import type { DirectoryHospital, DirectoryPage, DirectoryProvider } from "../../lib/directory-types.ts";
import { database } from "../firebase/admin.ts";
import { decodeCursor, encodeCursor, filterKey, searchKeys } from "./pagination.ts";
import { hospitalSchema, importSchema, providerSchema, type CatalogImport, type CatalogQuery } from "./schema.ts";

export type CatalogKind = "hospitals" | "providers";
const collection = (kind: CatalogKind) => kind === "hospitals" ? "directoryHospitals" : "directoryProviders";

export class CatalogRepository {
  private readonly getDatabase: () => Firestore;
  constructor(getDatabase: () => Firestore = database) { this.getDatabase = getDatabase; }

  async list(kind: CatalogKind, query: CatalogQuery): Promise<DirectoryPage<DirectoryHospital | DirectoryProvider>> {
    const after = decodeCursor(query);
    let cursor = this.getDatabase().collection(collection(kind))
      .where("searchKeys", "array-contains", filterKey(query)).orderBy(FieldPath.documentId());
    if (after) cursor = cursor.startAfter(after);
    const snapshot = await cursor.limit(query.pageSize + 1).get();
    const docs = snapshot.docs.slice(0, query.pageSize);
    return {
      items: docs.map((doc) => {
        const { searchKeys: _keys, ...data } = doc.data();
        return (kind === "hospitals" ? hospitalSchema : providerSchema).parse(data);
      }).filter((record) => record.published),
      nextPageToken: snapshot.size > query.pageSize && docs.length ? encodeCursor(docs[docs.length - 1].id, query) : null,
    };
  }

  async hospital(id: string): Promise<DirectoryHospital | null> {
    const doc = await this.getDatabase().collection(collection("hospitals")).doc(id).get();
    if (!doc.exists || !doc.get("published")) return null;
    const { searchKeys: _keys, ...data } = doc.data()!;
    return hospitalSchema.parse(data);
  }

  async upsert(input: CatalogImport) {
    const data = importSchema.parse(input);
    const db = this.getDatabase();
    await db.runTransaction(async (tx) => {
      const hospitalIds = new Set([...data.hospitals.map((h) => h.id), ...data.providers.map((p) => p.hospitalId)]);
      const existing = new Map<string, DirectoryHospital>();
      if (hospitalIds.size) {
        const docs = await tx.getAll(...[...hospitalIds].map((id) => db.collection(collection("hospitals")).doc(id)));
        for (const doc of docs) if (doc.exists) existing.set(doc.id, doc.data() as DirectoryHospital);
      }
      for (const hospital of data.hospitals) {
        if (existing.has(hospital.id) && existing.get(hospital.id)!.country !== hospital.country) {
          throw new Error("A hospital's country cannot change; use a new hospital ID");
        }
        existing.set(hospital.id, hospital);
      }
      for (const provider of data.providers) {
        const hospital = existing.get(provider.hospitalId);
        if (!hospital || hospital.country !== provider.country || (provider.published && !hospital.published)) {
          throw new Error("Published providers require a published hospital in the same country");
        }
      }
      // A hospital may only be unpublished together with all its published providers.
      for (const hospital of data.hospitals.filter((h) => !h.published)) {
        const current = await tx.get(db.collection(collection("providers")).where("hospitalId", "==", hospital.id));
        for (const doc of current.docs) {
          if (doc.get("published") && !data.providers.some((p) => p.id === doc.id && !p.published)) {
            throw new Error("Unpublish the hospital's providers in the same import");
          }
        }
      }
      for (const kind of ["hospitals", "providers"] as const) {
        for (const record of data[kind]) tx.set(db.collection(collection(kind)).doc(record.id), { ...record, searchKeys: searchKeys(record) });
      }
    });
    return { hospitals: data.hospitals.length, providers: data.providers.length };
  }
}

export const catalog = new CatalogRepository();

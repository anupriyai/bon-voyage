import { parseArgs } from "node:util";
import { database } from "../firebase/admin.ts";
import { countrySchema } from "../catalog/schema.ts";
import { fetchTrialSites } from "../importers/clinical-trials.ts";

const { values } = parseArgs({ options: {
  country: { type: "string", default: "JO" }, pages: { type: "string", default: "1" }, write: { type: "boolean", default: false },
} });
try {
  const country = countrySchema.parse(values.country);
  const result = await fetchTrialSites(country, Number(values.pages));
  console.log(`Fetched ${result.sites.length} oncology trial sites from ${result.pages} page(s). More pages available: ${result.hasMore}.`);
  if (values.write) {
    if (result.sites.length > 400) throw new Error("More than 400 sites; reduce --pages before writing");
    if (result.sites.length) {
      const db = database();
      const batch = db.batch();
      for (const site of result.sites) batch.set(db.collection("oncologyTrialSites").doc(site.id), site);
      await batch.commit();
    }
    console.log(`Imported into oncologyTrialSites for ${process.env.FIREBASE_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT}. No hospitals or providers were auto-published.`);
  } else {
    console.log("Dry run; add --write to store these research sites in Firestore.");
    console.log(JSON.stringify(result.sites.slice(0, 3), null, 2));
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : "Clinical trial import failed");
  process.exitCode = 1;
}

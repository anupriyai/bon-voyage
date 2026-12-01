import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { catalog } from "../catalog/repository.ts";
import { importSchema } from "../catalog/schema.ts";
import { starterDirectory } from "../data/starter-directory.ts";

const { values } = parseArgs({ options: { file: { type: "string" }, write: { type: "boolean", default: false } } });
try {
  const input = values.file ? JSON.parse(await readFile(values.file, "utf8")) : starterDirectory;
  const data = importSchema.parse(input);
  if (!values.write) {
    console.log(`Validated ${data.hospitals.length} hospitals and ${data.providers.length} providers. Dry run; add --write to import into FIREBASE_PROJECT_ID.`);
  } else {
    const projectId = process.env.FIREBASE_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT;
    console.log(`Import target: ${projectId ?? "not configured"} (${process.env.FIRESTORE_EMULATOR_HOST ? "emulator" : "cloud"})`);
    console.log(await catalog.upsert(data));
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : "Directory import failed");
  process.exitCode = 1;
}

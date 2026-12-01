# Firestore directory backend

The `backend/` folder owns schemas, Firestore access, administrator authentication, imports and HTTP handlers. Thin `app/api/` routes expose it through the existing Next.js server, so there is no second server process or paid Firebase Cloud Functions requirement. Deploy on a host that runs Next.js Node route handlers; a static export cannot run these APIs. Hosting has its own pricing.

## Create the Firebase project

No cloud project has been created or database seeded by this change. Imports default to validation/dry-run mode.

1. In the [Firebase console](https://console.firebase.google.com/), create a **Spark** project. Register a web app and enable Google Authentication as described in the root README.
2. Create the **default Cloud Firestore database in Standard edition**. Choose a database location appropriate for your deployment before creating it. This implementation stores a public provider directory, not patient records.
3. Copy `.env.example` to `.env.local`. Set `FIREBASE_PROJECT_ID` to this project's ID and fill in the four public Firebase web settings.
4. Configure server credentials using Application Default Credentials, or a Firebase service-account JSON key file **outside the repository** referenced by `GOOGLE_APPLICATION_CREDENTIALS`. On a host with secret environment settings, `FIREBASE_SERVICE_ACCOUNT_JSON` is also supported. Never use a `NEXT_PUBLIC_` prefix for server credentials. Restrict the runtime service account's IAM permissions to what it needs.
5. Install the Firebase CLI, sign in and deploy the rules/index configuration with `firebase deploy --only firestore:rules,firestore:indexes --project YOUR_PROJECT_ID`. These rules deny all direct browser access; the server Admin SDK uses IAM. If adding this to an existing Firebase project, review the deny-all rules against its existing applications first.
6. Validate the starter data with `npm run db:seed`; then run `npm run db:seed -- --write` to import it. Start the app with `npm run dev` and visit `/directory`.

[Firestore Standard's free quota](https://firebase.google.com/docs/firestore/pricing) includes 1 GiB stored data, 50,000 document reads/day, 20,000 writes/day and 20,000 deletes/day for one eligible database. Extra features and hosting have separate pricing. The APIs bound each page to 50 records, use cursors and cache successful public responses for 60 seconds in browsers / 300 seconds at a supporting CDN.

## Local Firestore emulator

With the Firebase CLI and its supported Java runtime installed:

```powershell
firebase emulators:start --only firestore --project demo-bon-voyage
```

In `.env.local`, set `FIREBASE_PROJECT_ID=demo-bon-voyage` and `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080`. The directory seed does not require cloud credentials when using the emulator. Run `npm run db:seed -- --write`, then `npm run dev`. Google sign-in still needs a real Authentication project; the public directory can be tested independently. Never set emulator variables on a production deployment; the backend rejects them there.

## API

| Method and path | Behavior |
| --- | --- |
| `GET /api/directory/hospitals` | Published hospitals; optional `country`, `specialty`, `condition`, `pageSize`, `pageToken`. |
| `GET /api/directory/hospitals/:id` | One published hospital; unpublished/missing IDs return 404. |
| `GET /api/directory/providers` | Published specialists; same filters plus optional `hospitalId`. |
| `POST /api/admin/directory` | Validated atomic upsert of `{ hospitals: [...], providers: [...] }`; requires a Firebase ID token with the boolean `directoryAdmin: true` custom claim. |

List responses are `{ items: [...], nextPageToken: string | null }`. Country codes include `AE`, `SA`, `JO`, `QA`, `LB`, `EG`; the full list and specialty/condition IDs are in `lib/directory-types.ts`. Unknown/duplicate query parameters, invalid enum values, pages above 50 and cursor/filter mismatches return 400. An unconfigured/unavailable database returns 503 with no mock fallback. Public reads intentionally do not require login; writes are administrator-only.

Examples:

```text
/api/directory/hospitals?country=AE&specialty=medical-oncology&condition=breast
/api/directory/providers?hospitalId=king-hussein-cancer-center-amman
```

Before using the admin endpoint, grant a known Firebase user's UID with `npm run db:grant-admin -- --uid=THE_UID`. This trusted command uses server credentials and preserves other existing claims. The user must sign in again to refresh their token. Send that token as `Authorization: Bearer FIREBASE_ID_TOKEN`; a Google access token, public Firebase API key or local demo session does not authorize writes. Revoked/expired tokens are checked by Firebase Admin.

## Data and imports

Read [DATA_SOURCES.md](./DATA_SOURCES.md) for source selection, coverage and reuse limits.

```powershell
# Validate four real hospitals and four real specialists; no database required.
npm run db:seed

# Validate a new partner/curated export. Same schema as data/starter-directory.ts.
npm run db:seed -- --file=path/to/directory.json

# Explicit write to the configured project. Re-running is idempotent by record ID.
npm run db:seed -- --file=path/to/directory.json --write

# Fetch real oncology research-site records from the public ClinicalTrials.gov API.
npm run db:import-trials -- --country=JO --pages=1
npm run db:import-trials -- --country=JO --pages=1 --write
```

Directory imports validate all records before a transaction and enforce hospital affiliation/country consistency. At most 100 hospitals and 200 providers can be imported per request; HTTP JSON bodies are limited to 512 KB. To unpublish a hospital, unpublish its current providers in the same import. Country changes require a new hospital ID. Documents store materialized `searchKeys` for filter combinations so public queries read only a bounded page instead of scanning the directory. Writes through the importer keep this index consistent; do not edit indexed fields directly in the Firebase console.

The ClinicalTrials.gov importer has a fixed upstream host, a 20-second request timeout and a limit of five pages / 400 stored site documents per import. It imports to `oncologyTrialSites`, separately from the curated directory. Site recruitment status and study-wide status remain separate. Missing facility/country records are skipped, as are search results without explicit oncology terminology in their condition names. This conservative filter may miss studies using other terminology. Study contacts and patient information are not ingested. It does not automatically book trials, infer physician credentials or refresh on a schedule.

## Frontend behavior

`/directory` and regular cases use the Firestore APIs. Regular cases can shortlist a real hospital and show its official contact route. They no longer get fabricated specialist names, costs, appointment dates or priority scores from the prototype engine. The old comparison/planning simulation remains only in explicitly marked sample cases. Patient intake and shortlist storage remain local to the browser; this change does not upload patient data to Firestore or provide a booking/clinical workflow.

## Verification

`npm test` exercises schema/provenance enforcement, query/cursor validation, bounded pagination, publication rules, atomic affiliation checks, administrator authorization, body limits and trial-site normalization. Repository tests use a deterministic in-memory Firestore interface, not a live cloud database. Run `npx tsc --noEmit` and `npm run build` as well. A real Firestore read/write and browser Google consent test require the project setup above. The Firestore emulator also requires a locally installed Java runtime.

The SDK dependency overrides pin compatible Firebase app peers, patch gRPC and use UUID 11's compatible CommonJS `v4()` API in the Admin SDK's Google client dependencies. The existing Next.js security advisory is separate from this backend change and still needs a patched Next.js release before deployment.

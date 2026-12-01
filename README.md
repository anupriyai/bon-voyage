# bon-voyage
RegenVen 2.0 Startup Prototype

## Hospital and specialist directory

The public `/directory` page and regular case options now read from a Firestore-backed API. Backend code, import commands, cloud/emulator setup and endpoint documentation are in [backend/README.md](backend/README.md). The real starter directory includes four hospitals and four specialists with official source links; see [backend/DATA_SOURCES.md](backend/DATA_SOURCES.md). Explicit sample cases keep the illustrative comparison flow.

## Run locally

Install dependencies with `npm install`, copy `.env.example` to `.env.local`, fill in the Firebase web configuration, and run `npm run dev`.

## Google sign-in with Firebase

1. Create a project in the [Firebase console](https://console.firebase.google.com/) on the **Spark (no-cost)** plan. Google/social sign-in is a no-cost Authentication feature; no Firestore, Storage, paid functions, or service account is needed for this integration. See [Firebase pricing plans](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans). If you upgrade Authentication to Identity Platform, its separate limits apply (including 3,000 daily active users on Spark).
2. Register a **Web app** in Project settings. Copy `apiKey`, `authDomain`, `projectId`, and `appId` into the matching variables in `.env.local`. These are public web configuration values, not service-account credentials.
3. Open **Authentication > Sign-in method**, enable **Google**, select a project support email, and save.
4. In **Authentication > Settings > Authorized domains**, add `localhost` for development and your deployed hostname for production. New Firebase projects do not add `localhost` automatically. See [Google sign-in setup](https://firebase.google.com/docs/auth/web/google-signin) and the [Authentication FAQ](https://firebase.google.com/docs/auth/faq-and-troubleshooting).
5. Restart the development server after changing `.env.local`. For deployment, set all four `NEXT_PUBLIC_FIREBASE_*` variables **before building**; Next.js embeds them in the browser bundle.

The login page uses Google's account picker in a popup, and Firebase persists the login across reloads. Returning users can open their existing browser-saved cases. New requests ask for sign-in before submission and belong to the Firebase user ID, independently of the contact email entered in the form. Legacy cases without a user ID match the verified Google email. Logging out clears the active case; cached email sessions from the old simulated login are ignored.

Sample cases remain available without Google sign-in. Demo sessions can only access sample cases, and are not restored on reload. Missing Firebase configuration disables Google sign-in with a setup message instead of breaking the rest of the site.

### Data scope

Authentication is real; case data remains in this prototype's `localStorage`. Cases do not sync across browsers or devices. Client-side ownership checks support the prototype UI and do not secure local data against someone with access to the browser. A production backend must verify Firebase ID tokens and enforce ownership on every data operation before storing real patient records.

### Verification

The Firebase 12 SDK and its app peers are pinned to versions compatible with Node 22. The gRPC and UUID overrides patch transitive SDK dependencies.

Run `npm test`, `npx tsc --noEmit`, and `npm run build`. With Firebase configured, verify Google login, reload persistence, logout, switching accounts, and starting a new request while signed out (answers should survive the sign-in round trip). Check that contact email can differ from the Google email without losing access. Try the sample case without configuration, and confirm that a demo session cannot open a real case. A real Google consent flow needs your Firebase project configuration and an authorized domain.

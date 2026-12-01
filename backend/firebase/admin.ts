import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

export class BackendUnavailable extends Error {}

/** Server/CLI only. Never import this module from a client component. */
export function adminApp() {
  if (typeof window !== "undefined") throw new Error("Firebase Admin is server-only");
  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT;
  if (!projectId) throw new BackendUnavailable("Set FIREBASE_PROJECT_ID before accessing Firestore");
  if (process.env.NODE_ENV === "production" && (process.env.FIRESTORE_EMULATOR_HOST || process.env.FIREBASE_AUTH_EMULATOR_HOST)) {
    throw new BackendUnavailable("Emulator configuration is not allowed in production");
  }
  const name = `directory-${projectId}`;
  const existing = getApps().find((app) => app.name === name);
  if (existing) return existing;
  const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  return initializeApp({
    projectId,
    ...(process.env.FIRESTORE_EMULATOR_HOST ? {} : {
      credential: serviceAccount ? cert(JSON.parse(serviceAccount)) : applicationDefault(),
    }),
  }, name);
}

export const database = () => getFirestore(adminApp());
export const adminAuth = () => getAuth(adminApp());

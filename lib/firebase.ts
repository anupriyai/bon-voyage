"use client";

import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup } from "firebase/auth";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const firebaseConfigured = Object.values(config).every(Boolean);

export function firebaseAuth() {
  if (!firebaseConfigured) throw new Error("Google sign-in has not been configured yet.");
  return getAuth(getApps().length ? getApp() : initializeApp(config));
}

export function signInWithGoogle() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  return signInWithPopup(firebaseAuth(), provider);
}

export function authErrorMessage(error: unknown): string {
  const code = error && typeof error === "object" && "code" in error ? error.code : "";
  switch (code) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Sign-in was cancelled. Please try again when you are ready.";
    case "auth/popup-blocked":
      return "Allow pop-ups for this site, then try signing in again.";
    case "auth/unauthorized-domain":
      return "Google sign-in is not enabled for this website address yet. Please contact support.";
    case "auth/operation-not-allowed":
      return "Google sign-in is not enabled yet. Please contact support.";
    case "auth/network-request-failed":
      return "Check your internet connection and try again.";
    default:
      return "We could not sign you in. Please try again.";
  }
}

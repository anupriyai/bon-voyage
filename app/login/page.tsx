"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import FlowHeader from "@/components/FlowHeader";
import { authErrorMessage, firebaseConfigured } from "@/lib/firebase";
import { safeNextPath } from "@/lib/auth-navigation";
import { useCase } from "@/lib/store";

export default function LoginPage() {
  const { ready, session, login, loadSample, authError } = useCase();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (ready && session && session.uid !== "demo") {
      const next = new URLSearchParams(window.location.search).get("next");
      router.replace(safeNextPath(next));
    }
  }, [ready, session, router]);

  const submit = async () => {
    setPending(true);
    setError(null);
    try {
      await login();
    } catch (error) {
      setError(authErrorMessage(error));
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <FlowHeader exitLabel="Back to home" />
      <main className="wiz container auth">
        <div className="wiz-card auth-card">
          <h1 className="auth-title">Log in</h1>
          <p className="q-help">Continue with Google to start a care request or return to your saved cases.</p>
          <button type="button" className="btn btn-primary btn-block auth-btn" onClick={submit}
            disabled={!ready || pending || !firebaseConfigured} aria-busy={pending}>
            {pending ? "Signing in…" : "Continue with Google"}
          </button>
          {!firebaseConfigured && (
            <p className="form-error" role="status">Google sign-in is being set up. Please try again later, or explore a sample case below.</p>
          )}
          {(error || authError) && <p className="form-error" role="alert">{error || authError}</p>}
          <p className="wiz-foot auth-fine">Your cases are saved in this browser. Use the same Google account and browser to return to them.</p>
          <p className="wiz-foot">
            New here? <Link href="/start" className="inline-link">Start a care request</Link>
          </p>
          <p className="wiz-foot">
            Just exploring?{" "}
            <button type="button" className="link-btn" disabled={!ready || pending} onClick={() => {
              loadSample();
              router.push("/case/about");
            }}>Open a sample case</button>
          </p>
        </div>
      </main>
    </>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCase } from "@/lib/store";

/** Log in / My cases / Log out. "My cases" only appears once someone is signed in. */
export default function HeaderAuth() {
  const { ready, session, logout, authError } = useCase();
  const [pending, setPending] = useState(false);
  const router = useRouter();
  if (!ready) return null;

  if (!session) {
    return (
      <Link href="/login" className="login-link">
        Log in
      </Link>
    );
  }
  return (
    <>
      <Link href="/account" className="login-link">
        My cases
      </Link>
      <button
        type="button"
        className="login-link link-plain"
        disabled={pending}
        onClick={async () => {
          setPending(true);
          try {
            await logout();
            router.push("/");
          } catch {
            // The provider exposes the error below and retains the session.
          } finally {
            setPending(false);
          }
        }}
      >
        Log out
      </button>
      {authError && <span role="alert">{authError}</span>}
    </>
  );
}

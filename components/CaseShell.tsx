"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { COORDINATOR } from "@/lib/data";
import { caseTitle, managedLine } from "@/lib/engine";
import { ownedBy, recordProgress, useCase } from "@/lib/store";
import CoordinatorChat from "./CoordinatorChat";
import FlowHeader from "./FlowHeader";
import { ChatIcon, CheckIcon } from "./Icons";

const TABS = [
  { href: "/case/about", label: "About the case" },
  { href: "/case/records", label: "Records" },
  { href: "/case/second-opinion", label: "Second opinion" },
  { href: "/case/options", label: "Options" },
  { href: "/case/plan", label: "Plan" },
  { href: "/case/dashboard", label: "Dashboard" },
];

export default function CaseShell({ children }: { children: ReactNode }) {
  const { state, ready, hasActive, session, openChat } = useCase();
  const path = usePathname();
  const router = useRouter();
  const allowed =
    ready && !!session && hasActive && ownedBy(state, session.email, session.uid);

  // Check the active case against the authenticated identity before rendering it.
  useEffect(() => {
    if (!ready) return;
    if (!session) router.replace(`/login?next=${encodeURIComponent(path)}`);
    else if (!allowed) router.replace("/account");
  }, [ready, session, allowed, path, router]);

  if (!allowed) {
    return (
      <>
        <FlowHeader exitLabel="Back to home" />
        <main className="container case-main" aria-busy="true">
          <div className="wiz-skeleton" />
        </main>
      </>
    );
  }

  const progress = recordProgress(state, new Date());
  const done: Record<string, boolean> = {
    "/case/about": true,
    "/case/records": progress.missing === 0 && progress.translating === 0,
    "/case/second-opinion": !!state.secondOpinionAt,
    "/case/options": state.sample ? !!state.chosenId : !!state.directoryHospital,
    "/case/plan": !!state.planApprovedAt,
    "/case/dashboard": false,
  };

  return (
    <>
      <FlowHeader />
      <div className="case-top">
        <div className="container case-top-inner">
          <div>
            <Link href="/account" className="back-link">
              ← My cases
            </Link>
            <p className="case-eyebrow">Case</p>
            <h1 className="case-title">{caseTitle(state.intake)}</h1>
            <p className="case-sub">{managedLine(state.intake)}</p>
          </div>
          <button type="button" className="btn btn-outline-dark" onClick={() => openChat()}>
            <ChatIcon width={18} height={18} />
            &nbsp;{COORDINATOR.name}, your coordinator
          </button>
        </div>
        <nav className="container tabs" aria-label="Case steps">
          {TABS.map((t, i) => {
            const current = path === t.href;
            const isDone = done[t.href] && !current;
            return (
              <Link
                key={t.href}
                href={t.href}
                className={`tab${current ? " is-current" : ""}${isDone ? " is-done" : ""}`}
                aria-current={current ? "page" : undefined}
              >
                <span className="tab-num">{isDone ? <CheckIcon width={12} height={12} /> : i + 1}</span>
                {t.label}
              </Link>
            );
          })}
        </nav>
      </div>
      <main className="container case-main">{children}</main>
      <p className="container sample-note">
        {state.sample
          ? "Sample case — specialists, hospitals, prices and visa rules in this case are illustrative."
          : "Hospital and specialist profiles link to their sources. Case records and coordination features remain a local prototype."}
        {" "}No payment is taken and nothing is booked with a provider.
      </p>
      <CoordinatorChat />
    </>
  );
}

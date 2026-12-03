import type { Metadata } from "next";
import DemoPage from "@/domains/case/components/DemoPage";
import { DEMO_CASE_BY_ID, type DemoCaseId } from "@/domains/case/data/demoCases";

export const metadata: Metadata = {
  title: "Try the walkthrough — Bon Voyage",
  description: "Describe a situation, set budget and timing, rank what matters and compare two sample quotes side by side.",
  // Fictional hospitals and prices: never indexed.
  robots: { index: false, follow: false },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ case?: string | string[] }> }) {
  const requested = (await searchParams).case;
  const id = Array.isArray(requested) ? requested[0] : requested;
  return <DemoPage initialCase={id && id in DEMO_CASE_BY_ID ? (id as DemoCaseId) : undefined} />;
}

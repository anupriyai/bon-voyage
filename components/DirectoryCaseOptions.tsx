"use client";

import Link from "next/link";
import ProviderDirectory from "./ProviderDirectory";
import { useCase } from "@/lib/store";
import type { Condition } from "@/lib/directory-types";

export default function DirectoryCaseOptions() {
  const { state, patch } = useCase();
  const diagnosis = state.intake.diagnosis;
  const condition: Condition | "" = diagnosis === "colon" ? "colorectal" : diagnosis && diagnosis !== "other" ? diagnosis : "";
  return <div className="page">
    <h2 className="page-title">Explore hospitals and specialists</h2>
    <p className="page-lede">Browse sourced profiles and shortlist a hospital for your case. Treatment costs and appointment dates need confirmation from the hospital.</p>
    {state.directoryHospital && <p className="callout">Shortlisted: <strong>{state.directoryHospital.name}</strong>. <Link href="/case/plan" className="inline-link">View next steps</Link></p>}
    <ProviderDirectory initialCondition={condition} selectedId={state.directoryHospital?.id} onSelect={(hospital) => patch({
      directoryHospital: { id: hospital.id, name: hospital.name, city: hospital.city, country: hospital.country, sourceUrl: hospital.website },
      chosenId: null, chosenAt: null, planApprovedAt: null,
    })} />
  </div>;
}

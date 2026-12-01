"use client";

import Link from "next/link";
import { COUNTRIES } from "@/lib/directory-types";
import { useCase } from "@/lib/store";

export default function DirectoryCasePlan() {
  const { state } = useCase();
  const hospital = state.directoryHospital;
  return <div className="page">
    <h2 className="page-title">{hospital ? `Your shortlist: ${hospital.name}` : "Shortlist a hospital first"}</h2>
    {hospital && <p className="page-lede">{hospital.city}, {COUNTRIES[hospital.country]}</p>}
    <section className="card note-card">
      <h3>Confirm the next steps with the hospital</h3>
      <p>A treatment plan, quote and appointment need a review by the hospital. Your shortlist does not book a consultation or share your records.</p>
      {hospital && <a className="btn btn-primary" href={hospital.sourceUrl} target="_blank" rel="noopener noreferrer">Contact through the hospital website ↗</a>}
      <Link href="/case/options" className="inline-link">{hospital ? "Browse other hospitals and specialists" : "Browse hospitals and specialists"}</Link>
    </section>
  </div>;
}

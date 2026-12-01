"use client";

import { useEffect, useState } from "react";
import {
  CONDITIONS, COUNTRIES, SPECIALTIES, type Condition, type DirectoryHospital,
  type DirectoryPage, type DirectoryProvider, type Provenance,
} from "@/lib/directory-types";

type Item = DirectoryHospital | DirectoryProvider;

function Sources({ sources }: { sources: Provenance[] }) {
  return <div className="directory-sources">
    {sources.map((source) => <p key={source.url}>
      <a href={source.url} target="_blank" rel="noopener noreferrer">{source.publisher}: {source.title} ↗</a>
      <span>Source reviewed {source.reviewedAt}</span>
    </p>)}
  </div>;
}

export default function ProviderDirectory({ initialCondition = "", selectedId, onSelect }: {
  initialCondition?: Condition | "";
  selectedId?: string;
  onSelect?: (hospital: DirectoryHospital) => void;
}) {
  const [kind, setKind] = useState<"hospitals" | "providers">("hospitals");
  const [country, setCountry] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [condition, setCondition] = useState<string>(initialCondition);
  const [hospitalId, setHospitalId] = useState("");
  const [pageToken, setPageToken] = useState<string | null>(null);
  const [data, setData] = useState<DirectoryPage<Item> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setData(null);
    const params = new URLSearchParams({ pageSize: "12" });
    if (country) params.set("country", country);
    if (specialty) params.set("specialty", specialty);
    if (condition) params.set("condition", condition);
    if (kind === "providers" && hospitalId) params.set("hospitalId", hospitalId);
    if (pageToken) params.set("pageToken", pageToken);
    fetch(`/api/directory/${kind}?${params}`, { signal: controller.signal })
      .then(async (response) => {
        const json = await response.json();
        if (!response.ok) throw new Error(json.error || "We could not load the directory.");
        return json as DirectoryPage<Item>;
      })
      .then(setData)
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setError(error instanceof Error ? error.message : "We could not load the directory.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [kind, country, specialty, condition, hospitalId, pageToken, retry]);

  const change = (set: (value: string) => void, value: string) => { set(value); setPageToken(null); };

  return <section className="directory" aria-label="Hospital and specialist directory">
    <div className="seg" role="group" aria-label="Search for">
      {(["hospitals", "providers"] as const).map((value) => <button type="button" key={value}
        className={`seg-btn${kind === value ? " is-on" : ""}`} aria-pressed={kind === value}
        onClick={() => { setKind(value); setHospitalId(""); setPageToken(null); }}>
        {value === "hospitals" ? "Hospitals" : "Specialists"}
      </button>)}
    </div>
    <div className="directory-filters">
      <label className="fld"><span>Country</span><select value={country} onChange={(e) => change(setCountry, e.target.value)}>
        <option value="">All countries</option>{Object.entries(COUNTRIES).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select></label>
      <label className="fld"><span>Specialty</span><select value={specialty} onChange={(e) => change(setSpecialty, e.target.value)}>
        <option value="">All oncology specialties</option>{Object.entries(SPECIALTIES).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select></label>
      <label className="fld"><span>Cancer focus</span><select value={condition} onChange={(e) => change(setCondition, e.target.value)}>
        <option value="">All published profiles</option>{Object.entries(CONDITIONS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select></label>
    </div>
    {hospitalId && <p className="q-help">Showing specialists at the selected hospital. <button type="button" className="link-btn" onClick={() => change(setHospitalId, "")}>Show all hospitals</button></p>}
    <p className="q-help">Filters use specialties and cancer focus explicitly listed in the sources. Missing details are left unknown. This is a growing directory, with records currently sourced from Jordan, the UAE, Saudi Arabia and Qatar.</p>
    {loading && <p role="status" aria-live="polite">Loading the directory…</p>}
    {error && <div className="card" role="alert"><p>{error}</p><button type="button" className="btn btn-outline-dark" onClick={() => setRetry((n) => n + 1)}>Try again</button></div>}
    {!loading && data?.items.length === 0 && <div className="empty-state"><h3>No published profiles match these filters</h3><p>Try another country or specialty, or clear the cancer focus. A missing profile does not mean the service is unavailable.</p></div>}
    <div className="directory-grid">
      {data?.items.map((item) => <article className="card directory-card" key={item.id}>
        <p className="eyebrow eyebrow-dark">{COUNTRIES[item.country]}{"city" in item ? ` · ${item.city}` : " · Specialist"}</p>
        <h3>{item.name}</h3>
        {"title" in item && <p>{item.title}</p>}
        <p>{item.specialties.map((id) => SPECIALTIES[id]).join(" · ")}</p>
        {item.conditions.length > 0 && <p><strong>Cancer focus:</strong> {item.conditions.map((id) => CONDITIONS[id]).join(", ")}</p>}
        {"languages" in item && <p><strong>Languages:</strong> {item.languages.length ? item.languages.join(", ") : "Not published in this profile"}</p>}
        <Sources sources={item.sources} />
        {"website" in item ? <>
          <div className="directory-actions">
            <a className="btn btn-outline-dark" href={item.website} target="_blank" rel="noopener noreferrer">Hospital website ↗</a>
            <button type="button" className="link-btn" onClick={() => { setKind("providers"); setHospitalId(item.id); setPageToken(null); }}>View specialists</button>
          </div>
          {onSelect && <button type="button" className="btn btn-primary" onClick={() => onSelect(item)}>{selectedId === item.id ? "Shortlisted for this case" : "Shortlist this hospital"}</button>}
        </> : <a className="inline-link" href={item.sources[0].url} target="_blank" rel="noopener noreferrer">Official specialist profile ↗</a>}
      </article>)}
    </div>
    {data && <div className="directory-actions">
      {pageToken && <button type="button" className="btn btn-outline-dark" onClick={() => setPageToken(null)}>Back to first page</button>}
      {data.nextPageToken && <button type="button" className="btn btn-primary" onClick={() => setPageToken(data.nextPageToken)}>Next page</button>}
    </div>}
    <p className="wiz-foot auth-fine">Source review confirms what the linked page says; it is not an independent licensing check. Contact the hospital to confirm current staff, suitability, availability and pricing.</p>
  </section>;
}

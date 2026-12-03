"use client";

// Walkthrough step: the two best fits side by side, with every other option one click away.
import type { ReactNode } from "react";
import { Arrow, Check } from "@/shared/ui/Icons";
import { useCurrency } from "@/shared/lib/currency";
import { HOSPITALS, SERVICE_FEES, type Intake } from "@/domains/case/data/catalogue";
import { explainOption } from "@/domains/case/model/assistant";
import { compareFits, type DemoFit, type Miss } from "@/domains/case/model/demo";
import { COST_VIEWS, fmtAppt, routeLabel, type CostView } from "@/domains/case/model/engine";
import { Actions, Segmented, StepHead, muted } from "./DemoParts";

export const MISS_TEXT: Record<Miss, string> = { destination: "Outside where you’d go", budget: "Over your budget", timing: "Later than you’d like" };

interface Props {
  intake: Intake;
  fits: DemoFit[];
  others: DemoFit[];
  originCity: string;
  view: CostView;
  onView: (v: CostView) => void;
  showAll: boolean;
  onShowAll: (on: boolean) => void;
  chosenId: string | null;
  onChoose: (id: string) => void;
  onBack: () => void;
}

export default function DemoOptions({ intake, fits, others, originCity, view, onView, showAll, onShowAll, chosenId, onChoose, onBack }: Props) {
  const { money } = useCurrency();
  const all = [...fits, ...others];
  const noneMeet = fits[0].misses.length > 0;
  const patient = intake.patientName.split(" ")[0];
  return (
    <>
      <StepHead kicker={`Options for ${patient}`} title="Your two best fits">
        {noneMeet
          ? `None of the ${HOSPITALS.length} sample hospitals meets every limit you set, so these are the two that come closest.`
          : `We checked all ${HOSPITALS.length} sample hospitals against your limits, then scored the ones that pass on your priorities. These two came out on top.`}
      </StepHead>

      <div style={{ marginTop: 22, display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", justifyContent: "space-between" }}>
        <span style={muted}>Itemised sample quotes. Hospitals are paid directly.</span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
          <span style={muted} id="cost-view">Show costs as</span>
          <Segmented label="Show costs as" value={view} options={COST_VIEWS} onChange={onView} />
        </span>
      </div>

      <div style={{ marginTop: 14, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 360px), 1fr))", gap: 16, alignItems: "stretch" }}>
        {fits.map((fit, k) => (
          <QuoteCard key={fit.option.hospital.id} fit={fit} rank={k} other={fits[1 - k]} all={all} originCity={originCity} view={view} chosen={chosenId === fit.option.hospital.id} onChoose={() => onChoose(fit.option.hospital.id)} />
        ))}
      </div>

      <p style={{ margin: "14px 0 0", ...muted }}>
        Bon Voyage’s fees are separate and the same for every hospital: {money(SERVICE_FEES.core)} for core trip navigation, or {money(SERVICE_FEES.extended)} with support on the ground. You choose on the next page.
      </p>

      <section aria-labelledby="all-h" className="card-d" style={{ marginTop: 24 }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 16, alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ maxWidth: 640 }}>
            <h2 id="all-h" style={{ margin: 0, fontSize: 22, fontWeight: 500 }}>Not what you’re looking for?</h2>
            <p style={{ margin: "4px 0 0", color: "var(--ink-soft)" }}>
              The two above are a recommendation, not a limit. Compare all {all.length} sample hospitals side by side, including the ones that miss a limit, and choose any of them.
            </p>
          </div>
          <button type="button" className="btn btn-outline" aria-expanded={showAll} aria-controls="all-options" onClick={() => onShowAll(!showAll)}>
            {showAll ? "Hide the full comparison" : `Compare all ${all.length} options`}
          </button>
        </div>
        {showAll && <AllOptions id="all-options" all={all} fitIds={fits.map((f) => f.option.hospital.id)} view={view} chosenId={chosenId} onChoose={onChoose} />}
      </section>

      <Actions>
        <button type="button" className="btn btn-outline" onClick={onBack}>Change priorities</button>
      </Actions>
    </>
  );
}

/* ---------- one quote ---------- */

function QuoteCard({ fit, rank, other, all, originCity, view, chosen, onChoose }: { fit: DemoFit; rank: number; other: DemoFit; all: DemoFit[]; originCity: string; view: CostView; chosen: boolean; onChoose: () => void }) {
  const { money, range } = useCurrency();
  const o = fit.option;
  const explain = explainOption(o, all.map((f) => f.option), money, originCity);
  // Say so when limits, not the priority score, put this option first.
  const byLimits = rank === 0 && fit.penalty < other.penalty && o.match < other.option.match;
  const checks: [boolean, string][] = [
    [!fit.misses.includes("destination"), fit.misses.includes("destination") ? MISS_TEXT.destination : "Where you’d go"],
    [o.budget.status !== "above", o.budget.status === "above" ? `${money(o.budget.overBy)} over budget` : o.budget.status === "unknown" ? "No budget set" : "Within budget"],
    [!fit.misses.includes("timing"), fit.misses.includes("timing") ? MISS_TEXT.timing : "Fits your timing"],
  ];
  const viewLabel = COST_VIEWS.find((v) => v.id === view)!.label.toLowerCase();
  return (
    <article className="card-d bv-in" aria-labelledby={`fit-${o.hospital.id}`} style={{ display: "flex", flexDirection: "column", gap: 14, borderColor: rank === 0 ? "var(--teal)" : undefined, borderWidth: rank === 0 ? 1.5 : 1, animationDelay: `${rank * 0.08}s` }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
        <div>
          <span className={`pill ${rank === 0 ? "pill-ok" : "pill-mute"}`} style={{ fontSize: 12 }}>{rank === 0 ? "Best fit" : "Second fit"}</span>
          <h2 id={`fit-${o.hospital.id}`} style={{ margin: "8px 0 0", fontSize: 26, fontWeight: 500, letterSpacing: "-0.01em" }}>{o.hospital.city}</h2>
          <div style={muted}>{o.hospital.name} · fictional sample hospital</div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div key={o.match} className="bv-swap" style={{ fontSize: 28, fontWeight: 500, color: "var(--teal)" }}>{o.match}%</div>
          <div style={{ fontSize: 12, color: "var(--muted)" }}>match to your priorities</div>
        </div>
      </div>

      <ul aria-label="Your limits" style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexWrap: "wrap", gap: 6 }}>
        {checks.map(([ok, label]) => (
          <li key={label} className={`pill ${ok ? "pill-ok" : "pill-wait"}`} style={{ fontSize: 12, display: "inline-flex", alignItems: "center", gap: 4 }}>
            {ok && <Check size={12} />}{label}
          </li>
        ))}
      </ul>
      {byLimits && <p style={{ margin: 0, fontSize: 14, color: "var(--teal-ink)" }}>Ranked first because it meets all your limits. {other.option.hospital.city} scores higher on priorities but misses one.</p>}

      <dl style={{ margin: 0, display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12, fontSize: 15 }}>
        {[
          ["Specialist", o.specialist.name, `${o.specialist.years} years · ${o.specialist.cases} similar cases`],
          ["Language", o.lang.text, o.hospital.cultureNote.split(";")[0]],
          ["First appointment", `In ${fmtAppt(o)}`, o.visa.needed ? `${o.visa.kind} needed` : o.visa.sameCountry ? "Same country" : "No visa needed (sample rule)"],
          ["Travel", routeLabel(o).replace(" · entry requirements to confirm", ""), `About ${o.stayDays} nights`],
        ].map(([dt, dd, sub]) => (
          <div key={dt}>
            <dt style={{ fontSize: 13, color: "var(--muted)" }}>{dt}</dt>
            <dd style={{ margin: 0, fontWeight: 500 }}>{dd}</dd>
            <dd style={{ margin: 0, fontSize: 13, color: "var(--muted)" }}>{sub}</dd>
          </div>
        ))}
      </dl>

      <div style={{ borderRadius: 18, background: "var(--surface)", padding: "14px 16px" }}>
        <div className="eyebrow">Sample quote, {viewLabel} case</div>
        <ul style={{ margin: "6px 0 0", padding: 0, listStyle: "none", fontSize: 15 }}>
          {o.lines.map((l) => (
            <li key={l.id} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "5px 0", borderBottom: "1px solid var(--line-d)" }}>
              <span style={{ color: "var(--ink-soft)" }}>{l.label}</span>
              <span key={view} className="bv-swap" style={{ fontWeight: 500, whiteSpace: "nowrap" }}>{money(l[view])}</span>
            </li>
          ))}
        </ul>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, marginTop: 10 }}>
          <span style={{ fontWeight: 500 }}>Total, medical and stay</span>
          <span key={view} className="bv-swap" style={{ fontSize: 28, fontWeight: 500, letterSpacing: "-0.02em" }}>{money(o.totals[view])}</span>
        </div>
        <div style={{ fontSize: 13, color: "var(--muted)", textAlign: "right" }}>Likely range {range(o.totals.low, o.totals.high)}</div>
      </div>

      <div style={{ padding: "12px 14px", borderRadius: 16, background: "rgba(179,198,222,0.22)", fontSize: 15 }}>
        <div className="eyebrow">Why it’s here</div>
        <div style={{ marginTop: 4 }}>{explain.why}</div>
        <div style={{ marginTop: 10, fontWeight: 500 }}>Compared with {other.option.hospital.city}</div>
        <ul style={{ margin: "4px 0 0", padding: 0, listStyle: "none" }}>
          {compareFits(o, other.option, money).map((d) => (
            <li key={d.text} style={{ display: "flex", gap: 8, alignItems: "baseline", color: d.better ? "var(--blue-ink)" : "var(--rust)" }}>
              <span aria-hidden="true" style={{ width: 12, flex: "none", fontWeight: 600 }}>{d.better ? "+" : "−"}</span>
              <span><span className="sr-only">{d.better ? "Better: " : "Worse: "}</span>{d.text}</span>
            </li>
          ))}
        </ul>
      </div>
      <p style={{ margin: 0, fontSize: 13, color: "var(--muted)" }}><strong style={{ fontWeight: 500 }}>What could change this:</strong> {o.hospital.couldChange}</p>

      <button type="button" className={`btn ${rank === 0 ? "btn-primary" : "btn-outline"} bv-btn`} onClick={onChoose} style={{ marginTop: "auto" }}>
        {chosen ? `Continue with ${o.hospital.city}` : `Choose ${o.hospital.city}`}
        <Arrow size={18} />
      </button>
    </article>
  );
}

/* ---------- every option, at a glance ---------- */

function AllOptions({ id, all, fitIds, view, chosenId, onChoose }: { id: string; all: DemoFit[]; fitIds: string[]; view: CostView; chosenId: string | null; onChoose: (id: string) => void }) {
  const { money } = useCurrency();
  const cell = { padding: "10px 12px", borderTop: "1px solid var(--line-d)", verticalAlign: "top" as const, textAlign: "left" as const };
  const rows: [string, (f: DemoFit) => ReactNode][] = [
    ["Match to your priorities", (f) => <strong style={{ fontWeight: 600 }}>{f.option.match}%</strong>],
    ["Your limits", (f) => f.misses.length ? <span style={{ color: "var(--rust)" }}>{f.misses.map((m) => m === "budget" ? `${money(f.option.budget.overBy)} over budget` : MISS_TEXT[m]).join(" · ")}</span> : <span style={{ color: "var(--blue-ink)" }}>Meets all</span>],
    ["Specialist", (f) => <>{f.option.specialist.name}<div style={{ fontSize: 13, color: "var(--muted)" }}>{f.option.specialist.cases} similar cases</div></>],
    ["First appointment", (f) => `In ${fmtAppt(f.option)}`],
    ["Getting there", (f) => routeLabel(f.option).replace(" · entry requirements to confirm", "")],
    ["Language", (f) => f.option.lang.text],
    [`Total (${COST_VIEWS.find((v) => v.id === view)!.label.toLowerCase()})`, (f) => <strong style={{ fontWeight: 600 }}>{money(f.option.totals[view])}</strong>],
  ];
  return (
    <div id={id} className="bv-in" style={{ marginTop: 18 }}>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", minWidth: 760, borderCollapse: "collapse", fontSize: 15 }}>
          <caption className="sr-only">All sample hospitals compared</caption>
          <thead>
            <tr>
              <td style={{ width: 170 }} />
              {all.map((f) => (
                <th key={f.option.hospital.id} scope="col" style={{ ...cell, borderTop: 0, fontWeight: 500 }}>
                  <div style={{ fontSize: 18 }}>{f.option.hospital.city}</div>
                  <div style={{ fontSize: 12, color: "var(--muted)", fontWeight: 400 }}>{f.option.hospital.name}</div>
                  {fitIds.includes(f.option.hospital.id) && <span className="pill pill-ok" style={{ fontSize: 11, marginTop: 4 }}>{fitIds[0] === f.option.hospital.id ? "Best fit" : "Second fit"}</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, render]) => (
              <tr key={label}>
                <th scope="row" style={{ ...cell, fontWeight: 500, color: "var(--muted)", fontSize: 14 }}>{label}</th>
                {all.map((f) => <td key={f.option.hospital.id} style={cell}>{render(f)}</td>)}
              </tr>
            ))}
            <tr>
              <td style={cell} />
              {all.map((f) => (
                <td key={f.option.hospital.id} style={cell}>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => onChoose(f.option.hospital.id)} aria-label={`Choose ${f.option.hospital.city}`}>
                    {chosenId === f.option.hospital.id ? "Continue" : "Choose"}
                  </button>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <p style={{ margin: "12px 0 0", ...muted }}>
        Order: options that meet all your limits first, then by match to your priorities. Choosing one that misses a limit is fine; the plan shows what it means.
      </p>
    </div>
  );
}

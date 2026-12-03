"use client";

// Walkthrough step: the approved journey, from the first call to the handoff home.
import Link from "next/link";
import { useState } from "react";
import Globe from "@/shared/ui/Globe";
import { Arrow } from "@/shared/ui/Icons";
import { useCurrency } from "@/shared/lib/currency";
import { addDays, fmtDay, fmtTime } from "@/shared/lib/format";
import { COORDINATOR, DX_INFO, ORIGIN_BY_ID, SERVICE_FEES, type Intake } from "@/domains/case/data/catalogue";
import { demoBill } from "@/domains/case/model/demo";
import { PHASES, STATUS_LABEL, depositFor, ownerOf, pendingChange, statusOf, type OptionResult, type Owner, type Plan, type TaskStatus } from "@/domains/case/model/engine";
import { Actions, Delta, StepHead, firstOf, muted } from "./DemoParts";
import { consultSlots } from "./DemoPlan";

export type ScanDecision = "pending" | "approved" | "cheaper";

interface Props {
  intake: Intake;
  option: OptionResult;
  plan: Plan;
  owners: Record<string, Owner>;
  opinion: boolean;
  consultSlot: number | null;
  originCity: string;
  scan: ScanDecision;
  onScan: (d: ScanDecision) => void;
  onBack: () => void;
  onRestart: () => void;
}

interface Milestone { date: Date; title: string; sub: string; who: "Bon Voyage" | "You" | "Hospital"; phase?: string }

export default function DemoJourney({ intake, option: o, plan, owners, opinion, consultSlot, originCity, scan, onScan, onBack, onRestart }: Props) {
  const { money, signed, range } = useCurrency();
  const [done, setDone] = useState<Record<string, TaskStatus>>({});
  const bill = demoBill(o, plan, owners, opinion);
  const req = pendingChange(intake, o);
  const change = scan === "approved" ? req.amount : scan === "cheaper" && req.cheaper ? req.cheaper.amount : 0;
  const expected = bill.total.exp + change;
  const deposit = depositFor(o);
  const committed = deposit + bill.fees;
  const ifApproved = bill.total.exp + req.amount;
  const patient = firstOf(intake.patientName);
  const now = new Date(plan.base);
  const slot = consultSlot !== null ? consultSlots(plan)[consultSlot] : null;
  const live = plan.tasks.filter((t) => !t.na);
  const phaseOf = (id: string) => PHASES.find((p) => p.id === id)?.label;
  const who = (id: string): Milestone["who"] => (ownerOf(live.find((t) => t.id === id)!, owners) === "bv" ? "Bon Voyage" : "You");
  const origin = ORIGIN_BY_ID[intake.origin ?? "other"];

  const events: Milestone[] = [
    { date: addDays(plan.base, 1), title: "Orientation call", sub: `Free · ${COORDINATOR.name} walks through the plan with the family`, who: "Bon Voyage" },
    ...(opinion ? [{ date: addDays(plan.base, 4), title: "Specialist opinion", sub: "An independent specialist reviews the records and writes back", who: "Bon Voyage" as const }] : []),
    ...live.map((t) => ({
      date: t.id === "consult" && slot ? slot : t.due,
      title: t.title,
      sub: t.id === "consult" ? (slot ? `Online · ${fmtTime(slot)} · booked` : "Online · time not picked yet") : t.desc,
      who: who(t.id),
      phase: phaseOf(t.phase),
    })),
    { date: plan.first, title: "First appointment", sub: `${o.specialist.name}, ${o.hospital.name}`, who: "Hospital" },
    { date: plan.treatment, title: DX_INFO[intake.diagnosis ?? "other"].surgery, sub: "Date set by the care team", who: "Hospital" },
    { date: plan.home, title: "Expected home", sub: `After about ${o.stayDays} nights, once the team signs off`, who: "Hospital" },
  ];
  events.sort((a, b) => a.date.getTime() - b.date.getTime());

  const ctx = { owners, taskStatus: done, planApproved: true, consultBooked: slot !== null, now };

  return (
    <>
      <StepHead kicker="Plan approved" title={`${patient}’s journey to ${o.hospital.city}`}>
        Every step from the first call to the handoff home, in order. Bon Voyage keeps it up to date when a date or a cost changes, and asks before anything new is charged.
      </StepHead>

      <div style={{ marginTop: 22, display: "flex", flexWrap: "wrap", gap: 16, alignItems: "stretch" }}>
        <div style={{ flex: "1 1 260px", minWidth: 0, maxWidth: 360, position: "relative", borderRadius: 28, background: "var(--surface-tint)", border: "1px solid var(--line-d)", padding: 6 }}>
          <Globe
            routes={[{ a: [origin.lon ?? 35.85, origin.lat ?? 32.55], b: [o.hospital.lon, o.hospital.lat], aLabel: originCity, bLabel: o.hospital.city }]}
            active={0}
            plane={o.route.mode === "flight"}
            showAll={false}
          />
          <span style={{ position: "absolute", left: 16, bottom: 14, padding: "6px 12px", borderRadius: 999, background: "rgba(255,255,255,0.94)", border: "1px solid var(--line-d)", fontSize: 14 }}>{o.route.label}</span>
        </div>

        <section className="card-d" aria-labelledby="cost-h" style={{ flex: "2 1 420px", minWidth: 0 }}>
          <h2 id="cost-h" style={{ margin: 0, fontSize: 21, fontWeight: 500 }}>Costs so far</h2>
          <div style={{ marginTop: 10, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12 }}>
            {[
              ["Committed", money(committed), "Deposit and Bon Voyage fees"],
              ["Expected all-in", money(expected), change ? `${signed(change)} from a change you approved` : "With your choices"],
              ["Original range", range(bill.total.low, bill.total.high), "From the plan"],
            ].map(([k, v, sub]) => (
              <div key={k}>
                <div style={{ fontSize: 13, color: "var(--muted)" }}>{k}</div>
                <div key={v} className="bv-swap" style={{ fontSize: 24, fontWeight: 500, letterSpacing: "-0.01em" }}>{v}</div>
                <div style={{ fontSize: 13, color: "var(--muted)" }}>{sub}</div>
              </div>
            ))}
          </div>
          <div role="progressbar" aria-label="Committed share of the expected total" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((committed / expected) * 100)} style={{ marginTop: 12, height: 10, borderRadius: 999, background: "rgba(58,31,43,0.08)", overflow: "hidden" }}>
            <span style={{ display: "block", height: "100%", width: `${Math.min(100, (committed / expected) * 100)}%`, background: "var(--teal)", borderRadius: 999 }} />
          </div>
          <ul style={{ margin: "14px 0 0", padding: 0, listStyle: "none", fontSize: 15 }}>
            {[
              ["Hospital deposit, paid directly to the hospital", money(deposit)],
              [`Trip navigation (${bill.tier})${opinion ? " and specialist opinion" : ""}`, money(bill.fees)],
              ...(Math.abs(bill.total.exp - bill.allBv) > 4 ? [["Your plan choices, compared with Bon Voyage handling everything", signed(bill.total.exp - bill.allBv)]] : []),
              ...(change ? [[scan === "cheaper" ? `${req.title}, done near home` : req.title, signed(change)]] : []),
            ].map(([k, v]) => (
              <li key={k} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "7px 0", borderTop: "1px solid var(--line-d)" }}>
                <span style={{ color: "var(--ink-soft)" }}>{k}</span><span style={{ fontWeight: 500, whiteSpace: "nowrap" }}>{v}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section aria-labelledby="change-h" className="card-d" style={{ marginTop: 16, borderColor: scan === "pending" ? "var(--sand)" : undefined, borderWidth: scan === "pending" ? 1.5 : 1 }}>
        {scan === "pending" ? (
          <>
            <p style={{ margin: 0, display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
              <span className="pill pill-wait" style={{ fontSize: 12 }}>Needs your OK · not charged yet</span>
              <strong id="change-h" style={{ fontWeight: 500, fontSize: 18 }}>{req.title}, {money(req.amount)}</strong>
            </p>
            <p style={{ margin: "8px 0 0" }}><strong style={{ fontWeight: 500 }}>Why:</strong> {req.why}</p>
            {req.cheaper && <p style={{ margin: "6px 0 0" }}><strong style={{ fontWeight: 500 }}>Cheaper option:</strong> {req.cheaper.text}</p>}
            <p style={{ margin: "6px 0 0", ...muted }}>
              If approved, the expected total becomes {money(ifApproved)}, {ifApproved <= bill.total.high ? "still inside the original range." : "above the original range."}
            </p>
            <div style={{ marginTop: 12, display: "flex", flexWrap: "wrap", gap: 8 }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => onScan("approved")}>Approve {signed(req.amount)}</button>
              {req.cheaper && <button type="button" className="btn btn-outline btn-sm" onClick={() => onScan("cheaper")}>Do it near home instead ({signed(req.cheaper.amount)})</button>}
            </div>
          </>
        ) : (
          <p id="change-h" style={{ margin: 0 }}>
            {scan === "cheaper" ? `You chose the cheaper option: ${req.title.toLowerCase()} near home before travel. ` : `You approved: ${req.title}. `}
            That adds <Delta amount={change} signed={signed} /> to the expected total.{" "}
            <button type="button" className="pill-btn" style={{ minHeight: 34, fontSize: 13 }} onClick={() => onScan("pending")}>Undo</button>
          </p>
        )}
      </section>

      <div style={{ marginTop: 16, display: "flex", flexWrap: "wrap", gap: 16, alignItems: "flex-start" }}>
        <section className="card-d" aria-labelledby="when-h" style={{ flex: "2 1 520px", minWidth: 0 }}>
          <h2 id="when-h" style={{ margin: 0, fontSize: 21, fontWeight: 500 }}>What happens when</h2>
          <ol style={{ margin: "10px 0 0", padding: 0, listStyle: "none" }}>
            {events.map((e) => (
              <li key={e.title + e.date.toISOString()} style={{ display: "flex", gap: 14, padding: "10px 0", borderTop: "1px solid var(--line-d)" }}>
                <span style={{ flex: "none", width: 92, fontSize: 14, fontWeight: 500, color: "var(--teal)" }}>{fmtDay(e.date)}</span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: "flex", flexWrap: "wrap", gap: "2px 10px", alignItems: "baseline" }}>
                    <strong style={{ fontWeight: 500 }}>{e.title}</strong>
                    <span className={`pill ${e.who === "You" ? "pill-wait" : e.who === "Hospital" ? "pill-mute" : "pill-ok"}`} style={{ fontSize: 11 }}>{e.who}</span>
                  </span>
                  <span style={{ display: "block", fontSize: 14, color: "var(--muted)" }}>{e.sub}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <div style={{ flex: "1 1 300px", minWidth: 0, display: "flex", flexDirection: "column", gap: 16 }}>
          <section className="card-d" aria-labelledby="coord-h" style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <span className="avatar" aria-hidden="true" style={{ width: 48, height: 48, flex: "none", background: "var(--sand-soft)", color: "var(--navy)" }}>{COORDINATOR.initials}</span>
            <div>
              <h2 id="coord-h" style={{ margin: 0, fontSize: 17, fontWeight: 500 }}>{COORDINATOR.name} <span className="pill pill-mute" style={{ fontSize: 11 }}>Sample coordinator</span></h2>
              <div style={muted}>{COORDINATOR.blurb}</div>
            </div>
          </section>

          <section className="card-d" aria-labelledby="tasks-h">
            <h2 id="tasks-h" style={{ margin: 0, fontSize: 19, fontWeight: 500 }}>Tasks</h2>
            <ul style={{ margin: "8px 0 0", padding: 0, listStyle: "none" }}>
              {live.map((t) => {
                const mine = ownerOf(t, owners) === "self";
                const status = statusOf(t, ctx);
                return (
                  <li key={t.id} style={{ padding: "9px 0", borderTop: "1px solid var(--line-d)", display: "flex", gap: 10, alignItems: "center", justifyContent: "space-between" }}>
                    <span style={{ minWidth: 0 }}>
                      <span style={{ display: "block", fontWeight: 500, fontSize: 15 }}>{t.title}</span>
                      <span style={{ fontSize: 13, color: "var(--muted)" }}>{mine ? `You · ${STATUS_LABEL[status]}` : "Bon Voyage"}</span>
                    </span>
                    {mine ? (
                      <button type="button" className="pill-btn" style={{ minHeight: 34, fontSize: 13, flex: "none" }} onClick={() => setDone((d) => ({ ...d, [t.id]: status === "done" ? "not_started" : "done" }))}>
                        {status === "done" ? "Reopen" : "Mark done"}
                      </button>
                    ) : (
                      <span style={{ fontSize: 13, color: "var(--blue-ink)", flex: "none" }}>{status === "in_progress" ? "In progress" : "Scheduled"}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>

      <section className="card-l" aria-labelledby="end-h" style={{ marginTop: 22, border: "1px solid var(--line-d)", display: "flex", flexWrap: "wrap", gap: 16, alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ maxWidth: 600 }}>
          <h2 id="end-h" style={{ margin: 0, fontSize: 21, fontWeight: 500 }}>This was a sample case</h2>
          <p style={{ margin: "4px 0 0", color: "var(--ink-soft)" }}>
            A real request starts with a free orientation call. Navigation is {money(SERVICE_FEES.core)} (core) or {money(SERVICE_FEES.extended)} (extended), and treatment, flights and hotels are billed directly.
          </p>
        </div>
        <Actions>
          <button type="button" className="btn btn-outline" onClick={onBack}>Back to the plan</button>
          <button type="button" className="btn btn-outline" onClick={onRestart}>Try another case</button>
          <Link href="/start" className="btn btn-primary bv-btn">Start a real request <Arrow size={18} /></Link>
        </Actions>
      </section>
    </>
  );
}

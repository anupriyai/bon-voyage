"use client";

// Walkthrough step: who handles each task, and what each choice does to the total.
import type { ReactNode } from "react";
import { Arrow } from "@/shared/ui/Icons";
import { useCurrency } from "@/shared/lib/currency";
import { addDays, fmtDay, fmtHours, fmtTime } from "@/shared/lib/format";
import { SERVICE_FEES, type Intake } from "@/domains/case/data/catalogue";
import { ON_THE_GROUND, demoBill, waysToSave, type PlanMove } from "@/domains/case/model/demo";
import { PHASES, ownerOf, taskDelta, type OptionResult, type Owner, type Phase, type Plan, type PlanTask } from "@/domains/case/model/engine";
import { Actions, Delta, Segmented, StepHead, box, firstOf, muted } from "./DemoParts";

export const PHASE_NOTE: Record<Phase, string> = { before: "Records, entry, payment and travel", during: "Support on the ground", after: "The handoff back to your doctor" };
const WHO: { id: Owner; label: string }[] = [{ id: "bv", label: "Bon Voyage handles it" }, { id: "self", label: "We’ll handle it" }];

interface Props {
  intake: Intake;
  option: OptionResult;
  plan: Plan;
  owners: Record<string, Owner>;
  onOwners: (next: Record<string, Owner>) => void;
  opinion: boolean;
  onOpinion: (on: boolean) => void;
  consultSlot: number | null;
  onSlot: (n: number | null) => void;
  onBack: () => void;
  onApprove: () => void;
}

/** Three suggested times for the video consultation, on and after its due day. */
export function consultSlots(plan: Plan): Date[] {
  const due = plan.tasks.find((t) => t.id === "consult")?.due ?? plan.base;
  return [0, 1, 2].map((n) => {
    const d = addDays(due, n);
    d.setHours(n === 1 ? 14 : n === 2 ? 11 : 10, n === 1 ? 30 : 0, 0, 0);
    return d;
  });
}

export default function DemoPlan({ intake, option: o, plan, owners, onOwners, opinion, onOpinion, consultSlot, onSlot, onBack, onApprove }: Props) {
  const { money, signed, range, cur } = useCurrency();
  const bill = demoBill(o, plan, owners, opinion);
  const moves = waysToSave(plan, owners);
  const live = plan.tasks.filter((t) => !t.na);
  const ours = live.filter((t) => ownerOf(t, owners) === "bv");
  const leave = [...ours].sort((a, b) => taskDelta(b).exp - taskDelta(a).exp)[0];
  const keepWithUs = leave && taskDelta(leave).exp > 50 ? leave : null;
  const vsAll = bill.total.exp - bill.allBv;
  const set = (id: string, who: Owner) => onOwners({ ...owners, [id]: who });
  const take = (m: PlanMove) => onOwners({ ...owners, ...Object.fromEntries(m.taskIds.map((id) => [id, "self" as Owner])) });
  const allOurs = Object.fromEntries(live.map((t) => [t.id, "bv" as Owner]));
  const isAllOurs = live.every((t) => ownerOf(t, owners) === "bv");
  const slots = consultSlots(plan);
  const patient = firstOf(intake.patientName);

  return (
    <>
      <StepHead kicker={`${o.hospital.name}, ${o.hospital.city}`} title={`Your plan with ${o.specialist.name}`}>
        Choose who handles each task. Bon Voyage can do all of it, or you can take parts on yourselves. Every task shows what that changes, and the total on the right updates as you go.
      </StepHead>

      <dl className="card-d" style={{ marginTop: 22, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 14, padding: "16px 20px" }}>
        {[
          ["Travel", fmtDay(plan.travel), o.route.mode === "flight" ? "Flight" : "By road"],
          ["First appointment", fmtDay(plan.first), o.specialist.name],
          ["Expected home", fmtDay(plan.home), `About ${o.stayDays} nights`],
          ["Expected total", money(bill.total.exp), range(bill.total.low, bill.total.high)],
        ].map(([dt, dd, sub]) => (
          <div key={dt}>
            <dt style={{ fontSize: 13, color: "var(--muted)" }}>{dt}</dt>
            <dd key={dd} className="bv-swap" style={{ margin: 0, fontSize: 22, fontWeight: 500, letterSpacing: "-0.01em" }}>{dd}</dd>
            <dd style={{ margin: 0, fontSize: 13, color: "var(--muted)" }}>{sub}</dd>
          </div>
        ))}
      </dl>

      <div style={{ marginTop: 22, display: "flex", flexWrap: "wrap", gap: 20, alignItems: "flex-start" }}>
        <div style={{ flex: "1 1 560px", minWidth: 0, display: "flex", flexDirection: "column", gap: 18 }}>
          {PHASES.map((ph) => (
            <section key={ph.id} aria-labelledby={`phase-${ph.id}`} className="card-d" style={{ padding: "18px 20px" }}>
              <h2 id={`phase-${ph.id}`} style={{ margin: 0, fontSize: 21, fontWeight: 500 }}>{ph.label}</h2>
              <p style={{ margin: "2px 0 4px", fontSize: 14, color: "var(--teal)" }}>{PHASE_NOTE[ph.id]}{ph.id === "during" ? ` · when Bon Voyage handles it, navigation is extended (${money(SERVICE_FEES.extended)}) instead of core (${money(SERVICE_FEES.core)})` : ""}</p>
              <ul style={{ margin: 0, padding: 0, listStyle: "none" }}>
                {plan.tasks.filter((t) => t.phase === ph.id).sort((a, b) => a.due.getTime() - b.due.getTime()).map((t) => (
                  <TaskRow key={t.id} task={t} owner={ownerOf(t, owners)} onOwner={(who) => set(t.id, who)}>
                    {t.id === "consult" && ownerOf(t, owners) === "bv" && (
                      <div role="group" aria-label="Pick a time for the video consultation" style={{ marginTop: 10, display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
                        <span style={{ fontSize: 13, color: "var(--muted)" }}>Pick a time:</span>
                        {slots.map((s, n) => (
                          <button key={n} type="button" className={`pill-btn${consultSlot === n ? " is-on" : ""}`} aria-pressed={consultSlot === n} onClick={() => onSlot(consultSlot === n ? null : n)} style={{ minHeight: 36, fontSize: 13, ...(consultSlot === n ? { background: "var(--teal)", color: "#fff", borderColor: "var(--teal)" } : {}) }}>
                            {fmtDay(s)} · {fmtTime(s)}
                          </button>
                        ))}
                      </div>
                    )}
                  </TaskRow>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <aside aria-label="Your total" style={{ flex: "1 1 340px", maxWidth: 440, minWidth: 0, position: "sticky", top: 16, display: "flex", flexDirection: "column", gap: 14 }}>
          <section className="card-d" style={{ padding: 20 }} aria-labelledby="total-h">
            <h2 id="total-h" className="eyebrow" style={{ margin: 0 }}>Your expected total</h2>
            <div key={bill.total.exp + cur.code} className="bv-swap" aria-live="polite" style={{ fontSize: 42, fontWeight: 500, letterSpacing: "-0.03em", lineHeight: 1.1, marginTop: 4 }}>{money(bill.total.exp)}</div>
            <div style={muted}>Likely between {range(bill.total.low, bill.total.high)}</div>
            <p style={{ margin: "10px 0 0", fontSize: 15 }}>
              {Math.abs(vsAll) <= 4 ? <>Same as Bon Voyage handling everything.</> : <><Delta amount={vsAll} signed={signed} /> compared with Bon Voyage handling everything ({money(bill.allBv)}).</>}
            </p>

            <ul style={{ margin: "14px 0 0", padding: 0, listStyle: "none", fontSize: 15 }}>
              <Line label="Medical, travel and stay" sub="Paid directly to the hospital and suppliers" value={money(bill.impact.exp)} />
              <Line label="Orientation call" sub="Free, before anything is decided" value={money(SERVICE_FEES.orientation)} />
              <Line
                label={`Trip navigation: ${bill.tier === "core" ? "core" : "extended"}`}
                sub={bill.tier === "core" ? "Planning before travel and the handoff home" : "Core plus support on the ground during the stay"}
                value={money(bill.navigation)}
              />
              <li style={{ padding: "8px 0", borderTop: "1px solid var(--line-d)" }}>
                <label style={{ display: "flex", gap: 10, alignItems: "flex-start", cursor: "pointer" }}>
                  <input type="checkbox" checked={opinion} onChange={(e) => onOpinion(e.target.checked)} style={{ width: 20, height: 20, marginTop: 2, accentColor: "var(--teal)" }} />
                  <span style={{ flex: 1 }}>
                    Specialist opinion before travel
                    <span style={{ display: "block", fontSize: 13, color: "var(--muted)" }}>An independent specialist reviews the records. {money(SERVICE_FEES.opinionToSpecialist)} of it goes straight to them.</span>
                  </span>
                  <span style={{ fontWeight: 500, whiteSpace: "nowrap" }}>{opinion ? money(SERVICE_FEES.opinion) : "—"}</span>
                </label>
              </li>
            </ul>
            <p style={{ margin: "10px 0 0", ...muted }}>
              Bon Voyage’s part: {money(bill.fees)}. Your time on tasks you take on: {bill.impact.hours ? `about ${fmtHours(bill.impact.hours)}` : "none"}.
            </p>
          </section>

          <section className="card-d" style={{ padding: 20 }} aria-labelledby="save-h">
            <h2 id="save-h" style={{ margin: 0, fontSize: 19, fontWeight: 500 }}>Ways to bring it down</h2>
            {moves.length === 0 ? (
              <p style={{ margin: "6px 0 0", ...muted }}>You’ve taken on everything that could save money.</p>
            ) : (
              <ul style={{ margin: "6px 0 0", padding: 0, listStyle: "none" }}>
                {moves.map((m) => (
                  <li key={m.title} style={{ padding: "10px 0", borderTop: "1px solid var(--line-d)" }}>
                    <div style={{ fontWeight: 500 }}>{m.kind === "core" ? "Switch to core navigation" : m.title}</div>
                    <div style={{ fontSize: 14, color: "var(--ink-soft)" }}>
                      {m.kind === "core" ? "You handle getting around and support during the stay. " : ""}
                      {m.exp < -4 ? <>Likely <Delta amount={m.exp} signed={signed} /></> : <>Likely <Delta amount={m.exp} signed={signed} />, but could be <Delta amount={m.best} signed={signed} /></>}
                      {m.exp < -4 && m.best < m.exp - 4 ? <>, up to <Delta amount={m.best} signed={signed} /></> : null}
                      {" "}· about {fmtHours(m.hours)} of your time
                    </div>
                    {m.kind === "task" && m.exp >= -4 && <div style={{ fontSize: 13, color: "var(--muted)" }}>{plan.tasks.find((t) => t.id === m.taskIds[0])?.whySelf}</div>}
                    <button type="button" className="pill-btn" style={{ marginTop: 6, minHeight: 36, fontSize: 13 }} onClick={() => take(m)}>We’ll do this</button>
                  </li>
                ))}
              </ul>
            )}
            {keepWithUs && (
              <p style={{ margin: "10px 0 0", padding: "10px 12px", borderRadius: 14, background: "var(--surface-tint)", fontSize: 14 }}>
                <strong style={{ fontWeight: 500 }}>Worth leaving to us:</strong> {keepWithUs.title}. Doing it yourselves likely costs <Delta amount={taskDelta(keepWithUs).exp} signed={signed} />.
              </p>
            )}
            <div style={{ marginTop: 12, display: "flex", flexWrap: "wrap", gap: 8 }}>
              <button type="button" className="pill-btn" style={{ minHeight: 36, fontSize: 13 }} disabled={isAllOurs} onClick={() => onOwners(allOurs)}>Hand everything to Bon Voyage</button>
              {Object.keys(owners).length > 0 && <button type="button" className="pill-btn" style={{ minHeight: 36, fontSize: 13 }} onClick={() => onOwners({})}>Back to the suggested split</button>}
            </div>
          </section>
        </aside>
      </div>

      {/* On narrow screens the total panel sits below the tasks, so keep the total in view. */}
      <a href="#total-h" className="demo-totalbar" aria-label={`Expected total ${money(bill.total.exp)}. Go to the breakdown`}>
        <span>Expected total</span>
        <strong key={bill.total.exp + cur.code} className="bv-swap">{money(bill.total.exp)}</strong>
        {Math.abs(vsAll) > 4 && <Delta amount={vsAll} signed={signed} style={{ fontSize: 14 }} />}
      </a>

      <section className="card-l" aria-labelledby="approve-h" style={{ marginTop: 22, border: "1px solid var(--line-d)", display: "flex", flexWrap: "wrap", gap: 16, alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ maxWidth: 620 }}>
          <h2 id="approve-h" style={{ margin: 0, fontSize: 21, fontWeight: 500 }}>Ready to go ahead?</h2>
          <p style={{ margin: "4px 0 0", color: "var(--ink-soft)" }}>
            Approving starts the {ours.length} tasks Bon Voyage handles for {patient}, at an expected {money(bill.total.exp)}. In this walkthrough nothing is booked or paid.
          </p>
        </div>
        <Actions>
          <button type="button" className="btn btn-outline" onClick={onBack}>Compare options again</button>
          <button type="button" className="btn btn-primary bv-btn" onClick={onApprove}>Approve and see the journey <Arrow size={18} /></button>
        </Actions>
      </section>
    </>
  );
}

function Line({ label, sub, value }: { label: string; sub: string; value: string }) {
  return (
    <li style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "8px 0", borderTop: "1px solid var(--line-d)" }}>
      <span>{label}<span style={{ display: "block", fontSize: 13, color: "var(--muted)" }}>{sub}</span></span>
      <span key={value} className="bv-swap" style={{ fontWeight: 500, whiteSpace: "nowrap" }}>{value}</span>
    </li>
  );
}

function TaskRow({ task: t, owner, onOwner, children }: { task: PlanTask; owner: Owner; onOwner: (o: Owner) => void; children?: ReactNode }) {
  const { money, signed } = useCurrency();
  if (t.na) {
    return (
      <li style={{ padding: "14px 0", borderTop: "1px solid var(--line-d)", opacity: 0.7 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}><strong style={{ fontWeight: 500 }}>{t.title}</strong><span className="pill pill-mute" style={{ fontSize: 12 }}>Not needed</span></div>
        <p style={{ margin: "2px 0 0", ...muted }}>{t.naText}</p>
      </li>
    );
  }
  const d = taskDelta(t);
  const flat = Math.abs(d.low) < 5 && Math.abs(d.exp) < 5 && Math.abs(d.high) < 5;
  const ground = ON_THE_GROUND.includes(t.id);
  return (
    <li style={{ padding: "14px 0", borderTop: "1px solid var(--line-d)" }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "6px 14px", alignItems: "baseline" }}>
        <strong style={{ fontWeight: 500, fontSize: 17 }}>{t.title}</strong>
        <span style={{ fontSize: 13, color: "var(--muted)", whiteSpace: "nowrap" }}>{t.id === "travel" && t.title.startsWith("Flights") ? "Book by" : "Due"} {fmtDay(t.due)}</span>
      </div>
      <p style={{ margin: "2px 0 10px", fontSize: 14, color: "var(--ink-soft)" }}>{t.desc}</p>
      <Segmented label={`Who handles: ${t.title}`} value={owner} options={WHO} onChange={onOwner} />
      <div style={{ ...box, marginTop: 10, padding: "10px 12px", fontSize: 14 }}>
        <div>
          {owner === "bv" ? (
            <>{t.bv > 0 ? <><strong style={{ fontWeight: 500 }}>{money(t.bv)}</strong> in your estimate. </> : "Included in navigation. "}{t.whyBv}</>
          ) : (
            <>{t.whySelf}</>
          )}
        </div>
        <div style={{ marginTop: 4, color: "var(--ink-soft)" }}>
          {owner === "bv" ? "If you handle it: " : "Compared with Bon Voyage: "}
          {flat ? <Delta amount={0} signed={signed} /> : <><Delta amount={d.exp} signed={signed} /> likely <span style={{ color: "var(--muted)" }}>(between {Math.abs(d.low) < 5 ? money(0) : signed(d.low)} and {Math.abs(d.high) < 5 ? money(0) : signed(d.high)})</span></>}
          {" "}· about {fmtHours(t.hours)} of your time
          {ground && owner === "bv" ? " · needs extended navigation" : ""}
        </div>
        {owner === "self" && t.heads && <div style={{ marginTop: 6, color: "var(--rust)" }}>{t.heads}</div>}
      </div>
      {children}
    </li>
  );
}

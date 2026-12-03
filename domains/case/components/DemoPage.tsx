"use client";

// The public walkthrough (/demo), following the guided journey's pages:
// situation (mapped to the closest sample case) → budget and timing → priorities → options → plan and costs → journey.
// Everything runs in the browser from the pure case model. Nothing is sent to a server or saved.
import { useEffect, useMemo, useRef, useState } from "react";
import { Arrow } from "@/shared/ui/Icons";
import { useCurrency } from "@/shared/lib/currency";
import {
  DESTINATIONS,
  HOSPITALS,
  INSURANCE,
  LANGUAGES,
  ORIGINS,
  ORIGIN_BY_ID,
  PRIORITIES,
  TIMELINES,
  type BudgetId,
  type DestId,
  type Intake,
  type OriginId,
} from "@/domains/case/data/catalogue";
import { DEMO_CASES, DEMO_CASE_BY_ID, type DemoCaseId } from "@/domains/case/data/demoCases";
import { extractStory, type Found } from "@/domains/case/model/assistant";
import { MATCH_FIELDS, demoFits, demoIntake, matchDemoCase, type DemoFit, type DemoMatch } from "@/domains/case/model/demo";
import { buildPlan, type CostView, type Owner } from "@/domains/case/model/engine";
import { Actions, DemoBar, FIELD_LABEL, LimitGroup, RankButton, StepHead, Tile, TileRow, box, caseLine, labelOf, langNames, muted, quoteOf, storyText } from "./DemoParts";
import DemoJourney, { type ScanDecision } from "./DemoJourney";
import DemoOptions, { MISS_TEXT } from "./DemoOptions";
import DemoPlan from "./DemoPlan";

const STEPS = ["Your situation", "Budget and timing", "Priorities", "Options", "Plan and costs", "Journey"];
const [STORY, LIMITS, PRIORITY, OPTIONS, PLAN, JOURNEY] = [0, 1, 2, 3, 4, 5];

type Limit = "budget" | "insurance" | "timeline" | "destinations" | "origin" | "languages";
/** Where each limit's starting value came from, by the story field that sets it. */
const LIMIT_FIELD: Record<Limit, keyof Found> = { budget: "budget", insurance: "pay", timeline: "time", destinations: "dest", origin: "origin", languages: "langs" };

const SAMPLE_ORIGINS = ORIGINS.filter((o) => o.lat !== null);
const TIMELINE_NOTE: Record<string, string> = { asap: "First appointment within 2 weeks", month: "Within 30 days", quarter: "Within 3 months", flexible: "Any time" };

function reducedMotion() {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

export default function DemoPage({ initialCase }: { initialCase?: DemoCaseId }) {
  const { money, range } = useCurrency();
  const [step, setStep] = useState(STORY);
  const [reached, setReached] = useState(STORY);
  const [text, setText] = useState("");
  const [auto, setAuto] = useState<string | null>(null);
  const [found, setFound] = useState<Found>({});
  const [match, setMatch] = useState<DemoMatch | null>(null);
  const [intake, setIntake] = useState<Intake | null>(null);
  const [edited, setEdited] = useState<Limit[]>([]);
  /** True when the visitor started from a sample family, so there is nothing to map. */
  const [picked, setPicked] = useState(false);
  const [view, setView] = useState<CostView>("expected");
  const [showAll, setShowAll] = useState(false);
  const [chosen, setChosen] = useState<{ id: string; at: string } | null>(null);
  const [owners, setOwners] = useState<Record<string, Owner>>({});
  const [opinion, setOpinion] = useState(false);
  const [slot, setSlot] = useState<number | null>(null);
  const [scan, setScan] = useState<ScanDecision>("pending");
  const opened = useRef(false);

  const live = useMemo(() => extractStory(text), [text]);
  const ranked = useMemo(() => (intake ? demoFits(intake) : null), [intake]);
  const all = useMemo(() => (ranked ? [...ranked.fits, ...ranked.others] : []), [ranked]);

  const budgetLabel = (b: BudgetId | null | undefined) =>
    b === "u25" ? `Under ${money(25000)}` : b === "25-50" ? range(25000, 50000) : b === "50-100" ? range(50000, 100000) : b === "o100" ? `Over ${money(100000)}` : b === "unsure" ? "Not sure yet" : "Not set";

  // A sample story types itself in, so the "picked up" panel can be watched filling.
  useEffect(() => {
    if (auto === null) return;
    if (text.length >= auto.length) {
      setAuto(null);
      return;
    }
    const t = window.setTimeout(() => setText(auto.slice(0, reducedMotion() ? auto.length : text.length + 5)), 14);
    return () => window.clearTimeout(t);
  }, [auto, text]);

  useEffect(() => {
    if (opened.current || !initialCase) return;
    opened.current = true;
    setText("");
    setAuto(DEMO_CASE_BY_ID[initialCase].story);
  }, [initialCase]);

  const goTo = (n: number) => {
    setStep(n);
    setReached((r) => Math.max(r, n));
    window.scrollTo({ top: 0 });
  };

  /** A new case, limit or priority order invalidates the choice and the plan built on it. */
  const changed = (keepThrough: number) => {
    setChosen(null);
    setOwners({});
    setSlot(null);
    setScan("pending");
    setReached((r) => Math.min(r, keepThrough));
  };

  const mapStory = () => {
    const story = auto ?? text;
    setText(story);
    setAuto(null);
    const f = extractStory(story);
    const m = matchDemoCase(f);
    setFound(f);
    setMatch(m);
    setIntake(demoIntake(m.sample, f));
    setEdited([]);
    setShowAll(false);
    setPicked(DEMO_CASES.some((c) => c.story === story.trim()));
    changed(STORY);
    goTo(LIMITS);
  };

  const pickSample = (id: DemoCaseId) => {
    const m = matchDemoCase(found, [DEMO_CASE_BY_ID[id]]);
    setMatch(m);
    setIntake(demoIntake(m.sample, found));
    setEdited([]);
    setPicked(false);
    changed(LIMITS);
  };

  const setLimit = (key: Limit, patch: Partial<Intake>) => {
    setIntake((i) => (i ? { ...i, ...patch } : i));
    setEdited((e) => (e.includes(key) ? e : [...e, key]));
    changed(OPTIONS);
  };

  const movePriority = (k: number, by: -1 | 1) => {
    setIntake((i) => {
      if (!i) return i;
      const order = [...i.priorities];
      const [p] = order.splice(k, 1);
      order.splice(k + by, 0, p);
      return { ...i, priorities: order };
    });
    changed(OPTIONS);
  };

  const choose = (id: string) => {
    if (chosen?.id !== id) {
      setChosen({ id, at: new Date().toISOString() });
      setOwners({});
      setSlot(null);
      setScan("pending");
      setReached(PLAN);
    }
    goTo(PLAN);
  };

  const restart = () => {
    setText("");
    setAuto(null);
    setFound({});
    setMatch(null);
    setIntake(null);
    setOpinion(false);
    setShowAll(false);
    changed(STORY);
    setReached(STORY);
    goTo(STORY);
  };

  const choice = chosen ? all.find((f) => f.option.hospital.id === chosen.id) ?? null : null;
  const plan = useMemo(() => (choice && intake && chosen ? buildPlan(intake, choice.option, chosen.at) : null), [choice, intake, chosen]);
  const originCity = intake ? intake.originCity || ORIGIN_BY_ID[intake.origin ?? "other"].city : "";
  const source = (key: Limit) => (edited.includes(key) ? "Changed by you" : found[LIMIT_FIELD[key]] ? "From your story" : "From the sample case");
  const aside = step === STORY || step === LIMITS || step === PRIORITY;

  return (
    <div className="flow">
      <DemoBar steps={STEPS} step={step} reached={reached} onStep={goTo} />
      <p role="note" className="wrap" style={{ margin: "0 auto", paddingBlock: 10, fontSize: 14, color: "var(--muted)" }}>
        <strong style={{ color: "var(--teal)", fontWeight: 600 }}>Sample walkthrough.</strong> Hospitals, specialists, coordinators and prices are fictional. Nothing you type leaves your browser. Please don’t enter real names or medical details.
      </p>
      {intake && match && step > STORY && (
        <div className="wrap" style={{ margin: "0 auto" }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 12px", alignItems: "center", padding: "10px 16px", borderRadius: 16, background: "rgba(255,255,255,0.6)", border: "1px solid var(--line-d)" }}>
            <span className="pill pill-mute" style={{ fontSize: 12 }}>Sample case</span>
            <strong style={{ fontWeight: 500 }}>{caseLine(intake)}</strong>
            <span style={muted}>
              {originCity}, {ORIGIN_BY_ID[intake.origin ?? "other"].label} · {langNames(intake.languages)} · {match.sample.teller}
            </span>
          </div>
        </div>
      )}

      <main className="wrap flow-main" style={{ paddingTop: 28, alignItems: "flex-start" }}>
        <section aria-label="Walkthrough" className="flow-section" style={aside ? undefined : { flexBasis: "100%" }}>
          {step === STORY && (
            <>
              <StepHead kicker="Step 1 of 6" title="Tell us what’s happening">
                Write it the way you’d explain it to a friend: who needs care, what the doctor said, where you live, roughly what you can spend and when you’d like to start. Or begin with one of the sample families.
              </StepHead>
              <div role="group" aria-label="Sample families" style={{ marginTop: 22, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: 8 }}>
                {DEMO_CASES.map((c) => {
                  const on = text === c.story || auto === c.story;
                  return (
                    <button key={c.id} type="button" className={`tile bv-tile${on ? " is-on" : ""}`} aria-pressed={on} onClick={() => { setText(""); setAuto(c.story); }}>
                      <span style={{ fontSize: 17, fontWeight: 500 }}>{c.label}</span>
                      <span className="sub">{c.summary}</span>
                      <span className="sub" style={{ fontSize: 13 }}>{c.teller}</span>
                    </button>
                  );
                })}
              </div>
              <div style={{ marginTop: 14, borderRadius: 24, background: "var(--surface-raised)", border: `1.5px solid ${auto ? "var(--blue)" : "rgba(58,31,43,0.16)"}` }}>
                <label htmlFor="demo-story" className="sr-only">Describe the situation in your own words</label>
                <textarea
                  id="demo-story"
                  value={text}
                  onChange={(e) => { setText(e.target.value); setAuto(null); }}
                  placeholder="For example: My mother, 58, has stage 2 breast cancer. We live in Abu Dhabi, speak Arabic and English, and can spend about $60,000…"
                  rows={6}
                  style={{ width: "100%", display: "block", resize: "vertical", border: 0, background: "transparent", color: "var(--navy)", font: "inherit", fontSize: 19, lineHeight: 1.5, padding: "20px 22px", minHeight: 180, outline: "none", borderRadius: 24 }}
                />
              </div>
              <Actions>
                <button type="button" className="btn btn-primary bv-btn" onClick={mapStory} disabled={(auto ?? text).trim().length < 12}>
                  Find the closest sample case
                  <Arrow size={18} />
                </button>
              </Actions>
            </>
          )}

          {step === LIMITS && intake && (
            <>
              <StepHead kicker="Step 2 of 6" title="Budget, timing and where you’d go">
                These are limits. An option that breaks one ranks below every option that doesn’t. They’re filled in from your story and the sample case, and you can change any of them.
              </StepHead>
              {!picked && match && (
                <div style={{ ...box, marginTop: 18, maxWidth: 860, background: "rgba(255,255,255,0.7)" }}>
                  <p style={{ margin: 0 }}>
                    {match.matched.length
                      ? <>Your story is closest to <strong style={{ fontWeight: 500 }}>{match.sample.label.split(",")[0]}</strong>’s sample case ({match.sample.summary.split(" · ")[0].toLowerCase()}). Hospitals and prices come from that case; every detail you gave is used.</>
                      : <>We couldn’t pick out enough to find a close match, so this starts from <strong style={{ fontWeight: 500 }}>{match.sample.label.split(",")[0]}</strong>’s sample case.</>}
                  </p>
                  <div role="group" aria-label="Use another sample case" style={{ marginTop: 8, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
                    <span style={muted}>Use another sample:</span>
                    {DEMO_CASES.filter((c) => c.id !== match.sample.id).map((c) => (
                      <button key={c.id} type="button" className="pill-btn" style={{ minHeight: 36, fontSize: 13 }} onClick={() => pickSample(c.id)}>{c.label}</button>
                    ))}
                  </div>
                </div>
              )}
              <LimitGroup title="Medical budget" source={source("budget")} note="Treatment, tests, stay and travel. Bon Voyage’s fees are separate.">
                <TileRow>
                  {(["u25", "25-50", "50-100", "o100", "unsure"] as BudgetId[]).map((b) => (
                    <Tile key={b} on={intake.budget === b} onClick={() => setLimit("budget", { budget: b })} title={budgetLabel(b)} />
                  ))}
                </TileRow>
              </LimitGroup>
              <LimitGroup title="How you’ll pay" source={source("insurance")}>
                <TileRow>
                  {INSURANCE.map((p) => (
                    <Tile key={p.id} on={intake.insurance === p.id} onClick={() => setLimit("insurance", { insurance: p.id })} title={p.label} />
                  ))}
                </TileRow>
              </LimitGroup>
              <LimitGroup title="When treatment should start" source={source("timeline")}>
                <TileRow>
                  {TIMELINES.map((t) => (
                    <Tile key={t.id} on={intake.timeline === t.id} onClick={() => setLimit("timeline", { timeline: t.id })} title={t.label} sub={TIMELINE_NOTE[t.id]} />
                  ))}
                </TileRow>
              </LimitGroup>
              <LimitGroup title="Where you’d go" source={source("destinations")} note={intake.destinations.length ? undefined : "No preference: every sample hospital counts."}>
                <TileRow>
                  {DESTINATIONS.map((d) => {
                    const on = intake.destinations.includes(d.id);
                    const cities = d.id === "home"
                      ? HOSPITALS.filter((h) => ORIGIN_BY_ID[intake.origin ?? "other"].nearHome.includes(h.id)).map((h) => h.city)
                      : HOSPITALS.filter((h) => h.region === d.id).map((h) => h.city);
                    const next: DestId[] = on ? intake.destinations.filter((x) => x !== d.id) : [...intake.destinations, d.id];
                    return <Tile key={d.id} on={on} onClick={() => setLimit("destinations", { destinations: next })} title={d.label} sub={cities.length ? cities.join(", ") : `None near ${originCity}`} />;
                  })}
                </TileRow>
              </LimitGroup>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0 24px" }}>
                <LimitGroup title="Travelling from" source={source("origin")}>
                  <select
                    className="field"
                    aria-label="Travelling from"
                    value={intake.origin ?? ""}
                    onChange={(e) => {
                      const id = e.target.value as OriginId;
                      setLimit("origin", { origin: id, originCity: ORIGIN_BY_ID[id].city });
                    }}
                    style={{ maxWidth: 320, fontSize: 17 }}
                  >
                    {SAMPLE_ORIGINS.map((o) => <option key={o.id} value={o.id}>{o.city}, {o.label}</option>)}
                  </select>
                </LimitGroup>
                <LimitGroup title="Languages the patient is comfortable in" source={source("languages")}>
                  <TileRow>
                    {LANGUAGES.map((l) => {
                      const on = intake.languages.includes(l.id);
                      // Keep at least one language, so language fit always has something to match.
                      const next = on ? intake.languages.filter((x) => x !== l.id) : [...intake.languages, l.id];
                      return <Tile key={l.id} on={on} onClick={() => next.length && setLimit("languages", { languages: next })} title={l.label} />;
                    })}
                  </TileRow>
                </LimitGroup>
              </div>
              <Actions>
                <button type="button" className="btn btn-outline" onClick={() => goTo(STORY)}>Back</button>
                <button type="button" className="btn btn-primary bv-btn" onClick={() => goTo(PRIORITY)}>Set your priorities <Arrow size={18} /></button>
              </Actions>
            </>
          )}

          {step === PRIORITY && intake && (
            <>
              <StepHead kicker="Step 3 of 6" title="What matters most to you?">
                Put these in order, most important first. Every option that meets your limits is scored against this order and nothing else.
              </StepHead>
              <ol aria-label="Your priorities, most important first" style={{ margin: "22px 0 0", padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 8 }}>
                {intake.priorities.map((p, k) => {
                  const info = PRIORITIES.find((x) => x.id === p)!;
                  return (
                    <li key={p} className="card-d bv-swap" style={{ padding: "12px 14px", borderRadius: 18, display: "flex", alignItems: "center", gap: 14 }}>
                      <span className="badge">{k + 1}</span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 500 }}>{info.label}</div>
                        <div style={muted}>{info.desc}</div>
                      </div>
                      <span style={{ display: "inline-flex", gap: 4 }}>
                        <RankButton label={`Move ${info.label} up`} disabled={k === 0} onClick={() => movePriority(k, -1)} />
                        <RankButton label={`Move ${info.label} down`} disabled={k === intake.priorities.length - 1} onClick={() => movePriority(k, 1)} down />
                      </span>
                    </li>
                  );
                })}
              </ol>
              <Actions>
                <button type="button" className="btn btn-outline" onClick={() => goTo(LIMITS)}>Back</button>
                <button type="button" className="btn btn-primary bv-btn" onClick={() => goTo(OPTIONS)}>See your options <Arrow size={18} /></button>
              </Actions>
            </>
          )}

          {step === OPTIONS && ranked && intake && (
            <DemoOptions intake={intake} fits={ranked.fits} others={ranked.others} originCity={originCity} view={view} onView={setView} showAll={showAll} onShowAll={setShowAll} chosenId={chosen?.id ?? null} onChoose={choose} onBack={() => goTo(PRIORITY)} />
          )}

          {step === PLAN && choice && plan && intake && (
            <DemoPlan intake={intake} option={choice.option} plan={plan} owners={owners} onOwners={setOwners} opinion={opinion} onOpinion={setOpinion} consultSlot={slot} onSlot={setSlot} onBack={() => goTo(OPTIONS)} onApprove={() => goTo(JOURNEY)} />
          )}

          {step === JOURNEY && choice && plan && intake && (
            <DemoJourney intake={intake} option={choice.option} plan={plan} owners={owners} opinion={opinion} consultSlot={slot} originCity={originCity} scan={scan} onScan={setScan} onBack={() => goTo(PLAN)} onRestart={restart} />
          )}
        </section>

        {aside && (
          <aside aria-label={step === STORY ? "What we picked up" : "Your case so far"} className="panel bv-in" style={{ position: "sticky", top: 16 }}>
            {step === STORY ? <PickedUp found={live} budgetLabel={budgetLabel} /> : intake && match && ranked && (
              <CaseSoFar intake={intake} all={all} fits={ranked.fits} budgetLabel={budgetLabel} showScores={step === PRIORITY} />
            )}
          </aside>
        )}
      </main>
    </div>
  );
}

/* ---------- side panels ---------- */

function PickedUp({ found, budgetLabel }: { found: Found; budgetLabel: (b: BudgetId) => string }) {
  const rows = MATCH_FIELDS.map((f) => [FIELD_LABEL[f], storyText(f, found, budgetLabel), quoteOf(f, found)] as const);
  const dest = found.dest ? HOSPITALS.filter((h) => found.dest!.v.includes(h.id)).map((h) => h.city).join(", ") : null;
  const all = [...rows, ["Considering", dest, found.dest?.q ?? ""] as const];
  const got = all.filter(([, v]) => v).length;
  return (
    <>
      <h2>What we picked up</h2>
      <p style={{ margin: "4px 0 0", ...muted }}>{got} of {all.length} details so far</p>
      <ul style={{ margin: "14px 0 0", padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 2 }}>
        {all.map(([label, value, quote]) => (
          <li key={label} style={{ padding: "7px 0", borderTop: "1px solid var(--line-d)", opacity: value ? 1 : 0.5 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 15 }}>
              <span style={{ color: "var(--muted)" }}>{label}</span>
              <span key={value ?? ""} className={value ? "bv-swap" : ""} style={{ fontWeight: 500, textAlign: "right" }}>{value ?? "…"}</span>
            </div>
            {value && quote && <div style={{ fontSize: 12, color: "var(--teal)", textAlign: "right" }}>“{quote}”</div>}
          </li>
        ))}
      </ul>
      <p className="panel-foot">Read with simple rules, here in your browser. In the real service, a coordinator confirms every detail with you.</p>
    </>
  );
}

function CaseSoFar({ intake, all, fits, budgetLabel, showScores }: { intake: Intake; all: DemoFit[]; fits: DemoFit[]; budgetLabel: (b: BudgetId | null) => string; showScores: boolean }) {
  const { money } = useCurrency();
  const meets = all.filter((f) => !f.misses.length).length;
  const fitIds = fits.map((f) => f.option.hospital.id);
  return (
    <>
      <h2>{showScores ? "How the options score now" : "Your case so far"}</h2>
      {!showScores && (
        <dl style={{ margin: "12px 0 0", display: "flex", flexDirection: "column", gap: 6, fontSize: 15 }}>
          {[
            ["Budget", budgetLabel(intake.budget)],
            ["Paying", labelOf(INSURANCE, intake.insurance)],
            ["Start", labelOf(TIMELINES, intake.timeline)],
            ["Would go to", intake.destinations.length === DESTINATIONS.length || !intake.destinations.length ? "Anywhere" : intake.destinations.map((d) => labelOf(DESTINATIONS, d).replace(/ \(.*\)$/, "")).join(", ")],
          ].map(([dt, dd]) => (
            <div key={dt} style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
              <dt style={{ color: "var(--muted)" }}>{dt}</dt>
              <dd style={{ margin: 0, fontWeight: 500, textAlign: "right" }}>{dd}</dd>
            </div>
          ))}
        </dl>
      )}
      <p style={{ margin: showScores ? "4px 0 0" : "16px 0 0", ...muted }}>{meets} of {all.length} sample hospitals meet all your limits.</p>
      <ol style={{ margin: "8px 0 0", padding: 0, listStyle: "none" }}>
        {(showScores ? all : fits).map((f, k) => {
          const top = fitIds.includes(f.option.hospital.id);
          return (
            <li key={f.option.hospital.id} className="bv-swap" style={{ padding: "8px 0", borderTop: "1px solid var(--line-d)", opacity: showScores && !top ? 0.75 : 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                <span><strong style={{ fontWeight: 500 }}>{k + 1}. {f.option.hospital.city}</strong>{top && <span className="pill pill-ok" style={{ fontSize: 11, marginLeft: 6 }}>{fitIds[0] === f.option.hospital.id ? "Best fit" : "Second fit"}</span>}</span>
                <span style={{ fontWeight: 500 }}>{f.option.match}%</span>
              </div>
              <div style={{ fontSize: 13, color: f.misses.length ? "var(--rust)" : "var(--muted)" }}>
                {money(f.option.totals.expected)} expected{f.misses.length ? ` · ${f.misses.map((m) => MISS_TEXT[m]).join(", ").toLowerCase()}` : ""}
              </div>
            </li>
          );
        })}
      </ol>
      <p className="panel-foot">{showScores ? "Move a priority and watch the order change." : "Your two best fits right now. Full quotes come after priorities."}</p>
    </>
  );
}

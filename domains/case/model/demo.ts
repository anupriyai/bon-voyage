// The public walkthrough (/demo): map a visitor's own words to the closest sample case, then rank the sample
// hospitals with constraints first and preferences second. Pure and local, so the walkthrough needs no server.
import { DEMO_CASES, type DemoCase } from "@/domains/case/data/demoCases";
import { LANG_LABEL, ORIGIN_BY_ID, SERVICE_FEES, hospitalsToRegions, type Intake, type TimelineId } from "@/domains/case/data/catalogue";
import { fmtHours } from "@/shared/lib/format";
import type { Found } from "./assistant";
import { evaluateAll, ownerOf, planImpact, taskDelta, type Impact, type OptionResult, type Owner, type Plan, type TaskId } from "./engine";

/* ---------- Story → closest sample case ---------- */

export type MatchField = "dx" | "origin" | "stage" | "langs" | "who" | "time" | "budget" | "pay";

/** Diagnosis and home country decide which hospitals and routes apply, so they count most. */
const MATCH_WEIGHT: Record<MatchField, number> = { dx: 4, origin: 3, stage: 1, langs: 1, who: 0.5, time: 0.5, budget: 0.5, pay: 0.25 };
export const MATCH_FIELDS = Object.keys(MATCH_WEIGHT) as MatchField[];

export interface DemoMatch {
  sample: DemoCase;
  score: number;
  /** Details the story gave that agree with the sample case. */
  matched: MatchField[];
  /** Details the story gave that differ from the sample case. The walkthrough uses the story's value. */
  differs: MatchField[];
}

/** Whether the story agrees with the sample on one field, or null when the story didn't say. */
function agrees(field: MatchField, found: Found, intake: Intake): boolean | null {
  switch (field) {
    case "dx": return found.dx ? found.dx.v === intake.diagnosis : null;
    case "origin": return found.origin ? found.origin.v === intake.origin : null;
    case "stage": return found.stage ? found.stage.v === intake.stage : null;
    case "langs": return found.langs ? found.langs.v.some((l) => intake.languages.includes(l)) : null;
    case "who": return found.rel || found.self ? (found.rel ? "family" : "self") === intake.forWhom : null;
    case "time": return found.time ? found.time.v === intake.timeline : null;
    case "budget": return found.budget ? found.budget.v === intake.budget : null;
    case "pay": return found.pay ? found.pay.v === intake.insurance : null;
  }
}

export function matchDemoCase(found: Found, cases: DemoCase[] = DEMO_CASES): DemoMatch {
  let best: DemoMatch | null = null;
  for (const sample of cases) {
    const matched: MatchField[] = [];
    const differs: MatchField[] = [];
    for (const field of MATCH_FIELDS) {
      const a = agrees(field, found, sample.intake);
      if (a === true) matched.push(field);
      else if (a === false) differs.push(field);
    }
    const score = matched.reduce((s, f) => s + MATCH_WEIGHT[f], 0);
    // Strictly greater keeps the earlier case on a tie, so an empty story opens the first sample.
    if (!best || score > best.score) best = { sample, score, matched, differs };
  }
  return best!;
}

/** The sample person, with every planning detail the story gave in place of the sample's. */
export function demoIntake(sample: DemoCase, found: Found): Intake {
  const i = sample.intake;
  return {
    ...i,
    diagnosis: found.dx?.v ?? i.diagnosis,
    stage: found.stage?.v ?? i.stage,
    origin: found.origin?.v ?? i.origin,
    originCity: found.origin ? found.origin.city : i.originCity,
    languages: found.langs ? [...found.langs.v] : [...i.languages],
    timeline: found.time?.v ?? i.timeline,
    budget: found.budget?.v ?? i.budget,
    insurance: found.pay?.v ?? i.insurance,
    destinations: found.dest ? hospitalsToRegions(found.dest.v) : [...i.destinations],
    priorities: [...i.priorities],
  };
}

/* ---------- Constraints first, then preferences ---------- */

/** Latest first appointment each timeline accepts, in days. */
export const TIMELINE_DAYS: Record<TimelineId, number> = { asap: 14, month: 30, quarter: 90, flexible: Infinity };

export type Miss = "destination" | "budget" | "timing";
/** Going somewhere the family ruled out weighs more than a budget or timing gap. */
const MISS_WEIGHT: Record<Miss, number> = { destination: 2, budget: 1, timing: 1 };

export interface DemoFit {
  option: OptionResult;
  /** The constraints this option misses. Empty means it meets them all. */
  misses: Miss[];
  penalty: number;
}

/**
 * Every sample hospital, ranked: options that meet the family's constraints (where they'd travel, budget,
 * timing) come first, and the priority ranking orders them within that. The first two are the best fits.
 */
export function demoFits(intake: Intake): { fits: DemoFit[]; others: DemoFit[] } {
  const origin = ORIGIN_BY_ID[intake.origin ?? "other"];
  const dests = new Set(intake.destinations);
  const days = intake.timeline ? TIMELINE_DAYS[intake.timeline] : Infinity;
  const ranked = evaluateAll(intake)
    .map((option): DemoFit => {
      const misses: Miss[] = [];
      const near = dests.has("home") && origin.nearHome.includes(option.hospital.id);
      // No destination chosen means anywhere.
      if (dests.size > 0 && !dests.has(option.hospital.region) && !near) misses.push("destination");
      if (option.budget.status === "above") misses.push("budget");
      if (option.apptDays > days) misses.push("timing");
      return { option, misses, penalty: misses.reduce((s, m) => s + MISS_WEIGHT[m], 0) };
    })
    .sort((a, b) => a.penalty - b.penalty || b.option.match - a.option.match);
  return { fits: ranked.slice(0, 2), others: ranked.slice(2) };
}

/* ---------- One fit against the other ---------- */

export interface Difference {
  /** True when this is a point in favour of the option being described. */
  better: boolean;
  text: string;
}

/** How option `a` differs from `b`, in plain words, strengths first. Small differences are left out. */
export function compareFits(a: OptionResult, b: OptionResult, money: (usd: number) => string): Difference[] {
  const out: Difference[] = [];
  const extra = (x: OptionResult, y: OptionResult) => x.lang.direct.filter((l) => !y.lang.direct.includes(l)).map((l) => LANG_LABEL[l]).join(" and ");
  if (!a.lang.direct.length !== !b.lang.direct.length) {
    out.push(a.lang.direct.length ? { better: true, text: "Your language spoken directly" } : { better: false, text: "Care through interpreters" });
  } else if (extra(a, b)) out.push({ better: true, text: `Also speaks ${extra(a, b)}` });
  else if (extra(b, a)) out.push({ better: false, text: `Doesn’t speak ${extra(b, a)}` });

  const cost = a.totals.expected - b.totals.expected;
  if (Math.abs(cost) >= 500) out.push({ better: cost < 0, text: `${money(Math.abs(cost))} ${cost < 0 ? "less" : "more"} expected` });

  const wait = a.apptDays - b.apptDays;
  if (wait !== 0) out.push({ better: wait < 0, text: `First appointment ${Math.abs(wait)} day${Math.abs(wait) === 1 ? "" : "s"} ${wait < 0 ? "sooner" : "later"}` });

  if (a.route.mode !== b.route.mode) out.push({ better: a.route.mode === "drive", text: a.route.mode === "drive" ? "A drive, not a flight" : "A flight, not a drive" });
  else if (Math.abs(a.route.hours - b.route.hours) >= 1) {
    const h = a.route.hours - b.route.hours;
    out.push({ better: h < 0, text: `${fmtHours(Math.abs(h))} ${h < 0 ? "shorter" : "longer"} journey` });
  }

  if (a.visa.needed !== b.visa.needed) out.push({ better: !a.visa.needed, text: a.visa.needed ? `Needs a ${a.visa.kind.toLowerCase()}` : "No visa needed (sample rule)" });

  const [ca, cb] = [a.specialist.cases, b.specialist.cases];
  if (ca >= cb * 1.5) out.push({ better: true, text: `More similar cases (${ca} vs ${cb})` });
  else if (cb >= ca * 1.5) out.push({ better: false, text: `Fewer similar cases (${ca} vs ${cb})` });

  return [...out.filter((d) => d.better), ...out.filter((d) => !d.better)];
}

/* ---------- The bill: medical estimate plus Bon Voyage's fees ---------- */

export type NavTier = "core" | "extended";
/** Support on the ground. While Bon Voyage handles either of these, the trip needs extended navigation. */
export const ON_THE_GROUND: TaskId[] = ["transfers", "support"];

export function navigationTier(plan: Plan, owners: Record<string, Owner>): NavTier {
  return plan.tasks.some((t) => !t.na && ON_THE_GROUND.includes(t.id) && ownerOf(t, owners) === "bv") ? "extended" : "core";
}

export interface DemoBill {
  /** Medical, travel and stay, paid directly to the hospital and suppliers. */
  impact: Impact;
  tier: NavTier;
  navigation: number;
  opinion: number;
  fees: number;
  total: { low: number; exp: number; high: number };
  /** The same trip with Bon Voyage handling everything, extended navigation and the same opinion choice. */
  allBv: number;
}

export function demoBill(o: OptionResult, plan: Plan, owners: Record<string, Owner>, withOpinion: boolean): DemoBill {
  const impact = planImpact(o, plan, owners);
  const tier = navigationTier(plan, owners);
  const navigation = SERVICE_FEES[tier];
  const opinion = withOpinion ? SERVICE_FEES.opinion : 0;
  const fees = navigation + opinion;
  return {
    impact,
    tier,
    navigation,
    opinion,
    fees,
    total: { low: impact.low + fees, exp: impact.exp + fees, high: impact.high + fees },
    allBv: impact.baseExp + SERVICE_FEES.extended + opinion,
  };
}

/** A change the family could make to the plan, and what it does to the expected total (negative saves). */
export interface PlanMove {
  kind: "task" | "core";
  /** Tasks the move hands to the family. */
  taskIds: TaskId[];
  title: string;
  exp: number;
  /** Best case for the family (the lowest the change could cost). */
  best: number;
  hours: number;
}

/**
 * Ways to bring the total down from here, biggest likely saving first: tasks that cost less in the family's hands,
 * tasks that could (with a lower best case, such as staying with relatives), and dropping to core navigation.
 */
export function waysToSave(plan: Plan, owners: Record<string, Owner>): PlanMove[] {
  const ours = plan.tasks.filter((t) => !t.na && ownerOf(t, owners) === "bv");
  const moves: PlanMove[] = ours
    .map((t) => ({ t, d: taskDelta(t) }))
    .filter(({ d }) => d.exp < -20 || d.low < -50)
    .map(({ t, d }) => ({ kind: "task", taskIds: [t.id], title: t.title, exp: d.exp, best: d.low, hours: t.hours }));
  const ground = ours.filter((t) => ON_THE_GROUND.includes(t.id));
  if (ground.length) {
    const fee = SERVICE_FEES.core - SERVICE_FEES.extended;
    const sum = (k: "exp" | "low") => ground.reduce((s, t) => s + taskDelta(t)[k], 0);
    moves.push({ kind: "core", taskIds: ground.map((t) => t.id), title: "Core navigation: handle support on the ground yourselves", exp: fee + sum("exp"), best: fee + sum("low"), hours: ground.reduce((s, t) => s + t.hours, 0) });
  }
  return moves.sort((a, b) => a.exp - b.exp || a.best - b.best);
}

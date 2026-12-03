import { describe, expect, it } from "vitest";
import { DEMO_CASES, DEMO_CASE_BY_ID } from "../data/demoCases";
import { extractStory } from "./assistant";
import { SERVICE_FEES } from "../data/catalogue";
import { compareFits, demoBill, demoFits, demoIntake, matchDemoCase, navigationTier, waysToSave } from "./demo";
import { buildPlan, type Owner } from "./engine";

describe("walkthrough story mapping", () => {
  it("maps every sample story back to its own sample case", () => {
    for (const sample of DEMO_CASES) {
      const match = matchDemoCase(extractStory(sample.story));
      expect(match.sample.id).toBe(sample.id);
      expect(match.differs).toEqual([]);
      expect(match.matched).toEqual(expect.arrayContaining(["dx", "origin"]));
    }
  });

  it("picks up the constraints each sample story states", () => {
    for (const sample of DEMO_CASES) {
      const intake = demoIntake(sample, extractStory(sample.story));
      expect(intake).toEqual(sample.intake);
    }
  });

  it("maps a new story to the closest case, weighting diagnosis and home country most", () => {
    const match = matchDemoCase(extractStory("My aunt has breast cancer. She lives in Jeddah and speaks Arabic."));
    expect(match.sample.id).toBe("noura");
    expect(match.matched).toEqual(expect.arrayContaining(["dx", "origin", "langs"]));
  });

  it("keeps the sample person but uses the story's own constraints", () => {
    const found = extractStory("My father has stage 2 colon cancer. We live in Alexandria, Egypt. We can pay $90,000 and it is urgent.");
    const match = matchDemoCase(found);
    expect(match.sample.id).toBe("yousef");
    expect(match.differs).toEqual(expect.arrayContaining(["origin", "stage", "budget", "time"]));
    const intake = demoIntake(match.sample, found);
    expect(intake).toMatchObject({ patientName: "Yousef Al-Masri", origin: "egypt", originCity: "Alexandria", stage: "2", budget: "50-100", timeline: "asap" });
  });

  it("falls back to the first sample when nothing in the story is recognised", () => {
    const match = matchDemoCase(extractStory("Hello, I would like some help please."));
    expect(match.sample.id).toBe(DEMO_CASES[0].id);
    expect(match.matched).toEqual([]);
    expect(match.differs).toEqual([]);
  });
});

describe("walkthrough two best fits", () => {
  it("returns two fits and the rest of the sample hospitals", () => {
    const { fits, others } = demoFits(DEMO_CASES[0].intake);
    expect(fits).toHaveLength(2);
    expect(fits.length + others.length).toBe(5);
  });

  it("ranks options that meet the constraints ahead of better-scoring ones that do not", () => {
    for (const sample of DEMO_CASES) {
      const ranked = [...demoFits(sample.intake).fits, ...demoFits(sample.intake).others];
      for (let k = 1; k < ranked.length; k++) {
        const [a, b] = [ranked[k - 1], ranked[k]];
        expect(a.penalty < b.penalty || (a.penalty === b.penalty && a.option.match >= b.option.match)).toBe(true);
      }
    }
  });

  it("flags a first appointment later than an urgent timeline allows", () => {
    const { fits, others } = demoFits({ ...DEMO_CASE_BY_ID.yousef.intake, timeline: "asap" });
    for (const fit of [...fits, ...others]) expect(fit.misses.includes("timing")).toBe(fit.option.apptDays > 14);
  });

  it("lets the priority ranking change which fit comes first", () => {
    const intake = DEMO_CASE_BY_ID.noura.intake;
    const top = (priorities: typeof intake.priorities) => demoFits({ ...intake, priorities }).fits[0].option;
    const languageFirst = top(["language", "family", "experience", "speed", "cost"]);
    const costFirst = top(["cost", "speed", "family", "language", "experience"]);
    expect(languageFirst.hospital.id).not.toBe(costFirst.hospital.id);
    expect(costFirst.totals.expected).toBeLessThan(languageFirst.totals.expected);
  });

  it("compares the two fits with each other, each difference seen from both sides", () => {
    const money = (n: number) => `$${n}`;
    for (const sample of DEMO_CASES) {
      const [a, b] = demoFits(sample.intake).fits.map((f) => f.option);
      const ab = compareFits(a, b, money);
      const ba = compareFits(b, a, money);
      expect(ab.length).toBeGreaterThan(0);
      expect(ab.length).toBe(ba.length);
      expect(ab.filter((d) => d.better).length).toBe(ba.filter((d) => !d.better).length);
    }
  });

  it("names the trade-offs a family would weigh between Dubai and Istanbul", () => {
    const { fits } = demoFits(DEMO_CASE_BY_ID.noura.intake);
    const dubai = fits.find((f) => f.option.hospital.id === "dubai")!.option;
    const istanbul = fits.find((f) => f.option.hospital.id === "istanbul")!.option;
    const diff = compareFits(dubai, istanbul, (n) => `$${n}`);
    expect(diff).toEqual(expect.arrayContaining([
      { better: true, text: "Also speaks Arabic" },
      { better: true, text: "First appointment 3 days sooner" },
      { better: false, text: `$${dubai.totals.expected - istanbul.totals.expected} more expected` },
    ]));
    expect(diff.findIndex((d) => !d.better)).toBeGreaterThan(diff.findLastIndex((d) => d.better));
  });

  it("gives the sample cases different pairs, so each case is worth trying", () => {
    const pairs = new Set(DEMO_CASES.map((c) => demoFits(c.intake).fits.map((f) => f.option.hospital.id).sort().join("+")));
    expect(pairs.size).toBeGreaterThanOrEqual(3);
  });
});

describe("walkthrough bill", () => {
  const noura = DEMO_CASE_BY_ID.noura.intake;
  const ranked = demoFits(noura);
  const dubai = [...ranked.fits, ...ranked.others].find((f) => f.option.hospital.city === "Dubai")!.option;
  const plan = buildPlan(noura, dubai, "2026-12-03T09:00:00Z");
  const self = (...ids: string[]) => Object.fromEntries(ids.map((id) => [id, "self" as Owner]));

  it("needs extended navigation while Bon Voyage gives support on the ground, core once the family takes it", () => {
    expect(navigationTier(plan, {})).toBe("extended");
    expect(navigationTier(plan, self("support"))).toBe("extended");
    expect(navigationTier(plan, self("support", "transfers"))).toBe("core");
  });

  it("adds the business-model fees to the medical estimate, and the total follows every choice", () => {
    const all = demoBill(dubai, plan, {}, false);
    expect(all.fees).toBe(SERVICE_FEES.extended);
    expect(all.total.exp).toBe(all.impact.exp + SERVICE_FEES.extended);
    expect(all.allBv).toBe(all.total.exp);
    expect(demoBill(dubai, plan, {}, true).total.exp).toBe(all.total.exp + SERVICE_FEES.opinion);
    const ground = demoBill(dubai, plan, self("support", "transfers"), false);
    expect(ground.tier).toBe("core");
    expect(ground.total.exp).toBe(ground.impact.exp + SERVICE_FEES.core);
    expect(ground.total.exp).not.toBe(all.total.exp);
  });

  it("lists ways to save, biggest first, and drops the ones already taken", () => {
    const moves = waysToSave(plan, {});
    expect(moves.length).toBeGreaterThan(1);
    expect(moves.map((m) => m.exp)).toEqual([...moves.map((m) => m.exp)].sort((a, b) => a - b));
    const core = moves.find((m) => m.kind === "core")!;
    expect([...core.taskIds].sort()).toEqual(["support", "transfers"]);
    expect(moves.some((m) => m.taskIds.includes("stay") && m.best < 0)).toBe(true);
    // Taking the core move changes the total by exactly what it said.
    const after = demoBill(dubai, plan, self(...core.taskIds), false);
    expect(after.total.exp - demoBill(dubai, plan, {}, false).total.exp).toBe(core.exp);
    expect(waysToSave(plan, self(...core.taskIds)).some((m) => m.kind === "core")).toBe(false);
  });
});

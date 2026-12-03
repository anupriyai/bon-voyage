// Fictional sample cases for the public walkthrough (/demo). Every person, story and preference here is invented.
// The walkthrough maps whatever a visitor types to the closest of these, so hospitals and prices stay sample data.
import { emptyIntake, type Intake } from "./catalogue";

export type DemoCaseId = "yousef" | "noura" | "david" | "rami";

export interface DemoCase {
  id: DemoCaseId;
  /** Short label for chips and cards, e.g. "Yousef, 68". */
  label: string;
  /** One line describing the situation. */
  summary: string;
  /** Who is writing, e.g. "Written by his son, Omar". */
  teller: string;
  /** The story a family might type. It is written so the scripted extractor picks up its details. */
  story: string;
  intake: Intake;
}

const base = emptyIntake();

export const DEMO_CASES: DemoCase[] = [
  {
    id: "yousef",
    label: "Yousef, 68",
    summary: "Stage 3 colon cancer · Irbid, Jordan",
    teller: "Written by his son, Omar",
    story:
      "My father Yousef Al-Masri is 68 and was diagnosed with stage 3 colon cancer last month. We live in Irbid, Jordan, and he only speaks Arabic. We would like him to start treatment within a month if possible. We can pay around $40,000 ourselves. I’m his son, Omar.",
    intake: {
      ...base,
      forWhom: "family",
      patientName: "Yousef Al-Masri",
      age: "68",
      relationship: "Son",
      patientRelation: "father",
      managerName: "Omar",
      contactVia: "email",
      diagnosis: "colon",
      stage: "3",
      origin: "jordan",
      originCity: "Irbid",
      languages: ["arabic"],
      priorities: ["experience", "language", "cost", "family", "speed"],
      budget: "25-50",
      insurance: "self",
      destinations: ["home", "gulf", "levant", "turkey", "europe"],
      timeline: "month",
    },
  },
  {
    id: "noura",
    label: "Noura, 54",
    summary: "Stage 2 breast cancer · Riyadh, Saudi Arabia",
    teller: "Written by her daughter, Reem",
    story:
      "My mother Noura is 54 and has stage 2 breast cancer. We live in Riyadh, Saudi Arabia, and she speaks Arabic and some English. We are considering Dubai or Istanbul. Insurance may cover part of it, and our budget is about $70,000. We would like her to start in 2-3 months. I’m her daughter, Reem.",
    intake: {
      ...base,
      forWhom: "family",
      patientName: "Noura",
      age: "54",
      relationship: "Daughter",
      patientRelation: "mother",
      managerName: "Reem",
      contactVia: "whatsapp",
      diagnosis: "breast",
      stage: "2",
      origin: "saudi",
      originCity: "Riyadh",
      languages: ["arabic", "english"],
      priorities: ["language", "family", "experience", "speed", "cost"],
      budget: "50-100",
      insurance: "partial",
      destinations: ["turkey", "gulf"],
      timeline: "quarter",
    },
  },
  {
    id: "david",
    label: "David, 61",
    summary: "Prostate cancer, second opinion · London, UK",
    teller: "Written by David himself",
    story:
      "I was diagnosed with prostate cancer and I would like a second opinion and treatment abroad. I’m 61 years old, I live in London, UK, and I only speak English. I’m flexible on timing. I can pay about $35,000 myself.",
    intake: {
      ...base,
      forWhom: "self",
      patientName: "David",
      age: "61",
      contactVia: "email",
      diagnosis: "prostate",
      stage: "unsure",
      origin: "uk",
      originCity: "London",
      languages: ["english"],
      priorities: ["experience", "cost", "speed", "language", "family"],
      budget: "25-50",
      insurance: "self",
      destinations: ["turkey", "europe"],
      timeline: "flexible",
    },
  },
  {
    id: "rami",
    label: "Rami, 61",
    summary: "Lung cancer, urgent · Beirut, Lebanon",
    teller: "Written by his wife, Layla",
    story:
      "My husband Rami is 61 and has lung cancer. We live in Beirut, Lebanon, and we speak Arabic and French. His doctor says it is urgent, so we need to start as soon as possible. We can spend about $20,000. I’m his wife, Layla.",
    intake: {
      ...base,
      forWhom: "family",
      patientName: "Rami",
      age: "61",
      relationship: "Spouse",
      patientRelation: "husband",
      managerName: "Layla",
      contactVia: "phone",
      diagnosis: "lung",
      stage: "unsure",
      origin: "lebanon",
      originCity: "Beirut",
      languages: ["arabic", "french"],
      priorities: ["speed", "cost", "language", "family", "experience"],
      budget: "u25",
      insurance: "self",
      destinations: ["home", "gulf", "levant", "turkey", "europe"],
      timeline: "asap",
    },
  },
];

export const DEMO_CASE_BY_ID = Object.fromEntries(DEMO_CASES.map((c) => [c.id, c])) as Record<DemoCaseId, DemoCase>;

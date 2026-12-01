export const COUNTRIES = {
  AE: "United Arab Emirates", SA: "Saudi Arabia", JO: "Jordan", QA: "Qatar",
  LB: "Lebanon", EG: "Egypt", BH: "Bahrain", KW: "Kuwait", OM: "Oman",
  IQ: "Iraq", PS: "Palestine", IL: "Israel", TR: "Turkey", IR: "Iran",
  SY: "Syria", YE: "Yemen",
} as const;
export type Country = keyof typeof COUNTRIES;

export const SPECIALTIES = {
  "medical-oncology": "Medical oncology", "radiation-oncology": "Radiation oncology",
  "surgical-oncology": "Surgical oncology", hematology: "Hematology",
  "pediatric-oncology": "Pediatric oncology", "palliative-care": "Palliative care",
} as const;
export type Specialty = keyof typeof SPECIALTIES;

export const CONDITIONS = {
  breast: "Breast cancer", colorectal: "Colorectal cancer", prostate: "Prostate cancer",
  lung: "Lung cancer", leukemia: "Leukemia", lymphoma: "Lymphoma", myeloma: "Myeloma",
} as const;
export type Condition = keyof typeof CONDITIONS;

export interface Provenance {
  url: string;
  title: string;
  publisher: string;
  reviewedAt: string;
  kind: "official-hospital" | "regulator" | "partner";
  reuse: "factual-summary-with-link" | "open-license" | "partner-permission";
}

export interface DirectoryHospital {
  id: string;
  name: string;
  country: Country;
  city: string;
  website: string;
  specialties: Specialty[];
  conditions: Condition[];
  sources: Provenance[];
  published: boolean;
}

export interface DirectoryProvider {
  id: string;
  name: string;
  title: string;
  hospitalId: string;
  country: Country;
  specialties: Specialty[];
  conditions: Condition[];
  languages: string[];
  sources: Provenance[];
  published: boolean;
}

export interface DirectoryPage<T> {
  items: T[];
  nextPageToken: string | null;
}

export interface HospitalSelection {
  id: string;
  name: string;
  city: string;
  country: Country;
  sourceUrl: string;
}

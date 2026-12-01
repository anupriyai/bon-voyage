import type { CatalogImport } from "../catalog/schema.ts";
import type { Provenance } from "../../lib/directory-types.ts";

// Small factual summaries reviewed against the linked primary sources on this date.
// Source review does not assert independent licensing verification or permission for bulk scraping.
const reviewedAt = "2026-11-17";
function source(url: string, title: string, publisher: string): Provenance {
  return { url, title, publisher, reviewedAt, kind: "official-hospital", reuse: "factual-summary-with-link" };
}

export const starterDirectory: CatalogImport = {
  hospitals: [
    {
      id: "king-hussein-cancer-center-amman", name: "King Hussein Cancer Center", country: "JO", city: "Amman",
      website: "https://www.khcc.jo/en",
      specialties: ["medical-oncology", "radiation-oncology", "surgical-oncology", "hematology", "pediatric-oncology"],
      conditions: [], published: true,
      sources: [source("https://www.khcc.jo/en/clinics-and-departments", "Clinics and departments", "King Hussein Cancer Center")],
    },
    {
      id: "cleveland-clinic-abu-dhabi", name: "Cleveland Clinic Abu Dhabi", country: "AE", city: "Abu Dhabi",
      website: "https://www.clevelandclinicabudhabi.ae/en/institutes/cancer-institute",
      specialties: ["medical-oncology", "radiation-oncology", "surgical-oncology"],
      conditions: ["breast", "colorectal", "prostate", "lung"], published: true,
      sources: [source("https://www.clevelandclinicabudhabi.ae/en/departments/medical-oncology", "Medical Oncology Department", "Cleveland Clinic Abu Dhabi")],
    },
    {
      id: "hamad-ncccr-doha", name: "National Center for Cancer Care and Research", country: "QA", city: "Doha",
      website: "https://www.hamad.qa/EN/Hospitals-and-services/NCCCR/Pages/Home1.aspx",
      specialties: ["medical-oncology", "radiation-oncology", "hematology", "palliative-care"],
      conditions: [], published: true,
      sources: [source("https://www.hamad.qa/EN/Hospitals-and-services/NCCCR/About/Pages/default.aspx", "About NCCCR", "Hamad Medical Corporation")],
    },
    {
      id: "king-faisal-specialist-riyadh", name: "King Faisal Specialist Hospital and Research Centre", country: "SA", city: "Riyadh",
      website: "https://www.kfshrc.edu.sa/en",
      specialties: ["medical-oncology"], conditions: [], published: true,
      sources: [source("https://www.kfshrc.edu.sa/en/education/postgraduate-medical-education/postgraduate-fellowships/medical-oncology", "Medical Oncology, Riyadh", "King Faisal Specialist Hospital and Research Centre")],
    },
  ],
  providers: [
    {
      id: "manuelita-mazza-ccad", name: "Manuelita Mazza", title: "Medical oncologist",
      hospitalId: "cleveland-clinic-abu-dhabi", country: "AE", specialties: ["medical-oncology"],
      conditions: ["breast"], languages: ["English", "Italian"], published: true,
      sources: [source("https://www.clevelandclinicabudhabi.ae/en/find-a-doctor/manuelita-mazza", "Manuelita Mazza, MD", "Cleveland Clinic Abu Dhabi")],
    },
    {
      id: "yaser-alkhatib-ccad", name: "Yaser Alkhatib", title: "Medical oncologist",
      hospitalId: "cleveland-clinic-abu-dhabi", country: "AE", specialties: ["medical-oncology", "hematology"],
      conditions: ["leukemia", "lymphoma", "myeloma"], languages: ["English", "Arabic"], published: true,
      sources: [source("https://www.clevelandclinicabudhabi.ae/en/find-a-doctor/yaser-alkhatib", "Yaser Alkhatib, MD", "Cleveland Clinic Abu Dhabi")],
    },
    {
      id: "lina-marei-khcc", name: "Lina Marei", title: "Consultant medical oncologist; adult leukemia service",
      hospitalId: "king-hussein-cancer-center-amman", country: "JO", specialties: ["medical-oncology"],
      conditions: ["leukemia"], languages: [], published: true,
      sources: [source("https://www.khcc.jo/en/our-doctors/lina-marei", "Lina Marei", "King Hussein Cancer Center")],
    },
    {
      id: "salwa-saadeh-khcc", name: "Salwa Saadeh", title: "Consultant medical oncology, myeloma, leukemia and bone marrow transplantation",
      hospitalId: "king-hussein-cancer-center-amman", country: "JO", specialties: ["medical-oncology", "hematology"],
      conditions: ["myeloma", "leukemia"], languages: [], published: true,
      sources: [source("https://www.khcc.jo/en/our-doctors/salwa-saadeh", "Salwa Saadeh", "King Hussein Cancer Center")],
    },
  ],
};

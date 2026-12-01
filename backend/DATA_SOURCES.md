# Middle East oncology data sources

Reviewed 17 November 2026. There is no single comprehensive free physician-and-hospital API established by this research. Use a curated directory combining these source types. A public website is not automatically an open-data license or permission for bulk extraction.

| Source | Useful data | Access and integration |
| --- | --- | --- |
| [Dubai Medical Registry / DHA Sheryan](https://dha.gov.ae/sheryan/wps/portal/!ut/p/z0/0wcA1NLTeQ!!/) | Licensed Dubai facilities and professionals, with specialty filters | Official public registry. Useful for checking a listed professional or facility. A supported bulk API was not verified; obtain a data-sharing arrangement before automating a large directory. |
| [Abu Dhabi DoH public facility map](https://stem.doh.gov.ae/publicmap/) | Health facilities and location/service planning information | Official public map. Bulk API and reuse terms need confirmation. Do not treat map presence as proof of a named doctor's credentials. |
| [Saudi Ministry of Health open-data library](https://www.moh.gov.sa/en/ministry/opendata/pages/open-data-library.aspx) | Hospital and health-region statistics; links to Saudi open datasets | Many datasets are aggregate statistics, not current oncology doctor rosters. Check each dataset's schema, update date and license. |
| [ClinicalTrials.gov Data API](https://clinicaltrials.gov/data-api/api) | Oncology studies, named research facilities, countries, cities, recruitment state, record dates | Documented public JSON API; this repo includes a working adapter. Trial site data is sponsor-reported. It does not establish routine treatment availability, licensing, trial eligibility or current doctor affiliation. |
| [King Hussein Cancer Center doctor directory](https://www.khcc.jo/en/our-doctors) | Named Jordanian oncology specialists and official individual profiles | Primary source for factual profile summaries and links. No supported public bulk API was verified. |
| [Cleveland Clinic Abu Dhabi Cancer Institute](https://www.clevelandclinicabudhabi.ae/en/institutes/cancer-institute) | Oncology departments, cancer-specific programs and doctor profiles | Primary source for the UAE starter records. No supported public bulk API was verified. |
| [Hamad Medical Corporation NCCCR](https://www.hamad.qa/EN/Hospitals-and-services/NCCCR/About/Pages/default.aspx) | Qatar cancer hospital and published services | Primary source for NCCCR. Surgical oncology is delivered by partner Hamad General Hospital; it is not assigned to NCCCR in this dataset. |
| [King Faisal Specialist Hospital medical oncology](https://www.kfshrc.edu.sa/en/education/postgraduate-medical-education/postgraduate-fellowships/medical-oncology) | Evidence of a medical oncology department/program in Riyadh | Conservative starter record: medical oncology only. No unverified disease-specific claims or named doctors are inferred from this program page. |

## What is included

`data/starter-directory.ts` contains four real hospitals and four named specialists. Each record includes primary-source URLs, a review date, publisher and a reuse classification. These are short factual summaries, not copied biographies, images, scraped contact details or invented clinical outcomes. A source review is not independent license verification. `reuse: factual-summary-with-link` describes how this app uses the record; it does not assert that the publisher granted an open license.

The starter records are intentionally incomplete: specialist profiles currently cover Jordan and the UAE. An empty `conditions` or `languages` array means the seed does not contain that published detail; it does not mean that a hospital cannot treat the condition or a person cannot speak the language. No nationality, language, case volume or years of practice is inferred from a person's name, city or training date.

## Imports and maintenance

1. Use official hospital/department pages or a licensed partner export for directory records. Confirm names, hospital affiliation and explicit specialties.
2. Add the URL, publisher and actual review date. Keep unknown fields empty; the schema does not accept treatment prices, availability, success rates or generic match scores.
3. Validate the JSON using `npm run db:seed -- --file=path/to/directory.json` and import it with `--write` only when the target project and credentials are configured.
4. Re-review affiliations regularly. Unpublish stale profiles until confirmed. Imports are upserts; missing records are not deleted or silently marked inactive.
5. Keep licensing checks separate from hospital-published claims. Negotiate partner feeds for availability, consultation pricing, treatment quotes and booking.

ClinicalTrials.gov results are stored separately in `oncologyTrialSites` and never auto-promoted to published hospitals or providers. A bounded import is a snapshot, not a full country census. Repeated imports update records they see, but do not remove previously imported study locations or prove that a site is still recruiting. Use the original study link and update date for follow-up.

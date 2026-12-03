# Demo walkthrough (`/demo`)

Status: 2026-12-03. The try-it-yourself version of the pitch:

> Families tell us their case, budget and timing. Instead of a long list of hospitals, we give them the two best fits, with quotes side by side. They make one clear decision, and we handle the rest: travel, support on the ground, and the handoff back to their doctor.

It follows the page order of the guided journey on `main` (592cf5a: intake → options → plan → dashboard), with a sample case standing in for the database. It needs **no database, no sign-in and no server calls**. Everything runs in the browser from the pure case model, so `npm run dev` serves it with no `.env.local`, and `npm run build` succeeds without `DATABASE_URL`.

## The six steps

| # | Step | The visitor | What they see |
|---|---|---|---|
| 1 | **Your situation** | Picks a sample family (its story types itself in) or writes their own | A side panel lists each detail picked up, with the words it came from. The story is mapped to the closest sample case; there is no separate comparison page |
| 2 | **Budget and timing** | Adjusts the limits: medical budget, how you'll pay, when to start, where you'd go, home city, languages | Each limit labelled *From your story*, *From the sample case* or *Changed by you*; the two best fits update in the side panel. For a story the visitor wrote, one line names the sample case it was mapped to, with buttons to use another |
| 3 | **Priorities** | Reorders cost, language, experience, family and speed | All five hospitals re-scoring live in the side panel |
| 4 | **Options** | Compares the two best fits, switches costs between low/expected/high, chooses one | Itemised quotes side by side, limits met or missed, why each is there, a plus/minus comparison, what could change |
|   | *Not what you're looking for?* | Opens the full comparison and chooses **any** of the five, including ones that miss a limit | An at-a-glance table of every option (match, limits, specialist, first appointment, travel, language, total) with a Choose button each |
| 5 | **Plan and costs** | Decides who handles each task, picks a consultation time, adds a specialist opinion, approves | Per task: what it costs inside the estimate, what handling it yourselves likely saves or adds (with range) and the hours it takes. A total panel that updates on every choice, a fee breakdown, ways to bring the total down, and what's worth leaving to Bon Voyage |
| 6 | **Journey** | Approves or declines a change request; marks their own tasks done | A separate page: costs committed vs expected, a dated timeline from the orientation call to the handoff home, the sample coordinator, and the task list |

The step rail lets a visitor go back to any step they have reached. Changing the case, a limit or a priority clears the choice and the plan, so the plan always matches the current choices.

## Fees (from the business model)

| Item | Price | Notes |
|---|---|---|
| Orientation call | $0 | Before anything is decided |
| Specialist opinion | $200 | Optional; $110 goes straight to the specialist |
| Core trip navigation | $600 | Planning before travel and the handoff home |
| Extended trip navigation | $1,000 | Core plus support on the ground during the stay (confirmed) |

Treatment, flights and hotels are billed directly. In the plan, navigation is **extended while Bon Voyage handles either "during your stay" task** (local transport or companion support), and drops to **core** once the family takes both. That is usually the biggest dependable saving ($430–640 across the sample cases). These values live in `SERVICE_FEES` in `domains/case/data/catalogue.ts`; the signed-in pages use the same numbers.

## Rules behind it

**Story → sample case** (`matchDemoCase`, `domains/case/model/demo.ts`). The scripted extractor (`extractStory`) reads the text. Each sample case scores the details the story agrees with: diagnosis 4, home country 3, stage 1, a shared language 1, who it's for 0.5, timing 0.5, budget 0.5, payment 0.25. Highest score wins; a story with nothing recognisable opens the first sample.

**Sample + story → working case** (`demoIntake`). The sample person stays; every planning detail the story gave replaces the sample's.

**Ranking** (`demoFits`). All five sample hospitals are scored by the existing engine (`evaluateAll`). Limits first: a penalty for each missed limit (outside where you'd go 2, over budget 1, first appointment later than the timeline allows 1; "as soon as possible" is 14 days, "within 1 month" 30, "1–3 months" 90). Then by match to priorities (rank 1 weighs 5/15 down to 1/15). The first two are the best fits; when a limit rather than the score decides the order, the card says so.

**Comparison** (`compareFits`). Language, expected cost (under $500 left out), wait for the first appointment, journey, visa and similar-case experience. Strengths first.

**The bill** (`demoBill`, `navigationTier`, `waysToSave`). Medical estimate from `planImpact`, plus navigation (core or extended) and the optional opinion. `waysToSave` lists tasks that likely cost less in the family's hands, tasks that *could* (accommodation with relatives), and the switch to core navigation, biggest likely saving first.

## Sample cases

All four families are fictional (`domains/case/data/demoCases.ts`).

| Case | Situation | Two best fits | What it shows |
|---|---|---|---|
| Yousef, 68 | Stage 3 colon cancer, Irbid; Arabic; within a month; $25–50k | Amman · Cairo | A drive vs a short flight |
| Noura, 54 | Stage 2 breast cancer, Riyadh; considering Dubai or Istanbul; $50–100k | Dubai · Istanbul | **Priorities change the answer** (cost first puts Istanbul on top), and **the full list**: Cairo and Amman score higher and cost less but are outside where she'd go |
| David, 61 | Prostate cancer second opinion, London; flexible; $25–50k | Istanbul · Berlin | **Limits beat the score**: Berlin scores higher but is about $9,000 over budget |
| Rami, 61 | Lung cancer, urgent, Beirut; under $25k | Cairo · Amman | Speed vs budget |

Yousef is also the "Try a sample case" family in the signed-in journey (`/login`).

## Presenting it (about three minutes)

1. Home → **Try the walkthrough**, or pick a family under "Walk through a sample case".
2. Choose **Noura**; point at the side panel filling in. **Find the closest sample case** opens budget and timing: note the "From your story" labels.
3. **Set your priorities**: move *Total cost* to the top; the side panel's order changes.
4. **See your options**: the two quotes side by side; switch to *High* costs. Then **Compare all 5 options**: Cairo and Amman are cheaper and score higher but miss "where you'd go". Choose either recommended fit.
5. **Plan and costs**: switch *Companion support* and *Airport pickup* to "We'll handle it", or click **We'll do this** on "Switch to core navigation". The total drops and navigation becomes core. Tick the specialist opinion (+$200). Pick a consultation time. **Approve and see the journey.**
6. **Journey**: costs committed vs expected; approve the extra scan or take the cheaper near-home option; the timeline ends with *Hand over to your local doctor*.
7. **Try another case**, type your own sentence (e.g. "My aunt has breast cancer, lives in Jeddah and speaks Arabic; budget $45,000") and show the line saying it was mapped to Noura's case, with the budget marked "From your story".

For "limits beat the score", open `/demo?case=david` and go to Options.

## Boundaries

- **Nothing leaves the browser.** Scripted extractor only, never `/api/assistant`. Story text is held in page memory and lost on reload. The case store skips the session fetch on `/demo` (`OFFLINE_ROUTES` in `domains/case/state/store.tsx`), so the route makes no `/api` requests.
- **Everything is labelled as sample data**: a banner on every step, "fictional sample hospital" on each quote, "Sample coordinator". The route is `noindex` and not in the sitemap.
- **Not in the walkthrough:** records upload, the second-opinion panel itself, live flight and stay search, booking and saved cases. Those stay in the signed-in journey (`/start` → `/case/*`), which needs the database.

## Files

| File | Role |
|---|---|
| `app/demo/page.tsx` | Thin route; `?case=` opens a sample family directly |
| `domains/case/components/DemoPage.tsx` | State and steps 1–3 |
| `domains/case/components/DemoOptions.tsx` | Step 4, including the full comparison |
| `domains/case/components/DemoPlan.tsx` | Step 5, task ownership and the total |
| `domains/case/components/DemoJourney.tsx` | Step 6 |
| `domains/case/components/DemoParts.tsx` | Shared pieces (step rail, headings, tiles, deltas) |
| `domains/case/model/demo.ts` (+ `demo.test.ts`) | Matching, ranking, comparison, the bill and ways to save |
| `domains/case/data/demoCases.ts` | The four fictional families |

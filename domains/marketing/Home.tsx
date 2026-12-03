"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { JourneyCTA, SiteFooter, SiteHeader } from "./SiteChrome";
import Globe, { type GlobeRoute } from "@/shared/ui/Globe";
import { Arrow, Bed, Care, Check, PauseIcon, Plane, PlayIcon, Plus } from "@/shared/ui/Icons";
import { COUNTRIES } from "@/domains/providers";
import { DEMO_CASES, ORIGIN_BY_ID, demoFits } from "@/domains/case";

// The walkthrough's fictional sample families, each with the two best fits the walkthrough finds for them.
const CASES = DEMO_CASES.map((c) => {
  const origin = ORIGIN_BY_ID[c.intake.origin ?? "other"];
  const [best, second] = demoFits(c.intake).fits.map((f) => f.option.hospital);
  const [condition, place] = c.summary.split(" · ");
  const route: GlobeRoute = { a: [origin.lon ?? 0, origin.lat ?? 0], b: [best.lon, best.lat], aLabel: c.intake.originCity, bLabel: best.city };
  return { ...c, best, second, condition, place, route };
});
const ROUTES = CASES.map((c) => c.route);

const WALKTHROUGH: [string, string][] = [
  ["Your situation", "Write it in your own words, or start from a sample family. We match it to the closest sample case."],
  ["Budget and timing", "Set what you can spend, when to start and where you’d go."],
  ["Priorities", "Put cost, language, experience, family and speed in order."],
  ["Options", "The two best fits side by side, or compare every option."],
  ["Plan and costs", "Decide who handles each task and watch the total change."],
  ["Journey", "Every date, cost and task, from the first call to the handoff home."],
];

const FAQ: [string, string][] = [
  ["What does Bon Voyage coordinate?", "The prototype brings cancer care questions, sample travel choices, accommodation and next steps into one plan. No real clinic appointment, flight or stay is arranged yet."],
  ["What does it cost?", "The first orientation call is free. A specialist opinion is $200, and $110 of that goes straight to the specialist. Trip navigation is $600, or $1,000 with support on the ground during the stay. Treatment, flights and hotels are billed directly, and we take no commission from hospitals."],
  ["Do I have to write everything down?", "No. Describe the situation in your own words; we pick out the details and ask only for what’s missing. Nothing goes ahead until you approve it."],
  ["How reliable are the cost estimates?", "Early figures are estimates based on your preferences and sample pricing. Each item stays marked as an estimate until a provider or your coordinator confirms a quote, and any currency conversion is labeled as illustrative."],
  ["Can I talk to a real person?", "The experience is designed around a named coordinator, with a brief you review before sharing. In this prototype, coordinator profiles and messages demonstrate that experience; they are not connected to a staffed support inbox. Visit Help & Contact for the available next steps."],
  ["Do you give medical advice?", "No. Bon Voyage helps you organize and compare options. Decisions about treatment, timing and recovery are made by licensed clinicians."],
];

export default function Home() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [faq, setFaq] = useState<number | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!paused && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      timer.current = window.setTimeout(() => setActive((d) => (d + 1) % CASES.length), 8000);
    }
    return () => window.clearTimeout(timer.current);
  }, [active, paused]);
  const pick = (i: number) => { setActive(i); setPaused(true); };
  const c = CASES[active];
  return <div className="home" id="top">
    <SiteHeader />
    <main>
      <section className="home-hero home-shell" aria-labelledby="hero-title">
        <div className="home-hero-copy">
          <h1 id="hero-title"><span>Care abroad, planned</span> in one place.</h1>
          <p>Tell us about the case, your budget and your timing. We come back with the two hospitals that fit best, quotes side by side.<br className="home-desktop-break" /> You decide, and we handle the trip from there.</p>
          <div className="home-hero-actions"><Link href="/demo" className="btn btn-primary">Try the walkthrough <Arrow size={21} /></Link><Link className="home-text-link" href="/start">Start my journey</Link></div>
        </div>
        <div className="home-globe"><Globe routes={ROUTES} active={active} onPick={pick} showAll={false} plane animate={!paused} /></div>
      </section>
      <section className="explore-home-search home-shell" aria-labelledby="public-care-title"><div className="explore-home-search-heading"><div><p className="h-kicker">Explore first. Plan at your pace.</p><h2 id="public-care-title">Cancer care, with clearer next steps.</h2></div><Link href="/explore" className="home-text-link">Explore cancer care <Arrow size={17} /></Link></div><form action="/explore" className="explore-search-bar"><label className="explore-search-treatment"><span>What cancer care?</span><input type="search" name="q" placeholder="Second opinion, radiation, surgery…" /></label><label className="explore-search-country"><span>Where?</span><select name="country"><option value="">Anywhere</option>{COUNTRIES.map((country) => <option key={country.code} value={country.code}>{country.name}</option>)}</select></label><button type="submit" className="btn btn-primary">Search care <Arrow size={18} /></button></form><p className="explore-small">Browse without an account. Clinic listings and prices appear only after verification.</p><div className="explore-home-quick"><Link href="/treatments/oncology-second-opinion">Second opinion</Link><Link href="/treatments/radiation-oncology">Radiation oncology</Link><Link href="/treatments/surgical-oncology">Cancer surgery</Link><Link href="/destinations">All {COUNTRIES.length} countries & territories <Arrow size={14} /></Link></div></section>
      <ul className="home-reassurance home-shell">{["Start in your own words", "Two best fits, or compare them all", "Every cost itemised"].map((text) => <li key={text}><Check size={20} />{text}</li>)}</ul>
      <section className="home-sample home-shell" id="walkthrough" aria-labelledby="walkthrough-title">
        <div className="home-sample-summary">
          <div><p className="h-kicker">Walk through a sample case</p><h2 id="walkthrough-title">{c.label} · {c.condition}</h2><p className="home-sample-origin">{c.place} · {c.teller}</p></div>
          <div className="home-sample-route"><p>{c.intake.originCity} → care, travel, stay, handoff</p><div className="home-route-icons" aria-hidden="true"><Care /><Plane /><Bed /><Check /></div></div>
          <div className="home-sample-total"><span>Two best fits for this family</span><strong>{c.best.city} · {c.second.city}</strong><small>Fictional sample hospitals and prices.</small></div>
        </div>
        <div className="home-sample-controls"><div className="home-destinations" role="group" aria-label="Sample families">{CASES.map((item, i) => <button type="button" key={item.id} aria-pressed={active === i} onClick={() => pick(i)}>{item.label} · {item.place.split(",")[0]}</button>)}<button type="button" className="home-cycle" onClick={() => setPaused(!paused)} aria-label={paused ? "Play globe animation" : "Pause globe animation"}>{paused ? <PlayIcon size={15} /> : <PauseIcon size={15} />}<span>{paused ? "Play animation" : "Pause animation"}</span></button></div></div>
        <div className="home-sample-expanded" style={{ borderBottom: "1px solid var(--line-d)" }}>
          <div>
            <blockquote style={{ margin: 0, fontSize: "clamp(19px, 1.7vw, 24px)", lineHeight: 1.5, letterSpacing: "-0.015em" }}>“{c.story}”</blockquote>
            <p className="home-sample-caption">{c.teller}. A fictional family. Follow their case, or describe your own.</p>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "12px 28px", marginTop: 20 }}>
              <Link href={`/demo?case=${c.id}`} className="btn btn-primary">Walk through {c.label.split(",")[0]}’s case <Arrow size={20} /></Link>
              <Link href="/demo" className="home-text-link">Or describe your own</Link>
            </div>
          </div>
          <ol className="home-itinerary" aria-label="The walkthrough, step by step">{WALKTHROUGH.map(([title, body], i) => <li key={title}><span className="home-itinerary-icon">{String(i + 1).padStart(2, "0")}</span><div><strong>{title}</strong><p>{body}</p></div></li>)}</ol>
        </div>
      </section>
      <section id="how" className="home-section home-shell" aria-labelledby="how-title"><p className="h-kicker">How it works</p><div className="home-section-heading"><h2 id="how-title">Not a long list.<br />The two best fits.</h2><p>One place for the whole trip, from the first question to the handoff home. In this prototype, hospitals and prices are samples and nothing is booked.</p></div><ol className="home-steps">{[["01", "Tell us the case, budget and timing", "In your own words. We pick out the details and ask only for what’s missing."], ["02", "Compare the two best fits", "Two hospitals with itemised quotes side by side, and every other option if you want to see them."], ["03", "Decide, and we handle the rest", "Travel, support on the ground and the handoff back to your doctor, in one plan with one total."]].map(([n, title, body]) => <li key={n}><span>{n}</span><h3>{title}</h3><p>{body}</p></li>)}</ol></section>
      <section id="why" className="home-why" aria-labelledby="why-title"><div className="home-shell home-section"><p className="h-kicker">Why Bon Voyage</p><div className="home-section-heading"><h2 id="why-title">Fewer loose ends.<br />More clarity.</h2><p>Cancer care abroad has a lot of moving parts. Your sample plan keeps them in view.</p></div><div className="home-principles">{[["Transparent estimates", "Known sample travel amounts and unknown cancer care costs are shown separately."], ["Built around your family", "Your budget, language, mobility needs and who’s travelling shape every option."], ["Clear support status", "Coordinator messages in this prototype are examples; no staffed team receives them yet."], ["Independent", "We work for families, not hospitals. You decide; licensed clinicians confirm treatment and recovery timing."]].map(([title, body]) => <article key={title}><h3>{title}</h3><p>{body}</p></article>)}</div></div></section>
      <section id="faq" className="home-section home-shell home-faq" aria-labelledby="faq-title"><div><p className="h-kicker">A little more clarity</p><h2 id="faq-title">Questions,<br />answered plainly.</h2></div><div>{FAQ.map(([q, a], i) => <div className="home-faq-row" key={q}><h3><button type="button" aria-expanded={faq === i} aria-controls={`faq-answer-${i}`} onClick={() => setFaq(faq === i ? null : i)}>{q}<Plus style={{ transform: faq === i ? "rotate(45deg)" : undefined }} /></button></h3>{faq === i && <p id={`faq-answer-${i}`}>{a}</p>}</div>)}</div></section>
      <JourneyCTA />
    </main>
    <SiteFooter />
  </div>;
}

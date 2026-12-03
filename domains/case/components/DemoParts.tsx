"use client";

// Small pieces shared by the walkthrough's steps (/demo).
import Link from "next/link";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import CurrencyMenu from "@/shared/ui/CurrencyMenu";
import { ChevronUp, Logo } from "@/shared/ui/Icons";
import { DX_INFO, INSURANCE, LANG_LABEL, STAGES, TIMELINES, type BudgetId, type Intake, type LangId } from "@/domains/case/data/catalogue";
import type { Found } from "@/domains/case/model/assistant";
import type { MatchField } from "@/domains/case/model/demo";

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const labelOf = <T extends string>(list: readonly { id: T; label: string }[], v: T | null | undefined) => list.find((x) => x.id === v)?.label ?? "Not set";
export const langNames = (ls: LangId[]) => ls.map((l) => LANG_LABEL[l]).join(", ");
export const firstOf = (name: string) => name.trim().split(/\s+/)[0] ?? "";

/** "Noura, 54 · Stage 2 breast cancer" */
export function caseLine(i: Intake): string {
  const dx = cap(DX_INFO[i.diagnosis ?? "other"].name);
  const stage = i.stage && i.stage !== "unsure" ? `Stage ${i.stage} ${DX_INFO[i.diagnosis ?? "other"].name}` : dx;
  return `${firstOf(i.patientName)}, ${i.age} · ${cap(stage)}`;
}

export const box: CSSProperties = { padding: "14px 16px", borderRadius: 18, background: "var(--surface)", border: "1px solid var(--line-d)" };
export const muted: CSSProperties = { color: "var(--muted)", fontSize: 14 };

/* ---------- top bar with the step rail ---------- */

export function DemoBar({ steps, step, reached, onStep }: { steps: string[]; step: number; reached: number; onStep: (n: number) => void }) {
  const rail = useRef<HTMLElement>(null);
  // On narrow screens the rail scrolls sideways; keep the current step in view.
  useEffect(() => {
    rail.current?.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [step]);
  return (
    <header className="topbar">
      <div className="wrap topbar-inner">
        <Link href="/" className="brand"><Logo /><span>Bon Voyage</span></Link>
        <nav ref={rail} aria-label="Walkthrough steps" style={{ margin: "0 auto", minWidth: 0, maxWidth: "100%", overflowX: "auto" }}>
          <ol className="phases" style={{ flexWrap: "nowrap" }}>
            {steps.map((label, i) => (
              <li key={label}>
                <button
                  type="button"
                  className="phase-link"
                  disabled={i > reached}
                  aria-current={i === step ? "step" : undefined}
                  onClick={() => onStep(i)}
                  style={{ border: 0, cursor: i > reached ? "default" : "pointer", fontWeight: i === step ? 700 : 500, color: i <= reached ? "var(--navy)" : "var(--muted-2)", background: i === step ? "rgba(255,255,255,0.7)" : "transparent", opacity: 1, whiteSpace: "nowrap" }}
                >
                  <span aria-hidden="true" style={{ minWidth: 20, height: 20, borderRadius: 999, flex: "none", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 600, color: i === step ? "#fff" : "var(--navy)", background: i === step ? "var(--teal)" : i < step ? "var(--blue-pale)" : "rgba(58,31,43,0.1)" }}>{i + 1}</span>
                  {label}
                </button>
              </li>
            ))}
          </ol>
        </nav>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <CurrencyMenu note="Sample exchange rates for illustration." />
          <Link href="/" className="pill-btn">Exit</Link>
        </div>
      </div>
    </header>
  );
}

/* ---------- page heading ---------- */

export function StepHead({ kicker, title, children }: { kicker?: string; title: string; children?: ReactNode }) {
  return (
    <div style={{ maxWidth: 760 }}>
      {kicker && <p className="eyebrow" style={{ margin: 0 }}>{kicker}</p>}
      <h1 style={{ margin: "4px 0 0", fontSize: "clamp(30px, 3.4vw, 44px)", fontWeight: 500, letterSpacing: "-0.025em", lineHeight: 1.1 }}>{title}</h1>
      {children && <p style={{ margin: "12px 0 0", fontSize: 18, color: "var(--ink-soft)", lineHeight: 1.5 }}>{children}</p>}
    </div>
  );
}

export function Actions({ children }: { children: ReactNode }) {
  return <div className="actions" style={{ marginTop: 28 }}>{children}</div>;
}

/* ---------- form pieces ---------- */

export function LimitGroup({ title, source, note, children }: { title: string; source?: string; note?: string; children: ReactNode }) {
  return (
    <fieldset style={{ margin: "26px 0 0", padding: 0, border: 0, minWidth: 0 }}>
      <legend style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 10, fontWeight: 500, fontSize: 18, marginBottom: 10, padding: 0 }}>
        {title}
        {source && <span className={`pill ${source === "Changed by you" ? "pill-wait" : source === "From your story" ? "pill-ok" : "pill-mute"}`} style={{ fontSize: 12 }}>{source}</span>}
      </legend>
      {children}
      {note && <p style={{ margin: "8px 0 0", ...muted }}>{note}</p>}
    </fieldset>
  );
}

export function TileRow({ children }: { children: ReactNode }) {
  return <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>{children}</div>;
}

export function Tile({ on, onClick, title, sub }: { on: boolean; onClick: () => void; title: string; sub?: string }) {
  return (
    <button type="button" className={`tile bv-tile${on ? " is-on" : ""}`} aria-pressed={on} onClick={onClick} style={{ padding: "10px 14px", minHeight: 48 }}>
      <span style={{ fontWeight: 500 }}>{title}</span>
      {sub && <span className="sub" style={{ fontSize: 13 }}>{sub}</span>}
    </button>
  );
}

export function RankButton({ label, disabled, onClick, down }: { label: string; disabled: boolean; onClick: () => void; down?: boolean }) {
  return (
    <button type="button" aria-label={label} disabled={disabled} onClick={onClick} style={{ width: 40, height: 40, borderRadius: 999, border: 0, background: "rgba(58,31,43,0.08)", color: "var(--teal-ink)", cursor: disabled ? "default" : "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", opacity: disabled ? 0.35 : 1 }}>
      <ChevronUp size={16} style={down ? { transform: "rotate(180deg)" } : undefined} />
    </button>
  );
}

/** A two-way choice, such as who handles a task or how costs are shown. */
export function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)} style={value === o.id ? { background: "var(--surface-raised)", color: "var(--navy)", boxShadow: "0 1px 3px rgba(58,31,43,0.18)" } : undefined}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Green-blue when it saves, rust when it costs more. */
export function Delta({ amount, signed, style }: { amount: number; signed: (n: number) => string; style?: CSSProperties }) {
  const tone = amount < -4 ? "var(--blue-ink)" : amount > 4 ? "var(--rust)" : "var(--muted)";
  return <strong style={{ color: tone, fontWeight: 600, whiteSpace: "nowrap", ...style }}>{Math.abs(amount) <= 4 ? "No change" : signed(amount)}</strong>;
}

/* ---------- story fields, for the "picked up" panel ---------- */

export const FIELD_LABEL: Record<MatchField, string> = {
  dx: "Diagnosis",
  origin: "Lives in",
  stage: "Stage",
  langs: "Speaks",
  who: "Who it’s for",
  time: "Wants to start",
  budget: "Medical budget",
  pay: "Paying",
};

export function storyText(field: MatchField, f: Found, budgetLabel: (b: BudgetId) => string): string | null {
  switch (field) {
    case "dx": return f.dx ? cap(DX_INFO[f.dx.v].name) : null;
    case "origin": return f.origin?.label ?? null;
    case "stage": return f.stage ? labelOf(STAGES, f.stage.v) : null;
    case "langs": return f.langs ? langNames(f.langs.v) : null;
    case "who": return f.rel ? `Your ${f.rel.v}${f.name ? `, ${f.name.v}` : ""}` : f.self ? "Yourself" : null;
    case "time": return f.time ? labelOf(TIMELINES, f.time.v) : null;
    case "budget": return f.budget ? budgetLabel(f.budget.v) : null;
    case "pay": return f.pay ? labelOf(INSURANCE, f.pay.v) : null;
  }
}

export function quoteOf(field: MatchField, f: Found): string {
  const key: Record<MatchField, keyof Found> = { dx: "dx", origin: "origin", stage: "stage", langs: "langs", who: f.rel ? "rel" : "self", time: "time", budget: "budget", pay: "pay" };
  return (f[key[field]] as { q?: string } | undefined)?.q ?? "";
}

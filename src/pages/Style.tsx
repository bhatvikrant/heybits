import { Check, ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { ACCENTS, PATTERNS, TINTS, type Accent, type Corner, type Pattern, type Tint } from "@shared/model";
import { Card, CardTitle, Page } from "@/components/shell/Page";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { applyLook, applyTheme, lookOf, storedTheme, type Look, type Theme } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { useActions, useSettings } from "@/store/context";

export const ACCENT_LABEL: Record<Accent, string> = { ink: "Ink", coral: "Coral", amber: "Amber", mint: "Mint", sky: "Sky", iris: "Iris" };
export const TINT_LABEL: Record<Tint, string> = { butter: "Butter", plain: "Plain", sage: "Sage", mist: "Mist", rose: "Rose" };
const PATTERN_LABEL: Record<Pattern, string> = { none: "None", dots: "Dots", grid: "Graph paper", ruled: "Ruled", hatch: "Hatch", hatchrev: "Hatch, reversed", grain: "Grain", waves: "Waves", plus: "Crosses", glow: "Glow" };
const CORNER_LABEL: Record<Corner, string> = { soft: "Soft", sharp: "Sharp", round: "Round" };
const MODE_LABEL: Record<Theme, string> = { system: "Automatic", light: "Light", dark: "Dark" };

const ring = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50";
const picked = "shadow-[0_0_0_2px_var(--card),0_0_0_4px_var(--foreground)]";

function Setting({ id, label, value, children }: { id: string; label: string; value?: string; children: ReactNode }) {
  return (
    <div className="py-3">
      <div className="flex items-baseline justify-between gap-3"><span id={id}>{label}</span>{value ? <span className="text-sm text-muted-foreground">{value}</span> : null}</div>
      {children}
    </div>
  );
}
function Words<T extends string>({ id, options, value, onPick }: { id: string; options: Record<T, string>; value: T; onPick: (v: T) => void }) {
  return (
    <div role="group" aria-labelledby={id} className="mt-2 grid grid-cols-3 gap-1.5">
      {(Object.keys(options) as T[]).map((k) => (
        <button key={k} type="button" aria-pressed={value === k} onClick={() => onPick(k)} className={cn("h-11 rounded-lg text-sm font-medium", ring, value === k ? "bg-primary text-primary-foreground" : "bg-secondary")}>{options[k]}</button>
      ))}
    </div>
  );
}
/** Round colours, each with a finger's room around it. */
function Colours<T extends string>({ id, all, labels, value, onPick, dot }: { id: string; all: readonly T[]; labels: Record<T, string>; value: T; onPick: (v: T) => void; dot: (v: T) => React.ComponentProps<"span"> }) {
  return (
    <div role="group" aria-labelledby={id} className="mt-1 -ml-1.5 grid max-w-66 grid-cols-6">
      {all.map((k) => {
        const { className, ...rest } = dot(k);
        return (
          <button key={k} type="button" aria-pressed={value === k} aria-label={labels[k]} title={labels[k]} onClick={() => onPick(k)} className={cn("flex h-11 items-center justify-center rounded-full", ring)}>
            <span {...rest} className={cn("flex size-7 items-center justify-center rounded-full", className, value === k && picked)}>{value === k ? <Check className="size-4" strokeWidth={3} aria-hidden /> : null}</span>
          </button>
        );
      })}
    </div>
  );
}

/** How the app looks. Every choice shows on this page as it is made, and follows the account to its other devices. */
export default function StylePage() {
  const act = useActions();
  const settings = useSettings();
  const mode: Theme = settings?.theme ?? storedTheme();
  const look = lookOf(settings ?? {});
  const set = (patch: Look) => { applyLook({ ...look, ...patch }); act.setSettings(patch); };
  const usual = look.accent === "ink" && look.tint === "butter" && look.pattern === "none" && look.corners === "soft" && !look.trueBlack;
  return (
    <Page title="Style" sub="The same on all your devices."
      right={<Button asChild variant="ghost" size="lg" className="-mr-2 px-3 text-sm"><Link to="/more"><ChevronLeft />More</Link></Button>}>
      <div className="grid gap-3">
        <Card aria-labelledby="colour">
          <CardTitle id="colour">Colour</CardTitle>
          <div className="mt-1 divide-y">
            <Setting id="mode" label="Theme"><Words id="mode" options={MODE_LABEL} value={mode} onPick={(theme) => { applyTheme(theme); act.setSettings({ theme }); }} /></Setting>
            {/* with Light chosen there is no dark page for it to change */}
            {mode === "light" ? null : (
              <div className="flex min-h-14 items-center justify-between gap-4 py-2">
                <div className="min-w-0"><div id="black">True black</div><div className="text-sm text-pretty text-muted-foreground">A pure black page in dark mode</div></div>
                <Switch aria-labelledby="black" checked={look.trueBlack} onClick={() => set({ trueBlack: !look.trueBlack })} />
              </div>
            )}
            <Setting id="accent" label="Accent" value={ACCENT_LABEL[look.accent]}>
              <Colours id="accent" all={ACCENTS} labels={ACCENT_LABEL} value={look.accent} onPick={(accent) => set({ accent })}
                dot={(k) => (k === "ink" ? { className: "bg-foreground text-background" } : { "data-accent": k, className: "bg-primary text-primary-foreground" } as React.ComponentProps<"span">)} />
            </Setting>
          </div>
        </Card>
        <Card aria-labelledby="page">
          <CardTitle id="page">Page</CardTitle>
          <div className="mt-1 divide-y">
            <Setting id="tint" label="Background" value={TINT_LABEL[look.tint]}>
              <Colours id="tint" all={TINTS} labels={TINT_LABEL} value={look.tint} onPick={(tint) => set({ tint })} dot={(k) => ({ className: "tint-dot", "data-tint": k } as React.ComponentProps<"span">)} />
            </Setting>
            <Setting id="pattern" label="Pattern" value={`${PATTERN_LABEL[look.pattern]}${look.pattern === "glow" ? ", in the accent colour" : ""}`}>
              <div role="group" aria-labelledby="pattern" className="mt-2.5 grid grid-cols-5 gap-2.5">
                {PATTERNS.map((k) => (
                  <button key={k} type="button" aria-pressed={look.pattern === k} aria-label={PATTERN_LABEL[k]} title={PATTERN_LABEL[k]} onClick={() => set({ pattern: k })} data-pattern={k}
                    className={cn("page-pattern h-12 rounded-lg border bg-background", ring, look.pattern === k && picked)} />
                ))}
              </div>
            </Setting>
            <Setting id="corners" label="Corners"><Words id="corners" options={CORNER_LABEL} value={look.corners} onPick={(corners) => set({ corners })} /></Setting>
          </div>
        </Card>
        {usual ? null : <Button variant="outline" size="lg" className="w-full bg-card" onClick={() => { applyLook({}); act.setSettings({ accent: null, tint: null, pattern: null, corners: null, trueBlack: null }); }}>Back to the usual style</Button>}
      </div>
    </Page>
  );
}

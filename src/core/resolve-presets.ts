import type { CaptionTemplate } from "./presets";

/** Line length tuned for NLE subtitles (not short-form reels). */
export const RESOLVE_WRAP = { maxChars: 42, maxWords: 10 };

function resolveTmpl(
  partial: Partial<CaptionTemplate> & Pick<CaptionTemplate, "id" | "name" | "description">,
): CaptionTemplate {
  return {
    fontFamily: "Arial",
    fontWeight: 700,
    italic: false,
    uppercase: false,
    letterSpacing: 0,
    wordByWord: false,
    textColor: "#FFFFFF",
    activeColor: "#FFFFFF",
    inactiveColor: "#CCCCCC",
    lineBg: null,
    activeWordBg: null,
    wordBgRadius: 4,
    textShadow: "none",
    textStroke: 0,
    textStrokeColor: "#000000",
    gradient: null,
    animation: "none",
    popScale: 1.12,
    outline: 2,
    shadow: 1,
    layout: "line",
    styleClass: "resolve-style-preview",
    accentColor: null,
    activeScale: 1.08,
    lineBorder: null,
    sizeMul: 1,
    ...partial,
  };
}

/**
 * Styles use fonts DaVinci Resolve ships with (Arial / Helvetica).
 * Export .ASS to keep look; keep .SRT as fallback.
 */
export const RESOLVE_TEMPLATES: CaptionTemplate[] = [
  resolveTmpl({
    id: "resolve-clean",
    name: "Clean",
    description: "White Arial, light outline — safe default",
    fontFamily: "Arial",
    outline: 2,
    shadow: 1,
  }),
  resolveTmpl({
    id: "resolve-bold-lower",
    name: "Bold lower third",
    description: "Large bold white, bottom safe area",
    fontFamily: "Arial",
    fontWeight: 700,
    outline: 3,
    shadow: 2,
    sizeMul: 1.05,
  }),
  resolveTmpl({
    id: "resolve-yellow-karaoke",
    name: "Karaoke",
    description: "Word highlight (ASS \\k) — yellow active word",
    wordByWord: true,
    activeColor: "#FFE566",
    inactiveColor: "#AAAAAA",
    outline: 2.5,
  }),
  resolveTmpl({
    id: "resolve-boxed",
    name: "Boxed",
    description: "Dark bar behind text (ASS border)",
    fontFamily: "Helvetica",
    outline: 0,
    shadow: 0,
    lineBg: "rgba(0,0,0,0.75)",
  }),
  resolveTmpl({
    id: "resolve-cinema",
    name: "Cinema fade",
    description: "Fade in/out per line (ASS \\fad)",
    fontFamily: "Helvetica",
    fontWeight: 600,
    italic: true,
    outline: 2,
    animation: "glow",
  }),
  resolveTmpl({
    id: "resolve-pop-words",
    name: "Pop words",
    description: "Karaoke + motion hint on active word",
    fontWeight: 800,
    wordByWord: true,
    activeColor: "#FFFFFF",
    inactiveColor: "#777777",
    animation: "pop",
    outline: 3,
  }),
];

export const RESOLVE_DEFAULT_TEMPLATE_ID = "resolve-clean";

export function isResolveTemplateId(id: string): boolean {
  return id.startsWith("resolve-");
}

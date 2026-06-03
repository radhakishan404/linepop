import type { Transcript } from "./transcript";
import { secondsToAssTime } from "./timecode";

export type CaptionPlacement = "bottom" | "middle" | "top";

export interface TemplateOptions {
  fontSize: number;
  primaryColor: string;
  placement: CaptionPlacement;
}

export interface CaptionTemplate {
  id: string;
  name: string;
  description: string;

  fontFamily: string;
  fontWeight: number;
  italic: boolean;
  uppercase: boolean;
  letterSpacing: number;

  wordByWord: boolean;

  textColor: string;
  activeColor: string;
  inactiveColor: string;

  lineBg: string | null;
  activeWordBg: string | null;
  wordBgRadius: number;

  textShadow: string;
  textStroke: number;
  textStrokeColor: string;

  gradient: string | null;

  animation: "none" | "pop" | "bounce" | "glow" | "wave";
  popScale: number;

  outline: number;
  shadow: number;

  /** Overlay layout (preview); export ASS stays line-based. */
  layout: "line" | "stack" | "editorial";
  /** CSS hook for rich VEED-like styling */
  styleClass: string;
  accentColor: string | null;
  /** Scale multiplier for active / emphasis word */
  activeScale: number;
  lineBorder: string | null;
  sizeMul: number;
}

const SHADOW_SUBTLE = "0 2px 6px rgba(0,0,0,0.7), 0 0 2px rgba(0,0,0,0.9)";
const SHADOW_HEAVY = "0 4px 12px rgba(0,0,0,0.9), 0 1px 3px rgba(0,0,0,1)";
const SHADOW_OUTLINE =
  "-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000, " +
  "0 2px 4px rgba(0,0,0,0.6)";
const SHADOW_THICK_OUTLINE =
  "-2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000, 2px 2px 0 #000, " +
  "-2px 0 0 #000, 2px 0 0 #000, 0 -2px 0 #000, 0 2px 0 #000, " +
  "0 3px 8px rgba(0,0,0,0.7)";
const NEON_GREEN =
  "0 0 7px #00ff88, 0 0 12px #00ff88, 0 0 22px #00ff8844, 0 0 42px #00ff8822";
const NEON_CYAN =
  "0 0 7px #00e5ff, 0 0 12px #00e5ff, 0 0 22px #00e5ff44";
const NEON_PINK =
  "0 0 7px #ff2d95, 0 0 12px #ff2d95, 0 0 22px #ff2d9544";
const FIRE_GLOW =
  "0 0 8px #ff4500, 0 0 16px #ff450066, 0 2px 4px rgba(0,0,0,0.8)";
const GLITCH_SHADOW =
  "2px 0 #ff0040, -2px 0 #00e5ff, 0 2px 6px rgba(0,0,0,0.8)";

function tmpl(partial: Partial<CaptionTemplate> & Pick<CaptionTemplate, "id" | "name" | "description">): CaptionTemplate {
  return {
    fontFamily: "Poppins",
    fontWeight: 700,
    italic: false,
    uppercase: false,
    letterSpacing: 0,
    wordByWord: false,
    textColor: "#FFFFFF",
    activeColor: "#FFFFFF",
    inactiveColor: "#FFFFFF",
    lineBg: null,
    activeWordBg: null,
    wordBgRadius: 4,
    textShadow: SHADOW_SUBTLE,
    textStroke: 0,
    textStrokeColor: "#000000",
    gradient: null,
    animation: "none",
    popScale: 1.15,
    outline: 2.5,
    shadow: 0,
    layout: "line",
    styleClass: "",
    accentColor: null,
    activeScale: 1,
    lineBorder: null,
    sizeMul: 1,
    ...partial,
  };
}

const VEED_LIME = "#C6F135";
const VEED_YELLOW = "#FFE566";

export const TEMPLATES: CaptionTemplate[] = [
  tmpl({
    id: "classic",
    name: "Classic",
    description: "Clean white captions, subtle shadow",
    fontWeight: 600,
    textShadow: SHADOW_OUTLINE,
  }),
  tmpl({
    id: "bold",
    name: "Bold",
    description: "Thick white text, heavy outline",
    fontFamily: "Montserrat",
    fontWeight: 900,
    uppercase: true,
    letterSpacing: 0.02,
    textShadow: SHADOW_THICK_OUTLINE,
    outline: 4,
  }),
  tmpl({
    id: "pop",
    name: "Pop",
    description: "Word-by-word pop with scale pulse",
    fontWeight: 800,
    wordByWord: true,
    activeColor: "#FFFFFF",
    inactiveColor: "#999999",
    textShadow: SHADOW_THICK_OUTLINE,
    animation: "pop",
    popScale: 1.2,
    outline: 3,
  }),
  tmpl({
    id: "karaoke",
    name: "Karaoke",
    description: "Active word highlight, short-form style",
    fontWeight: 800,
    wordByWord: true,
    activeColor: "#FFE566",
    inactiveColor: "#888888",
    textShadow: SHADOW_THICK_OUTLINE,
    animation: "none",
    outline: 3,
  }),
  tmpl({
    id: "boxed",
    name: "Boxed",
    description: "Black box behind text, clean look",
    fontWeight: 600,
    lineBg: "rgba(0, 0, 0, 0.78)",
    textShadow: "none",
    outline: 0,
  }),
  tmpl({
    id: "neon",
    name: "Neon",
    description: "Glowing green neon text",
    fontWeight: 700,
    textColor: "#00ff88",
    activeColor: "#00ff88",
    inactiveColor: "#00ff88",
    textShadow: NEON_GREEN,
    animation: "glow",
    outline: 0,
    shadow: 0,
  }),
  tmpl({
    id: "highlight",
    name: "Highlight",
    description: "Yellow marker on active word",
    fontWeight: 700,
    wordByWord: true,
    activeColor: "#111111",
    inactiveColor: "#FFFFFF",
    activeWordBg: "#FFE566",
    wordBgRadius: 6,
    textShadow: SHADOW_OUTLINE,
    outline: 2,
  }),
  tmpl({
    id: "cinema",
    name: "Cinema",
    description: "Italic, dramatic drop shadow",
    fontFamily: "DM Sans",
    fontWeight: 500,
    italic: true,
    letterSpacing: 0.03,
    textShadow: SHADOW_HEAVY,
    outline: 1.5,
    shadow: 3,
  }),
  tmpl({
    id: "outline",
    name: "Outline",
    description: "Stroke only, transparent fill",
    fontFamily: "Montserrat",
    fontWeight: 900,
    uppercase: true,
    textColor: "transparent",
    activeColor: "transparent",
    inactiveColor: "transparent",
    textStroke: 2,
    textStrokeColor: "#FFFFFF",
    textShadow: "0 2px 8px rgba(0,0,0,0.5)",
    outline: 3,
  }),
  tmpl({
    id: "fire",
    name: "Fire",
    description: "Hot orange text with warm glow",
    fontWeight: 800,
    uppercase: true,
    textColor: "#FF6B35",
    activeColor: "#FF6B35",
    inactiveColor: "#FF6B35",
    textShadow: FIRE_GLOW,
    outline: 2,
  }),
  tmpl({
    id: "bounce",
    name: "Bounce",
    description: "Words bounce in with spring animation",
    fontWeight: 800,
    wordByWord: true,
    activeColor: "#FFFFFF",
    inactiveColor: "#BBBBBB",
    textShadow: SHADOW_THICK_OUTLINE,
    animation: "bounce",
    outline: 3,
  }),
  tmpl({
    id: "gradient",
    name: "Gradient",
    description: "Yellow-to-pink gradient text",
    fontWeight: 800,
    gradient: "linear-gradient(90deg, #FFE566, #FF6BC1)",
    textShadow: "0 2px 8px rgba(0,0,0,0.6)",
    outline: 2,
  }),
  tmpl({
    id: "minimal",
    name: "Minimal",
    description: "Small, thin, understated",
    fontFamily: "DM Sans",
    fontWeight: 400,
    textShadow: SHADOW_SUBTLE,
    outline: 1,
  }),
  tmpl({
    id: "tiktok",
    name: "TikTok",
    description: "Bold social-media style, word backgrounds",
    fontWeight: 900,
    uppercase: true,
    wordByWord: true,
    activeColor: "#FFFFFF",
    inactiveColor: "#FFFFFF",
    activeWordBg: "#FF2D55",
    wordBgRadius: 8,
    lineBg: "rgba(0,0,0,0.65)",
    textShadow: "none",
    outline: 0,
  }),
  tmpl({
    id: "glitch",
    name: "Glitch",
    description: "Red + cyan offset shadows, edgy",
    fontFamily: "Montserrat",
    fontWeight: 900,
    uppercase: true,
    textShadow: GLITCH_SHADOW,
    styleClass: "caption-tpl-glitch",
    outline: 3,
  }),
  tmpl({
    id: "veed-editorial",
    name: "Editorial",
    description: "Serif, lime accent — VEED creator style",
    fontFamily: "Playfair Display",
    fontWeight: 700,
    layout: "editorial",
    styleClass: "caption-tpl-editorial",
    wordByWord: true,
    activeColor: VEED_LIME,
    inactiveColor: "#FFFFFF",
    textShadow: "0 2px 20px rgba(0,0,0,0.55)",
    activeScale: 1.35,
    sizeMul: 1.15,
    outline: 0,
  }),
  tmpl({
    id: "veed-neon-box",
    name: "Neon box",
    description: "Black panel, neon border, gold highlight word",
    fontFamily: "Poppins",
    fontWeight: 700,
    layout: "stack",
    styleClass: "caption-tpl-neon-box",
    lineBg: "rgba(0,0,0,0.88)",
    lineBorder: `2px solid ${VEED_LIME}`,
    wordByWord: true,
    activeColor: VEED_YELLOW,
    inactiveColor: "#FFFFFF",
    textShadow: "0 0 12px rgba(255,229,102,0.65), 0 2px 8px rgba(0,0,0,0.9)",
    activeScale: 1.2,
    sizeMul: 1.05,
    outline: 0,
  }),
  tmpl({
    id: "veed-marble",
    name: "Marble",
    description: "Small lead-in, large gradient keyword",
    fontFamily: "Poppins",
    fontWeight: 800,
    layout: "stack",
    styleClass: "caption-tpl-marble",
    wordByWord: true,
    activeColor: "#FFFFFF",
    inactiveColor: "rgba(255,255,255,0.92)",
    gradient: "linear-gradient(135deg, #7dd3fc 0%, #e0e7ff 35%, #f472b6 100%)",
    textShadow: "0 4px 24px rgba(0,0,0,0.45)",
    activeScale: 1.55,
    sizeMul: 1.1,
    outline: 2,
  }),
  tmpl({
    id: "veed-sticker",
    name: "Sticker",
    description: "Thick outline, soft fill — social sticker look",
    fontFamily: "Oswald",
    fontWeight: 700,
    uppercase: true,
    letterSpacing: 0.04,
    styleClass: "caption-tpl-sticker",
    textColor: "#E8D4FF",
    activeColor: "#E8D4FF",
    inactiveColor: "#E8D4FF",
    textStroke: 3,
    textStrokeColor: "#2D1B4E",
    textShadow: "4px 4px 0 #1a0f2e, 0 6px 16px rgba(0,0,0,0.5)",
    sizeMul: 1.08,
    outline: 4,
  }),
  tmpl({
    id: "veed-viral",
    name: "Viral serif",
    description: "Bold serif hooks, red emphasis word",
    fontFamily: "Playfair Display",
    fontWeight: 800,
    layout: "editorial",
    styleClass: "caption-tpl-viral",
    wordByWord: true,
    activeColor: "#E63946",
    inactiveColor: "#FFFFFF",
    textShadow: SHADOW_HEAVY,
    activeScale: 1.4,
    sizeMul: 1.2,
    outline: 2,
  }),
  tmpl({
    id: "veed-minimal-serif",
    name: "Soft serif",
    description: "Elegant white serif, subtle glow",
    fontFamily: "Playfair Display",
    fontWeight: 600,
    letterSpacing: 0.02,
    styleClass: "caption-tpl-soft-serif",
    textShadow: "0 0 40px rgba(255,255,255,0.15), 0 2px 12px rgba(0,0,0,0.7)",
    sizeMul: 1.12,
    outline: 1,
  }),
];

/* ── ASS generation (for file download) ── */

function hexToAssBgr(hex: string): string {
  const h = hex.replace("#", "");
  if (h.length < 6) return "&H00FFFFFF";
  const r = h.slice(0, 2);
  const g = h.slice(2, 4);
  const b = h.slice(4, 6);
  return `&H00${b}${g}${r}`.toUpperCase();
}

function alignmentFor(placement: CaptionPlacement): number {
  if (placement === "top") return 8;
  if (placement === "middle") return 5;
  return 2;
}

function assMotionPrefix(template: CaptionTemplate): string {
  switch (template.animation) {
    case "pop":
    case "bounce":
      return "{\\fad(120,180)\\fscx110\\fscy110}";
    case "glow":
      return "{\\fad(200,280)}";
    case "wave":
      return "{\\fad(160,200)\\move(960,1000,960,980)}";
    default:
      return "{\\fad(80,120)}";
  }
}

function karaokeLine(
  line: Transcript["lines"][0],
  active: string,
  inactive: string,
): string {
  const parts: string[] = [];
  for (const word of line.words) {
    const cs = Math.max(1, Math.round((word.end - word.start) * 100));
    parts.push(`{\\k${cs}}${word.text}`);
  }
  return `{\\1c${active}\\2c${inactive}}${parts.join(" ")}`;
}

export function generateAss(
  transcript: Transcript,
  template: CaptionTemplate,
  options: TemplateOptions,
  playRes = { x: 1920, y: 1080 },
): string {
  const primary = hexToAssBgr(options.primaryColor);
  const secondary = hexToAssBgr(template.activeColor);
  const outlineC = hexToAssBgr("#000000");
  const align = alignmentFor(options.placement);
  const bold = template.fontWeight >= 700 ? -1 : 0;

  const header = `[Script Info]
Title: Linepop
ScriptType: v4.00+
WrapStyle: 0
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709
PlayResX: ${playRes.x}
PlayResY: ${playRes.y}

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,${template.fontFamily},${options.fontSize},${primary},${secondary},${outlineC},&H80000000,${bold},${template.italic ? 1 : 0},0,0,100,100,0,0,1,${template.outline},${template.shadow},${align},40,40,80,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

  const events = transcript.lines
    .map((line) => {
      const start = secondsToAssTime(line.start);
      const end = secondsToAssTime(line.end);
      let text: string;

      const motion = template.animation !== "none" ? assMotionPrefix(template) : "";

      if (template.wordByWord && line.words.length > 0) {
        const inactive = hexToAssBgr(template.inactiveColor);
        text = `${motion}${karaokeLine(line, primary, inactive)}`;
      } else {
        text = `${motion}{\\1c${primary}}${line.text}`;
      }

      return `Dialogue: 0,${start},${end},Default,,0,0,0,,${text}`;
    })
    .join("\n");

  return `${header}${events}\n`;
}

/** Matches Linepop `transcript.json` export. */
export interface WordCue {
  text: string;
  start: number;
  end: number;
}

export interface LineCue {
  start: number;
  end: number;
  text: string;
  words: WordCue[];
}

export interface SubtitleDocument {
  version: 1;
  mode: "english" | "hinglish";
  duration: number;
  lines: LineCue[];
}

export interface TypographyControls {
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  letterSpacing: number;
  lineHeight: number;
  strokeWidth: number;
  strokeColor: string;
  shadowBlur: number;
  shadowColor: string;
  activeScale: number;
  inactiveOpacity: number;
  glowBlur: number;
}

export type SubtitlePresetId =
  | "minimal"
  | "cinematic"
  | "bold-popup"
  | "glow"
  | "shadow-bg"
  | "karaoke";

export interface SubtitlePreset {
  id: SubtitlePresetId;
  name: string;
  typography: TypographyControls;
  /** Blurred duplicate behind active word */
  depthBlur: number;
  depthOpacity: number;
  safeAreaBottom: number;
  safeAreaHorizontal: number;
}

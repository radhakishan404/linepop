import type { Transcript } from "../core/transcript";
import type { SubtitleDocument, SubtitlePresetId } from "./subtitles/types";

export function transcriptToDocument(transcript: Transcript): SubtitleDocument {
  return {
    version: 1,
    mode: transcript.mode,
    duration: transcript.duration,
    lines: transcript.lines.map((line) => ({
      start: line.start,
      end: line.end,
      text: line.text,
      words: line.words.map((w) => ({ text: w.text, start: w.start, end: w.end })),
    })),
  };
}

/** Map Linepop CSS template ids → Remotion subtitle presets. */
export function templateToRemotionPreset(templateId: string): SubtitlePresetId {
  const map: Record<string, SubtitlePresetId> = {
    minimal: "minimal",
    karaoke: "karaoke",
    classic: "minimal",
    "veed-minimal-serif": "minimal",
    pop: "bold-popup",
    bounce: "bold-popup",
    bold: "bold-popup",
    tiktok: "bold-popup",
    "veed-viral": "bold-popup",
    "veed-sticker": "bold-popup",
    neon: "glow",
    fire: "glow",
    "veed-neon-box": "glow",
    boxed: "shadow-bg",
    highlight: "shadow-bg",
    "veed-marble": "shadow-bg",
    cinema: "cinematic",
    "veed-editorial": "cinematic",
    gradient: "cinematic",
    outline: "cinematic",
    glitch: "cinematic",
  };
  return map[templateId] ?? "cinematic";
}

export function compositionSizeFromVideo(
  width: number,
  height: number,
): { width: number; height: number } {
  if (width <= 0 || height <= 0) return { width: 1080, height: 1920 };
  const portrait = height > width;
  return portrait ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 };
}

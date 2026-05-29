import type { SubtitlePreset } from "./types";

const base: Omit<SubtitlePreset, "id" | "name"> = {
  typography: {
    fontFamily: "Poppins, system-ui, sans-serif",
    fontSize: 56,
    fontWeight: 800,
    letterSpacing: -0.02,
    lineHeight: 1.12,
    strokeWidth: 0,
    strokeColor: "#000000",
    shadowBlur: 16,
    shadowColor: "rgba(0,0,0,0.65)",
    activeScale: 1.22,
    inactiveOpacity: 0.42,
    glowBlur: 0,
  },
  depthBlur: 28,
  depthOpacity: 0.35,
  safeAreaBottom: 140,
  safeAreaHorizontal: 72,
};

export const SUBTITLE_PRESETS: Record<string, SubtitlePreset> = {
  minimal: {
    id: "minimal",
    name: "Minimal",
    ...base,
    typography: {
      ...base.typography,
      fontWeight: 600,
      fontSize: 44,
      activeScale: 1.08,
      inactiveOpacity: 0.55,
      shadowBlur: 8,
    },
    depthBlur: 0,
    depthOpacity: 0,
  },
  cinematic: {
    id: "cinematic",
    name: "Cinematic",
    ...base,
    typography: {
      ...base.typography,
      fontFamily: '"Playfair Display", Georgia, serif',
      fontSize: 62,
      activeScale: 1.28,
      inactiveOpacity: 0.38,
      glowBlur: 12,
    },
    depthBlur: 36,
    depthOpacity: 0.4,
  },
  "bold-popup": {
    id: "bold-popup",
    name: "Bold popup",
    ...base,
    typography: {
      ...base.typography,
      fontFamily: "Montserrat, sans-serif",
      fontSize: 58,
      fontWeight: 900,
      activeScale: 1.35,
      inactiveOpacity: 0.35,
      strokeWidth: 3,
      strokeColor: "#111",
    },
    depthBlur: 24,
    depthOpacity: 0.3,
  },
  glow: {
    id: "glow",
    name: "Glow",
    ...base,
    typography: {
      ...base.typography,
      glowBlur: 22,
      activeScale: 1.2,
      shadowColor: "rgba(198, 241, 53, 0.55)",
    },
    depthBlur: 40,
    depthOpacity: 0.45,
  },
  "shadow-bg": {
    id: "shadow-bg",
    name: "Shadow background",
    ...base,
    typography: {
      ...base.typography,
      fontSize: 50,
      shadowBlur: 0,
    },
    depthBlur: 20,
    depthOpacity: 0.25,
  },
  karaoke: {
    id: "karaoke",
    name: "Karaoke",
    ...base,
    typography: {
      ...base.typography,
      activeScale: 1.18,
      inactiveOpacity: 0.5,
    },
    depthBlur: 18,
    depthOpacity: 0.2,
  },
};

export const DEFAULT_PRESET = SUBTITLE_PRESETS.cinematic;

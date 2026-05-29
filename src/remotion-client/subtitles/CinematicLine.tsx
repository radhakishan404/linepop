import React, { useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import type { LineCue, SubtitlePreset } from "./types";
import { AnimatedWord } from "./AnimatedWord";

function activeWordIndex(line: LineCue, timeSec: number): number {
  for (let i = 0; i < line.words.length; i++) {
    const w = line.words[i];
    if (timeSec >= w.start && timeSec < w.end) return i;
  }
  if (timeSec >= line.end) return line.words.length - 1;
  return -1;
}

export const CinematicLine: React.FC<{
  line: LineCue;
  preset: SubtitlePreset;
}> = ({ line, preset }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const timeSec = frame / fps;
  const activeIdx = activeWordIndex(line, timeSec);

  const wrapStyle: React.CSSProperties = useMemo(
    () => ({
      position: "absolute",
      left: preset.safeAreaHorizontal,
      right: preset.safeAreaHorizontal,
      bottom: preset.safeAreaBottom,
      display: "flex",
      flexWrap: "wrap",
      justifyContent: "center",
      alignItems: "flex-end",
      textAlign: "center",
      maxWidth: width - preset.safeAreaHorizontal * 2,
      margin: "0 auto",
      padding:
        preset.id === "shadow-bg"
          ? "0.35em 0.65em"
          : undefined,
      background:
        preset.id === "shadow-bg"
          ? "rgba(0,0,0,0.72)"
          : undefined,
      borderRadius: preset.id === "shadow-bg" ? 12 : undefined,
      boxShadow:
        preset.id === "shadow-bg"
          ? "0 12px 40px rgba(0,0,0,0.45)"
          : undefined,
    }),
    [preset, width],
  );

  if (timeSec < line.start - 0.05 || timeSec > line.end + 0.15) {
    return null;
  }

  return (
    <div style={wrapStyle}>
      {line.words.map((w, i) => (
        <AnimatedWord
          key={`${w.text}-${i}`}
          word={w}
          isActive={i === activeIdx}
          isPast={i < activeIdx}
          preset={preset}
        />
      ))}
    </div>
  );
};

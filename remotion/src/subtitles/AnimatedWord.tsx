import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { SubtitlePreset, WordCue } from "./types";

export const AnimatedWord: React.FC<{
  word: WordCue;
  isActive: boolean;
  isPast: boolean;
  preset: SubtitlePreset;
}> = ({ word, isActive, isPast, preset }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = preset.typography;

  const startFrame = Math.round(word.start * fps);
  const pop = spring({
    frame: frame - startFrame,
    fps,
    config: { damping: 14, stiffness: 180, mass: 0.7 },
  });

  const scale = isActive
    ? interpolate(pop, [0, 1], [1, t.activeScale], { extrapolateRight: "clamp" })
    : 1;

  const opacity = isActive
    ? 1
    : isPast
      ? t.inactiveOpacity * 0.85
      : t.inactiveOpacity;

  const text = word.text;
  const mainStyle: React.CSSProperties = {
    display: "inline-block",
    marginRight: "0.22em",
    transform: `scale(${scale})`,
    opacity,
    fontFamily: t.fontFamily,
    fontWeight: t.fontWeight,
    fontSize: t.fontSize,
    letterSpacing: `${t.letterSpacing}em`,
    lineHeight: t.lineHeight,
    color: "#ffffff",
    WebkitTextStroke: t.strokeWidth ? `${t.strokeWidth}px ${t.strokeColor}` : undefined,
    textShadow: t.glowBlur
      ? `0 0 ${t.glowBlur}px ${t.shadowColor}, 0 4px ${t.shadowBlur}px ${t.shadowColor}`
      : `0 4px ${t.shadowBlur}px ${t.shadowColor}`,
    transformOrigin: "center bottom",
    willChange: "transform, opacity",
  };

  return (
    <span style={{ position: "relative", display: "inline-block" }}>
      {isActive && preset.depthBlur > 0 ? (
        <span
          aria-hidden
          style={{
            position: "absolute",
            left: "50%",
            top: "50%",
            transform: "translate(-50%, -50%) scale(1.15)",
            opacity: preset.depthOpacity,
            filter: `blur(${preset.depthBlur}px)`,
            font: "inherit",
            fontSize: t.fontSize * 1.1,
            fontWeight: t.fontWeight,
            color: "#fff",
            whiteSpace: "nowrap",
            pointerEvents: "none",
          }}
        >
          {text}
        </span>
      ) : null}
      <span style={mainStyle}>{text}</span>
    </span>
  );
};

import { useEffect, useState } from "preact/hooks";
import type { CaptionPlacement } from "../core/presets";
import type { LineCue, Transcript } from "../core/transcript";

/** Mirrors in-browser FFmpeg drawtext burn (line text, placement, size). */
function activeLine(lines: LineCue[], time: number): LineCue | null {
  for (const line of lines) {
    if (time >= line.start && time <= line.end) return line;
  }
  return null;
}

function yPercent(placement: CaptionPlacement): number {
  if (placement === "top") return 8;
  if (placement === "middle") return 50;
  return 92;
}

export function BurnPreviewOverlay({
  video,
  transcript,
  fontSize,
  primaryColor,
  placement,
}: {
  video: HTMLVideoElement | null;
  transcript: Transcript;
  fontSize: number;
  primaryColor: string;
  placement: CaptionPlacement;
}) {
  const [line, setLine] = useState<LineCue | null>(null);

  useEffect(() => {
    if (!video) return;
    let raf = 0;
    const tick = () => {
      setLine(activeLine(transcript.lines, video.currentTime));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [video, transcript.lines]);

  if (!video || !line) return null;

  const size = Math.round(fontSize * 0.72 * (video.clientHeight / 720));
  const top = placement === "middle";

  return (
    <div
      class="burn-preview-overlay"
      style={{
        "--burn-y": `${yPercent(placement)}%`,
        "--burn-size": `${Math.max(14, Math.min(size, 64))}px`,
        "--burn-color": primaryColor,
      }}
    >
      <p class={`burn-preview-line${top ? " burn-preview-line--mid" : ""}`}>{line.text}</p>
    </div>
  );
}

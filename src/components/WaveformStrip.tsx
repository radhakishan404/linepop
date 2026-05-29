import { useEffect, useRef } from "preact/hooks";
import type WaveSurfer from "wavesurfer.js";

export function WaveformStrip({
  videoUrl,
  currentTime,
  duration,
  onSeek,
}: {
  videoUrl: string;
  currentTime: number;
  duration: number;
  onSeek: (t: number) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const wsRef = useRef<WaveSurfer | null>(null);
  const scrubbingRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const el = containerRef.current;
    if (!el) return;

    void (async () => {
      const { default: WaveSurfer } = await import("wavesurfer.js");
      if (cancelled || !containerRef.current) return;
      const ws = WaveSurfer.create({
        container: containerRef.current,
        height: 44,
        waveColor: "oklch(38% 0.02 250)",
        progressColor: "oklch(84% 0.14 85)",
        cursorColor: "oklch(94% 0.01 90)",
        barWidth: 2,
        barGap: 1,
        normalize: true,
        interact: true,
      });
      ws.load(videoUrl);
      ws.on("interaction", () => {
        scrubbingRef.current = true;
        onSeek(ws.getCurrentTime());
        setTimeout(() => {
          scrubbingRef.current = false;
        }, 200);
      });
      wsRef.current = ws;
    })();

    return () => {
      cancelled = true;
      wsRef.current?.destroy();
      wsRef.current = null;
    };
  }, [videoUrl, onSeek]);

  useEffect(() => {
    const ws = wsRef.current;
    if (!ws || scrubbingRef.current || duration <= 0) return;
    const d = ws.getDuration();
    if (d > 0) ws.seekTo(currentTime / d);
  }, [currentTime, duration]);

  return <div class="waveform-strip" ref={containerRef} />;
}

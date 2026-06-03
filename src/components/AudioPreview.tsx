import { useEffect, useRef } from "preact/hooks";
import type { Transcript } from "../core/transcript";
import { WaveformStrip } from "./WaveformStrip";

export type AudioPlayerApi = {
  audio: HTMLAudioElement;
  seek: (t: number) => void;
  play: () => void;
};

export function AudioPreview({
  audioUrl,
  transcript,
  currentTime,
  onSeek,
  onRegisterPlayer,
  onTimeUpdate,
}: {
  audioUrl: string;
  transcript: Transcript;
  currentTime: number;
  onSeek: (t: number) => void;
  onRegisterPlayer: (api: AudioPlayerApi) => void;
  onTimeUpdate?: (t: number) => void;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    const api: AudioPlayerApi = {
      audio: el,
      seek: (t) => {
        el.currentTime = t;
      },
      play: () => void el.play(),
    };
    onRegisterPlayer(api);
    const tick = () => onTimeUpdate?.(el.currentTime);
    el.addEventListener("timeupdate", tick);
    el.addEventListener("seeked", tick);
    return () => {
      el.removeEventListener("timeupdate", tick);
      el.removeEventListener("seeked", tick);
    };
  }, [audioUrl, onRegisterPlayer, onTimeUpdate]);

  return (
    <div class="audio-preview">
      <audio ref={audioRef} class="audio-preview-el" src={audioUrl} controls preload="metadata" />
      <WaveformStrip
        videoUrl={audioUrl}
        currentTime={currentTime}
        duration={transcript.duration}
        onSeek={onSeek}
      />
      <p class="audio-preview-meta">
        {transcript.lines.length} caption lines · {formatDuration(transcript.duration)}
      </p>
    </div>
  );
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

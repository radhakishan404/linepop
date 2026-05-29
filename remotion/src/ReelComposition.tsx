import React from "react";
import { AbsoluteFill, OffthreadVideo, staticFile } from "remotion";
import sample from "./subtitles/sample-transcript.json";
import { DEFAULT_PRESET, SUBTITLE_PRESETS } from "./subtitles/presets";
import { SubtitleTrack } from "./subtitles/SubtitleTrack";
import type { SubtitleDocument, SubtitlePresetId } from "./subtitles/types";

export type ReelProps = {
  videoSrc?: string;
  transcript?: SubtitleDocument;
  presetId?: SubtitlePresetId;
};

export const ReelComposition: React.FC<ReelProps> = ({
  videoSrc,
  transcript = sample as SubtitleDocument,
  presetId = "cinematic",
}) => {
  const preset = SUBTITLE_PRESETS[presetId] ?? DEFAULT_PRESET;

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {videoSrc ? (
        <OffthreadVideo
          src={videoSrc.startsWith("http") ? videoSrc : staticFile(videoSrc)}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      ) : (
        <AbsoluteFill
          style={{
            background: "linear-gradient(180deg, #1a1a2e 0%, #0f0f14 100%)",
          }}
        />
      )}
      <SubtitleTrack document={transcript} preset={preset} />
    </AbsoluteFill>
  );
};

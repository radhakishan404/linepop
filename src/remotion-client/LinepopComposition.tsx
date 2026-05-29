import React from "react";
import { AbsoluteFill, Html5Video } from "remotion";
import { DEFAULT_PRESET, SUBTITLE_PRESETS } from "./subtitles/presets";
import { SubtitleTrack } from "./subtitles/SubtitleTrack";
import type { SubtitleDocument, SubtitlePresetId } from "./subtitles/types";

export type LinepopCompositionProps = {
  videoSrc: string;
  transcript: SubtitleDocument;
  presetId?: SubtitlePresetId;
};

export const LinepopComposition: React.FC<LinepopCompositionProps> = ({
  videoSrc,
  transcript,
  presetId = "cinematic",
}) => {
  const preset = SUBTITLE_PRESETS[presetId] ?? DEFAULT_PRESET;

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Html5Video
        src={videoSrc}
        style={{ width: "100%", height: "100%", objectFit: "contain" }}
      />
      <SubtitleTrack document={transcript} preset={preset} />
    </AbsoluteFill>
  );
};

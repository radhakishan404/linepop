import React from "react";
import type { SubtitleDocument, SubtitlePreset } from "./types";
import { CinematicLine } from "./CinematicLine";

export const SubtitleTrack: React.FC<{
  document: SubtitleDocument;
  preset: SubtitlePreset;
}> = ({ document, preset }) => (
  <>
    {document.lines.map((line) => (
      <CinematicLine key={`${line.start}-${line.end}`} line={line} preset={preset} />
    ))}
  </>
);

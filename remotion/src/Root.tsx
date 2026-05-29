import React from "react";
import { Composition } from "remotion";
import { ReelComposition, type ReelProps } from "./ReelComposition";
import sample from "./subtitles/sample-transcript.json";
import type { SubtitleDocument } from "./subtitles/types";

const FPS = 30;
const doc = sample as SubtitleDocument;
const durationSec = doc.duration || 10;

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="Reel"
      component={ReelComposition}
      durationInFrames={Math.ceil(durationSec * FPS)}
      fps={FPS}
      width={1080}
      height={1920}
      defaultProps={
        {
          presetId: "cinematic",
          transcript: doc,
        } satisfies ReelProps
      }
    />
  </>
);

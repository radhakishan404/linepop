import React, { useEffect, useImperativeHandle, useMemo, useRef } from "react";
import { Player, type PlayerRef } from "@remotion/player";
import { LinepopComposition, type LinepopCompositionProps } from "./LinepopComposition";
import type { SubtitleDocument, SubtitlePresetId } from "./subtitles/types";

const FPS = 30;

export type RemotionPlayerHandle = {
  seek: (seconds: number) => void;
  play: () => void;
  pause: () => void;
  getCurrentTime: () => number;
};

export const RemotionPlayerView = React.forwardRef<
  RemotionPlayerHandle,
  {
    videoSrc: string;
    transcript: SubtitleDocument;
    presetId: SubtitlePresetId;
    compositionWidth: number;
    compositionHeight: number;
    durationSec: number;
    className?: string;
    onReady?: (handle: RemotionPlayerHandle) => void;
  }
>(function RemotionPlayerView(
  {
    videoSrc,
    transcript,
    presetId,
    compositionWidth,
    compositionHeight,
    durationSec,
    className,
    onReady,
  },
  ref,
) {
  const playerRef = useRef<PlayerRef>(null);
  const durationInFrames = Math.max(1, Math.ceil(durationSec * FPS));

  const inputProps = useMemo<LinepopCompositionProps>(
    () => ({ videoSrc, transcript, presetId }),
    [videoSrc, transcript, presetId],
  );

  const api = useMemo<RemotionPlayerHandle>(
    () => ({
      seek: (seconds: number) => {
        const frame = Math.max(0, Math.min(durationInFrames - 1, Math.round(seconds * FPS)));
        playerRef.current?.seekTo(frame);
      },
      play: () => playerRef.current?.play(),
      pause: () => playerRef.current?.pause(),
      getCurrentTime: () => (playerRef.current?.getCurrentFrame() ?? 0) / FPS,
    }),
    [durationInFrames],
  );

  useImperativeHandle(ref, () => api, [api]);

  useEffect(() => {
    playerRef.current?.pause();
    playerRef.current?.seekTo(0);
  }, [videoSrc, presetId, transcript]);

  useEffect(() => {
    onReady?.(api);
  }, [api, onReady]);

  return (
    <Player
      ref={playerRef}
      component={LinepopComposition}
      inputProps={inputProps}
      durationInFrames={durationInFrames}
      fps={FPS}
      compositionWidth={compositionWidth}
      compositionHeight={compositionHeight}
      style={{ width: "100%", maxHeight: "min(72vh, 720px)" }}
      className={className}
      controls
      clickToPlay
      spaceKeyToPlayOrPause={false}
      acknowledgeRemotionLicense
    />
  );
});

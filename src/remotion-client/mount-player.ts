import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { SubtitlePresetId } from "./subtitles/types";
import type { SubtitleDocument } from "./subtitles/types";
import type { RemotionPlayerHandle } from "./RemotionPlayerView";

export type MountRemotionPlayerOptions = {
  videoSrc: string;
  transcript: SubtitleDocument;
  presetId: SubtitlePresetId;
  compositionWidth: number;
  compositionHeight: number;
  durationSec: number;
  onReady?: (handle: RemotionPlayerHandle) => void;
};

let root: Root | null = null;
let handle: RemotionPlayerHandle | null = null;

export async function mountRemotionPlayer(
  container: HTMLElement,
  options: MountRemotionPlayerOptions,
): Promise<() => void> {
  const { RemotionPlayerView } = await import("./RemotionPlayerView");

  unmountRemotionPlayer();

  root = createRoot(container);
  root.render(
    createElement(RemotionPlayerView, {
      videoSrc: options.videoSrc,
      transcript: options.transcript,
      presetId: options.presetId,
      compositionWidth: options.compositionWidth,
      compositionHeight: options.compositionHeight,
      durationSec: options.durationSec,
      className: "linepop-remotion-player",
      onReady: (instance) => {
        handle = instance;
        options.onReady?.(instance);
      },
    }),
  );

  return unmountRemotionPlayer;
}

export function unmountRemotionPlayer(): void {
  root?.unmount();
  root = null;
  handle = null;
}

export function getRemotionPlayerHandle(): RemotionPlayerHandle | null {
  return handle;
}

import { useEffect, useRef } from "preact/hooks";
import type { Transcript } from "../core/transcript";
import {
  compositionSizeFromVideo,
  templateToRemotionPreset,
  transcriptToDocument,
} from "../remotion-client/adapt";
import { mountRemotionPlayer, unmountRemotionPlayer } from "../remotion-client/mount-player";
import type { RemotionPlayerHandle } from "../remotion-client/RemotionPlayerView";
import type { VideoDimensions } from "./VideoPreview";

export function RemotionDownloadPreview({
  videoUrl,
  transcript,
  templateId,
  videoDimensions,
  onRegisterPlayer,
}: {
  videoUrl: string;
  transcript: Transcript;
  templateId: string;
  videoDimensions: VideoDimensions | null;
  onRegisterPlayer?: (api: {
    seek: (seconds: number) => void;
    video: { currentTime: number; play: () => Promise<void>; pause: () => void };
  }) => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<RemotionPlayerHandle | null>(null);

  const dims = videoDimensions ?? { width: 1080, height: 1920 };
  const { width, height } = compositionSizeFromVideo(dims.width, dims.height);
  const presetId = templateToRemotionPreset(templateId);
  const transcriptKey = `${transcript.lines.length}-${transcript.duration}`;

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    let cancelled = false;
    const doc = transcriptToDocument(transcript);

    void mountRemotionPlayer(el, {
      videoSrc: videoUrl,
      transcript: doc,
      presetId,
      compositionWidth: width,
      compositionHeight: height,
      durationSec: transcript.duration || 10,
      onReady: (handle) => {
        if (cancelled) return;
        handleRef.current = handle;
        onRegisterPlayer?.({
          seek: (t) => handle.seek(t),
          video: {
            get currentTime() {
              return handle.getCurrentTime();
            },
            play: () => {
              handle.play();
              return Promise.resolve();
            },
            pause: () => handle.pause(),
          },
        });
      },
    });

    return () => {
      cancelled = true;
      unmountRemotionPlayer();
      handleRef.current = null;
    };
  }, [videoUrl, templateId, transcriptKey, width, height, presetId]);

  return (
    <div class="video-stage video-stage--remotion">
      <div ref={hostRef} class="remotion-player-host" />
      <p class="preview-remotion-badge">Motion preview · download uses FFmpeg (faster)</p>
    </div>
  );
}

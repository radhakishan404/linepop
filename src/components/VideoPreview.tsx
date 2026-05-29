import { useCallback, useEffect, useRef, useState } from "preact/hooks";
import type { CaptionPlacement, CaptionTemplate } from "../core/presets";
import type { Transcript } from "../core/transcript";
import { safePlay } from "../core/safe-play";
import { CaptionOverlay } from "./CaptionOverlay";

export type VideoDimensions = { width: number; height: number };

export type PlayerApi = {
  seek: (seconds: number) => void;
  play: () => void;
  video: HTMLVideoElement;
};

export function VideoPreview({
  videoUrl,
  transcript,
  template,
  fontSize,
  primaryColor,
  placement,
  onVideoReady,
  onRegisterPlayer,
  onWordClick,
}: {
  videoUrl: string;
  transcript: Transcript;
  template: CaptionTemplate;
  fontSize: number;
  primaryColor: string;
  placement: CaptionPlacement;
  onVideoReady?: (video: HTMLVideoElement, dims: VideoDimensions) => void;
  onRegisterPlayer?: (api: PlayerApi) => void;
  onWordClick?: (wordIndex: number, word: import("../core/transcript").WordCue) => void;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoEl, setVideoEl] = useState<HTMLVideoElement | null>(null);
  const [portrait, setPortrait] = useState(true);
  const [aspectRatio, setAspectRatio] = useState("9 / 16");

  const registerApi = useCallback(
    (el: HTMLVideoElement) => {
      onRegisterPlayer?.({
        seek: (t) => {
          el.currentTime = t;
        },
        play: () => safePlay(el),
        video: el,
      });
    },
    [onRegisterPlayer],
  );

  const onMeta = useCallback(
    (el: HTMLVideoElement) => {
      const w = el.videoWidth;
      const h = el.videoHeight;
      if (w > 0 && h > 0) {
        setAspectRatio(`${w} / ${h}`);
        setPortrait(h > w);
        onVideoReady?.(el, { width: w, height: h });
        registerApi(el);
      }
    },
    [onVideoReady, registerApi],
  );

  const setRef = useCallback(
    (node: HTMLVideoElement | null) => {
      videoRef.current = node;
      setVideoEl(node);
      if (node && node.readyState >= 1) onMeta(node);
    },
    [onMeta],
  );

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    registerApi(el);
  }, [videoUrl, registerApi]);

  return (
    <div ref={stageRef} class="video-stage video-stage--native">
      <div
        class={`video-wrap${portrait ? " video-wrap--portrait" : " video-wrap--landscape"}`}
        style={{ aspectRatio }}
      >
        <video
          ref={setRef}
          class="native-video"
          src={videoUrl}
          playsInline
          preload="metadata"
          controls
          onLoadedMetadata={(e) => onMeta(e.currentTarget)}
        />
        {videoEl ? (
          <CaptionOverlay
            video={videoEl}
            transcript={transcript}
            template={template}
            fontSize={fontSize}
            primaryColor={primaryColor}
            placement={placement}
            wordsPerRow={portrait ? 4 : 6}
            onWordClick={onWordClick}
          />
        ) : null}
      </div>
    </div>
  );
}

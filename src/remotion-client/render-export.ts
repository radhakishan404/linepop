import { renderMediaOnWeb } from "@remotion/web-renderer";
import {
  compositionSizeFromVideo,
  templateToRemotionPreset,
  transcriptToDocument,
} from "./adapt";
import { LinepopComposition, type LinepopCompositionProps } from "./LinepopComposition";
import type { Transcript } from "../core/transcript";

const FPS = 30;

export function canUseRemotionWebRenderer(): boolean {
  return typeof VideoEncoder !== "undefined" && typeof ReadableStream !== "undefined";
}

export async function renderLinepopVideoOnWeb(
  videoSrc: string,
  transcript: Transcript,
  templateId: string,
  videoWidth: number,
  videoHeight: number,
  onProgress: (percent: number, detail: string) => void,
): Promise<Blob> {
  if (!canUseRemotionWebRenderer()) {
    throw new Error("Remotion web render is not supported in this browser.");
  }

  const { width, height } = compositionSizeFromVideo(videoWidth, videoHeight);
  const document = transcriptToDocument(transcript);
  const presetId = templateToRemotionPreset(templateId);
  const durationInFrames = Math.max(1, Math.ceil((transcript.duration || 10) * FPS));

  const inputProps: LinepopCompositionProps = {
    videoSrc,
    transcript: document,
    presetId,
  };

  onProgress(8, "Rendering with Remotion in your browser…");

  const { getBlob } = await renderMediaOnWeb({
    composition: {
      id: "linepop-export",
      component: LinepopComposition,
      durationInFrames,
      fps: FPS,
      width,
      height,
      defaultProps: inputProps,
      calculateMetadata: null,
    },
    inputProps,
    onProgress: ({ progress }) => {
      onProgress(10 + progress * 85, "Encoding video…");
    },
  });

  onProgress(98, "Finalizing file…");
  const blob = await getBlob();
  if (!blob || blob.size < 4096) {
    throw new Error("Remotion produced an empty file.");
  }
  onProgress(100, "Done");
  return blob;
}

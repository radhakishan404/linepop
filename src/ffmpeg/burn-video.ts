import type { CaptionTemplate, TemplateOptions } from "../core/presets";
import type { LineCue, Transcript } from "../core/transcript";
import { buildDrawtextFilterChain } from "../core/drawtext-filter";
import { attachFfmpegProgress, getSharedFfmpeg } from "./shared";

/** ffmpeg.wasm CLI length limits; long transcripts are burned in multiple passes. */
const DRAWtext_CHUNK_LINES = 16;
const MAX_VF_CHARS = 6500;

function chunkLines(lines: LineCue[], size: number): LineCue[][] {
  const out: LineCue[][] = [];
  for (let i = 0; i < lines.length; i += size) {
    out.push(lines.slice(i, i + size));
  }
  return out;
}

function filterChunks(
  transcript: Transcript,
  template: CaptionTemplate,
  options: TemplateOptions,
): string[] {
  const single = buildDrawtextFilterChain(transcript, template, options);
  if (single.length <= MAX_VF_CHARS) return [single];

  const chunks = chunkLines(transcript.lines, DRAWtext_CHUNK_LINES);
  return chunks.map((lines) =>
    buildDrawtextFilterChain({ ...transcript, lines }, template, options),
  );
}

/**
 * Burns captions into video with drawtext (reliable in ffmpeg.wasm).
 * ASS/subtitles filters often "succeed" here without visible captions.
 */
export async function burnCaptionsIntoVideo(
  convertedBlob: Blob,
  _assContent: string,
  transcript: Transcript,
  template: CaptionTemplate,
  options: TemplateOptions,
  onProgress: (percent: number, detail: string) => void,
): Promise<Blob> {
  if (!transcript.lines.length) {
    throw new Error("No caption lines to burn into the video.");
  }

  const ff = await getSharedFfmpeg((msg) => onProgress(2, msg));

  onProgress(5, "Loading video for export…");
  const inputBytes = new Uint8Array(await convertedBlob.arrayBuffer());
  await ff.writeFile("burn-in.mp4", inputBytes);

  const detach = attachFfmpegProgress(ff, (pct, detail) => {
    onProgress(15 + pct * 0.78, detail);
  });

  let lastError = "";
  const onLog = ({ message }: { message: string }) => {
    const m = message.toLowerCase();
    if (m.includes("error") || m.includes("invalid") || m.includes("failed")) {
      lastError = message.slice(0, 240);
    }
  };
  ff.on("log", onLog);

  const encodePass = async (
    inputName: string,
    outputName: string,
    vf: string,
    label: string,
  ): Promise<void> => {
    onProgress(15, label);
    const code = await ff.exec([
      "-y",
      "-i",
      inputName,
      "-vf",
      vf,
      "-c:v",
      "libx264",
      "-preset",
      "ultrafast",
      "-crf",
      "23",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "copy",
      "-movflags",
      "+faststart",
      outputName,
    ]);
    if (code !== 0) {
      throw new Error(
        lastError || `FFmpeg failed to burn captions (exit ${code}).`,
      );
    }
  };

  try {
    const filters = filterChunks(transcript, template, options);
    let inputName = "burn-in.mp4";

    for (let i = 0; i < filters.length; i++) {
      const isLast = i === filters.length - 1;
      const outputName = isLast ? "output.mp4" : `burn-pass-${i}.mp4`;
      const label =
        filters.length === 1
          ? "Burning captions into video…"
          : `Burning captions (part ${i + 1} of ${filters.length})…`;
      await encodePass(inputName, outputName, filters[i], label);

      if (inputName !== "burn-in.mp4") {
        try {
          await ff.deleteFile(inputName);
        } catch {
          /* ignore */
        }
      }
      inputName = outputName;
    }
  } finally {
    ff.off("log", onLog);
    detach();
  }

  onProgress(96, "Reading output…");
  const data = await ff.readFile("output.mp4");
  const out =
    data instanceof Uint8Array ? data : new TextEncoder().encode(String(data));

  if (out.byteLength < 4096) {
    throw new Error(
      `Could not create video. ${lastError ? lastError.slice(0, 120) : "Try a shorter clip or MP4 format."}`,
    );
  }

  onProgress(100, "Video ready");
  return new Blob([out], { type: "video/mp4" });
}

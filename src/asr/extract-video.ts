import type { PipelineReporter } from "../core/pipeline";
import { attachFfmpegProgress, getSharedFfmpeg } from "../ffmpeg/shared";
import { startHeartbeat, yieldToUi } from "./file-progress";

export async function extractAudioFromVideo(
  file: File,
  report: PipelineReporter,
): Promise<Float32Array> {
  report("prepare", {
    percent: 0,
    detail: `Loading FFmpeg for ${(file.size / (1024 * 1024)).toFixed(0)} MB file…`,
  });

  const ff = await getSharedFfmpeg((msg) =>
    report("prepare", { percent: 2, detail: msg }),
  );

  const inputName = "input";
  const outputName = "out.wav";
  let stopHeartbeat: (() => void) | null = null;

  try {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(0);
    report("prepare", { percent: 10, detail: `Reading ${sizeMb} MB into FFmpeg…` });
    await yieldToUi();

    const bytes = new Uint8Array(await file.arrayBuffer());

    report("prepare", { percent: 35, detail: "Writing to FFmpeg filesystem…" });
    await ff.writeFile(inputName, bytes);
    const { markFfmpegInputLoaded } = await import("../ffmpeg/shared");
    markFfmpegInputLoaded(file.size);
    await yieldToUi();

    report("prepare", { percent: 40, detail: "Extracting audio (16 kHz mono)…" });

    const detach = attachFfmpegProgress(ff, (pct) => {
      report("prepare", {
        percent: 40 + pct * 0.48,
        detail: `Extracting audio… ${pct}%`,
      });
    });

    stopHeartbeat = startHeartbeat(
      (pct, detail) => report("prepare", { percent: pct, detail }),
      {
        from: 40,
        to: 86,
        detail: "Extracting audio (large files take a while)",
        estimateMs: Math.min(600_000, 30_000 + file.size / 50_000),
      },
    );

    try {
      await ff.exec([
        "-i", inputName,
        "-vn", "-ar", "16000", "-ac", "1", "-f", "wav",
        outputName,
      ]);
    } finally {
      detach();
      stopHeartbeat();
      stopHeartbeat = null;
    }

    report("prepare", { percent: 90, detail: "Decoding WAV samples…" });
    const data = await ff.readFile(outputName);
    const wavBytes =
      data instanceof Uint8Array ? data : new TextEncoder().encode(String(data));

    const ctx = new AudioContext({ sampleRate: 16000 });
    try {
      const decoded = await ctx.decodeAudioData(wavBytes.buffer.slice(0));
      report("prepare", {
        percent: 100,
        detail: "Audio ready for transcription",
        status: "done",
      });
      return decoded.getChannelData(0).slice();
    } finally {
      await ctx.close();
    }
  } finally {
    stopHeartbeat?.();
  }
}

export async function mediaToSamples(
  file: File,
  report: PipelineReporter,
  options?: { audioOnlyWorkflow?: boolean },
): Promise<{ samples: Float32Array; duration: number }> {
  const { decodeAudioFile, isLikelyVideo } = await import("./decode-audio");

  const tryBrowserDecodeFirst =
    !isLikelyVideo(file) || Boolean(options?.audioOnlyWorkflow);

  if (tryBrowserDecodeFirst) {
    report("prepare", {
      percent: 8,
      detail: isLikelyVideo(file)
        ? "Trying fast audio decode (no FFmpeg)…"
        : "Decoding audio in the browser…",
    });
    try {
      const result = await decodeAudioFile(file);
      report("prepare", {
        percent: 100,
        detail: `Audio ready · ${result.duration.toFixed(1)}s (no FFmpeg)`,
        status: "done",
      });
      return result;
    } catch (err) {
      if (!isLikelyVideo(file)) {
        throw err instanceof Error
          ? err
          : new Error("Could not decode this audio file. Try WAV or MP3.");
      }
      report("prepare", {
        percent: 12,
        detail: "Browser could not read this video — loading FFmpeg (one-time, ~30 MB)…",
      });
    }
  }

  if (isLikelyVideo(file)) {
    const samples = await extractAudioFromVideo(file, report);
    return { samples, duration: samples.length / 16000 };
  }

  const result = await decodeAudioFile(file);
  report("prepare", {
    percent: 100,
    detail: `Audio decoded · ${result.duration.toFixed(1)}s`,
    status: "done",
  });
  return result;
}

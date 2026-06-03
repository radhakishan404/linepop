import type { SpeechMode } from "../core/transcript";
import type { PipelineReporter } from "../core/pipeline";
import { yieldToUi } from "./file-progress";

export type WhisperQuality = "small" | "medium";

const MODELS: Record<WhisperQuality, { en: string; multi: string }> = {
  small: { en: "Xenova/whisper-small.en", multi: "Xenova/whisper-small" },
  medium: { en: "Xenova/whisper-medium.en", multi: "Xenova/whisper-medium" },
};

const SAMPLE_RATE = 16000;
const CHUNK_SECONDS = 30;
const CHUNK_SAMPLES = CHUNK_SECONDS * SAMPLE_RATE;
const STRIDE_SECONDS = 6;

export function modelForMode(mode: SpeechMode, quality: WhisperQuality = "medium"): string {
  const m = MODELS[quality];
  return mode === "english" ? m.en : m.multi;
}

export interface TranscribeResult {
  text: string;
  chunks: { timestamp: [number, number | null]; text: string }[];
}

type AsrOutput = { text?: string; chunks?: TranscribeResult["chunks"] };

async function loadTranscriber(
  pipeline: typeof import("@huggingface/transformers").pipeline,
  modelId: string,
) {
  return pipeline("automatic-speech-recognition", modelId, {
    dtype: "q8",
    device: "wasm",
  });
}

function generationExtras(modelId: string): Record<string, string> {
  if (modelId.endsWith(".en")) return {};
  return { task: "transcribe" };
}

async function runSegment(
  transcriber: (audio: Float32Array, opts: object) => Promise<AsrOutput>,
  slice: Float32Array,
  modelId: string,
): Promise<AsrOutput> {
  const sliceSec = slice.length / SAMPLE_RATE;
  /** Short clips: one window so Whisper does not drop the tail (30s internal chunks often truncate cues). */
  const chunkLengthS =
    sliceSec <= 120
      ? Math.max(1, Math.ceil(sliceSec))
      : Math.min(CHUNK_SECONDS, Math.max(1, Math.ceil(sliceSec)));
  const strideS =
    sliceSec <= 120
      ? Math.min(5, Math.max(1, Math.floor(chunkLengthS / 12)))
      : Math.min(STRIDE_SECONDS, Math.max(1, Math.floor(chunkLengthS / 5)));
  const base = {
    chunk_length_s: chunkLengthS,
    stride_length_s: strideS,
    ...generationExtras(modelId),
  };

  const attempts: { return_timestamps?: boolean | "word" }[] = [
    { return_timestamps: "word" },
    { return_timestamps: true },
    {},
  ];

  let lastErr: unknown;
  for (const extra of attempts) {
    try {
      return (await transcriber(slice, { ...base, ...extra })) as AsrOutput;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr instanceof Error
    ? lastErr
    : new Error(
        typeof lastErr === "string"
          ? lastErr
          : "Speech model failed in the browser. Try Fast quality or a shorter clip.",
      );
}

export function isLikelyOomError(err: unknown): boolean {
  const s = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    s.includes("allocate") ||
    s.includes("buffer") ||
    s.includes("create a session") ||
    s.includes("out of memory") ||
    s.includes("oom") ||
    /128\d{7,}/.test(s)
  );
}

async function transcribeWithQuality(
  audio: Float32Array,
  mode: SpeechMode,
  report: PipelineReporter,
  quality: WhisperQuality,
): Promise<TranscribeResult> {
  report("model", {
    status: "active",
    percent: 0,
    detail: "Fetching Whisper weights (cached after first run)…",
  });

  const { pipeline, env } = await import("@huggingface/transformers");

  env.allowLocalModels = false;
  env.useBrowserCache = true;
  if (env.backends?.onnx?.wasm) {
    env.backends.onnx.wasm.numThreads = quality === "medium" ? 1 : 2;
  }

  const modelId = modelForMode(mode, quality);

  env.progress_callback = (progress) => {
    if (progress.status === "progress" && progress.total > 0) {
      const pct = Math.round((progress.loaded / progress.total) * 100);
      const name = progress.file?.split("/").pop() ?? "model file";
      report("model", {
        percent: pct,
        detail: `Downloading ${name}… ${pct}%`,
      });
    }
    if (progress.status === "done") {
      report("model", { percent: 100, detail: "Model files ready" });
    }
  };

  let transcriber = await loadTranscriber(pipeline, modelId);

  report("model", { status: "done", percent: 100, detail: modelId });
  report("transcribe", {
    status: "active",
    percent: 0,
    detail: "Listening and converting speech to text…",
  });

  const allChunks: TranscribeResult["chunks"] = [];
  const textParts: string[] = [];
  const totalSamples = audio.length;
  const numChunks = Math.max(1, Math.ceil(totalSamples / CHUNK_SAMPLES));

  for (let c = 0; c < numChunks; c++) {
    const startSample = c * CHUNK_SAMPLES;
    const endSample = Math.min(totalSamples, startSample + CHUNK_SAMPLES);
    const slice = audio.subarray(startSample, endSample);
    const timeOffset = startSample / SAMPLE_RATE;

    report("transcribe", {
      percent: Math.round((c / numChunks) * 100),
      detail: `Transcribing segment ${c + 1} of ${numChunks}…`,
    });
    await yieldToUi();

    let output: AsrOutput;
    try {
      output = await runSegment(transcriber, slice, modelId);
    } catch (firstErr) {
      report("transcribe", {
        percent: Math.round((c / numChunks) * 100),
        detail: "Retrying on stable CPU mode…",
      });
      transcriber = await loadTranscriber(pipeline, modelId);
      try {
        output = await runSegment(transcriber, slice, modelId);
      } catch {
        throw firstErr;
      }
    }

    const text = typeof output?.text === "string" ? output.text.trim() : "";
    if (text) textParts.push(text);

    if (Array.isArray(output?.chunks)) {
      for (const chunk of output.chunks) {
        const ts0 = chunk.timestamp[0] ?? 0;
        const ts1 = chunk.timestamp[1];
        allChunks.push({
          text: chunk.text,
          timestamp: [ts0 + timeOffset, ts1 !== null ? ts1 + timeOffset : null],
        });
      }
    } else if (text) {
      const dur = slice.length / SAMPLE_RATE;
      allChunks.push({
        text,
        timestamp: [timeOffset, timeOffset + dur],
      });
    }

    report("transcribe", {
      percent: Math.round(((c + 1) / numChunks) * 100),
      detail:
        numChunks > 1
          ? `Finished segment ${c + 1} of ${numChunks}`
          : "Transcription complete",
    });
    await yieldToUi();
  }

  const fullText = textParts.join(" ").trim();
  if (allChunks.length === 0 && fullText) {
    allChunks.push({
      timestamp: [0, audio.length / SAMPLE_RATE],
      text: fullText,
    });
  }

  report("transcribe", { status: "done", percent: 100, detail: "Speech converted" });

  return reconcileTranscription(audio, { text: fullText, chunks: allChunks });
}

function wordCount(s: string): number {
  return s.trim().split(/\s+/).filter(Boolean).length;
}

/** Whisper often returns full `text` but partial `chunks` — keep timing aligned with audio length. */
function reconcileTranscription(
  audio: Float32Array,
  result: TranscribeResult,
): TranscribeResult {
  const duration = audio.length / SAMPLE_RATE;
  const fullText = result.text.trim();
  const chunkJoined = result.chunks
    .map((c) => c.text)
    .join(" ")
    .trim();

  let lastEnd = 0;
  for (const c of result.chunks) {
    const end = c.timestamp[1] ?? c.timestamp[0] ?? 0;
    if (end > lastEnd) lastEnd = end;
  }

  const missingWords =
    wordCount(fullText) > 0 &&
    wordCount(chunkJoined) < wordCount(fullText) * 0.85;
  const shortCoverage = duration > 0 && lastEnd < duration * 0.72;

  if ((missingWords || shortCoverage) && fullText) {
    return {
      text: fullText,
      chunks: [{ timestamp: [0, duration], text: fullText }],
    };
  }

  const chunks = result.chunks.map((c, i) => {
    const start = c.timestamp[0] ?? 0;
    let end = c.timestamp[1];
    if (end === null || end === undefined) {
      const nextStart = result.chunks[i + 1]?.timestamp[0];
      end = nextStart !== null && nextStart !== undefined ? nextStart : duration;
    }
    return { text: c.text, timestamp: [start, end] as [number, number | null] };
  });

  if (chunks.length > 0 && duration > 0) {
    const last = chunks[chunks.length - 1];
    const end = last.timestamp[1] ?? 0;
    if (end < duration * 0.92) {
      chunks[chunks.length - 1] = {
        ...last,
        timestamp: [last.timestamp[0] ?? 0, duration],
      };
    }
  }

  return { text: fullText || chunkJoined, chunks };
}

export async function transcribeAudio(
  audio: Float32Array,
  mode: SpeechMode,
  report: PipelineReporter,
  quality: WhisperQuality = "small",
): Promise<TranscribeResult> {
  try {
    return await transcribeWithQuality(audio, mode, report, quality);
  } catch (err) {
    if (quality === "medium" && isLikelyOomError(err)) {
      report("model", {
        status: "active",
        percent: 0,
        detail: "Best quality needs too much RAM — switching to Fast…",
      });
      return await transcribeWithQuality(audio, mode, report, "small");
    }
    if (isLikelyOomError(err)) {
      throw new Error(
        "Not enough browser memory for speech recognition. Use Fast, close other tabs, or try a shorter video.",
      );
    }
    throw err;
  }
}

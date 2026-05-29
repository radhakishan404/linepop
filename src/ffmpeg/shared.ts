import { FFmpeg } from "@ffmpeg/ffmpeg";
import { toBlobURL } from "@ffmpeg/util";

let ffmpeg: FFmpeg | null = null;
let loadPromise: Promise<FFmpeg> | null = null;
let cachedInputByteLength = 0;

const CORE_BASE = `${import.meta.env.BASE_URL}ffmpeg`.replace(/\/{2,}/g, "/");

export function markFfmpegInputLoaded(byteLength: number): void {
  cachedInputByteLength = byteLength;
}

export function ffmpegHasInputForFile(file: File): boolean {
  return cachedInputByteLength > 0 && cachedInputByteLength === file.size;
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`${label} timed out after ${Math.round(ms / 1000)}s`)),
      ms,
    );
    promise.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e) => {
        clearTimeout(timer);
        reject(e);
      },
    );
  });
}

async function loadFfmpegCore(onStatus?: (message: string) => void): Promise<FFmpeg> {
  const ff = new FFmpeg();
  let lastLog = "";

  ff.on("log", ({ message }) => {
    lastLog = message;
    if (message.toLowerCase().includes("error") || message.includes("failed")) {
      console.warn("[ffmpeg]", message);
    }
  });

  const coreSrc = `${CORE_BASE}/ffmpeg-core.js`;
  const wasmSrc = `${CORE_BASE}/ffmpeg-core.wasm`;

  onStatus?.("Loading FFmpeg core (from this app)…");
  const coreURL = await withTimeout(
    toBlobURL(coreSrc, "text/javascript", true, ({ received, total }) => {
      if (total > 0) {
        const pct = Math.round((received / total) * 100);
        onStatus?.(`Loading FFmpeg core… ${pct}%`);
      }
    }),
    90_000,
    "FFmpeg core download",
  );

  onStatus?.("Loading FFmpeg WASM (~31 MB)…");
  const wasmURL = await withTimeout(
    toBlobURL(wasmSrc, "application/wasm", true, ({ received, total }) => {
      if (total > 0) {
        const mb = (received / (1024 * 1024)).toFixed(1);
        const totalMb = (total / (1024 * 1024)).toFixed(1);
        onStatus?.(`Loading FFmpeg WASM… ${mb} / ${totalMb} MB`);
      }
    }),
    180_000,
    "FFmpeg WASM download",
  );

  onStatus?.("Starting FFmpeg worker…");
  await withTimeout(
    ff.load({ coreURL, wasmURL }),
    90_000,
    "FFmpeg worker init",
  );

  if (!ff.loaded) {
    throw new Error(
      lastLog
        ? `FFmpeg failed to start: ${lastLog.slice(0, 240)}`
        : "FFmpeg failed to start (check DevTools → Network for /ffmpeg/*.wasm)",
    );
  }

  onStatus?.("FFmpeg ready");
  return ff;
}

/** Warm up FFmpeg in the background (optional). */
export function prefetchFfmpeg(onStatus?: (message: string) => void): void {
  void getSharedFfmpeg(onStatus).catch((err) => {
    console.warn("FFmpeg prefetch failed:", err);
  });
}

export async function getSharedFfmpeg(
  onStatus?: (message: string) => void,
): Promise<FFmpeg> {
  if (ffmpeg?.loaded) return ffmpeg;
  if (loadPromise) return loadPromise;

  loadPromise = loadFfmpegCore(onStatus).then((ff) => {
    ffmpeg = ff;
    return ff;
  });

  try {
    return await loadPromise;
  } catch (err) {
    loadPromise = null;
    ffmpeg = null;
    throw err;
  }
}

export function attachFfmpegProgress(
  ff: FFmpeg,
  onProgress: (percent: number, detail: string) => void,
): () => void {
  const onProg = ({ progress }: { progress: number }) => {
    const pct = Math.min(99, Math.round((progress ?? 0) * 100));
    onProgress(pct, `Encoding video… ${pct}%`);
  };
  ff.on("progress", onProg);
  return () => {
    ff.off("progress", onProg);
  };
}

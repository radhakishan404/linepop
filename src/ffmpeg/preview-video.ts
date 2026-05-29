import type { PipelineReporter } from "../core/pipeline";
import { attachFfmpegProgress, ffmpegHasInputForFile, getSharedFfmpeg } from "./shared";
import { readFileWithProgress } from "../asr/file-progress";
import { startHeartbeat } from "../asr/file-progress";

/**
 * Converts any video to 720p H.264 MP4 that browsers can play.
 * Reuses the FFmpeg instance + input file from audio extraction when possible.
 */
export async function convertToPlayableMp4(
  file: File,
  report: PipelineReporter,
): Promise<Blob> {
  report("convert", { status: "active", percent: 0, detail: "Starting video conversion…" });

  const ff = await getSharedFfmpeg((msg) =>
    report("convert", { percent: 2, detail: msg }),
  );

  const inputName = ffmpegHasInputForFile(file) ? "input" : `conv-in.${extOf(file)}`;

  if (ffmpegHasInputForFile(file)) {
    report("convert", { percent: 10, detail: "Video already in memory" });
  } else {
    report("convert", { percent: 5, detail: "Reading video into memory…" });
    const bytes = await readFileWithProgress(file, (loaded, total) => {
      const pct = 5 + Math.round((loaded / total) * 20);
      report("convert", { percent: pct, detail: `Reading… ${Math.round((loaded / total) * 100)}%` });
    });
    await ff.writeFile(inputName, bytes);
  }

  report("convert", { percent: 15, detail: "Converting to H.264 MP4 (720p)…" });

  const detach = attachFfmpegProgress(ff, (pct) => {
    report("convert", { percent: 15 + pct * 0.75, detail: `Encoding H.264… ${pct}%` });
  });

  const stopHeartbeat = startHeartbeat(
    (pct, detail) => report("convert", { percent: pct, detail }),
    {
      from: 15,
      to: 88,
      detail: "Converting video (this takes a while for large files)",
      estimateMs: Math.min(900_000, 30_000 + file.size / 20_000),
    },
  );

  let lastError = "";
  const onLog = ({ message }: { message: string }) => {
    if (message.toLowerCase().includes("error")) lastError = message.slice(0, 200);
  };
  ff.on("log", onLog);

  try {
    await ff.exec([
      "-y",
      "-i",
      inputName,
      "-vf",
      "scale=w=if(gt(iw\\,ih)\\,min(1280\\,iw)\\,-2):h=if(gt(iw\\,ih)\\,-2\\,min(1280\\,ih))",
      "-c:v",
      "libx264",
      "-preset",
      "ultrafast",
      "-crf",
      "28",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-b:a",
      "128k",
      "-ar",
      "44100",
      "-movflags",
      "+faststart",
      "-map",
      "0:v:0",
      "-map",
      "0:a:0?",
      "preview.mp4",
    ]);
  } finally {
    ff.off("log", onLog);
    detach();
    stopHeartbeat();
  }

  report("convert", { percent: 92, detail: "Reading converted file…" });
  const data = await ff.readFile("preview.mp4");
  const out =
    data instanceof Uint8Array ? data : new TextEncoder().encode(String(data));

  if (out.byteLength < 4096) {
    throw new Error(
      `Video conversion failed — FFmpeg could not decode this format in the browser. ${lastError || ""}`,
    );
  }

  report("convert", { status: "done", percent: 100, detail: "Video converted to H.264 MP4" });
  return new Blob([out], { type: "video/mp4" });
}

/** Quick test: can the browser play this file natively? */
export function canPlayInBrowser(file: File): Promise<boolean> {
  const url = URL.createObjectURL(file);
  return new Promise((resolve) => {
    const v = document.createElement("video");
    v.preload = "metadata";
    v.muted = true;
    v.playsInline = true;

    const done = (ok: boolean) => {
      v.removeAttribute("src");
      v.load();
      URL.revokeObjectURL(url);
      resolve(ok);
    };

    v.onloadedmetadata = () => done(v.videoWidth > 0 && Number.isFinite(v.duration));
    v.onerror = () => done(false);
    setTimeout(() => done(false), 8000);
    v.src = url;
  });
}

function extOf(file: File): string {
  return file.name.match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase() ?? "mp4";
}

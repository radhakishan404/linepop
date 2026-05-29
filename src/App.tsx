import { useCallback, useEffect, useMemo, useState } from "preact/hooks";
import type { VideoDimensions } from "./components/VideoPreview";
import { EditorWorkspace } from "./components/EditorWorkspace";
import { ProcessPanel } from "./components/ProcessPanel";
import { chunksToTranscript, DEFAULT_WRAP, plainTextToTranscript } from "./core/line-breaker";
import { rewrapTranscript } from "./core/transcript-edit";
import { loadFavoriteTemplateIds } from "./core/favorites";
import { loadProject, saveProject } from "./core/project-storage";
import { useHistory } from "./core/useHistory";
import { isLikelyOomError, type WhisperQuality } from "./asr/transcribe";
import { formatFileSize } from "./core/format";
import {
  activateStep,
  createInitialSteps,
  patchStep,
  type StepId,
  type StepState,
} from "./core/pipeline";
import {
  generateAss,
  TEMPLATES,
  type CaptionPlacement,
  type CaptionTemplate,
} from "./core/presets";
import { downloadBlob } from "./core/export";
import type { SpeechMode, Transcript } from "./core/transcript";
import { isLikelyVideo } from "./asr/decode-audio";

type Phase = "idle" | "working" | "ready" | "error";

function updateSteps(
  prev: StepState[],
  id: StepId,
  patch: Partial<Omit<StepState, "id" | "label">>,
): StepState[] {
  let next = prev;
  if (patch.status === "active") {
    next = activateStep(next, id);
  }
  next = patchStep(next, id, patch);
  return next;
}

export function App() {
  const [videoDimensions, setVideoDimensions] = useState<VideoDimensions | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [steps, setSteps] = useState<StepState[]>(() => createInitialSteps());
  const [status, setStatus] = useState("");
  const [mode, setMode] = useState<SpeechMode>("english");
  const [file, setFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const transcriptHist = useHistory<Transcript | null>(null);
  const transcript = transcriptHist.value;
  const setTranscript = transcriptHist.set;
  const [templateId, setTemplateId] = useState(TEMPLATES[0].id);
  const [fontSize, setFontSize] = useState(52);
  const [primaryColor, setPrimaryColor] = useState("#FFFFFF");
  const [placement, setPlacement] = useState<CaptionPlacement>("bottom");
  const [dragOver, setDragOver] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportPct, setExportPct] = useState(0);
  const [exportDetail, setExportDetail] = useState("");
  const [convertedBlob, setConvertedBlob] = useState<Blob | null>(null);
  const [conversionFailed, setConversionFailed] = useState(false);
  const [maxChars, setMaxChars] = useState(DEFAULT_WRAP.maxChars);
  const [maxWords, setMaxWords] = useState(DEFAULT_WRAP.maxWords);
  const [whisperQuality, setWhisperQuality] = useState<WhisperQuality>("small");
  const [videoDuration, setVideoDuration] = useState(0);
  const savedDraft = useMemo(
    () => (phase === "idle" ? loadProject() : null),
    [phase],
  );

  const report = useCallback((id: StepId, patch: Partial<Omit<StepState, "id" | "label">>) => {
    setSteps((prev) => updateSteps(prev, id, patch));
    if (patch.detail) setStatus(patch.detail);
  }, []);

  const template = useMemo(
    () => TEMPLATES.find((t) => t.id === templateId) ?? TEMPLATES[0],
    [templateId],
  );

  const playRes = useMemo(() => {
    if (!videoDimensions) return { x: 1920, y: 1080 };
    return videoDimensions.height > videoDimensions.width
      ? { x: 1080, y: 1920 }
      : { x: 1920, y: 1080 };
  }, [videoDimensions]);

  const assContent = useMemo(() => {
    if (!transcript || transcript.lines.length === 0) return null;
    return generateAss(transcript, template, { fontSize, primaryColor, placement }, playRes);
  }, [transcript, template, fontSize, primaryColor, placement, playRes]);

  const processFile = useCallback(
    async (picked: File) => {
      setPhase("working");
      transcriptHist.reset(null);
      setConvertedBlob(null);
      setVideoDimensions(null);
      setConversionFailed(false);
      setExportDetail("");
      setSteps(createInitialSteps());

      report("upload", { status: "active", percent: 40, detail: `Reading ${picked.name}…` });

      setVideoUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setFile(picked);

      report("upload", { status: "done", percent: 100, detail: "File loaded" });

      report("prepare", {
        status: "active",
        percent: 0,
        detail: "Preparing audio for speech recognition…",
      });

      try {
        const { mediaToSamples } = await import("./asr/extract-video");

        const { samples, duration } = await mediaToSamples(picked, report);

        const draft = loadProject();
        const restoreDraft =
          draft &&
          draft.fileName === picked.name &&
          draft.mode === mode;

        let next: Transcript;
        if (restoreDraft) {
          report("captions", {
            status: "skipped",
            percent: 100,
            detail: "Restored your saved caption edits",
          });
          next = draft.transcript;
          setTemplateId(draft.templateId);
          setFontSize(draft.fontSize);
          setPrimaryColor(draft.primaryColor);
          setPlacement(draft.placement);
          setMaxChars(draft.maxChars);
          setMaxWords(draft.maxWords);
        } else {
          const { transcribeAudio } = await import("./asr/transcribe");
          const result = await transcribeAudio(samples, mode, report, whisperQuality);

          report("captions", {
            status: "active",
            percent: 20,
            detail: "Splitting lines and word timings…",
          });

          const wrap = { maxChars, maxWords };
          if (result.chunks.length > 0) {
            next = chunksToTranscript(result.chunks, mode, wrap);
          } else {
            next = plainTextToTranscript(result.text, mode, duration, wrap);
          }

          report("captions", {
            status: "done",
            percent: 100,
            detail: `${next.lines.length} caption lines ready`,
          });
        }

        transcriptHist.reset(next);

        if (isLikelyVideo(picked)) {
          const { canPlayInBrowser, convertToPlayableMp4 } = await import("./ffmpeg/preview-video");

          report("convert", { status: "active", percent: 0, detail: "Checking browser compatibility…" });

          const nativeOk = await canPlayInBrowser(picked);

          if (nativeOk) {
            report("convert", { status: "skipped", percent: 100, detail: "Native playback" });
            setVideoUrl(URL.createObjectURL(picked));
          } else {
            report("convert", {
              status: "active",
              percent: 5,
              detail: "Converting to H.264 MP4 for preview…",
            });
            try {
              const blob = await convertToPlayableMp4(picked, report);
              setConvertedBlob(blob);
              setVideoUrl(URL.createObjectURL(blob));
            } catch (convErr) {
              console.error("Video conversion failed:", convErr);
              setConversionFailed(true);
              report("convert", {
                status: "error",
                percent: 100,
                detail: "Conversion failed — subtitle files still available",
              });
            }
          }
        } else {
          report("convert", { status: "skipped", percent: 100, detail: "Audio file" });
        }

        setPhase("ready");
        setStatus(
          next.lines.length
            ? `Done — ${next.lines.length} caption lines`
            : "No speech detected. Try another clip.",
        );
      } catch (err) {
        console.error(err);
        setPhase("error");
        const message = isLikelyOomError(err)
          ? "Not enough browser memory. Use Fast (not Best), close other tabs, or upload a shorter clip."
          : err instanceof Error
            ? err.message
            : typeof err === "string"
              ? err
              : "Speech recognition failed. Try Fast quality or a shorter video.";
        setStatus(message);
        setSteps((prev) => {
          const active = prev.find((s) => s.status === "active");
          if (!active) return prev;
          return patchStep(prev, active.id, { status: "error", detail: message });
        });
      }
    },
    [mode, maxChars, maxWords, whisperQuality, report, transcriptHist],
  );

  const onDrop = useCallback(
    (e: DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const f = e.dataTransfer?.files?.[0];
      if (f) void processFile(f);
    },
    [processFile],
  );

  const onBrowse = useCallback(
    (e: Event) => {
      const input = e.target as HTMLInputElement;
      const f = input.files?.[0];
      if (f) void processFile(f);
      input.value = "";
    },
    [processFile],
  );

  const baseName = useMemo(() => {
    const stem = file?.name.replace(/\.[^.]+$/, "") ?? "linepop";
    return stem.replace(/[^\w\-]+/g, "-").slice(0, 48) || "linepop";
  }, [file]);

  const canDownloadVideo = Boolean(
    file &&
      isLikelyVideo(file) &&
      assContent &&
      transcript &&
      transcript.lines.length > 0 &&
      (convertedBlob || videoUrl) &&
      !conversionFailed,
  );

  const downloadBlockedReason = useMemo(() => {
    if (!file) return undefined;
    if (!isLikelyVideo(file)) return "Upload a video file to download with captions on it.";
    if (conversionFailed) return "This video could not be processed in the browser. Try MP4 or a shorter clip.";
    if (!videoUrl && !convertedBlob) return "Still preparing video…";
    if (!transcript?.lines.length) return "No captions detected — try another clip.";
    return undefined;
  }, [file, conversionFailed, videoUrl, convertedBlob, transcript]);

  const exportCaptionedVideo = useCallback(async () => {
    if (!assContent || !transcript) return;
    const sourceBlob = convertedBlob ?? (file ? new Blob([await file.arrayBuffer()], { type: "video/mp4" }) : null);
    if (!sourceBlob) return;

    setExporting(true);
    setExportPct(0);
    setExportDetail("Creating your captioned video…");
    const onProgress = (pct: number, detail: string) => {
      setExportPct(pct);
      setExportDetail(detail);
    };

    try {
      const { burnCaptionsIntoVideo } = await import("./ffmpeg/burn-video");
      const blob = await burnCaptionsIntoVideo(
        sourceBlob,
        assContent,
        transcript,
        template,
        { fontSize, primaryColor, placement },
        onProgress,
      );
      downloadBlob(`${baseName}-captioned.mp4`, blob);
      setExportDetail("Download started — check your downloads folder.");
    } catch (err) {
      console.error(err);
      setExportDetail(err instanceof Error ? err.message : "Export failed.");
    } finally {
      setExporting(false);
    }
  }, [
    file,
    convertedBlob,
    assContent,
    transcript,
    template,
    fontSize,
    primaryColor,
    placement,
    baseName,
  ]);

  const showProgress = phase === "working";
  const inEditor = phase === "ready" && transcript;

  useEffect(() => {
    if (phase !== "ready" || !transcript || !file) return;
    const t = window.setTimeout(() => {
      saveProject({
        fileName: file.name,
        mode,
        transcript,
        templateId,
        fontSize,
        primaryColor,
        placement,
        maxChars,
        maxWords,
        favoriteTemplateIds: loadFavoriteTemplateIds(),
      });
    }, 800);
    return () => clearTimeout(t);
  }, [
    phase,
    file,
    transcript,
    mode,
    templateId,
    fontSize,
    primaryColor,
    placement,
    maxChars,
    maxWords,
  ]);

  useEffect(() => {
    const root = document.documentElement;
    if (inEditor) {
      root.classList.add("linepop-editor-active");
      return () => root.classList.remove("linepop-editor-active");
    }
    root.classList.remove("linepop-editor-active");
  }, [inEditor]);

  const resetProject = useCallback(() => {
    setPhase("idle");
    transcriptHist.reset(null);
    setFile(null);
    setVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setStatus("");
    setSteps(createInitialSteps());
  }, []);

  if (inEditor && file && transcript) {
    return (
      <div class="layout layout--editor">
        <EditorWorkspace
          fileName={file.name}
          fileSize={file.size}
          videoUrl={videoUrl}
          transcript={transcript}
          template={template}
          templateId={templateId}
          onTemplateId={setTemplateId}
          fontSize={fontSize}
          onFontSize={setFontSize}
          primaryColor={primaryColor}
          onPrimaryColor={setPrimaryColor}
          placement={placement}
          onPlacement={setPlacement}
          maxChars={maxChars}
          maxWords={maxWords}
          onMaxChars={setMaxChars}
          onMaxWords={setMaxWords}
          onTranscript={setTranscript}
          duration={videoDuration || transcript.duration}
          canUndo={transcriptHist.canUndo}
          canRedo={transcriptHist.canRedo}
          onUndo={transcriptHist.undo}
          onRedo={transcriptHist.redo}
          onVideoReady={(v, dims) => {
            setVideoDimensions(dims);
            setVideoDuration(v.duration || transcript.duration);
            if (dims.height > dims.width && transcript) {
              setTranscript(rewrapTranscript(transcript, { maxChars: 20, maxWords: 4 }));
            }
          }}
          onNewProject={resetProject}
          canDownload={canDownloadVideo}
          downloadBlockedReason={downloadBlockedReason}
          exporting={exporting}
          exportPct={exportPct}
          exportDetail={exportDetail}
          onDownloadVideo={() => void exportCaptionedVideo()}
          conversionFailed={conversionFailed}
          isAudioOnly={!isLikelyVideo(file)}
        />
      </div>
    );
  }

  return (
    <div class="layout">
      <header class="hero">
        <h1>Linepop</h1>
        <p>
          Upload your video, fix captions if needed, pick a style, then download the same
          video with subtitles baked in — all in your browser.
        </p>
        <div class="privacy">Private · runs on your device · no account</div>
        {savedDraft ? (
          <p class="draft-hint">
            Draft saved for <strong>{savedDraft.fileName}</strong> — upload the same file to
            restore your edits (no re-transcribe).
          </p>
        ) : null}
      </header>

      <section class="panel">
        <div class="settings-row">
          <div class="mode-toggle" role="group" aria-label="Speech mode">
            <button
              type="button"
              class={mode === "english" ? "active" : ""}
              disabled={phase === "working"}
              onClick={() => setMode("english")}
            >
              English
            </button>
            <button
              type="button"
              class={mode === "hinglish" ? "active" : ""}
              disabled={phase === "working"}
              onClick={() => setMode("hinglish")}
            >
              Hinglish
            </button>
          </div>

          <div class="mode-toggle" role="group" aria-label="Transcription speed">
            <button
              type="button"
              class={whisperQuality === "small" ? "active" : ""}
              disabled={phase === "working"}
              onClick={() => setWhisperQuality("small")}
              title="Faster, lighter model"
            >
              Fast
            </button>
            <button
              type="button"
              class={whisperQuality === "medium" ? "active" : ""}
              disabled={phase === "working"}
              onClick={() => setWhisperQuality("medium")}
              title="Higher accuracy — needs lots of free RAM in this tab (~2GB+)"
            >
              Best
            </button>
          </div>
        </div>

        <div
          class={`drop ${dragOver ? "drag" : ""} ${phase === "working" ? "drop-busy" : ""}`}
          onDragOver={(e) => {
            if (phase === "working") return;
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
        >
          <input
            class="file-input"
            type="file"
            accept="video/*,audio/*,.mp4,.webm,.mov,.mkv,.wav,.mp3,.m4a"
            onChange={onBrowse}
            id="file-input"
            disabled={phase === "working"}
          />
          <button
            type="button"
            disabled={phase === "working"}
            onClick={() => document.getElementById("file-input")?.click()}
          >
            Choose video or audio
          </button>
          <p style={{ color: "var(--muted)", marginTop: "0.75rem", fontSize: "0.85rem" }}>
            or drop a file here
          </p>
        </div>

        {showProgress ? (
          <ProcessPanel steps={steps} fileName={file?.name} fileSizeLabel={file ? formatFileSize(file.size) : undefined} />
        ) : null}

        {!showProgress && phase !== "error" && status ? <p class="status">{status}</p> : null}
        {phase === "error" && status ? <p class="status status-error">{status}</p> : null}
      </section>
    </div>
  );
}

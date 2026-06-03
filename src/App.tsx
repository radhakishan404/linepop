import { useCallback, useEffect, useMemo, useRef, useState } from "preact/hooks";
import type { VideoDimensions } from "./components/VideoPreview";
import { EditorWorkspace } from "./components/EditorWorkspace";
import { ProcessPanel } from "./components/ProcessPanel";
import { chunksToTranscript, DEFAULT_WRAP, plainTextToTranscript } from "./core/line-breaker";
import { rewrapTranscript } from "./core/transcript-edit";
import { loadFavoriteTemplateIds } from "./core/favorites";
import {
  clearAllDrafts,
  deleteDraft,
  draftStorageBytes,
  getDraft,
  listDrafts,
  upsertDraft,
  type LinepopDraft,
} from "./core/drafts";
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
} from "./core/presets";
import {
  RESOLVE_DEFAULT_TEMPLATE_ID,
  RESOLVE_TEMPLATES,
  RESOLVE_WRAP,
} from "./core/resolve-presets";
import { downloadBlob } from "./core/export";
import type { SpeechMode, Transcript } from "./core/transcript";
import { isLikelyAudio, isLikelyVideo } from "./asr/decode-audio";
import { MediaIntentChooser, type MediaIntent } from "./components/MediaIntentChooser";
import { ActiveFileBar, DraftsPanel } from "./components/DraftsPanel";
import { StorageFootprintPanel } from "./components/StorageFootprintPanel";
import type { ResolveExportKind } from "./components/ResolveExportPanel";
import { generateSrt, generateSrtWordLevel } from "./core/srt-generator";
import { generateVtt } from "./core/vtt-generator";
import { downloadText } from "./core/export";

function matchDraftForFile(picked: File, pendingId: string | null): LinepopDraft | null {
  if (pendingId) {
    const d = getDraft(pendingId);
    if (d && d.fileName === picked.name) return d;
  }
  const list = listDrafts();
  const exact = list.find(
    (d) => d.fileName === picked.name && d.fileSizeBytes > 0 && d.fileSizeBytes === picked.size,
  );
  if (exact) return exact;
  return list.find((d) => d.fileName === picked.name) ?? null;
}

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
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [mediaIntent, setMediaIntent] = useState<MediaIntent | null>(null);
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
  const [draftsTick, setDraftsTick] = useState(0);
  const [pendingDraftId, setPendingDraftId] = useState<string | null>(null);
  const [currentDraftId, setCurrentDraftId] = useState<string | null>(null);
  const [draftToast, setDraftToast] = useState("");
  const processingRun = useRef(0);

  const drafts = useMemo(() => listDrafts(), [draftsTick, phase]);

  const report = useCallback((id: StepId, patch: Partial<Omit<StepState, "id" | "label">>) => {
    setSteps((prev) => updateSteps(prev, id, patch));
    if (patch.detail) setStatus(patch.detail);
  }, []);

  const audioWorkflow = useMemo(() => {
    if (mediaIntent === "audio") return true;
    if (file && isLikelyAudio(file) && !isLikelyVideo(file)) return true;
    return false;
  }, [mediaIntent, file]);

  const playRes = useMemo(() => {
    if (audioWorkflow) return { x: 1920, y: 1080 };
    if (!videoDimensions) return { x: 1920, y: 1080 };
    return videoDimensions.height > videoDimensions.width
      ? { x: 1080, y: 1920 }
      : { x: 1920, y: 1080 };
  }, [videoDimensions, audioWorkflow]);

  const template = useMemo(() => {
    const pool = audioWorkflow ? RESOLVE_TEMPLATES : TEMPLATES;
    const found = pool.find((t) => t.id === templateId);
    if (found) return found;
    return pool[0];
  }, [templateId, audioWorkflow]);

  const assContent = useMemo(() => {
    if (!transcript || transcript.lines.length === 0) return null;
    return generateAss(transcript, template, { fontSize, primaryColor, placement }, playRes);
  }, [transcript, template, fontSize, primaryColor, placement, playRes]);

  const footprintInput = useMemo(
    () => ({
      fileSize: file?.size ?? 0,
      convertedBlobSize: convertedBlob?.size ?? 0,
      transcriptJsonBytes: transcript ? new Blob([JSON.stringify(transcript)]).size : 0,
      draftsBytes: draftStorageBytes(),
    }),
    [file, convertedBlob, transcript, draftsTick],
  );

  const persistDraft = useCallback(() => {
    if (!transcript || !file || phase !== "ready") return null;
    const workflow: MediaIntent = audioWorkflow ? "audio" : "video";
    const saved = upsertDraft({
      id: currentDraftId ?? undefined,
      fileName: file.name,
      fileSizeBytes: file.size,
      mediaIntent: workflow,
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
    setCurrentDraftId(saved.id);
    setDraftsTick((n) => n + 1);
    return saved;
  }, [
    transcript,
    file,
    phase,
    audioWorkflow,
    currentDraftId,
    mode,
    templateId,
    fontSize,
    primaryColor,
    placement,
    maxChars,
    maxWords,
  ]);

  const processFile = useCallback(
    async (picked: File) => {
      const runId = ++processingRun.current;
      const aborted = () => processingRun.current !== runId;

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
      setAudioUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setFile(picked);

      const pureAudio = isLikelyAudio(picked) && !isLikelyVideo(picked);
      let workflow: MediaIntent = mediaIntent ?? (pureAudio ? "audio" : "video");
      if (pureAudio) {
        workflow = "audio";
        setMediaIntent("audio");
      }

      if (workflow === "video" && !isLikelyVideo(picked)) {
        setPhase("error");
        setStatus("This mode expects a video file. Switch to Audio, or pick MP4 / MOV / WebM.");
        return;
      }
      if (workflow === "audio" && !isLikelyVideo(picked) && !isLikelyAudio(picked)) {
        setPhase("error");
        setStatus("Unsupported file. Use WAV, MP3, M4A, or a video with speech.");
        return;
      }

      report("upload", { status: "done", percent: 100, detail: "File loaded" });

      report("prepare", {
        status: "active",
        percent: 0,
        detail: "Preparing audio for speech recognition…",
      });

      try {
        const { mediaToSamples } = await import("./asr/extract-video");

        const { samples, duration } = await mediaToSamples(picked, report, {
          audioOnlyWorkflow: workflow === "audio",
        });
        if (aborted()) return;

        const matchedDraft = matchDraftForFile(picked, pendingDraftId);
        const restoreDraft = Boolean(matchedDraft);

        let next: Transcript;
        if (restoreDraft && matchedDraft) {
          report("captions", {
            status: "skipped",
            percent: 100,
            detail: "Restored your saved caption edits",
          });
          next = matchedDraft.transcript;
          setCurrentDraftId(matchedDraft.id);
          setTemplateId(matchedDraft.templateId);
          setFontSize(matchedDraft.fontSize);
          setPrimaryColor(matchedDraft.primaryColor);
          setPlacement(matchedDraft.placement);
          setMaxChars(matchedDraft.maxChars);
          setMaxWords(matchedDraft.maxWords);
          setMediaIntent(matchedDraft.mediaIntent);
          setPendingDraftId(null);
        } else {
          if (workflow === "audio") {
            setTemplateId(RESOLVE_DEFAULT_TEMPLATE_ID);
            setMaxChars(RESOLVE_WRAP.maxChars);
            setMaxWords(RESOLVE_WRAP.maxWords);
          }
          const { transcribeAudio } = await import("./asr/transcribe");
          const result = await transcribeAudio(samples, mode, report, whisperQuality);
          if (aborted()) return;

          report("captions", {
            status: "active",
            percent: 20,
            detail: "Splitting lines and word timings…",
          });

          const wrap =
            workflow === "audio"
              ? RESOLVE_WRAP
              : { maxChars, maxWords };
          if (result.chunks.length > 0) {
            next = chunksToTranscript(result.chunks, mode, wrap, duration);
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

        if (aborted()) return;

        if (workflow === "audio" || !isLikelyVideo(picked)) {
          setAudioUrl(URL.createObjectURL(picked));
        }

        if (workflow === "video" && isLikelyVideo(picked)) {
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
        } else if (workflow === "video") {
          report("convert", { status: "skipped", percent: 100, detail: "Audio file" });
        } else {
          report("convert", { status: "skipped", percent: 100, detail: "Ready for subtitle export" });
        }

        setPhase("ready");
        setStatus(
          next.lines.length
            ? `Done — ${next.lines.length} caption lines`
            : "No speech detected. Try another clip.",
        );
        setDraftsTick((n) => n + 1);
      } catch (err) {
        if (aborted()) return;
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
    [mode, maxChars, maxWords, whisperQuality, report, transcriptHist, mediaIntent, pendingDraftId],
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
      persistDraft();
    }, 800);
    return () => clearTimeout(t);
  }, [phase, transcript, file, persistDraft]);

  const saveDraftNow = useCallback(() => {
    const saved = persistDraft();
    if (saved) {
      setDraftToast(`Draft saved · ${saved.lineCount} lines · ${saved.fileName}`);
      window.setTimeout(() => setDraftToast(""), 4000);
    }
  }, [persistDraft]);

  const clearAndCancel = useCallback(() => {
    processingRun.current += 1;
    setPendingDraftId(null);
    setCurrentDraftId(null);
    setPhase("idle");
    transcriptHist.reset(null);
    setFile(null);
    setMediaIntent(null);
    setConvertedBlob(null);
    setVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setAudioUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setStatus("Upload cleared.");
    setSteps(createInitialSteps());
  }, [transcriptHist]);

  useEffect(() => {
    const root = document.documentElement;
    if (inEditor) {
      root.classList.add("linepop-editor-active");
      return () => root.classList.remove("linepop-editor-active");
    }
    root.classList.remove("linepop-editor-active");
  }, [inEditor]);

  const exportForResolve = useCallback(
    (kind: ResolveExportKind) => {
      if (!transcript || transcript.lines.length === 0) return;
      const json = JSON.stringify(transcript, null, 2);
      switch (kind) {
        case "srt":
          downloadText(`${baseName}.srt`, generateSrt(transcript), "application/x-subrip");
          break;
        case "srt-words":
          downloadText(
            `${baseName}-words.srt`,
            generateSrtWordLevel(transcript),
            "application/x-subrip",
          );
          break;
        case "ass":
          if (assContent) {
            downloadText(`${baseName}.ass`, assContent, "text/plain");
          }
          break;
        case "vtt":
          downloadText(`${baseName}.vtt`, generateVtt(transcript), "text/vtt");
          break;
        case "json":
          downloadText(`${baseName}.transcript.json`, json, "application/json");
          break;
      }
      setExportDetail("Subtitle file downloaded — import it in DaVinci Resolve.");
    },
    [transcript, baseName, assContent],
  );

  const resetProject = useCallback(() => {
    processingRun.current += 1;
    setPhase("idle");
    transcriptHist.reset(null);
    setFile(null);
    setMediaIntent(null);
    setPendingDraftId(null);
    setCurrentDraftId(null);
    setVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setAudioUrl((prev) => {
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
          audioWorkflow={audioWorkflow}
          audioUrl={audioUrl}
          onExportResolve={exportForResolve}
          onSaveDraft={saveDraftNow}
          draftToast={draftToast}
          footprintInput={footprintInput}
          onClearSession={clearAndCancel}
        />
      </div>
    );
  }

  return (
    <div class="layout">
      <header class="hero">
        <h1>Linepop</h1>
        <p>
          {mediaIntent === "audio"
            ? "Upload audio (or video for speech only), transcribe with Whisper, edit the script, then export SRT/ASS for DaVinci Resolve."
            : mediaIntent === "video"
              ? "Upload video, fix captions, pick a style, and download an MP4 with burned-in subtitles — all in your browser."
              : "Choose video or audio below. Everything runs locally — no API keys."}
        </p>
        <div class="privacy">Private · runs on your device · no account</div>
        {pendingDraftId ? (
          <p class="draft-hint">
            Draft selected — upload the matching file to continue without re-transcribing.
          </p>
        ) : null}
      </header>

      <section class="panel">
        <DraftsPanel
          drafts={drafts}
          onRestore={(d) => {
            setPendingDraftId(d.id);
            setMediaIntent(d.mediaIntent);
            setMode(d.mode);
            setStatus(`Upload “${d.fileName}” to open this draft.`);
          }}
          onDelete={(id) => {
            deleteDraft(id);
            if (pendingDraftId === id) setPendingDraftId(null);
            if (currentDraftId === id) setCurrentDraftId(null);
            setDraftsTick((n) => n + 1);
          }}
          onClearAll={() => {
            clearAllDrafts();
            setPendingDraftId(null);
            setCurrentDraftId(null);
            setDraftsTick((n) => n + 1);
          }}
        />
        <MediaIntentChooser
          value={mediaIntent}
          onChange={(intent) => {
            setMediaIntent(intent);
            if (phase === "error") {
              setPhase("idle");
              setStatus("");
            }
          }}
          disabled={phase === "working"}
        />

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
            accept={
              mediaIntent === "video"
                ? "video/*,.mp4,.webm,.mov,.mkv"
                : mediaIntent === "audio"
                  ? "audio/*,video/*,.wav,.mp3,.m4a,.ogg,.flac,.mp4,.webm,.mov"
                  : "video/*,audio/*"
            }
            onChange={onBrowse}
            id="file-input"
            disabled={phase === "working" || !mediaIntent}
          />
          <button
            type="button"
            disabled={phase === "working" || !mediaIntent}
            onClick={() => document.getElementById("file-input")?.click()}
          >
            {mediaIntent === "audio"
              ? "Choose audio or video"
              : mediaIntent === "video"
                ? "Choose video"
                : "Pick Video or Audio above"}
          </button>
          <p style={{ color: "var(--muted)", marginTop: "0.75rem", fontSize: "0.85rem" }}>
            {mediaIntent === "audio"
              ? "WAV or MP3 starts fastest. Video works but may download FFmpeg once."
              : mediaIntent
                ? "or drop a file here"
                : "Select a mode first, then upload"}
          </p>
        </div>

        {showProgress && file ? (
          <ActiveFileBar
            fileName={file.name}
            fileSize={file.size}
            phaseLabel="Processing"
            onClear={clearAndCancel}
            canClear
          />
        ) : null}

        {showProgress ? (
          <ProcessPanel
            steps={steps}
            fileName={file?.name}
            fileSizeLabel={file ? formatFileSize(file.size) : undefined}
            onCancel={clearAndCancel}
          />
        ) : null}

        {!showProgress && phase !== "error" && status ? <p class="status">{status}</p> : null}
        {phase === "error" && status ? <p class="status status-error">{status}</p> : null}

        <StorageFootprintPanel input={footprintInput} compact />
      </section>
    </div>
  );
}

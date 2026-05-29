import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import type { CaptionPlacement, CaptionTemplate } from "../core/presets";
import type { PlayerApi } from "./VideoPreview";
import type { Transcript, WordCue } from "../core/transcript";
import { formatFileSize } from "../core/format";
import { safePlay } from "../core/safe-play";
import { loadFavoriteTemplateIds, saveFavoriteTemplateIds, toggleFavorite } from "../core/favorites";
import { rewrapTranscript, splitLineAt, trimLine, updateWord } from "../core/transcript-edit";
import { TEMPLATES } from "../core/presets";
import { TranscriptEditor } from "./TranscriptEditor";
import { VideoPreview, type VideoDimensions } from "./VideoPreview";
import { MiniTimeline } from "./MiniTimeline";
import { WordEditBar } from "./WordEditBar";

export function EditorWorkspace({
  fileName,
  fileSize,
  videoUrl,
  transcript,
  onTranscript,
  template,
  templateId,
  onTemplateId,
  fontSize,
  onFontSize,
  primaryColor,
  onPrimaryColor,
  placement,
  onPlacement,
  maxChars,
  maxWords,
  onMaxChars,
  onMaxWords,
  onVideoReady,
  onNewProject,
  canDownload,
  downloadBlockedReason,
  exporting,
  exportPct,
  exportDetail,
  onDownloadVideo,
  conversionFailed,
  isAudioOnly,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  duration,
}: {
  fileName: string;
  fileSize: number;
  videoUrl: string | null;
  transcript: Transcript;
  onTranscript: (t: Transcript) => void;
  template: CaptionTemplate;
  templateId: string;
  onTemplateId: (id: string) => void;
  fontSize: number;
  onFontSize: (n: number) => void;
  primaryColor: string;
  onPrimaryColor: (c: string) => void;
  placement: CaptionPlacement;
  onPlacement: (p: CaptionPlacement) => void;
  maxChars: number;
  maxWords: number;
  onMaxChars: (n: number) => void;
  onMaxWords: (n: number) => void;
  onVideoReady: (video: HTMLVideoElement, dims: VideoDimensions) => void;
  onNewProject: () => void;
  canDownload: boolean;
  downloadBlockedReason?: string;
  exporting: boolean;
  exportPct: number;
  exportDetail: string;
  onDownloadVideo: () => void;
  conversionFailed: boolean;
  isAudioOnly: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  duration: number;
}) {
  const playerRef = useRef<PlayerApi | null>(null);
  const [activeLineIndex, setActiveLineIndex] = useState(-1);
  const [selectedLineIndex, setSelectedLineIndex] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [favorites, setFavorites] = useState(loadFavoriteTemplateIds);
  const [wordEdit, setWordEdit] = useState<{ line: number; word: number } | null>(null);

  const sortedTemplates = useMemo(() => {
    const fav = new Set(favorites);
    return [...TEMPLATES].sort((a, b) => {
      const af = fav.has(a.id) ? 0 : 1;
      const bf = fav.has(b.id) ? 0 : 1;
      return af - bf || a.name.localeCompare(b.name);
    });
  }, [favorites]);

  useEffect(() => {
    const v = playerRef.current?.video;
    if (!v) return;
    const tick = () => {
      const t = v.currentTime;
      setCurrentTime(t);
      let idx = -1;
      for (let i = 0; i < transcript.lines.length; i++) {
        const line = transcript.lines[i];
        if (t >= line.start && t <= line.end) {
          idx = i;
          break;
        }
      }
      setActiveLineIndex(idx);
    };
    v.addEventListener("timeupdate", tick);
    v.addEventListener("seeked", tick);
    return () => {
      v.removeEventListener("timeupdate", tick);
      v.removeEventListener("seeked", tick);
    };
  }, [transcript.lines, videoUrl]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const v = playerRef.current?.video;
      if (!v) return;

      if (e.code === "Space") {
        e.preventDefault();
        if (v.paused) playerRef.current?.play?.() ?? safePlay(v);
        else v.pause();
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        const next = Math.min(transcript.lines.length - 1, activeLineIndex < 0 ? 0 : activeLineIndex + 1);
        setSelectedLineIndex(next);
        playerRef.current?.seek(transcript.lines[next].start);
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        const prev = Math.max(0, activeLineIndex <= 0 ? 0 : activeLineIndex - 1);
        setSelectedLineIndex(prev);
        playerRef.current?.seek(transcript.lines[prev].start);
      }
      if (e.key === "Enter" && activeLineIndex >= 0) {
        e.preventDefault();
        const line = transcript.lines[activeLineIndex];
        const pair = splitLineAt(line, Math.max(0, Math.floor(line.words.length / 2) - 1));
        if (pair) {
          const lines = [...transcript.lines];
          lines.splice(activeLineIndex, 1, pair[0], pair[1]);
          onTranscript({ ...transcript, lines });
        }
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "z") {
        e.preventDefault();
        if (e.shiftKey) onRedo();
        else onUndo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [transcript, activeLineIndex, onUndo, onRedo, onTranscript]);

  const editingWord: WordCue | null =
    wordEdit && transcript.lines[wordEdit.line]?.words[wordEdit.word]
      ? transcript.lines[wordEdit.line].words[wordEdit.word]
      : null;

  return (
    <div class="editor">
      <header class="editor-topbar">
        <div class="editor-brand">
          <span class="editor-logo">Linepop</span>
        </div>
        <div class="editor-file-meta">
          <strong class="editor-filename" title={fileName}>
            {fileName}
          </strong>
          <span class="editor-file-sub">
            {formatFileSize(fileSize)} · {transcript.lines.length} lines
          </span>
        </div>
        <div class="editor-topbar-actions">
          <button type="button" class="ghost editor-icon-btn" disabled={!canUndo} onClick={onUndo} title="Undo">
            ↶
          </button>
          <button type="button" class="ghost editor-icon-btn" disabled={!canRedo} onClick={onRedo} title="Redo">
            ↷
          </button>
          <button type="button" class="ghost editor-btn-secondary" onClick={onNewProject}>
            New video
          </button>
        </div>
      </header>

      {exporting ? (
        <div class="editor-export-bar" role="status">
          <p>{exportDetail || "Creating your captioned video…"}</p>
          <div class="process-bar">
            <div class="process-bar-fill" style={{ width: `${exportPct}%` }} />
          </div>
        </div>
      ) : null}

      {!exporting && exportDetail && !exportDetail.includes("started") ? (
        <p class="editor-export-error">{exportDetail}</p>
      ) : null}

      <div class="editor-body">
        <aside class="editor-panel editor-panel--script">
          <div class="editor-panel-head editor-panel-head--compact">
            <h2>Script</h2>
          </div>
          <div class="wrap-controls wrap-controls--compact">
            <label>
              Chars
              <input
                type="number"
                min={12}
                max={48}
                value={maxChars}
                onInput={(e) => onMaxChars(Number((e.target as HTMLInputElement).value))}
              />
            </label>
            <label>
              Words
              <input
                type="number"
                min={2}
                max={10}
                value={maxWords}
                onInput={(e) => onMaxWords(Number((e.target as HTMLInputElement).value))}
              />
            </label>
            <button
              type="button"
              class="ghost"
              onClick={() => onTranscript(rewrapTranscript(transcript, { maxChars, maxWords }))}
            >
              Reflow
            </button>
          </div>
          <TranscriptEditor
            transcript={transcript}
            onChange={onTranscript}
            activeLineIndex={activeLineIndex}
            onSeekToLine={(_i, start) => playerRef.current?.seek(Math.max(0, start))}
          />
        </aside>

        <main class="editor-panel editor-panel--canvas">
          <div class="editor-canvas-main">
            {videoUrl ? (
              <>
                <VideoPreview
                  videoUrl={videoUrl}
                  transcript={transcript}
                  template={template}
                  fontSize={fontSize}
                  primaryColor={primaryColor}
                  placement={placement}
                  onVideoReady={onVideoReady}
                  onRegisterPlayer={(api) => {
                    playerRef.current = api;
                  }}
                  onWordClick={(wordIndex) => {
                    if (activeLineIndex < 0) return;
                    setWordEdit({ line: activeLineIndex, word: wordIndex });
                  }}
                />
                {editingWord && wordEdit ? (
                  <WordEditBar
                    word={editingWord}
                    onText={(text) =>
                      onTranscript(updateWord(transcript, wordEdit.line, wordEdit.word, { text }))
                    }
                    onClose={() => setWordEdit(null)}
                  />
                ) : null}
              </>
            ) : (
              <div class="video-wrap video-wrap--empty">
                {conversionFailed ? (
                  <div class="video-placeholder">
                    <p><strong>Could not prepare this video</strong></p>
                  </div>
                ) : isAudioOnly ? (
                  <div class="video-placeholder">
                    <p>Upload a video file to download with captions.</p>
                  </div>
                ) : null}
              </div>
            )}
          </div>
          {videoUrl ? (
            <div class="editor-canvas-tools">
              <MiniTimeline
                transcript={transcript}
                duration={duration}
                currentTime={currentTime}
                selectedLineIndex={selectedLineIndex}
                onSeek={(t) => playerRef.current?.seek(t)}
                onSelectLine={setSelectedLineIndex}
                onTrimLine={(i, start, end) => onTranscript(trimLine(transcript, i, start, end))}
              />
            </div>
          ) : null}
        </main>

        <aside class="editor-panel editor-panel--style">
          <div class="editor-panel-head editor-panel-head--compact">
            <h2>Look</h2>
          </div>
          <div class="editor-panel-scroll">
            <div class="template-grid template-grid--editor">
              {sortedTemplates.map((t) => (
                <div key={t.id} class={`template-card-wrap ${t.id === templateId ? "selected" : ""}`}>
                  <button
                    type="button"
                    class={`template-fav${favorites.includes(t.id) ? " is-on" : ""}`}
                    title="Favorite"
                    onClick={() => {
                      const next = toggleFavorite(t.id, favorites);
                      setFavorites(next);
                      saveFavoriteTemplateIds(next);
                    }}
                  >
                    ★
                  </button>
                  <button
                    type="button"
                    class="template-card"
                    onClick={() => onTemplateId(t.id)}
                  >
                    <span class={`template-swatch ${t.styleClass || "template-swatch--default"}`}>
                      Aa
                    </span>
                    <strong>{t.name}</strong>
                  </button>
                </div>
              ))}
            </div>
            <div class="controls controls--stacked">
              <label>
                Font size
                <input
                  type="range"
                  min={28}
                  max={80}
                  value={fontSize}
                  onInput={(e) => onFontSize(Number((e.target as HTMLInputElement).value))}
                />
              </label>
              <label>
                Color
                <input
                  type="color"
                  value={primaryColor}
                  onInput={(e) => onPrimaryColor((e.target as HTMLInputElement).value)}
                />
              </label>
              <label>
                Position
                <select
                  value={placement}
                  onChange={(e) =>
                    onPlacement((e.target as HTMLSelectElement).value as CaptionPlacement)
                  }
                >
                  <option value="bottom">Bottom</option>
                  <option value="middle">Middle</option>
                  <option value="top">Top</option>
                </select>
              </label>
            </div>
          </div>
        </aside>
      </div>

      <footer class="editor-float-bar">
        <button
          type="button"
          class="ghost editor-float-play"
          onClick={() => {
            playerRef.current?.seek(0);
            playerRef.current?.play?.() ?? safePlay(playerRef.current?.video);
          }}
        >
          ▶ Play
        </button>
        <button
          type="button"
          class="editor-btn-download editor-float-download"
          disabled={!canDownload || exporting || transcript.lines.length === 0}
          onClick={onDownloadVideo}
          title={downloadBlockedReason}
        >
          {exporting ? `Preparing… ${exportPct}%` : "Download video"}
        </button>
      </footer>
    </div>
  );
}

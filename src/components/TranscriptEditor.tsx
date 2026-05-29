import { useCallback, useRef, useState } from "preact/hooks";
import type { Transcript } from "../core/transcript";
import {
  applyTranscriptScript,
  insertLines,
  splitLineAt,
  transcriptToScript,
} from "../core/transcript-edit";

function lineIndexAtCaret(textarea: HTMLTextAreaElement): number {
  const pos = textarea.selectionStart ?? 0;
  return textarea.value.slice(0, pos).split("\n").length - 1;
}

export function TranscriptEditor({
  transcript,
  onChange,
  onSeekToLine,
  activeLineIndex = -1,
}: {
  transcript: Transcript;
  onChange: (next: Transcript) => void;
  onSeekToLine?: (index: number, startSec: number) => void;
  activeLineIndex?: number;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const script = transcriptToScript(transcript);
  const [focusLine, setFocusLine] = useState<number | null>(null);

  const syncFocusFromCaret = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    const idx = lineIndexAtCaret(el);
    setFocusLine(idx >= 0 && idx < transcript.lines.length ? idx : null);
  }, [transcript.lines.length]);

  const focused =
    focusLine !== null && focusLine >= 0 && focusLine < transcript.lines.length
      ? transcript.lines[focusLine]
      : null;
  const focusedIndex = focusLine ?? activeLineIndex;

  return (
    <div class="transcript-editor transcript-editor--simple">
      <p class="transcript-editor-hint">
        One caption per line. Press <kbd>Enter</kbd> to start a new line.
      </p>
      <textarea
        ref={textareaRef}
        class="transcript-script"
        value={script}
        spellcheck
        onInput={(e) => {
          const el = e.target as HTMLTextAreaElement;
          onChange(applyTranscriptScript(transcript, el.value));
          syncFocusFromCaret();
        }}
        onClick={syncFocusFromCaret}
        onKeyUp={syncFocusFromCaret}
      />

      {focused && focusedIndex >= 0 ? (
        <div class="transcript-line-detail">
          <button
            type="button"
            class="transcript-time transcript-time-btn"
            onClick={() => onSeekToLine?.(focusedIndex, focused.start)}
          >
            {focused.start.toFixed(1)}s – {focused.end.toFixed(1)}s · Jump
          </button>
          {focused.words.length > 1 ? (
            <label class="split-label split-label--inline">
              Split after
              <select
                onChange={(e) => {
                  const idx = Number((e.target as HTMLSelectElement).value);
                  if (Number.isNaN(idx)) return;
                  const pair = splitLineAt(focused, idx);
                  if (!pair) return;
                  const next = insertLines(transcript, focusedIndex, pair);
                  onChange(next);
                  (e.target as HTMLSelectElement).value = "";
                }}
              >
                <option value="">word…</option>
                {focused.words.slice(0, -1).map((w, wi) => (
                  <option value={wi} key={wi}>
                    {wi + 1}: {w.text}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <button
              type="button"
              class="ghost transcript-split-mid"
              onClick={() => {
                const mid = Math.max(0, Math.floor(focused.words.length / 2) - 1);
                const pair = splitLineAt(focused, mid);
                if (pair) onChange(insertLines(transcript, focusedIndex, pair));
              }}
            >
              Split line
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
}

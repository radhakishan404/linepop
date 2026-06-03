import { formatFileSize } from "../core/format";
import type { LinepopDraft } from "../core/drafts";

function formatWhen(ms: number): string {
  return new Date(ms).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function DraftsPanel({
  drafts,
  onRestore,
  onDelete,
  onClearAll,
}: {
  drafts: LinepopDraft[];
  onRestore: (draft: LinepopDraft) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}) {
  if (drafts.length === 0) return null;

  return (
    <div class="drafts-panel">
      <div class="drafts-head">
        <h2>Saved drafts</h2>
        <button type="button" class="ghost drafts-clear-all" onClick={onClearAll}>
          Clear all drafts
        </button>
      </div>
      <p class="drafts-lead">
        Captions are stored on this device. Re-upload the <strong>same file</strong> to edit again
        without re-transcribing.
      </p>
      <ul class="drafts-list">
        {drafts.map((d) => (
          <li key={d.id} class="drafts-item">
            <div class="drafts-item-main">
              <strong title={d.fileName}>{d.fileName}</strong>
              <span class="drafts-item-meta">
                {d.mediaIntent === "audio" ? "Audio" : "Video"} · {d.lineCount} lines
                {d.fileSizeBytes > 0 ? ` · ${formatFileSize(d.fileSizeBytes)}` : ""} ·{" "}
                {formatWhen(d.savedAt)}
              </span>
            </div>
            <div class="drafts-item-actions">
              <button type="button" class="ghost" onClick={() => onRestore(d)}>
                Continue
              </button>
              <button type="button" class="ghost drafts-delete" onClick={() => onDelete(d.id)}>
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ActiveFileBar({
  fileName,
  fileSize,
  phaseLabel,
  onClear,
  canClear,
}: {
  fileName: string;
  fileSize: number;
  phaseLabel: string;
  onClear: () => void;
  canClear: boolean;
}) {
  return (
    <div class="active-file-bar">
      <div class="active-file-info">
        <span class="active-file-label">{phaseLabel}</span>
        <strong class="active-file-name" title={fileName}>
          {fileName}
        </strong>
        <span class="active-file-size">{formatFileSize(fileSize)}</span>
      </div>
      {canClear ? (
        <button type="button" class="ghost active-file-clear" onClick={onClear}>
          Clear &amp; cancel
        </button>
      ) : null}
    </div>
  );
}

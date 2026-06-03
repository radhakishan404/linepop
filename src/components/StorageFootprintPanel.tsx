import { useEffect, useState } from "preact/hooks";
import { formatFileSize } from "../core/format";
import {
  snapshotFootprint,
  type FootprintSnapshot,
  type SessionFootprintInput,
} from "../core/session-footprint";

export function StorageFootprintPanel({
  input,
  compact,
}: {
  input: SessionFootprintInput;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(!compact);
  const [snap, setSnap] = useState<FootprintSnapshot | null>(null);

  useEffect(() => {
    let cancelled = false;
    const tick = async () => {
      const next = await snapshotFootprint(input);
      if (!cancelled) setSnap(next);
    };
    void tick();
    const id = window.setInterval(() => void tick(), 4000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [
    input.fileSize,
    input.convertedBlobSize,
    input.transcriptJsonBytes,
    input.draftsBytes,
  ]);

  if (!snap) return null;

  return (
    <div class={`footprint${compact ? " footprint--compact" : ""}`}>
      <button
        type="button"
        class="footprint-toggle"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span class="footprint-toggle-title">This tab · storage</span>
        <span class="footprint-toggle-summary">
          Session ~{snap.sessionLabel}
          {snap.heapUsed != null ? ` · heap ${formatFileSize(snap.heapUsed)}` : ""}
        </span>
      </button>
      {open ? (
        <div class="footprint-body">
          <dl class="footprint-stats">
            <div>
              <dt>Current upload + blobs</dt>
              <dd>
                {input.fileSize > 0 ? formatFileSize(input.fileSize) : "—"}
                {input.convertedBlobSize > 0
                  ? ` + ${formatFileSize(input.convertedBlobSize)} converted`
                  : ""}
              </dd>
            </div>
            <div>
              <dt>Linepop session (tracked)</dt>
              <dd>{snap.sessionLabel} — file, preview blobs, captions JSON, drafts</dd>
            </div>
            <div>
              <dt>Browser storage (this site)</dt>
              <dd>{snap.storageLabel}</dd>
            </div>
            <div>
              <dt>JavaScript heap (Chrome)</dt>
              <dd>{snap.heapLabel}</dd>
            </div>
            <div>
              <dt>Tab memory estimate</dt>
              <dd>{snap.tabMemoryLabel}</dd>
            </div>
          </dl>
          <p class="footprint-note">
            Whisper models live in browser cache (included in site storage). Exact tab RAM is shown in
            Chrome’s <strong>Task Manager</strong> (menu → More tools → Task Manager).
          </p>
        </div>
      ) : null}
    </div>
  );
}

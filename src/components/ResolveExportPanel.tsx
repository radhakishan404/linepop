import type { CaptionTemplate } from "../core/presets";

export type ResolveExportKind =
  | "srt"
  | "srt-words"
  | "ass"
  | "vtt"
  | "json";

export function ResolveExportPanel({
  template,
  onExport,
  disabled,
}: {
  template: CaptionTemplate;
  onExport: (kind: ResolveExportKind) => void;
  disabled?: boolean;
}) {
  return (
    <div class="resolve-export">
      <h3 class="resolve-export-title">Export for DaVinci Resolve</h3>
      <p class="resolve-export-lead">
        Import on the <strong>Edit</strong> page:{" "}
        <em>File → Import → Subtitle</em> (or drag the file into the Media Pool). Match your
        timeline frame rate to the source audio.
      </p>

      <div class="resolve-export-actions">
        <button
          type="button"
          class="resolve-export-btn resolve-export-btn--primary"
          disabled={disabled}
          onClick={() => onExport("srt")}
        >
          Download .SRT
          <span class="resolve-export-btn-sub">Recommended · line captions</span>
        </button>
        <button
          type="button"
          class="resolve-export-btn"
          disabled={disabled}
          onClick={() => onExport("srt-words")}
        >
          Download word-level .SRT
          <span class="resolve-export-btn-sub">One cue per word · precise cuts</span>
        </button>
        <button
          type="button"
          class="resolve-export-btn"
          disabled={disabled}
          onClick={() => onExport("ass")}
        >
          Download .ASS
          <span class="resolve-export-btn-sub">
            Styles, fades{template.wordByWord ? ", karaoke \\k" : ""} · test in Resolve
          </span>
        </button>
        <button
          type="button"
          class="resolve-export-btn resolve-export-btn--ghost"
          disabled={disabled}
          onClick={() => onExport("vtt")}
        >
          WebVTT (.vtt)
        </button>
        <button
          type="button"
          class="resolve-export-btn resolve-export-btn--ghost"
          disabled={disabled}
          onClick={() => onExport("json")}
        >
          Transcript JSON
        </button>
      </div>

      <details class="resolve-export-help">
        <summary>What Resolve supports vs. what to do in Resolve</summary>
        <ul>
          <li>
            <strong>SRT</strong> — Most reliable. Plain text + timing. Use Text+ or Fusion for
            motion after import.
          </li>
          <li>
            <strong>Word-level SRT</strong> — Many short cues; easier to nudge individual words on
            the timeline.
          </li>
          <li>
            <strong>ASS</strong> — May keep font, outline, fade (<code>\fad</code>), and karaoke
            highlights; support varies by Resolve version — always keep an SRT backup.
          </li>
          <li>
            <strong>Heavy animation</strong> (bounce, glow, 3D) — Build in Resolve with templates;
            Linepop ASS gives you timed text and light motion hints, not Fusion comps.
          </li>
        </ul>
      </details>
    </div>
  );
}

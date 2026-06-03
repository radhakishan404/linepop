export type MediaIntent = "video" | "audio";

export function MediaIntentChooser({
  value,
  onChange,
  disabled,
}: {
  value: MediaIntent | null;
  onChange: (intent: MediaIntent) => void;
  disabled?: boolean;
}) {
  return (
    <div class="media-intent" role="group" aria-label="What are you uploading?">
      <button
        type="button"
        class={`media-intent-card${value === "video" ? " is-selected" : ""}`}
        disabled={disabled}
        onClick={() => onChange("video")}
      >
        <span class="media-intent-icon" aria-hidden="true">
          ▶
        </span>
        <strong>Video</strong>
        <span class="media-intent-desc">
          Transcribe, style, and download an MP4 with burned-in captions.
        </span>
      </button>
      <button
        type="button"
        class={`media-intent-card${value === "audio" ? " is-selected" : ""}`}
        disabled={disabled}
        onClick={() => onChange("audio")}
      >
        <span class="media-intent-icon" aria-hidden="true">
          ♪
        </span>
        <strong>Audio</strong>
        <span class="media-intent-desc">
          Fast path for WAV/MP3/M4A (no FFmpeg). Export SRT/ASS for DaVinci Resolve.
        </span>
      </button>
    </div>
  );
}

export function PreviewVerifyBar({
  previewLook,
  onPreviewLook,
  verified,
  onVerified,
  onPlayFromStart,
  duration,
  canMotionPreview = true,
}: {
  previewLook: "studio" | "download";
  onPreviewLook: (mode: "studio" | "download") => void;
  verified: boolean;
  onVerified: (v: boolean) => void;
  onPlayFromStart: () => void;
  duration: number;
  canMotionPreview?: boolean;
}) {
  return (
    <div class="preview-verify">
      <div class="preview-verify-tabs" role="tablist" aria-label="Preview mode">
        <button
          type="button"
          role="tab"
          aria-selected={previewLook === "studio"}
          class={previewLook === "studio" ? "active" : ""}
          onClick={() => onPreviewLook("studio")}
        >
          Edit preview
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={previewLook === "download"}
          class={previewLook === "download" ? "active" : ""}
          disabled={!canMotionPreview}
          title={
            canMotionPreview
              ? "Optional motion preview (uses extra RAM)"
              : "Disabled for large videos — use Edit preview"
          }
          onClick={() => onPreviewLook("download")}
        >
          Motion (optional)
        </button>
      </div>

      <p class="preview-verify-copy">
        {previewLook === "studio" ? (
          <>
            Video preview is on by default. Check timing and text, then confirm before download.
            {!canMotionPreview ? " Motion preview is off for large files." : null}
          </>
        ) : (
          <>Optional Remotion motion preview — uses extra RAM. Download still uses FFmpeg.</>
        )}
      </p>

      <div class="preview-verify-actions">
        <button type="button" class="ghost" onClick={onPlayFromStart}>
          ▶ Play from start
          {duration > 0 ? ` (${Math.round(duration)}s)` : ""}
        </button>
        <label class="preview-verify-check">
          <input
            type="checkbox"
            checked={verified}
            onChange={(e) => onVerified((e.target as HTMLInputElement).checked)}
          />
          Captions look correct — ready to download
        </label>
      </div>
    </div>
  );
}

import type { CaptionPlacement, CaptionTemplate } from "../core/presets";

export function ResolveCaptionPreview({
  lineText,
  template,
  fontSize,
  primaryColor,
  placement,
}: {
  lineText: string;
  template: CaptionTemplate;
  fontSize: number;
  primaryColor: string;
  placement: CaptionPlacement;
}) {
  const y =
    placement === "top" ? "flex-start" : placement === "middle" ? "center" : "flex-end";

  const pad = placement === "top" ? "18% 8% 0" : placement === "middle" ? "0 8%" : "0 8% 16%";

  return (
    <div class="resolve-caption-stage" aria-hidden="true">
      <div class="resolve-caption-stage-label">ASS preview (approx.)</div>
      <div
        class="resolve-caption-stage-inner"
        style={{ justifyContent: y, padding: pad }}
      >
        <p
          class="resolve-caption-line"
          style={{
            fontFamily: `${template.fontFamily}, sans-serif`,
            fontWeight: template.fontWeight,
            fontStyle: template.italic ? "italic" : "normal",
            fontSize: `${Math.round(fontSize * 0.55)}px`,
            color: primaryColor,
            textTransform: template.uppercase ? "uppercase" : "none",
            background: template.lineBg ?? "transparent",
            WebkitTextStroke: template.outline > 0 ? `${Math.min(2, template.outline)}px #000` : undefined,
            textShadow:
              template.shadow > 0 ? "0 2px 8px rgba(0,0,0,0.85)" : undefined,
          }}
        >
          {lineText || "Caption preview while audio plays…"}
        </p>
      </div>
    </div>
  );
}

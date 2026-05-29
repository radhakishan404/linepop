import type { CaptionPlacement, CaptionTemplate, TemplateOptions } from "./presets";
import type { Transcript } from "./transcript";

function escapeDrawtext(text: string): string {
  return text
    .replace(/\\/g, "\\\\\\\\")
    .replace(/'/g, "\u2019")
    .replace(/:/g, "\\\\:")
    .replace(/%/g, "%%")
    .replace(/\n/g, " ");
}

function yExpr(placement: CaptionPlacement): string {
  if (placement === "top") return "80";
  if (placement === "middle") return "(h-text_h)/2";
  return "h-text_h-60";
}

function hexToDrawColor(hex: string): string {
  return hex.replace("#", "0x");
}

export function buildDrawtextFilterChain(
  transcript: Transcript,
  template: CaptionTemplate,
  options: TemplateOptions,
): string {
  const y = yExpr(options.placement);
  const size = Math.round(options.fontSize * 0.72);
  const color = hexToDrawColor(options.primaryColor);
  const border = Math.max(2, Math.round(template.outline));

  const parts = transcript.lines.map((line) => {
    const text = escapeDrawtext(line.text);
    const start = line.start.toFixed(3);
    const end = line.end.toFixed(3);
    return (
      `drawtext=` +
      `text='${text}'` +
      `:enable='between(t\\,${start}\\,${end})'` +
      `:x=(w-text_w)/2:y=${y}` +
      `:fontsize=${size}` +
      `:fontcolor=${color}` +
      `:borderw=${border}:bordercolor=black` +
      `:shadowcolor=black@0.45:shadowx=2:shadowy=2`
    );
  });

  return parts.join(",");
}

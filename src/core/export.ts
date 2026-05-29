export function downloadBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadText(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export async function downloadAll(
  baseName: string,
  ass: string,
  srt: string,
  transcriptJson: string,
): Promise<void> {
  downloadText(`${baseName}.ass`, ass, "text/plain");
  downloadText(`${baseName}.srt`, srt, "application/x-subrip");
  downloadText(`${baseName}.transcript.json`, transcriptJson, "application/json");
}

export function ffmpegBurnCommand(assFilename: string): string {
  return `ffmpeg -i input.mp4 -vf "ass=${assFilename}" -c:a copy output.mp4`;
}

/** Avoid "Uncaught (in promise)" when autoplay or decode blocks play(). */
export function safePlay(video: HTMLVideoElement | null | undefined): void {
  if (!video) return;
  try {
    const result = video.play();
    if (result !== undefined && typeof result.then === "function") {
      result.catch(() => {
        /* ignored: user gesture required, empty src, or decode error */
      });
    }
  } catch {
    /* sync throw */
  }
}

export async function readFileWithProgress(
  file: File,
  onProgress: (loaded: number, total: number) => void,
): Promise<Uint8Array> {
  const total = file.size;
  if (total === 0) return new Uint8Array();

  if (typeof file.stream === "function") {
    const reader = file.stream().getReader();
    const chunks: Uint8Array[] = [];
    let loaded = 0;

    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        loaded += value.length;
        onProgress(loaded, total);
      }
    }

    const out = new Uint8Array(loaded);
    let offset = 0;
    for (const chunk of chunks) {
      out.set(chunk, offset);
      offset += chunk.length;
    }
    return out;
  }

  onProgress(0, total);
  const buf = await file.arrayBuffer();
  onProgress(total, total);
  return new Uint8Array(buf);
}

/** Keeps UI alive during long sync work by ticking estimated progress. */
export function startHeartbeat(
  tick: (percent: number, detail: string) => void,
  options: {
    from: number;
    to: number;
    detail: string;
    /** Rough ms for this phase */
    estimateMs: number;
  },
): () => void {
  const start = performance.now();
  const span = options.to - options.from;

  const id = window.setInterval(() => {
    const elapsed = performance.now() - start;
    const ratio = Math.min(0.92, elapsed / options.estimateMs);
    tick(
      options.from + span * ratio,
      `${options.detail} (${Math.round(elapsed / 1000)}s elapsed)`,
    );
  }, 400);

  return () => window.clearInterval(id);
}

export async function yieldToUi(): Promise<void> {
  await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
}

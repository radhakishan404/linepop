import { formatFileSize } from "./format";

export interface SessionFootprintInput {
  fileSize: number;
  convertedBlobSize: number;
  transcriptJsonBytes: number;
  draftsBytes: number;
}

export interface FootprintSnapshot {
  sessionBytes: number;
  sessionLabel: string;
  storageUsed: number | null;
  storageQuota: number | null;
  storageLabel: string;
  heapUsed: number | null;
  heapTotal: number | null;
  heapLimit: number | null;
  heapLabel: string;
  tabMemoryBytes: number | null;
  tabMemoryLabel: string;
  updatedAt: number;
}

export function estimateSessionBytes(input: SessionFootprintInput): number {
  return (
    input.fileSize +
    input.convertedBlobSize +
    input.transcriptJsonBytes +
    input.draftsBytes
  );
}

export function readChromeJsHeap(): {
  used: number;
  total: number;
  limit: number;
} | null {
  const perf = performance as Performance & {
    memory?: { usedJSHeapSize: number; totalJSHeapSize: number; jsHeapSizeLimit: number };
  };
  if (!perf.memory) return null;
  return {
    used: perf.memory.usedJSHeapSize,
    total: perf.memory.totalJSHeapSize,
    limit: perf.memory.jsHeapSizeLimit,
  };
}

export async function measureTabMemoryBytes(): Promise<number | null> {
  const perf = performance as Performance & {
    measureUserAgentSpecificMemory?: () => Promise<{ bytes: number }>;
  };
  if (typeof perf.measureUserAgentSpecificMemory !== "function") return null;
  try {
    const r = await perf.measureUserAgentSpecificMemory();
    return typeof r.bytes === "number" ? r.bytes : null;
  } catch {
    return null;
  }
}

export async function snapshotFootprint(
  input: SessionFootprintInput,
): Promise<FootprintSnapshot> {
  const sessionBytes = estimateSessionBytes(input);
  let storageUsed: number | null = null;
  let storageQuota: number | null = null;
  if (navigator.storage?.estimate) {
    try {
      const est = await navigator.storage.estimate();
      storageUsed = est.usage ?? null;
      storageQuota = est.quota ?? null;
    } catch {
      /* noop */
    }
  }

  const heap = readChromeJsHeap();
  const tabMemoryBytes = await measureTabMemoryBytes();

  return {
    sessionBytes,
    sessionLabel: formatFileSize(sessionBytes),
    storageUsed,
    storageQuota,
    storageLabel:
      storageUsed != null && storageQuota != null
        ? `${formatFileSize(storageUsed)} / ${formatFileSize(storageQuota)} (models cache + drafts)`
        : "Unavailable in this browser",
    heapUsed: heap?.used ?? null,
    heapTotal: heap?.total ?? null,
    heapLimit: heap?.limit ?? null,
    heapLabel: heap
      ? `${formatFileSize(heap.used)} JS heap · limit ${formatFileSize(heap.limit)}`
      : "JS heap stats need Chrome (not exact tab RAM)",
    tabMemoryBytes,
    tabMemoryLabel:
      tabMemoryBytes != null
        ? `${formatFileSize(tabMemoryBytes)} (Chrome measureUserAgentSpecificMemory)`
        : "Tab RAM: open Chrome Task Manager (Shift+Esc) for exact MB",
    updatedAt: Date.now(),
  };
}

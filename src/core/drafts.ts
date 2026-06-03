import type { CaptionPlacement } from "./presets";
import type { SpeechMode, Transcript } from "./transcript";

export interface LinepopDraft {
  id: string;
  version: 1;
  savedAt: number;
  fileName: string;
  fileSizeBytes: number;
  mediaIntent: "video" | "audio";
  mode: SpeechMode;
  transcript: Transcript;
  templateId: string;
  fontSize: number;
  primaryColor: string;
  placement: CaptionPlacement;
  maxChars: number;
  maxWords: number;
  favoriteTemplateIds: string[];
  lineCount: number;
}

const LIST_KEY = "linepop_drafts_v1";
const LEGACY_KEY = "linepop_project_v1";
const MAX_DRAFTS = 10;

function readAll(): LinepopDraft[] {
  migrateLegacy();
  try {
    const raw = localStorage.getItem(LIST_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw) as LinepopDraft[];
    return Array.isArray(list) ? list.filter((d) => d.version === 1 && d.transcript?.lines) : [];
  } catch {
    return [];
  }
}

function writeAll(list: LinepopDraft[]): void {
  try {
    localStorage.setItem(LIST_KEY, JSON.stringify(list.slice(0, MAX_DRAFTS)));
  } catch {
    /* quota */
  }
}

function migrateLegacy(): void {
  try {
    if (localStorage.getItem(LIST_KEY)) return;
    const raw = localStorage.getItem(LEGACY_KEY);
    if (!raw) return;
    const p = JSON.parse(raw) as {
      fileName: string;
      mode: SpeechMode;
      transcript: Transcript;
      templateId: string;
      fontSize: number;
      primaryColor: string;
      placement: CaptionPlacement;
      maxChars: number;
      maxWords: number;
      favoriteTemplateIds: string[];
      savedAt?: number;
    };
    if (!p.transcript?.lines) return;
    const draft: LinepopDraft = {
      id: crypto.randomUUID(),
      version: 1,
      savedAt: p.savedAt ?? Date.now(),
      fileName: p.fileName,
      fileSizeBytes: 0,
      mediaIntent: "video",
      mode: p.mode,
      transcript: p.transcript,
      templateId: p.templateId,
      fontSize: p.fontSize,
      primaryColor: p.primaryColor,
      placement: p.placement,
      maxChars: p.maxChars,
      maxWords: p.maxWords,
      favoriteTemplateIds: p.favoriteTemplateIds ?? [],
      lineCount: p.transcript.lines.length,
    };
    writeAll([draft]);
    localStorage.removeItem(LEGACY_KEY);
  } catch {
    /* noop */
  }
}

export function listDrafts(): LinepopDraft[] {
  return readAll().sort((a, b) => b.savedAt - a.savedAt);
}

export function getDraft(id: string): LinepopDraft | null {
  return readAll().find((d) => d.id === id) ?? null;
}

export function upsertDraft(
  data: Omit<LinepopDraft, "id" | "version" | "savedAt" | "lineCount"> & { id?: string },
): LinepopDraft {
  const list = readAll();
  const lineCount = data.transcript.lines.length;
  const existingIdx = data.id
    ? list.findIndex((d) => d.id === data.id)
    : list.findIndex((d) => d.fileName === data.fileName && d.fileSizeBytes === data.fileSizeBytes);

  const draft: LinepopDraft = {
    id: data.id ?? (existingIdx >= 0 ? list[existingIdx].id : crypto.randomUUID()),
    version: 1,
    savedAt: Date.now(),
    lineCount,
    ...data,
  };

  if (existingIdx >= 0) list[existingIdx] = draft;
  else list.unshift(draft);

  writeAll(list);
  return draft;
}

export function deleteDraft(id: string): void {
  writeAll(readAll().filter((d) => d.id !== id));
}

export function clearAllDrafts(): void {
  try {
    localStorage.removeItem(LIST_KEY);
    localStorage.removeItem(LEGACY_KEY);
  } catch {
    /* noop */
  }
}

export function draftStorageBytes(): number {
  try {
    const raw = localStorage.getItem(LIST_KEY);
    return raw ? new Blob([raw]).size : 0;
  } catch {
    return 0;
  }
}

/** @deprecated use listDrafts */
export function loadProject(): LinepopDraft | null {
  return listDrafts()[0] ?? null;
}

/** @deprecated use upsertDraft */
export function saveProject(data: Omit<LinepopDraft, "id" | "version" | "savedAt" | "lineCount" | "mediaIntent" | "fileSizeBytes"> & { mediaIntent?: "video" | "audio"; fileSizeBytes?: number }): void {
  upsertDraft({
    fileName: data.fileName,
    fileSizeBytes: data.fileSizeBytes ?? 0,
    mediaIntent: data.mediaIntent ?? "video",
    mode: data.mode,
    transcript: data.transcript,
    templateId: data.templateId,
    fontSize: data.fontSize,
    primaryColor: data.primaryColor,
    placement: data.placement,
    maxChars: data.maxChars,
    maxWords: data.maxWords,
    favoriteTemplateIds: data.favoriteTemplateIds,
  });
}

export function clearProject(): void {
  clearAllDrafts();
}

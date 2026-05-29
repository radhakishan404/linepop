import type { CaptionPlacement } from "./presets";
import type { SpeechMode, Transcript } from "./transcript";

export interface SavedProject {
  version: 1;
  savedAt: number;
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
}

const KEY = "linepop_project_v1";

export function saveProject(data: Omit<SavedProject, "version" | "savedAt">): void {
  try {
    const payload: SavedProject = { version: 1, savedAt: Date.now(), ...data };
    localStorage.setItem(KEY, JSON.stringify(payload));
  } catch {
    /* quota */
  }
}

export function loadProject(): SavedProject | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as SavedProject;
    if (p.version !== 1 || !p.transcript?.lines) return null;
    return p;
  } catch {
    return null;
  }
}

export function clearProject(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* noop */
  }
}

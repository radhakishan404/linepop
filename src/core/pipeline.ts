export type StepId =
  | "upload"
  | "prepare"
  | "model"
  | "transcribe"
  | "captions"
  | "convert";

export type StepStatus = "pending" | "active" | "done" | "error" | "skipped";

export interface StepState {
  id: StepId;
  label: string;
  status: StepStatus;
  percent: number;
  detail: string;
}

export const STEP_ORDER: StepId[] = [
  "upload",
  "prepare",
  "model",
  "transcribe",
  "captions",
  "convert",
];

const STEP_LABELS: Record<StepId, string> = {
  upload: "File received",
  prepare: "Prepare audio",
  model: "Load speech model",
  transcribe: "Transcribe speech",
  captions: "Build caption lines",
  convert: "Convert video for preview",
};

const STEP_WEIGHT: Record<StepId, number> = {
  upload: 4,
  prepare: 30,
  model: 18,
  transcribe: 18,
  captions: 5,
  convert: 25,
};

export function createInitialSteps(): StepState[] {
  return STEP_ORDER.map((id) => ({
    id,
    label: STEP_LABELS[id],
    status: "pending" as StepStatus,
    percent: 0,
    detail: "",
  }));
}

export function overallFromSteps(steps: StepState[]): number {
  let total = 0;
  for (const id of STEP_ORDER) {
    const step = steps.find((s) => s.id === id);
    if (!step) continue;
    const weight = STEP_WEIGHT[id];
    if (step.status === "done" || step.status === "skipped") total += weight;
    else if (step.status === "active") total += (weight * step.percent) / 100;
  }
  return Math.min(100, Math.round(total));
}

export function patchStep(
  steps: StepState[],
  id: StepId,
  patch: Partial<Omit<StepState, "id" | "label">>,
): StepState[] {
  return steps.map((s) => (s.id === id ? { ...s, ...patch } : s));
}

export function activateStep(steps: StepState[], id: StepId): StepState[] {
  const idx = STEP_ORDER.indexOf(id);
  return steps.map((s) => {
    const sIdx = STEP_ORDER.indexOf(s.id);
    if (sIdx < idx && s.status !== "done" && s.status !== "skipped") {
      return { ...s, status: "done" as StepStatus, percent: 100 };
    }
    if (s.id === id) {
      return { ...s, status: "active" as StepStatus, percent: s.percent || 0 };
    }
    if (sIdx > idx && s.status === "active") {
      return { ...s, status: "pending" as StepStatus, percent: 0, detail: "" };
    }
    return s;
  });
}

export type PipelineReporter = (
  id: StepId,
  patch: Partial<Omit<StepState, "id" | "label">>,
) => void;

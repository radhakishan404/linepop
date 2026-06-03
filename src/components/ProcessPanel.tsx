import type { StepState } from "../core/pipeline";
import { overallFromSteps, STEP_ORDER } from "../core/pipeline";

export function ProcessPanel({
  steps,
  fileName,
  fileSizeLabel,
  onCancel,
}: {
  steps: StepState[];
  fileName?: string;
  fileSizeLabel?: string;
  onCancel?: () => void;
}) {
  const overall = overallFromSteps(steps);
  const active = steps.find((s) => s.status === "active");
  const detail = active?.detail || steps.find((s) => s.status === "done" && s.detail)?.detail || "";

  return (
    <div class="process-panel" role="status" aria-live="polite">
      <div class="process-head">
        <span class="process-title">Processing</span>
        <span class="process-pct">{overall}%</span>
      </div>
      <div class="process-bar" aria-valuenow={overall} aria-valuemin={0} aria-valuemax={100}>
        <div class="process-bar-fill" style={{ width: `${overall}%` }} />
      </div>
      {detail ? <p class="process-detail">{detail}</p> : null}
      {onCancel ? (
        <button type="button" class="ghost process-cancel" onClick={onCancel}>
          Clear file &amp; stop processing
        </button>
      ) : null}
      <ol class="process-steps">
        {STEP_ORDER.map((id) => {
          const step = steps.find((s) => s.id === id)!;
          return (
            <li
              key={id}
              class={`process-step process-step--${step.status}`}
            >
              <span class="process-step-icon" aria-hidden="true">
                {step.status === "done" ? "✓" : step.status === "active" ? "●" : step.status === "error" ? "!" : step.status === "skipped" ? "–" : "○"}
              </span>
              <span class="process-step-body">
                <span class="process-step-label">{step.label}</span>
                {step.id === "upload" && fileName ? (
                  <span class="process-step-meta">
                    {fileName}
                    {fileSizeLabel ? ` · ${fileSizeLabel}` : ""}
                  </span>
                ) : null}
                {step.status === "active" && step.percent > 0 && step.id !== "upload" ? (
                  <span class="process-step-meta">{Math.round(step.percent)}% in this step</span>
                ) : null}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

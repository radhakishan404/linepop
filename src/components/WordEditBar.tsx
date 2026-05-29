import type { WordCue } from "../core/transcript";

export function WordEditBar({
  word,
  onText,
  onClose,
}: {
  word: WordCue;
  onText: (text: string) => void;
  onClose: () => void;
}) {
  return (
    <div class="word-edit-bar">
      <label>
        Word
        <input
          type="text"
          value={word.text}
          onInput={(e) => onText((e.target as HTMLInputElement).value)}
        />
      </label>
      <button type="button" class="ghost" onClick={onClose}>
        Done
      </button>
    </div>
  );
}

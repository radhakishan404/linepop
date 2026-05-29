import { useCallback, useState } from "preact/hooks";

const MAX = 40;

type Stack<T> = { past: T[]; present: T; future: T[] };

export function useHistory<T>(initial: T) {
  const [stack, setStack] = useState<Stack<T>>({
    past: [],
    present: initial,
    future: [],
  });

  const set = useCallback((next: T | ((prev: T) => T)) => {
    setStack((s) => {
      const resolved =
        typeof next === "function" ? (next as (p: T) => T)(s.present) : next;
      if (Object.is(resolved, s.present)) return s;
      return {
        past: [...s.past.slice(-(MAX - 1)), s.present],
        present: resolved,
        future: [],
      };
    });
  }, []);

  const undo = useCallback(() => {
    setStack((s) => {
      if (s.past.length === 0) return s;
      const previous = s.past[s.past.length - 1];
      return {
        past: s.past.slice(0, -1),
        present: previous,
        future: [s.present, ...s.future],
      };
    });
  }, []);

  const redo = useCallback(() => {
    setStack((s) => {
      if (s.future.length === 0) return s;
      const next = s.future[0];
      return {
        past: [...s.past, s.present],
        present: next,
        future: s.future.slice(1),
      };
    });
  }, []);

  const reset = useCallback((initial: T) => {
    setStack({ past: [], present: initial, future: [] });
  }, []);

  return {
    value: stack.present,
    set,
    reset,
    undo,
    redo,
    canUndo: stack.past.length > 0,
    canRedo: stack.future.length > 0,
  };
}

import s from "./NumberField.module.css";

/** One less or one more. The keys do the same where it's used, so to a screen reader there is one field and no buttons. */
export function Step({ by, isOff, onStep }: { by: 1 | -1; isOff: boolean; onStep: (by: number) => void }) {
  return (
    <button type="button" tabIndex={-1} aria-hidden="true" disabled={isOff} className={s.step} onPointerDown={(e) => e.preventDefault()} onClick={() => onStep(by)}>
      <svg viewBox="0 0 12 12"><path d={by > 0 ? "M2 6h8M6 2v8" : "M2 6h8"} /></svg>
    </button>
  );
}

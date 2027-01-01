"use client";
import { cx } from "../cx";
import button from "../Button/Button.module.css";
import { frame } from "../Frame/Frame";
import s from "./FileButton.module.css";

export type FileButtonProps = { children: string; /** File endings, such as ".json". */ accept: string; onFile: (file: File) => void; isDisabled?: boolean };

/** Looks like a button, and is the browser's own way to choose a file. */
export function FileButton({ children, accept, onFile, isDisabled }: FileButtonProps) {
  return (
    <label data-surface="button" className={cx(frame, button.button, s.button)} data-disabled={isDisabled || undefined}>
      <span className={button.label}>{children}</span>
      <input
        type="file"
        accept={accept}
        disabled={isDisabled}
        className={s.input}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ""; // so the same file can be chosen again
          if (file) onFile(file);
        }}
      />
    </label>
  );
}

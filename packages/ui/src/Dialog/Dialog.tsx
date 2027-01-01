"use client";
import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { cx } from "../cx";
import { frame } from "../Frame/Frame";
import s from "./Dialog.module.css";

export type DialogProps = { title: string; isOpen: boolean; onClose: () => void; children?: ReactNode; /** Buttons, the safe one first. */ actions?: ReactNode; /** Starts at the last button, when what is asked can be left as it is. */ readyToAct?: boolean };

export function Dialog({ isOpen, ...rest }: DialogProps) {
  return isOpen ? <Open {...rest} /> : null;
}

/**
 * The browser's own dialog: it keeps focus inside, starting at the first field
 * or button, makes the page behind it out of reach, and gives focus back.
 */
function Open({ title, onClose, children, actions, readyToAct }: Omit<DialogProps, "isOpen">) {
  const dialog = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const beside = useRef(false);
  const begin = useRef(readyToAct);
  const id = useId();
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    if (begin.current) [...el.querySelectorAll("button")].at(-1)?.focus();
    return () => el.close();
  }, []);
  // Text too long to show at once must be reachable by keyboard, to scroll it.
  useLayoutEffect(() => {
    const el = body.current!;
    if (el.scrollHeight > el.clientHeight) el.tabIndex = 0;
    else el.removeAttribute("tabindex");
  });
  return (
    <dialog
      ref={dialog}
      aria-labelledby={id}
      className={s.place}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      // Only a press that began beside the sheet: marking text and letting go outside it isn't one.
      onPointerDown={(e) => void (beside.current = e.target === e.currentTarget)}
      onClick={(e) => beside.current && e.target === e.currentTarget && onClose()}
    >
      <div className={cx(frame, s.sheet)} data-surface="paper">
        <div className={s.inside}>
          <h2 id={id} className={s.title}>{title}</h2>
          <div className={s.body} ref={body}>{children}</div>
          {actions && <div className={s.actions}>{actions}</div>}
        </div>
      </div>
    </dialog>
  );
}

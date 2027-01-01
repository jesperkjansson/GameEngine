"use client";
import type { ReactNode } from "react";
import { Button as AriaButton } from "react-aria-components/Button";
import { cx } from "../cx";
import { frame } from "../Frame/Frame";
import s from "./Button.module.css";

export type ButtonProps = {
  /** `main`: the one thing most people came to do. `quiet`: no frame until it's pointed at. */
  kind?: "main" | "plain" | "quiet";
  children: ReactNode;
  onPress?: () => void;
  isDisabled?: boolean;
  autoFocus?: boolean;
  /** Says whether something is on, for a button that turns it on and off. */
  pressed?: boolean;
  "aria-label"?: string;
};

export function Button({ kind = "plain", children, pressed, ...rest }: ButtonProps) {
  return (
    <AriaButton {...rest} aria-pressed={pressed} data-surface={kind !== "quiet" ? "button" : undefined} data-main={kind === "main" || undefined} className={cx(kind !== "quiet" && frame, s.button, s[kind])}>
      <span className={s.label}>{children}</span>
    </AriaButton>
  );
}

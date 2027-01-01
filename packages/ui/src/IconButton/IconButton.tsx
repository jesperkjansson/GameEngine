"use client";
import type { ReactNode } from "react";
import { Button as AriaButton } from "react-aria-components/Button";
import s from "./IconButton.module.css";

export type IconButtonProps = { label: string; icon: ReactNode; onPress?: (how: { /** With a key, or by something that reads the screen. */ pointerType: string }) => void; isDisabled?: boolean; /** For a button that turns something on and off. */ pressed?: boolean };

/** A picture to press. `label` is read aloud, and shown when it's pointed at. */
export function IconButton({ label, icon, pressed, ...rest }: IconButtonProps) {
  return (
    <AriaButton {...rest} aria-label={label} aria-pressed={pressed} className={s.button} render={(props) => <button {...props} title={label} />}>
      <span aria-hidden="true" className={s.icon}>{icon}</span>
    </AriaButton>
  );
}

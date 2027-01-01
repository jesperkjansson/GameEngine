"use client";
import type { ReactNode } from "react";
import { Button as AriaButton } from "react-aria-components/Button";
import s from "./IconButton.module.css";

export type IconButtonProps = { label: string; icon: ReactNode; onPress?: () => void; isDisabled?: boolean };

/** A picture to press. `label` is read aloud, and shown when it's pointed at. */
export function IconButton({ label, icon, ...rest }: IconButtonProps) {
  return (
    <AriaButton {...rest} aria-label={label} className={s.button} render={(props) => <button {...props} title={label} />}>
      <span aria-hidden="true" className={s.icon}>{icon}</span>
    </AriaButton>
  );
}

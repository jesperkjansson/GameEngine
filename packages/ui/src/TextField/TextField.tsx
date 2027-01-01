"use client";
import type { KeyboardEventHandler, Ref } from "react";
import { FieldError } from "react-aria-components/FieldError";
import { Input } from "react-aria-components/Input";
import { Label } from "react-aria-components/Label";
import { TextArea } from "react-aria-components/TextArea";
import { TextField as AriaTextField } from "react-aria-components/TextField";
import { cx } from "../cx";
import { frame } from "../Frame/Frame";
import s from "./TextField.module.css";

export type TextFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
  error?: string;
  placeholder?: string;
  isDisabled?: boolean;
  autoFocus?: boolean;
  /** Leaves the label to screen readers, where the field's place says what it is. */
  hideLabel?: boolean;
  /** `title`: large, for what a page is about. `bare`: as plain text until it's written in. `line`: on a line, as on a form. */
  look?: "field" | "title" | "bare" | "line";
  onKeyDown?: KeyboardEventHandler<HTMLInputElement | HTMLTextAreaElement>;
  onFocus?: () => void;
  onBlur?: () => void;
  inputRef?: Ref<HTMLInputElement & HTMLTextAreaElement>;
};

export function TextField({ label, error, multiline, hideLabel, look = "field", placeholder, inputRef, onKeyDown, ...rest }: TextFieldProps) {
  const Field = multiline ? TextArea : Input;
  return (
    <AriaTextField {...rest} aria-label={hideLabel ? label : undefined} isInvalid={!!error} className={s.root!} onKeyDown={undefined}>
      {!hideLabel && <Label className={s.label!}>{label}</Label>}
      <span className={cx(look === "field" && frame, s.box, s[look])}>
        <Field ref={inputRef as never} className={s.input!} placeholder={placeholder} onKeyDown={onKeyDown as never} {...(multiline ? { rows: 1 } : {})} />
      </span>
      <FieldError className={s.error!}>{error}</FieldError>
    </AriaTextField>
  );
}

"use client";
import type { ReactNode } from "react";
import { Button as AriaButton } from "react-aria-components/Button";
import { cx } from "../cx";
import { Frame, frame } from "../Frame/Frame";
import s from "./Card.module.css";

export type CardProps = { title: string; text?: string; footer?: ReactNode; selected?: boolean; onPress?: () => void; /** For something around the card that is named by its title. */ titleId?: string };

export function Card({ title, text, footer, selected, onPress, titleId }: CardProps) {
  const inside = (
    <span className={s.inside}>
      <span id={titleId} className={s.title}>{title}</span>
      {text && <span className={s.text}>{text}</span>}
      {footer && <span className={s.footer}>{footer}</span>}
    </span>
  );
  return onPress ? (
    <AriaButton onPress={onPress} data-surface="card" className={cx(frame, s.card, s.press)} data-selected={selected || undefined}>{inside}</AriaButton>
  ) : (
    <Frame selected={selected} data-surface="card" className={s.card}>{inside}</Frame>
  );
}

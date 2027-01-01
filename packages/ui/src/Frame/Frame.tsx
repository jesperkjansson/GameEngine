import type { ElementType, HTMLAttributes, ReactNode } from "react";
import { cx } from "../cx";
import s from "./Frame.module.css";

/** For components that are a frame themselves, such as a button. */
export const frame = s.frame;

export type FrameProps = HTMLAttributes<HTMLElement> & { as?: ElementType; selected?: boolean; children?: ReactNode };

/** The one place that draws a border: in the style's corners, line and hand. */
export function Frame({ as: Tag = "div", selected, className, ...rest }: FrameProps) {
  return <Tag {...rest} data-frame="" data-selected={selected || undefined} className={cx(s.frame, className)} />;
}

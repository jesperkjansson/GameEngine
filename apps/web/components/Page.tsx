"use client";
import { useLayoutEffect, type ReactNode } from "react";
import type { Style } from "@gme/styles";
import { StyleRoot } from "@gme/ui";
import s from "./Page.module.css";

/** A whole screen in one style, out to the edges that show when a phone is pulled past them. */
export function Page({ style, children }: { style: Style; children: ReactNode }) {
  const { ground } = style.colour;
  useLayoutEffect(() => void (document.documentElement.style.background = ground), [ground]);
  return (
    <StyleRoot style={style}>
      <div className={s.page}>{children}</div>
    </StyleRoot>
  );
}

"use client";
import { useRef, type CSSProperties, type ReactNode } from "react";
import { styleToCss, type Style } from "@gme/styles";
import { UNSAFE_PortalProvider as PortalProvider } from "react-aria";
import s from "./StyleRoot.module.css";

/** Everything inside takes its looks from `style`, dialogs and menus too. */
export function StyleRoot({ style, children }: { style: Style; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  return (
    <div ref={root} className={s.root} data-style={style.id} style={styleToCss(style) as CSSProperties}>
      <PortalProvider getContainer={() => root.current}>{children}</PortalProvider>
    </div>
  );
}

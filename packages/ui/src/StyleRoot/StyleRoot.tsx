"use client";
import { useRef, type CSSProperties, type ReactNode } from "react";
import { styleToCss, type Style } from "@gme/styles";
import { UNSAFE_PortalProvider as PortalProvider } from "react-aria";
import s from "./StyleRoot.module.css";

/** Everything inside takes its looks from `style`, dialogs and menus too. */
export function StyleRoot({ style, night = false, children }: { style: Style; /** For a dim room, in a style that has colours for it. */ night?: boolean; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  return (
    <div ref={root} className={s.root} data-style={style.id} data-material={style.material} data-night={(night && !!style.night) || undefined} style={styleToCss(style, night) as CSSProperties}>
      <PortalProvider getContainer={() => root.current}>{children}</PortalProvider>
    </div>
  );
}

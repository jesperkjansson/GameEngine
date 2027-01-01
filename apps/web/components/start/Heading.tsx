import { useEffect, useRef, type ReactNode } from "react";
import s from "./Start.module.css";

/** What a step is about. A screen reader starts here when the step changes, unless the step has a field to start in. */
export function Heading({ children, quiet }: { children: ReactNode; quiet?: boolean }) {
  const h1 = useRef<HTMLHeadingElement>(null);
  useEffect(() => void (!quiet && h1.current!.focus({ preventScroll: true })), [quiet]);
  return <h1 ref={h1} tabIndex={-1} className={s.title}>{children}</h1>;
}

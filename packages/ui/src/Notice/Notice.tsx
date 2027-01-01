"use client";
import type { ReactNode } from "react";
import { Button } from "../Button/Button";
import { Frame } from "../Frame/Frame";
import s from "./Notice.module.css";

export type NoticeProps = { kind: "info" | "problem"; children: ReactNode; actions?: { label: string; onPress: () => void }[] };

/** Something worth knowing. A problem is read aloud at once, the rest when there's a pause. */
export function Notice({ kind, children, actions = [] }: NoticeProps) {
  return (
    <Frame role={kind === "problem" ? "alert" : "status"} selected={kind === "problem"} className={s.notice}>
      <div className={s.inside}>
        <span className={s.text}>{children}</span>
        {actions.map((a) => <Button key={a.label} onPress={a.onPress}>{a.label}</Button>)}
      </div>
    </Frame>
  );
}

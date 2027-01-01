"use client";
import { useRolls } from "@/lib/rolls";
import { tr } from "@/lib/rulesWords";
import s from "./Roll.module.css";

export function RollLog({ campaign }: { campaign: string }) {
  const rolls = useRolls((r) => r.rolls).filter((r) => r.campaign === campaign);
  if (!rolls.length) return null;
  return (
    <section aria-labelledby="latest-rolls" className={s.log}>
      <h3 id="latest-rolls" className={s.heading}>{tr("roll.latest")}</h3>
      {/* More than fits is scrolled to, also by keyboard. */}
      <ol className={s.list} tabIndex={0} aria-labelledby="latest-rolls">
        {rolls.map((r) => <li key={r.id}><strong>{r.who}</strong>{` ${r.said}`}</li>)}
      </ol>
    </section>
  );
}

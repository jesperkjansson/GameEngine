import { useEffect, useMemo, useState } from "react";
import { sketch, type Method, type Spot } from "@gme/starts";
import type { Style } from "@gme/styles";
import { Button, Dialog, TextField } from "@gme/ui";
import { t } from "@/lib/i18n";
import { Answer, type Fields } from "./Answer";
import { Heading } from "./Heading";
import { StoryMap } from "./StoryMap";
import s from "./Start.module.css";

type Props = Fields & { method: Method; style: Style; /** Show the map one piece at a time. */ playing: boolean; onPlayed: () => void; onBack: () => void; onName: (name: string) => void; onOpen: () => void };

export function Finish({ method, style, playing, onPlayed, onBack, onName, onOpen, ...fields }: Props) {
  const { answers } = fields.draft;
  const all = useMemo(() => sketch(method, answers), [method, answers]);
  const [shown, setShown] = useState(1);
  const [picked, setPicked] = useState<Spot | null>(null);
  const count = all.things.length;

  useEffect(() => {
    if (!playing) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return onPlayed();
    const timer = setInterval(() => setShown((n) => n + 1), Math.min(400, 3600 / count));
    addEventListener("pointerdown", onPlayed);
    addEventListener("keydown", onPlayed);
    return () => {
      clearInterval(timer);
      removeEventListener("pointerdown", onPlayed);
      removeEventListener("keydown", onPlayed);
    };
    // Only when it begins and ends: every answer makes `onPlayed` anew.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, count]);
  useEffect(() => void (playing && shown >= count && onPlayed()), [playing, shown, count, onPlayed]);

  const drawn = useMemo(() => {
    if (!playing) return all;
    const things = all.things.slice(0, shown), here = new Set(things.map((x) => x.key));
    return { things, paths: all.paths.filter((p) => here.has(p.from) && here.has(p.to)) };
  }, [all, playing, shown]);
  const asked = (picked?.sources ?? []).map((from) => ({ ...from, q: method.questions[from.question]! }));
  return (
    <>
      <StoryMap sketch={drawn} style={style} whole follow={playing} onPick={setPicked} />
      <form className={s.panel} onSubmit={(e) => { e.preventDefault(); onOpen(); }}>
        <Heading>{t("start.ready")}</Heading>
        <p>{t("start.readyAbout")}</p>
        <TextField label={t("start.name")} value={fields.draft.name} onChange={onName} onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && (e.preventDefault(), !e.repeat && onOpen())} />
        <div className={s.buttons}>
          <Button onPress={onBack}>{t("start.back")}</Button>
          <Button kind="main" onPress={onOpen}>{t("start.open")}</Button>
        </div>
      </form>
      <Dialog title={asked.length > 1 ? picked!.label : (asked[0]?.q.ask ?? "")} isOpen={picked !== null} onClose={() => setPicked(null)} actions={<Button kind="main" onPress={() => setPicked(null)}>{t("start.done")}</Button>}>
        {asked.map(({ q, field }) => <Answer key={`${q.id}.${field}`} {...fields} id={q.id} field={field} name={q.fields?.[field] ?? (asked.length > 1 ? q.ask : undefined)} ask={q.ask} onEnter={() => setPicked(null)} />)}
      </Dialog>
    </>
  );
}

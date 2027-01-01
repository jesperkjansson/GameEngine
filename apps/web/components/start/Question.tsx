import { useId, useMemo, useRef, useState } from "react";
import { examplesOf, lead, sketch, type Method } from "@gme/starts";
import type { Style } from "@gme/styles";
import { Button } from "@gme/ui";
import { t } from "@/lib/i18n";
import { useNarrow } from "@/lib/media";
import { Answer, type Fields } from "./Answer";
import { StoryMap } from "./StoryMap";
import s from "./Start.module.css";

type Props = Fields & { method: Method; index: number; style: Style; onNext: () => void; onBack: () => void; onPick: (question: number) => void; onSurprise: () => void };

export function Question({ method, index, style, onNext, onBack, onPick, onSurprise, ...fields }: Props) {
  const { answers } = fields.draft;
  const drawn = useMemo(() => sketch(method, answers, index), [method, answers, index]);
  const narrow = useNarrow();
  const [full, setFull] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const q = method.questions[index]!, names = q.fields ?? [undefined];
  const isBlank = !answers[q.id]?.some((text) => text.trim());

  const examples = q.fields ? q.fields.flatMap((_, i) => examplesOf(q, i).slice(0, 2)) : examplesOf(q, 0);

  const heading = useId();
  const isFull = full && narrow;
  return (
    <>
      <StoryMap sketch={drawn} style={style} now={index} whole={isFull} onPick={(x) => { setFull(false); onPick(x.sources[0]!.question); }} />
      {narrow && <div className={s.size}><Button kind="quiet" onPress={() => setFull(!full)}>{t(isFull ? "start.closeMap" : "start.wholeMap")}</Button></div>}
      {isFull ? <h1 className={s.said}>{t("start.map")}</h1> : (
        <div className={s.panel} ref={panel} key={q.id}>
          <p className={s.count}>{t("start.question", { n: index + 1, of: method.questions.length })}</p>
          {q.lead && <p>{lead(method, index, answers)}</p>}
          <h1 id={heading} className={s.title}>{q.ask}</h1>
          <div className={s.fields} {...(q.fields && { role: "group", "aria-labelledby": heading })}>
          {names.map((name, i) => (
            <Answer
              key={i}
              {...fields}
              id={q.id}
              field={i}
              name={name}
              ask={q.ask}
              autoFocus={i === 0}
              onEnter={() => (i + 1 < names.length ? panel.current!.querySelectorAll("textarea")[i + 1]!.focus() : onNext())}
            />
          ))}
          </div>
          <p className={s.examples}>{t("start.examples", { examples: [...new Set(examples)].slice(0, 4 - (q.fields ? 0 : 1)).join(" / ") })}</p>
          <div className={s.buttons}>
            <Button onPress={onBack}>{t("start.back")}</Button>
            {index === 0 && <Button onPress={onSurprise}>{t("start.surprise")}</Button>}
            <Button kind={isBlank ? "plain" : "main"} onPress={onNext}>{t(isBlank ? "start.skip" : "start.next")}</Button>
          </div>
        </div>
      )}
    </>
  );
}

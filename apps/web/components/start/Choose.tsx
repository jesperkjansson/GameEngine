import { KINDS_OF_STORY, METHODS, split, type Answers, type Method } from "@gme/starts";
import { STYLES, styleById } from "@gme/styles";
import { Button, Card, Select, StyleRoot } from "@gme/ui";
import { t } from "@/lib/i18n";
import { Heading } from "./Heading";
import s from "./Choose.module.css";

export function Methods({ onChoose }: { onChoose: (m: Method) => void }) {
  return (
    <section className={s.step}>
      <Heading quiet>{t("start.how")}</Heading>
      <p className={s.about}>{t("start.about")}</p>
      <div className={s.cards}>
        {METHODS.map((m) => <Card key={m.id} title={m.name} text={m.about} footer={m.length} onPress={() => onChoose(m)} />)}
      </div>
    </section>
  );
}

/** For who comes back to a story they left. */
export function Halfway({ method, answers, onCarryOn, onBeginAgain }: { method: Method; answers: Answers; onCarryOn: () => void; onBeginAgain: () => void }) {
  const place = method.things.find((x) => x.type === "place")?.from;
  const { name } = split(answers[place ?? ""]?.[0] ?? "");
  return (
    <section className={s.step}>
      <Heading quiet>{t("start.halfway")}</Heading>
      <p className={s.about}>{name && name.length <= 60 ? t("start.halfwayIn", { method: method.name, place: name }) : method.name}</p>
      <div className={s.buttons}>
        <Button kind="main" onPress={onCarryOn}>{t("start.carryOn")}</Button>
        <Button onPress={onBeginAgain}>{t("start.again")}</Button>
      </div>
      <p className={s.about}>{t("start.againAbout")}</p>
    </section>
  );
}

type KindsProps = { kind: string; styleId: string; onKind: (kind: string) => void; onStyle: (id: string) => void; onBegin: () => void };
export function Kinds({ kind, styleId, onKind, onStyle, onBegin }: KindsProps) {
  return (
    <section className={s.step}>
      <Heading>{t("start.kind")}</Heading>
      <p className={s.about}>{t("start.kindAbout")}</p>
      <div className={s.cards}>
        {KINDS_OF_STORY.map((k) => (
          // Each in the look it brings.
          <StyleRoot key={k.id} style={styleById(k.style)}>
            <div className={s.sample}><Card title={t(`start.kind.${k.id}`)} text={t(`start.kind.${k.id}.about`)} selected={k.id === kind} onPress={() => onKind(k.id)} /></div>
          </StyleRoot>
        ))}
      </div>
      <div className={s.buttons}>
        <div className={s.look}><Select label={t("start.look")} value={styleId} options={STYLES.map((x) => ({ id: x.id, label: x.name }))} onChange={onStyle} /></div>
        <Button kind="main" onPress={onBegin}>{t("start.begin")}</Button>
      </div>
    </section>
  );
}

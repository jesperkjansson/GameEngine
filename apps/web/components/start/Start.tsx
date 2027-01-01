"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { newCampaign, type Campaign } from "@gme/core";
import { KINDS_OF_STORY, METHODS, build, examplesOf, loadTable, roll, rollAll, sketch, slotOf, type Method } from "@gme/starts";
import { styleById } from "@gme/styles";
import { Button, Dialog, Notice, TextField } from "@gme/ui";
import { dropDraft, isOwn, keepDraft, readDraft, type Draft } from "@/lib/draft";
import { list, t, type MessageKey } from "@/lib/i18n";
import { save } from "@/lib/storage";
import { fetchTextEditor } from "../LazyTextEditor";
import { fetchBoard } from "../LazyBoard";
import { Page } from "../Page";
import { TextLink } from "../TextLink";
import { Halfway, Kinds, Methods } from "./Choose";
import { Finish } from "./Finish";
import { Question } from "./Question";
import s from "./Start.module.css";

const isBlank = (texts: string[] | undefined) => !texts?.some((text) => text.trim());
/** How many steps of this have been added to the browser's history. */
const depth = () => Number((history.state as { start?: number } | null)?.start ?? 0);
/** More of someone's own words than this aren't kept under the die. */
const MINE = 10;
const ideas = (kind: string) => loadTable(kind).catch(() => null);

/** From nothing to a story: a method, a kind of story, and the questions. Each step is an address, so Back works. */
export function Start() {
  const router = useRouter();
  const params = useSearchParams();
  const [draft, setDraft] = useState(readDraft);
  const [name, setName] = useState<string | null>(null);
  const [problem, setProblem] = useState<MessageKey | null>(null);
  const [said, setSaid] = useState("");
  const [source, setSource] = useState<Record<string, string | undefined>>({});
  const [playing, setPlaying] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const busy = useRef(false);

  const method = METHODS.find((m) => m.id === draft?.method);
  const asked = Number(params.get("q") ?? NaN);
  const step = !draft || !method ? "methods" : params.has("done") ? "done" : params.has("kind") ? "kind" : method.questions[asked] ? "question" : "methods";
  const begun = !!draft && !!method && Object.values(draft.answers).some((a) => !isBlank(a));
  const style = styleById(step === "methods" ? "paper" : draft!.styleId);

  // Fetched before they're asked for, so the die answers at once, and without a connection.
  useEffect(() => void (draft?.kind && ideas(draft.kind)), [draft?.kind]);

  /** As it is now, for what answers later than it was asked. */
  const latest = useRef(draft);
  function keep(d: Draft) {
    latest.current = d;
    setDraft(d);
    keepDraft(d);
  }
  // What the finished story opens in, fetched while the questions are answered: it opens at once, and without a connection.
  const isAnswering = step === "question";
  useEffect(() => {
    if (!isAnswering) return;
    router.prefetch("/c");
    fetchTextEditor();
    fetchBoard();
  }, [isAnswering, router]);

  const change = (edit: (d: Draft) => Draft) => latest.current && keep(edit(latest.current));
  function go(to: string) {
    history.pushState({ start: depth() + 1 }, "", `/new${to}`);
    scrollTo(0, 0);
  }
  /** Back to where this began, and on from there, so that Back from the campaign leads to the list. */
  function leave(to: string) {
    const steps = depth();
    setLeaving(true);
    if (!steps) return router.replace(to);
    let gone = false;
    const on = () => { if (!gone) { gone = true; router.replace(to); } };
    addEventListener("popstate", on, { once: true });
    history.go(-steps);
    // A browser remembers only so many steps, and doesn't move at all if there aren't enough.
    setTimeout(on, 1000);
  }
  async function open(c: Campaign, scene = "", then?: () => void) {
    if (busy.current) return;
    busy.current = true;
    setProblem(null);
    if ((await save(c, null)) === "saved") {
      then?.();
      return leave(`/c?id=${encodeURIComponent(c.id)}${scene && `&scene=${encodeURIComponent(scene)}`}`);
    }
    busy.current = false;
    setName(null);
    setProblem("save.cannotStore");
    scrollTo(0, 0);
  }
  const startEmpty = () => open({ ...newCampaign(name?.trim() || t("campaign.untitled")), styleId: style.id });

  function openStory() {
    const c = build(method!, draft!.answers, draft!.name.trim() || t("campaign.untitled"), style.id);
    void open(c, c.chapters[0]!.sceneIds[0], dropDraft);
  }

  function choose(m: Method) {
    keep({ method: m.id, kind: "", styleId: "paper", answers: {}, rolled: [], mine: {}, name: "" });
    go("?kind");
  }
  /** What was written by hand here, with what stands there now if that was too. */
  const own = (d: Draft, key: string, now: string) => (isOwn(d, now) ? [...(d.mine[key] ?? []).filter((text) => text !== now), now].slice(-MINE) : (d.mine[key] ?? []));
  const answer = (id: string, field: number, text: string) => change((d) => put(d, method!, id, field, text));
  async function rollFor(id: string, field: number) {
    const q = method!.questions.find((x) => x.id === id)!;
    const table = await ideas(draft!.kind);
    change((d) => {
      const now = d.answers[id]?.[field] ?? "", key = `${id}.${field}`;
      const { text, from } = roll(slotOf(q, field), table, examplesOf(q, field), [...Object.values(d.answers).flat(), ...d.rolled.slice(-8), now]);
      setSource((all) => ({ ...all, [key]: from }));
      return { ...put(d, method!, id, field, text), rolled: [...d.rolled, text].slice(-200), mine: { ...d.mine, [key]: own(d, key, now) } };
    });
  }
  function bringBack(id: string, field: number) {
    const key = `${id}.${field}`;
    change((d) => {
      const now = d.answers[id]?.[field] ?? "", all = (d.mine[key] ?? []).filter((text) => text !== now), back = all.at(-1);
      // What stands there goes to the bottom, so that pressing again goes through them all.
      return back === undefined ? d : { ...put(d, method!, id, field, back), mine: { ...d.mine, [key]: [...(isOwn(d, now) ? [now] : []), ...all.slice(0, -1)] } };
    });
  }
  async function surprise() {
    const { answers } = rollAll(method!, await ideas(draft!.kind));
    change((d) => {
      // What was written by hand stays.
      const all = Object.fromEntries(Object.entries(answers).map(([id, texts]) => [id, texts.map((text, i) => { const now = d.answers[id]?.[i] ?? ""; return isOwn(d, now) ? now : text; })]));
      return { ...d, answers: all, rolled: [...d.rolled, ...Object.values(answers).flat()].slice(-200) };
    });
    setPlaying(true);
    go("?done");
  }
  function next() {
    const added = sketch(method!, draft!.answers, asked).things.filter((x) => x.sources.some((from) => from.question === asked) && x.state === "drawn");
    setSaid(added.length ? t("start.added", { what: list(added.map((x) => `${x.label}, ${t(`start.a.${x.type}`)}`)) }) : "");
    setPlaying(false);
    go(asked + 1 < method!.questions.length ? `?q=${asked + 1}` : "?done");
  }
  const back = () => (depth() ? history.back() : history.replaceState(null, "", step === "done" ? `/new?q=${method!.questions.length - 1}` : asked > 0 ? `/new?q=${asked - 1}` : "/new?kind"));
  const carryOn = () => {
    const open = method!.questions.findIndex((q) => isBlank(draft!.answers[q.id]));
    // Every step on the way there, so that Back goes one question back.
    go("?kind");
    for (let q = 0; q < (open < 0 ? method!.questions.length : open + 1); q++) go(`?q=${q}`);
    if (open < 0) go("?done");
  };

  const fields = { draft: draft!, source, onChange: answer, onRoll: (id: string, field: number) => void rollFor(id, field), onBringBack: bringBack };
  if (leaving) return <Page style={style}>{null}</Page>;
  return (
    <Page style={style}>
      <main className={s.main} data-step={step}>
        <header className={s.top}>
          <TextLink href="/"><ArrowLeft aria-hidden />{t("campaigns.all")}</TextLink>
          <Button kind="quiet" onPress={() => setName("")}>{t("start.empty")}</Button>
        </header>
        {problem && <Notice kind="problem">{t(problem)}</Notice>}
        {step === "methods" && (begun
          ? <Halfway method={method!} answers={draft!.answers} onCarryOn={carryOn} onBeginAgain={() => { dropDraft(); setDraft((latest.current = null)); }} />
          : <Methods onChoose={choose} />)}
        {step === "kind" && (
          <Kinds
            kind={draft!.kind}
            styleId={draft!.styleId}
            onKind={(kind) => change((d) => ({ ...d, kind, styleId: KINDS_OF_STORY.find((k) => k.id === kind)!.style }))}
            onStyle={(styleId) => change((d) => ({ ...d, styleId }))}
            onBegin={() => go("?q=0")}
          />
        )}
        {step === "question" && (
          <Question method={method!} index={asked} style={style} {...fields} onNext={next} onBack={back} onPick={(q) => q !== asked && go(`?q=${q}`)} onSurprise={() => void surprise()} />
        )}
        {step === "done" && (
          <Finish method={method!} style={style} playing={playing} onPlayed={() => setPlaying(false)} {...fields} onBack={back} onName={(called) => change((d) => ({ ...d, name: called }))} onOpen={openStory} />
        )}
        <p role="status" className={s.said}>{said}</p>
      </main>
      <Dialog
        title={t("start.empty")}
        isOpen={name !== null}
        onClose={() => setName(null)}
        actions={<><Button onPress={() => setName(null)}>{t("cancel")}</Button><Button kind="main" onPress={() => void startEmpty()}>{t("campaigns.start")}</Button></>}
      >
        <TextField label={t("name")} value={name ?? ""} onChange={setName} autoFocus onKeyDown={(e) => e.key === "Enter" && void startEmpty()} />
      </Dialog>
    </Page>
  );
}

function put(d: Draft, m: Method, id: string, field: number, text: string): Draft {
  const count = m.questions.find((q) => q.id === id)!.fields?.length ?? 1;
  return { ...d, answers: { ...d.answers, [id]: Array.from({ length: count }, (_, i) => (i === field ? text : (d.answers[id]?.[i] ?? ""))) } };
}

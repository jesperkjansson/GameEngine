"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { newCampaign } from "@gme/core";
import { paper } from "@gme/styles/paper";
import { Button, Dialog, FileButton, IconButton, Notice, Row, TextField } from "@gme/ui";
import { useAwake } from "@/lib/awake";
import { addFromFile } from "@/lib/files";
import { list, t, tn, type MessageKey } from "@/lib/i18n";
import { listCampaigns, remove, save, type Listed } from "@/lib/storage";
import { Page } from "./Page";
import { TextLink } from "./TextLink";
import s from "./CampaignList.module.css";

const day = new Intl.DateTimeFormat("en", { dateStyle: "medium" });
const PROBLEMS = { broken: "file.broken", "not-a-campaign": "file.notACampaign", newer: "file.newer", "cannot-store": "save.cannotStore" } as const satisfies Record<string, MessageKey>;

export function CampaignList() {
  const router = useRouter();
  const awake = useAwake();
  const [all, setAll] = useState<Listed[] | null>(null);
  const [problem, setProblem] = useState<MessageKey | null>(null);
  const [name, setName] = useState<string | null>(null);
  const [going, setGoing] = useState<Listed | null>(null);

  const look = () => listCampaigns().then(setAll, () => { setAll([]); setProblem("save.cannotStore"); });
  useEffect(() => void look(), []);
  const open = (id: string) => router.push(`/c?id=${encodeURIComponent(id)}`);

  async function make() {
    const campaign = newCampaign(name?.trim() || t("campaign.untitled"));
    if ((await save(campaign, null)) === "saved") return open(campaign.id);
    setName(null);
    setProblem("save.cannotStore");
  }
  async function bring(file: File) {
    setProblem(null);
    const read = await addFromFile(file);
    if (read.ok) open(read.campaign.id);
    else setProblem(PROBLEMS[read.reason]);
  }

  return (
    <Page style={paper}>
      <main className={s.main}>
        <h1 className={s.title}>{t("app.name")}</h1>
        <p className={s.about}>{t("app.about")}</p>
        <div className={s.buttons}>
          <Button kind="main" isDisabled={!awake} onPress={() => setName("")}>{t("campaigns.new")}</Button>
          <FileButton isDisabled={!awake} accept=".json,application/json" onFile={(f) => void bring(f)}>{t("campaigns.openFile")}</FileButton>
        </div>
        {problem && <Notice kind="problem">{t(problem)}</Notice>}
        {all?.length === 0 && <p className={s.about}>{t("campaigns.none")}</p>}
        {!!all?.length && (
          <section aria-label={t("campaigns.all")}>
            {all.map((c) => (
              <Row
                key={c.id}
                title={c.name || t("campaign.untitled")}
                note={list([tn("count.scene", c.scenes), t("campaigns.changed", { date: day.format(c.updatedAt) })])}
                onPress={() => open(c.id)}
                actions={<IconButton label={t("campaigns.delete", { name: c.name })} icon={<Trash2 />} onPress={() => setGoing(c)} />}
              />
            ))}
          </section>
        )}
        <footer className={s.footer}><TextLink href="/credits">{t("credits.title")}</TextLink></footer>
      </main>

      <Dialog
        title={t("campaigns.new")}
        isOpen={name !== null}
        onClose={() => setName(null)}
        actions={<><Button onPress={() => setName(null)}>{t("cancel")}</Button><Button kind="main" onPress={() => void make()}>{t("campaigns.start")}</Button></>}
      >
        <TextField label={t("name")} value={name ?? ""} onChange={setName} autoFocus onKeyDown={(e) => e.key === "Enter" && void make()} />
      </Dialog>
      <Dialog
        title={t("campaigns.deleteTitle", { name: going?.name ?? "" })}
        isOpen={going !== null}
        onClose={() => setGoing(null)}
        actions={
          <>
            <Button onPress={() => setGoing(null)}>{t("keepIt")}</Button>
            <Button kind="main" onPress={() => void remove(going!.id).then(() => { setGoing(null); return look(); })}>{t("delete")}</Button>
          </>
        }
      >
        {t("campaigns.deleteText")}
      </Dialog>
    </Page>
  );
}

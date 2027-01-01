"use client";
import { useEffect } from "react";
import { ArrowLeft, Ellipsis, Redo2, Undo2 } from "lucide-react";
import { hush } from "@gme/core";
import { paper, styleById } from "@gme/styles";
import { IconButton, Menu, Notice, Tabs, TextField } from "@gme/ui";
import { useAddress, type Tab } from "@/lib/address";
import { whenQuiet } from "@/lib/ahead";
import { download, fetchWriter, toFile, toMarkdownFile } from "@/lib/files";
import { t } from "@/lib/i18n";
import { useCampaign } from "@/lib/store";
import { Page } from "./Page";
import { People } from "./People";
import { RulesPicker, fetchSheet } from "./rules/Lazy";
import { SearchBox } from "./SearchBox";
import { Story } from "./Story";
import { StylePicker } from "./StylePicker";
import { TextLink } from "./TextLink";
import s from "./CampaignPage.module.css";

const back = <TextLink href="/"><ArrowLeft aria-hidden /><span className={s.back}>{t("campaigns.all")}</span></TextLink>;

export function CampaignPage() {
  const { id, tab, go } = useAddress();
  const campaign = useCampaign((c) => c.campaign);
  const status = useCampaign((c) => c.status);
  const open = useCampaign((c) => c.open);

  useEffect(() => {
    void open(id);
    const { leave, refresh } = useCampaign.getState();
    const seen = () => (document.hidden ? leave() : void refresh());
    document.addEventListener("visibilitychange", seen);
    addEventListener("pagehide", leave);
    return () => {
      document.removeEventListener("visibilitychange", seen);
      removeEventListener("pagehide", leave);
      leave();
    };
  }, [id, open]);

  const atRisk = status === "cannot-store" || status === "newer-elsewhere";
  useEffect(() => {
    if (!atRisk) return;
    const ask = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", ask);
    return () => removeEventListener("beforeunload", ask);
  }, [atRisk]);

  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key !== "z" && key !== "y") return;
      if ((e.target as Element).closest?.("dialog")) return;
      // The campaign has one history, so a field's own undo never comes in between.
      e.preventDefault();
      const { undo, redo } = useCampaign.getState();
      if (key === "y" || e.shiftKey) redo();
      else undo();
    };
    addEventListener("keydown", keys, true);
    return () => removeEventListener("keydown", keys, true);
  }, []);

  if (campaign?.id !== id) {
    return (
      <Page style={paper}>
        {(status === "not-found" || status === "cannot-store") && (
          <main className={s.missing}>
            <h1 className={s.hidden}>{t("app.name")}</h1>
            {back}
            <Notice kind="problem">{t(status === "not-found" ? "campaign.notFound" : "save.cannotStore")}</Notice>
          </main>
        )}
      </Page>
    );
  }
  return (
    <Page style={styleById(campaign.styleId)}>
      <main className={s.page}>
        <h1 className={s.hidden}>{campaign.name || t("campaign.untitled")}</h1>
        <Header />
        <Tabs
          label={t("campaign.parts")}
          items={[{ id: "story", label: t("tab.story") }, { id: "people", label: t("tab.people") }, { id: "rules", label: t("tab.rules") }, { id: "style", label: t("tab.style") }]}
          selected={tab}
          onSelect={(next) => go({ tab: next === "story" ? null : (next as Tab) })}
        >
          {tab === "story" ? <Story /> : tab === "people" ? <People /> : tab === "rules" ? <RulesPicker /> : <StylePicker />}
        </Tabs>
      </main>
    </Page>
  );
}

function Header() {
  const campaign = useCampaign((c) => c.campaign)!;
  const status = useCampaign((c) => c.status);
  const history = useCampaign((c) => c.history)!;
  const { change, undo, redo, loadNewer, keepAsCopy } = useCampaign.getState();

  useEffect(() => whenQuiet(() => Promise.all([fetchWriter(), fetchSheet()])), []);
  const isQuiet = !!campaign.quiet?.includes("*");

  async function keep() {
    const copy = await keepAsCopy();
    // `replace`, not `push`: Back shouldn't lead to the campaign that was left.
    if (copy) window.history.replaceState(null, "", `?id=${encodeURIComponent(copy)}`);
  }
  return (
    <header className={s.header}>
      {back}
      <div className={s.name}>
        <TextField look="title" hideLabel label={t("campaign.name")} placeholder={t("campaign.untitled")} value={campaign.name} onChange={(name) => change((c) => ({ ...c, name }), "name")} />
      </div>
      <div className={s.tools}>
        <span role="status" data-testid="status" className={s.status}>{status === "saved" ? t("save.saved") : status === "saving" ? t("save.saving") : t("save.notSaved")}</span>
        <SearchBox />
        <IconButton label={t("undo")} icon={<Undo2 />} onPress={undo} isDisabled={!history.past.length} />
        <IconButton label={t("redo")} icon={<Redo2 />} onPress={redo} isDisabled={!history.future.length} />
        <Menu
          label={t("campaign.menu")}
          icon={<Ellipsis />}
          items={[
            { id: "file", label: t("file.save"), onAction: () => download(toFile(campaign)) },
            { id: "me", label: t("file.textMe"), onAction: () => void toMarkdownFile(campaign, "me").then(download) },
            { id: "players", label: t("file.textPlayers"), onAction: () => void toMarkdownFile(campaign, "players").then(download) },
            { id: "next", label: t(isQuiet ? "next.show" : "next.hide"), onAction: () => change((c) => (isQuiet ? { ...c, quiet: c.quiet!.filter((x) => x !== "*") } : hush(c, "*"))) },
          ]}
        />
      </div>
      {status === "newer-elsewhere" && (
        <div className={s.wide}>
          <Notice kind="problem" actions={[{ label: t("save.keepMine"), onPress: () => void keep() }, { label: t("save.loadNewer"), onPress: () => void loadNewer() }]}>{t("save.newer")}</Notice>
        </div>
      )}
      {status === "cannot-store" && (
        <div className={s.wide}>
          <Notice kind="problem" actions={[{ label: t("file.save"), onPress: () => download(toFile(campaign)) }]}>{t("save.cannotStore")}</Notice>
        </div>
      )}
    </header>
  );
}

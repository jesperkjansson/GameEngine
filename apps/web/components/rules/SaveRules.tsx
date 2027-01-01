"use client";
import { useState } from "react";
import { editRules } from "@gme/core";
import { LIMITS, type Rules } from "@gme/rules";
import { Button, Dialog, Notice, Select, TextField } from "@gme/ui";
import { download } from "@/lib/files";
import { LICENCES, canBeKept, isOurs, mine, ready, rulesFile } from "@/lib/rulesFile";
import { tr } from "@/lib/rulesWords";
import { useCampaign } from "@/lib/store";
import s from "./RulesPicker.module.css";

/** Rules to give away. What is changed needs a name on it, and a licence, or no one could use it. */
export function SaveRules({ rules }: { rules: Rules }) {
  const change = useCampaign((c) => c.change);
  const [asking, setAsking] = useState(false), [failed, setFailed] = useState(false);
  async function save() {
    setFailed(false);
    try {
      if (await isOurs(rules)) download(rulesFile(rules));
      else setAsking(true);
    } catch {
      setFailed(true);
    }
  }
  return (
    <div>
      <Button onPress={() => void save()}>{tr("rulesFile.save")}</Button>
      {failed && <Notice kind="problem">{tr("rules.cannotFetch")}</Notice>}
      {asking && <Sign rules={rules} onClose={() => setAsking(false)} onSave={(signed) => { change((c) => editRules(c, () => signed)); download(rulesFile(signed)); setAsking(false); }} />}
    </div>
  );
}

function Sign({ rules, onClose, onSave }: { rules: Rules; onClose: () => void; onSave: (signed: Rules) => void }) {
  const before = mine(rules);
  const [name, setName] = useState(rules.name), [author, setAuthor] = useState(before?.author ?? ""), [source, setSource] = useState(before?.source ?? ""), [licence, setLicence] = useState(before?.licence ?? LICENCES[0]);
  const [tried, setTried] = useState(false);
  const missing = (v: string, most: number) => (tried && !v.trim() ? { error: tr("rulesFile.needed") } : v.length > most ? { error: tr("fault.long") } : {});
  const where = source.trim() && !/^https:\/\/\S+$/.test(source.trim()) ? { error: tr("rulesFile.address") } : {};
  const right = name.trim() && author.trim() && name.length <= LIMITS.name && author.length <= 200 && source.length <= 300 && !("error" in where);
  const signed = right ? ready(rules, { name, author, licence, source }) : null, isFull = !!signed && !canBeKept(signed);
  const save = () => { if (signed && !isFull) onSave(signed); else setTried(true); };
  return (
    <Dialog title={tr("rulesFile.save")} isOpen onClose={onClose} actions={<><Button onPress={onClose}>{tr("rulesFile.cancel")}</Button><Button kind="main" onPress={save}>{tr("rulesFile.do")}</Button></>}>
      <div className={s.sign}>
        <p>{tr("rulesFile.about")}</p>
        {tried && isFull && <Notice kind="problem">{tr("rulesFile.full")}</Notice>}
        <TextField label={tr("rulesFile.name")} value={name} onChange={setName} {...missing(name, LIMITS.name)} />
        <TextField label={tr("rulesFile.author")} value={author} onChange={setAuthor} {...missing(author, 200)} />
        <Select label={tr("rulesFile.licence")} value={licence} options={LICENCES.map((l) => ({ id: l, label: tr(`rulesFile.licence.${l}`) }))} onChange={setLicence} />
        <TextField label={tr("rulesFile.source")} value={source} onChange={setSource} {...where} />
      </div>
    </Dialog>
  );
}

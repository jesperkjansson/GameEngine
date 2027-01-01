"use client";
import { NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import { useAddress } from "@/lib/address";
import { useCampaign } from "@/lib/store";
import s from "./MentionView.module.css";

/** A name in a text: always the one the person has now. Pressing it opens their page. */
export function MentionView({ node }: NodeViewProps) {
  const id = String(node.attrs["id"]);
  const name = useCampaign((c) => c.campaign?.entities[id]?.name);
  const { go } = useAddress();
  return (
    <NodeViewWrapper as="span" className={s.name} onClick={() => name !== undefined && go({ tab: "people", entity: id })}>
      {name || String(node.attrs["label"])}
    </NodeViewWrapper>
  );
}

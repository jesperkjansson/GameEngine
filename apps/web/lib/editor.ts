import { Blockquote } from "@tiptap/extension-blockquote";
import { Bold } from "@tiptap/extension-bold";
import { Document } from "@tiptap/extension-document";
import { HardBreak } from "@tiptap/extension-hard-break";
import { Heading } from "@tiptap/extension-heading";
import { HorizontalRule } from "@tiptap/extension-horizontal-rule";
import { Italic } from "@tiptap/extension-italic";
import { BulletList, ListItem, ListKeymap, OrderedList } from "@tiptap/extension-list";
import { Mention } from "@tiptap/extension-mention";
import { Paragraph } from "@tiptap/extension-paragraph";
import { Strike } from "@tiptap/extension-strike";
import { Text } from "@tiptap/extension-text";
import { Dropcursor, Gapcursor } from "@tiptap/extensions";
import { ReactNodeViewRenderer, type Editor } from "@tiptap/react";
import type { Doc } from "@gme/core";
import { MentionView } from "@/components/MentionView";
import { Secret } from "./secret";
import type { Suggest } from "./suggest";

const Named = Mention.extend({
  addAttributes: () => ({
    id: { default: "", parseHTML: (el: HTMLElement) => el.dataset["id"] ?? "", renderHTML: (a: Record<string, unknown>) => ({ "data-id": a["id"] }) },
    label: { default: "", parseHTML: (el: HTMLElement) => el.textContent, renderHTML: () => ({}) },
  }),
  addNodeView: () => ReactNodeViewRenderer(MentionView, { as: "span" }),
});

export const extensions = (suggest: Suggest) => [
  // Only what core knows (NODE_TYPES and MARK_TYPES), and no history: the campaign has one.
  Document, Paragraph, Text, Bold, Italic, Strike, HardBreak, HorizontalRule, Blockquote, BulletList, OrderedList, ListItem, ListKeymap, Dropcursor, Gapcursor,
  Heading.configure({ levels: [3] }),
  Secret,
  Named.configure({ suggestion: suggest.options, renderText: ({ node }) => String(node.attrs["label"]), renderHTML: ({ node, options }) => ["span", options.HTMLAttributes, String(node.attrs["label"])] }),
];

/** Brings the editor to `doc` by changing only what differs, so the cursor stays where it can. */
export function bringTo(editor: Editor, doc: Doc) {
  const now = editor.state.doc, next = editor.schema.nodeFromJSON(doc);
  const start = now.content.findDiffStart(next.content);
  const end = now.content.findDiffEnd(next.content);
  if (start === null || !end) return;
  const overlap = Math.max(0, start - Math.min(end.a, end.b));
  editor.view.dispatch(editor.state.tr.replace(start, end.a + overlap, next.slice(start, end.b + overlap)).setMeta("preventUpdate", true));
}

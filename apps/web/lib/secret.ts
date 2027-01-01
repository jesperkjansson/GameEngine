import { Node, mergeAttributes } from "@tiptap/core";
import { NodeRange, type NodeType, type ResolvedPos } from "@tiptap/pm/model";
import type { Transaction } from "@tiptap/pm/state";
import { findWrapping } from "@tiptap/pm/transform";
import { t } from "./i18n";

/** A part of the text only the game master sees. Its name and shape are core's: see packages/core/src/text.ts. */
export const Secret = Node.create({
  name: "secret",
  group: "block",
  content: "block+",
  defining: true,
  parseHTML: () => [{ tag: "div[data-secret]" }],
  renderHTML: ({ HTMLAttributes }) => ["div", mergeAttributes(HTMLAttributes, { "data-secret": t("text.secretLabel"), role: "group", "aria-label": t("text.secretLabel") }), 0],
});

const isList = (type: NodeType) => type.name === "bulletList" || type.name === "orderedList";

/** How deep the innermost thing of this kind is that holds all of the selection; 0 when nothing does. */
function depthOf($from: ResolvedPos, end: number, is: (type: NodeType) => boolean): number {
  for (let d = $from.sharedDepth(end); d > 0; d--) if (is($from.node(d).type)) return d;
  return 0;
}

/** Cuts the list at `depth` in two (and the secret around it, with `levels` 2) before and after the selected items. */
function cutOut(tr: Transaction, depth: number, levels: 1 | 2) {
  const { $from, $to } = tr.selection;
  const list = $from.node(depth), first = $from.index(depth), last = $to.index(depth);
  const attrs = (at: number) => (list.type.name === "orderedList" ? { ...list.attrs, start: Number(list.attrs["start"] ?? 1) + at } : list.attrs);
  const cut = (pos: number, at: number) => {
    const inner = { type: list.type, attrs: attrs(at) };
    tr.split(pos, levels, levels === 2 ? [{ type: $from.node(depth - 1).type }, inner] : [inner]);
  };
  // The later cut first, so the earlier place still holds.
  if (last < list.childCount - 1) cut($to.after(depth + 1), last + 1);
  if (first > 0) cut($from.before(depth + 1), first);
}

/** Makes what is selected a secret, or no longer one: whole paragraphs, and of a list only the items chosen. */
export function toggleSecret(tr: Transaction): boolean {
  const secret = tr.doc.type.schema.nodes["secret"]!;
  const { $from, $to } = tr.selection;
  const inside = depthOf($from, $to.pos, (type) => type === secret);

  if (inside) {
    const first = $from.index(inside), last = $to.index(inside), node = $from.node(inside);
    if (first === last && isList(node.child(first).type)) {
      const list = node.child(first);
      const items = [$from.index(inside + 1), $to.index(inside + 1)] as const;
      // Where the list itself ends, the cut is beside it, not in it.
      if (last < node.childCount - 1 && items[1] === list.childCount - 1) tr.split($to.after(inside + 1));
      const before = first > 0 && items[0] === 0 ? $from.before(inside + 1) : null;
      cutOut(tr, inside + 1, 2);
      if (before !== null) tr.split(before);
    } else {
      if (last < node.childCount - 1) tr.split($to.after(inside + 1));
      if (first > 0) tr.split($from.before(inside + 1));
    }
    const $now = tr.selection.$from;
    const depth = depthOf($now, tr.selection.to, (type) => type === secret);
    tr.lift(new NodeRange(tr.doc.resolve($now.start(depth)), tr.doc.resolve($now.end(depth)), depth), depth - 1);
    return true;
  }

  const range = $from.blockRange($to);
  const whole = range && findWrapping(range, secret);
  if (whole) {
    tr.wrap(range, whole);
    return true;
  }
  const list = depthOf($from, $to.pos, isList);
  if (!list) return false;
  cutOut(tr, list, 1);
  const now = tr.selection, $now = now.$from;
  const depth = depthOf($now, now.to, isList);
  const chosen = new NodeRange(tr.doc.resolve($now.before(depth)), tr.doc.resolve($now.after(depth)), depth - 1);
  const around = findWrapping(chosen, secret);
  if (!around) return false;
  tr.wrap(chosen, around);
  return true;
}

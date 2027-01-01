import { getSchema } from "@tiptap/core";
import { Blockquote } from "@tiptap/extension-blockquote";
import { Document } from "@tiptap/extension-document";
import { BulletList, ListItem, OrderedList } from "@tiptap/extension-list";
import { Paragraph } from "@tiptap/extension-paragraph";
import { Text } from "@tiptap/extension-text";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import { describe, expect, it } from "vitest";
import { plain, withoutSecrets, type Doc, type Node } from "@gme/core";
import { Secret, toggleSecret } from "./secret";

const schema = getSchema([Document, Paragraph, Text, Blockquote, BulletList, OrderedList, ListItem, Secret]);
const p = (text: string): Node => ({ type: "paragraph", content: [{ type: "text", text }] });
const item = (text: string, ...more: Node[]): Node => ({ type: "listItem", content: [p(text), ...more] });
const bullets = (...content: Node[]): Node => ({ type: "bulletList", content });
const secret = (...content: Node[]): Node => ({ type: "secret", content });

/** Selects from the word `from` through the word `to`, presses, and gives the new state. */
function press(content: Node[] | EditorState, from = "", to = from) {
  let state = Array.isArray(content) ? EditorState.create({ schema, doc: schema.nodeFromJSON({ type: "doc", content }) }) : content;
  if (from) {
    const place = (word: string) => { let at = -1; state.doc.descendants((n, pos) => { if (n.text === word) at = pos; }); return at; };
    state = state.apply(state.tr.setSelection(TextSelection.create(state.doc, place(from), place(to) + to.length)));
  }
  const tr = state.tr;
  expect(toggleSecret(tr)).toBe(true);
  tr.doc.check();
  return state.apply(tr);
}
const seen = (s: EditorState) => plain(withoutSecrets(s.doc.toJSON() as Doc)).split("\n").filter(Boolean);
const chosen = (s: EditorState) => s.doc.textBetween(s.selection.from, s.selection.to, " ");

describe("only I can see this", () => {
  const list = [p("before"), bullets(item("a"), item("b"), item("c")), p("after")];
  it.each([["a", "a", "b c"], ["b", "b", "a c"], ["c", "c", "a b"], ["a", "b", "c"], ["b", "c", "a"], ["a", "c", ""]])("bullets %s to %s", (from, to, rest) => {
    const s = press(list, from, to);
    expect(seen(s)).toEqual(["before", ...rest.split(" ").filter(Boolean), "after"]);
    expect(chosen(s).startsWith(from) && chosen(s).endsWith(to)).toBe(true);
    expect(seen(press(s))).toEqual(["before", "a", "b", "c", "after"]); // and back
  });
  it("a bullet inside a bullet, without the one it's in", () => {
    const s = press([bullets(item("a", bullets(item("x"), item("y"))), item("b"))], "y");
    expect(seen(s)).toEqual(["a", "x", "b"]);
  });
  it("numbers go on where they were", () => {
    const s = press([{ type: "orderedList", attrs: { start: 1 }, content: [item("a"), item("b"), item("c")] }], "b");
    const starts: number[] = [];
    s.doc.descendants((n) => { if (n.type.name === "orderedList") starts.push(n.attrs["start"] as number); });
    expect(starts).toEqual([1, 2, 3]);
  });
  it("paragraphs, one or several, and a quote", () => {
    expect(seen(press([p("a"), p("b"), p("c")], "a", "b"))).toEqual(["c"]);
    expect(seen(press([p("a"), { type: "blockquote", content: [p("b"), p("c")] }], "b"))).toEqual(["a", "c"]);
  });
  it("lets out only what is chosen", () => {
    expect(seen(press([secret(p("a"), p("b"), p("c"))], "b"))).toEqual(["b"]);
    expect(seen(press([secret(bullets(item("a"), item("b"), item("c")))], "a"))).toEqual(["a"]);
    expect(seen(press([secret(p("x"), bullets(item("a"), item("b")), p("y"))], "b"))).toEqual(["b"]);
    expect(seen(press([secret(p("x"), bullets(item("a"), item("b")), p("y"))], "b", "y"))).toEqual(["a", "b", "y"]);
  });
});

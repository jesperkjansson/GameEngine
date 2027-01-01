"use client";
import { useEffect, useRef, useState } from "react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import { Bold, EyeOff, Heading, Italic, List } from "lucide-react";
import type { Doc } from "@gme/core";
import { Button, IconButton } from "@gme/ui";
import { bringTo, extensions } from "@/lib/editor";
import { t } from "@/lib/i18n";
import { toggleSecret } from "@/lib/secret";
import { createSuggest } from "@/lib/suggest";
import { SuggestList } from "./SuggestList";
import s from "./TextEditor.module.css";

type Props = {
  label: string;
  placeholder: string;
  value: Doc;
  onChange: (value: Doc) => void;
  /** Where this text is, for undo: writing here within a second is one step. */
  place: string;
};

export function TextEditor({ label, placeholder, value, onChange, place }: Props) {
  const [suggest] = useState(() => createSuggest(place));
  const [kit] = useState(() => extensions(suggest));
  /** The text as this editor last knew it. Anything else comes from undo or another tab. */
  const mine = useRef(value);
  const editor = useEditor({
    immediatelyRender: true, // only ever loaded in the browser: see LazyTextEditor
    extensions: kit,
    content: value,
    editorProps: { attributes: { role: "textbox", "aria-multiline": "true", "aria-label": label } },
    onUpdate: ({ editor: e }) => {
      mine.current = e.getJSON() as Doc;
      onChange(mine.current);
    },
    onBlur: () => suggest.close(),
  });
  const on = useEditorState({
    editor,
    // There is none for a moment, while the page comes to life.
    selector: ({ editor: e }) => ({
      empty: !!e?.isEmpty,
      bold: !!e?.isActive("bold"),
      italic: !!e?.isActive("italic"),
      heading: !!e?.isActive("heading"),
      list: !!e?.isActive("bulletList"),
      secret: !!e?.isActive("secret"),
    }),
  });

  useEffect(() => {
    if (value === mine.current) return;
    mine.current = value;
    bringTo(editor, value);
  }, [editor, value]);

  const run = () => editor.chain().focus();
  return (
    <div className={s.editor}>
      <div role="toolbar" aria-label={t("text.tools")} className={s.tools}>
        <IconButton label={t("text.bold")} icon={<Bold />} pressed={!!on?.bold} onPress={() => run().toggleBold().run()} />
        <IconButton label={t("text.italic")} icon={<Italic />} pressed={!!on?.italic} onPress={() => run().toggleItalic().run()} />
        <IconButton label={t("text.heading")} icon={<Heading />} pressed={!!on?.heading} onPress={() => run().toggleHeading({ level: 3 }).run()} />
        <IconButton label={t("text.list")} icon={<List />} pressed={!!on?.list} onPress={() => run().toggleBulletList().run()} />
        <Button kind="quiet" pressed={!!on?.secret} onPress={() => run().command(({ tr }) => toggleSecret(tr)).run()}><EyeOff aria-hidden />{t("text.secret")}</Button>
      </div>
      <div className={s.text} data-empty={on?.empty ? placeholder : undefined}>
        <EditorContent editor={editor} />
      </div>
      <SuggestList suggest={suggest} editor={editor} />
    </div>
  );
}

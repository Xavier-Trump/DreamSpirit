"use client";

import { useEffect, useRef } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import { JSONContent } from "@tiptap/core";
import Placeholder from "@tiptap/extension-placeholder";
import StarterKit from "@tiptap/starter-kit";
import { Bold, Heading2, Italic, List, RemoveFormatting } from "lucide-react";

type RichTextEditorProps = {
  value?: JSONContent;
  onChange: (payload: { json: JSONContent; text: string }) => void;
  insertTextRequest?: {
    id: number;
    text: string;
  } | null;
  placeholder?: string;
  editable?: boolean;
};

export function RichTextEditor({
  value,
  onChange,
  insertTextRequest,
  placeholder = "从还记得的那个画面写起……",
  editable = true
}: RichTextEditorProps) {
  const lastInsertId = useRef<number | null>(null);
  const lastContent = useRef(value);
  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder
      })
    ],
    immediatelyRender: false,
    editorProps: {
      attributes: { role: "textbox", "aria-label": "梦境内容", "aria-multiline": "true" }
    },
    content: value,
    editable,
    onUpdate: ({ editor: instance }) => {
      const json = instance.getJSON();
      lastContent.current = json;
      onChange({ json, text: instance.getText() });
    }
  });

  useEffect(() => {
    // Replacing the document after a local keystroke interrupts the caret and IME composition.
    if (editor && value && value !== lastContent.current) {
      lastContent.current = value;
      editor.commands.setContent(value, false);
    }
  }, [editor, value]);

  useEffect(() => {
    editor?.setEditable(editable, false);
  }, [editable, editor]);

  useEffect(() => {
    if (!editor || !editable || !insertTextRequest || lastInsertId.current === insertTextRequest.id) {
      return;
    }

    const text = insertTextRequest.text.trim();
    if (!text) {
      return;
    }

    lastInsertId.current = insertTextRequest.id;
    editor
      .chain()
      .focus("end")
      .insertContent({
        type: "paragraph",
        content: [
          {
            type: "text",
            text
          }
        ]
      })
      .run();
  }, [editable, editor, insertTextRequest]);

  if (!editor) {
    return <div className="rich-editor-shell"><div className="ProseMirror">编辑器加载中...</div></div>;
  }

  return (
    <div className="rich-editor-shell">
      <div className="editor-toolbar" role="group" aria-label="文字格式">
        {[
          {
            label: "加粗",
            Icon: Bold,
            active: editor.isActive("bold"),
            run: () => editor.chain().focus().toggleBold().run()
          },
          {
            label: "斜体",
            Icon: Italic,
            active: editor.isActive("italic"),
            run: () => editor.chain().focus().toggleItalic().run()
          },
          {
            label: "列表",
            Icon: List,
            active: editor.isActive("bulletList"),
            run: () => editor.chain().focus().toggleBulletList().run()
          },
          {
            label: "小标题",
            Icon: Heading2,
            active: editor.isActive("heading", { level: 2 }),
            run: () => editor.chain().focus().toggleHeading({ level: 2 }).run()
          },
          {
            label: "清空格式",
            Icon: RemoveFormatting,
            run: () => editor.chain().focus().clearNodes().unsetAllMarks().run()
          }
        ].map(({ label, Icon, active, run }) => (
          <button
            key={label}
            type="button"
            disabled={!editable}
            title={label}
            aria-label={label}
            aria-pressed={active}
            onClick={run}
          >
            <Icon size={17} aria-hidden="true" />
          </button>
        ))}
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}

// Keep the saved formatting while the journal is in reading mode.
export function DreamText({ value, text }: { value: JSONContent; text: string }) {
  const editor = useEditor({
    extensions: [StarterKit],
    content: value,
    editable: false,
    immediatelyRender: false
  });
  return editor && !editor.isEmpty
    ? <EditorContent className="dream-text" editor={editor} />
    : <p className="dream-text">{text}</p>;
}

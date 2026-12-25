import { createElement, useEffect, useState } from "react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { Bold, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, Quote, Redo2, Strikethrough, Underline, Undo2 } from "lucide-react";
import { useAdminText } from "./useAdminText";

const EXTENSIONS = [StarterKit.configure({ heading: { levels: [1, 2, 3, 4] }, link: { openOnClick: false, autolink: false, HTMLAttributes: { target: null, rel: null, class: null } } }), Image];

/** Writes a post as people see it. onChange gets { html, json } together, so the two stored forms never disagree. */
export default function AdminRichText({ html, onChange, disabled, label }) {
  const { x } = useAdminText();
  const [address, setAddress] = useState(null);
  const editor = useEditor({ extensions: EXTENSIONS, content: html, editable: !disabled, editorProps: { attributes: { role: "textbox", "aria-multiline": "true", "aria-label": label } },
    onUpdate: ({ editor: current }) => onChange({ html: current.getHTML(), json: current.getJSON() }) });
  useEffect(() => { editor?.setEditable(!disabled, false); }, [editor, disabled]);
  const on = useEditorState({ editor, selector: ({ editor: e }) => e ? { bold: e.isActive("bold"), italic: e.isActive("italic"), underline: e.isActive("underline"), strike: e.isActive("strike"), h2: e.isActive("heading", { level: 2 }), h3: e.isActive("heading", { level: 3 }),
    bulletList: e.isActive("bulletList"), orderedList: e.isActive("orderedList"), blockquote: e.isActive("blockquote"), link: e.isActive("link"), undo: e.can().undo(), redo: e.can().redo() } : {} });
  if (!editor) return null;
  const run = (command) => () => command(editor.chain().focus()).run();
  const tools = [
    ["bold", Bold, x("In đậm", "Bold"), run((c) => c.toggleBold())], ["italic", Italic, x("In nghiêng", "Italic"), run((c) => c.toggleItalic())], ["underline", Underline, x("Gạch chân", "Underline"), run((c) => c.toggleUnderline())], ["strike", Strikethrough, x("Gạch ngang", "Strikethrough"), run((c) => c.toggleStrike())],
    ["h2", Heading2, x("Tiêu đề lớn", "Heading"), run((c) => c.toggleHeading({ level: 2 }))], ["h3", Heading3, x("Tiêu đề nhỏ", "Subheading"), run((c) => c.toggleHeading({ level: 3 }))],
    ["bulletList", List, x("Danh sách", "Bulleted list"), run((c) => c.toggleBulletList())], ["orderedList", ListOrdered, x("Danh sách số", "Numbered list"), run((c) => c.toggleOrderedList())], ["blockquote", Quote, x("Trích dẫn", "Quote"), run((c) => c.toggleBlockquote())],
    ["link", Link2, x("Liên kết", "Link"), () => on.link ? run((c) => c.extendMarkRange("link").unsetLink())() : setAddress({ kind: "link", value: "" })], ["image", ImagePlus, x("Ảnh", "Image"), () => setAddress({ kind: "image", value: "" })],
  ];
  const insert = () => {
    const url = address.value.trim();
    if (!/^https:\/\/\S+$/.test(url)) return;
    if (address.kind === "image") editor.chain().focus().setImage({ src: url, alt: "" }).run();
    else if (editor.state.selection.empty) editor.chain().focus().insertContent({ type: "text", text: url, marks: [{ type: "link", attrs: { href: url } }] }).run();
    else editor.chain().focus().setLink({ href: url }).run();
    setAddress(null);
  };
  return <div className="admin-richtext">
    <div className="admin-richtext-tools" role="toolbar" aria-label={x("Định dạng", "Formatting")}>
      {tools.map(([key, icon, name, action]) => <button key={key} type="button" className="admin-icon-button" aria-label={name} title={name} aria-pressed={Boolean(on[key])} disabled={disabled} onClick={action}>{createElement(icon, { size: 16 })}</button>)}
      <button type="button" className="admin-icon-button" aria-label={x("Hoàn tác", "Undo")} title={x("Hoàn tác", "Undo")} disabled={disabled || !on.undo} onClick={run((c) => c.undo())}><Undo2 size={16} /></button>
      <button type="button" className="admin-icon-button" aria-label={x("Làm lại", "Redo")} title={x("Làm lại", "Redo")} disabled={disabled || !on.redo} onClick={run((c) => c.redo())}><Redo2 size={16} /></button>
    </div>
    {address && <div className="admin-richtext-address"><input autoFocus className="admin-search" type="url" placeholder="https://" aria-label={address.kind === "image" ? x("Địa chỉ ảnh (https)", "Image address (https)") : x("Địa chỉ liên kết (https)", "Link address (https)")} value={address.value}
      onChange={(event) => setAddress({ ...address, value: event.target.value })} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); insert(); } if (event.key === "Escape") { event.stopPropagation(); event.preventDefault(); setAddress(null); } }} />
      <button type="button" className="admin-secondary-button" onClick={insert} disabled={!/^https:\/\/\S+$/.test(address.value.trim())}>{x("Chèn", "Insert")}</button><button type="button" className="admin-text-button" onClick={() => setAddress(null)}>{x("Huỷ", "Cancel")}</button></div>}
    <EditorContent editor={editor} className="admin-richtext-body" />
  </div>;
}

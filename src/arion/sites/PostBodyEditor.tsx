/**
 * arion/sites/PostBodyEditor.tsx — the words of a post (piece 5: posts on the
 * platform). Prose, never raw HTML or markup to type: headings, bold, italic,
 * lists, a quote, a link (a small pop-over: the address and the words), and
 * pictures from the one media picker every builder uses (upload, the
 * library, made with AI). What it hands back is HTML that arion-api cleans
 * again on save (lib/sitePosts/html.js).
 *
 * Pictures the platform keeps for the site are written /media/<file> in the
 * post (the published site serves them there); here they are shown from
 * arion-api's public media route, and written back as /media/ on every change.
 */
import { useEffect, useMemo, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import { Bold, Italic, List, ListOrdered, Quote, Heading2, Heading3, Link as LinkIcon, Image as ImageIcon, Undo2, Redo2 } from 'lucide-react';
import { DesignMediaPicker } from '../../design/ui/DesignMediaPicker';
import { mediaShown, mediaStored } from './postMedia';

const tool: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minWidth: 36, minHeight: 36,
  border: '1px solid var(--border, #E2E8F0)', borderRadius: 6, background: 'var(--surface, #fff)', cursor: 'pointer', color: 'var(--text-primary, #0B1C24)',
};
const on: React.CSSProperties = { ...tool, background: '#E0F2FE', borderColor: '#38BDF8' };

/** The app's own styles flatten headings and lists; inside the editor they look like what they are. */
const EDITOR_CSS = '.post-body-editor h2{font-size:1.45em;font-weight:700;line-height:1.3;margin:.9em 0 .35em}'
  + '.post-body-editor h3{font-size:1.2em;font-weight:700;line-height:1.3;margin:.8em 0 .3em}'
  + '.post-body-editor p{margin:0 0 .75em}'
  + '.post-body-editor ul{list-style:disc;padding-left:1.4em;margin:0 0 .75em}.post-body-editor ol{list-style:decimal;padding-left:1.4em;margin:0 0 .75em}'
  + '.post-body-editor blockquote{border-left:3px solid #CBD5E1;padding-left:.9em;color:#475569;margin:0 0 .75em}'
  + '.post-body-editor a{color:#0369A1;text-decoration:underline}.post-body-editor img{max-width:100%;height:auto;border-radius:6px}';

export function PostBodyEditor({ value, onChange, mediaBase }: { value: string; onChange: (html: string) => void; mediaBase: string }) {
  const [linkOpen, setLinkOpen] = useState(false);
  const [href, setHref] = useState('');
  const [words, setWords] = useState('');
  const [picking, setPicking] = useState(false);
  const initial = useMemo(() => mediaShown(value || '', mediaBase), []); // eslint-disable-line react-hooks/exhaustive-deps

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] } }),
      Link.configure({ openOnClick: false, autolink: true, HTMLAttributes: { rel: 'noopener' } }),
      Image.configure({ inline: false, allowBase64: false }),
    ],
    content: initial,
    onUpdate: ({ editor: e }) => onChange(mediaStored(e.getHTML(), mediaBase)),
    editorProps: { attributes: { 'aria-label': 'The words of your post', class: 'post-body-editor', style: 'min-height:320px;padding:12px 14px;outline:none;font-size:15px;line-height:1.6' } },
  });
  useEffect(() => () => editor?.destroy(), [editor]);
  if (!editor) return null;

  const openLink = () => {
    const prev = editor.getAttributes('link').href || '';
    const { from, to } = editor.state.selection;
    setHref(prev);
    setWords(editor.state.doc.textBetween(from, to, ' '));
    setLinkOpen(true);
  };
  const saveLink = () => {
    const h = href.trim();
    if (!h) { editor.chain().focus().extendMarkRange('link').unsetLink().run(); setLinkOpen(false); return; }
    const { from, to } = editor.state.selection;
    if (from === to && words.trim()) {
      editor.chain().focus().insertContent({ type: 'text', text: words.trim(), marks: [{ type: 'link', attrs: { href: h } }] }).run();
    } else {
      editor.chain().focus().extendMarkRange('link').setLink({ href: h }).run();
    }
    setLinkOpen(false);
  };

  const b = (label: string, active: boolean, run: () => void, icon: React.ReactNode) => (
    <button type="button" aria-label={label} title={label} aria-pressed={active} style={active ? on : tool} onMouseDown={(e) => e.preventDefault()} onClick={run}>{icon}</button>
  );

  return (
    <div style={{ border: '1px solid var(--border, #E2E8F0)', borderRadius: 10, background: 'var(--surface, #fff)' }}>
      <style>{EDITOR_CSS}</style>
      <div role="toolbar" aria-label="Formatting" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, padding: 8, borderBottom: '1px solid var(--border, #E2E8F0)' }}>
        {b('Heading', editor.isActive('heading', { level: 2 }), () => editor.chain().focus().toggleHeading({ level: 2 }).run(), <Heading2 size={16} />)}
        {b('Smaller heading', editor.isActive('heading', { level: 3 }), () => editor.chain().focus().toggleHeading({ level: 3 }).run(), <Heading3 size={16} />)}
        {b('Bold', editor.isActive('bold'), () => editor.chain().focus().toggleBold().run(), <Bold size={16} />)}
        {b('Italic', editor.isActive('italic'), () => editor.chain().focus().toggleItalic().run(), <Italic size={16} />)}
        {b('Bulleted list', editor.isActive('bulletList'), () => editor.chain().focus().toggleBulletList().run(), <List size={16} />)}
        {b('Numbered list', editor.isActive('orderedList'), () => editor.chain().focus().toggleOrderedList().run(), <ListOrdered size={16} />)}
        {b('Quote', editor.isActive('blockquote'), () => editor.chain().focus().toggleBlockquote().run(), <Quote size={16} />)}
        {b('Link', editor.isActive('link'), openLink, <LinkIcon size={16} />)}
        {b('Picture', false, () => setPicking(true), <ImageIcon size={16} />)}
        <span style={{ flex: 1 }} />
        {b('Undo', false, () => editor.chain().focus().undo().run(), <Undo2 size={16} />)}
        {b('Redo', false, () => editor.chain().focus().redo().run(), <Redo2 size={16} />)}
      </div>
      {linkOpen && (
        <div data-testid="post-link-popover" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'flex-end', padding: 10, borderBottom: '1px solid var(--border, #E2E8F0)', background: '#F8FAFC' }}>
          <label style={{ display: 'grid', gap: 4, fontSize: 12 }}>Goes to
            <input value={href} onChange={(e) => setHref(e.target.value)} placeholder="https://… or /contact/" style={{ minHeight: 36, padding: '6px 8px', borderRadius: 6, border: '1px solid var(--border, #CBD5E1)', minWidth: 240 }} />
          </label>
          {editor.state.selection.empty && (
            <label style={{ display: 'grid', gap: 4, fontSize: 12 }}>Words people click
              <input value={words} onChange={(e) => setWords(e.target.value)} style={{ minHeight: 36, padding: '6px 8px', borderRadius: 6, border: '1px solid var(--border, #CBD5E1)', minWidth: 180 }} />
            </label>
          )}
          <button type="button" className="abtn abtn-sky" onClick={saveLink}>{href.trim() ? 'Add link' : 'Remove link'}</button>
          <button type="button" style={tool} onClick={() => setLinkOpen(false)}>Cancel</button>
        </div>
      )}
      <EditorContent editor={editor} />
      {picking && (
        <DesignMediaPicker
          current={null}
          logoUrl={null}
          onDesign={[]}
          site={null}
          onClose={() => setPicking(false)}
          onPick={(img) => { editor.chain().focus().setImage({ src: img.src, alt: img.alt || '' }).run(); setPicking(false); }}
        />
      )}
    </div>
  );
}

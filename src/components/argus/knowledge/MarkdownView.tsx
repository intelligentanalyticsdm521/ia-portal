// MarkdownView — the owner's playbook (and ARION's learnings) read as a page:
// headings, lists, tables, bold and links, from lib/agentKnowledge.ts
// markdownBlocks. Rendered as React elements, never as HTML, so nothing in a
// document can run on the page.
import { markdownBlocks, markdownInline } from "../../../lib/agentKnowledge";

function Inline({ text }: { text: string }) {
  return (
    <>
      {markdownInline(text).map((t, i) => {
        if (t.type === "strong") return <strong key={i}>{t.text}</strong>;
        if (t.type === "em") return <em key={i}>{t.text}</em>;
        if (t.type === "code") return <code key={i} className="rounded bg-slate-100 px-1 text-[11px]">{t.text}</code>;
        if (t.type === "link") return <a key={i} href={t.href} target="_blank" rel="noopener noreferrer" className="text-violet-700 underline">{t.text}</a>;
        return <span key={i}>{t.text}</span>;
      })}
    </>
  );
}

const HEADING = ["text-base", "text-[15px]", "text-sm", "text-sm", "text-xs", "text-xs"];

export function MarkdownView({ markdown, empty }: { markdown: string | null | undefined; empty?: string }) {
  const blocks = markdownBlocks(markdown);
  if (!blocks.length) return <p className="text-xs text-slate-500">{empty || "Nothing written yet."}</p>;
  return (
    <div className="space-y-2 text-xs leading-relaxed text-slate-800" data-markdown-view>
      {blocks.map((b, i) => {
        if (b.type === "heading") return <p key={i} className={`${HEADING[b.level - 1]} font-bold text-slate-900 ${i ? "pt-1" : ""}`}><Inline text={b.text} /></p>;
        if (b.type === "list") {
          const L = b.ordered ? "ol" : "ul";
          return <L key={i} className={`${b.ordered ? "list-decimal" : "list-disc"} space-y-0.5 pl-5`}>{b.items.map((t, j) => <li key={j}><Inline text={t} /></li>)}</L>;
        }
        if (b.type === "quote") return <blockquote key={i} className="border-l-2 border-slate-300 pl-2 text-slate-600"><Inline text={b.text} /></blockquote>;
        if (b.type === "code") return <pre key={i} className="overflow-x-auto rounded bg-slate-50 p-2 text-[11px] ring-1 ring-slate-200">{b.text}</pre>;
        if (b.type === "rule") return <hr key={i} className="border-slate-200" />;
        if (b.type === "table") {
          const [head, ...rest] = b.rows;
          return (
            <div key={i} className="overflow-x-auto">
              <table className="min-w-full border-collapse text-[11px]">
                {head && <thead><tr>{head.map((c, j) => <th key={j} className="border border-slate-200 bg-slate-50 px-2 py-1 text-left font-semibold"><Inline text={c} /></th>)}</tr></thead>}
                <tbody>{rest.map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k} className="border border-slate-200 px-2 py-1 align-top"><Inline text={c} /></td>)}</tr>)}</tbody>
              </table>
            </div>
          );
        }
        return <p key={i}><Inline text={b.text} /></p>;
      })}
    </div>
  );
}

export default MarkdownView;

/**
 * forgeDocuments.ts — what the Documents tab says and checks (Phase 3, D10).
 *
 * forge-api is the gate: it checks every file's type by its name AND its
 * first bytes, refuses anything over 10 MB, and only lets staff and
 * administrators add or archive. This file only saves a person a wasted
 * upload by saying the same thing first, in the same words, and formats the
 * list. Pure (no React, no import.meta.env), so it is tested directly
 * (test/forge-documents.test.mjs).
 */
import type { DocumentRow, EntityKey } from '../../lib/forgeApi';

/** The record types with a Documents tab — the same five forge-api accepts. */
export const DOCUMENT_ENTITIES: EntityKey[] = ['clients', 'assistance', 'funders', 'applications', 'volunteers'];

export const hasDocuments = (entity: EntityKey) => DOCUMENT_ENTITIES.includes(entity);

export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;

const KEPT = ['pdf', 'jpg', 'jpeg', 'png', 'heic', 'docx', 'xlsx'];
const OLD_OFFICE: Record<string, string> = { doc: 'Word', xls: 'Excel', ppt: 'PowerPoint' };

/** What the file picker offers: the kept types, by name and by kind. */
export const ACCEPT_ATTRIBUTE = [
  ...KEPT.map((e) => `.${e}`),
  'application/pdf', 'image/jpeg', 'image/png', 'image/heic',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
].join(',');

export const KEPT_SENTENCE =
  'HESTIA can keep PDFs, photos (JPEG, PNG or HEIC), Word documents (.docx) and Excel workbooks (.xlsx), up to 10 MB each.';

const extOf = (name: string) => {
  const dot = name.lastIndexOf('.');
  return dot > 0 && dot < name.length - 1 ? name.slice(dot + 1).toLowerCase() : '';
};

/** "820 KB", "1.4 MB", "512 bytes". */
export function formatBytes(n: number): string {
  if (!Number.isFinite(n) || n < 0) return '';
  if (n < 1024) return `${n} ${n === 1 ? 'byte' : 'bytes'}`;
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  return `${(n / (1024 * 1024)).toFixed(1).replace(/\.0$/, '')} MB`;
}

/**
 * Said beside "Add a document" before anything is sent, or null when the file
 * looks fine. The same words forge-api uses, so a person reads one rule.
 */
export function checkBeforeUpload(name: string, size: number): string | null {
  const ext = extOf(name);
  if (!ext) return `“${name}” has no file type at the end of its name, so HESTIA can't tell what it is. ${KEPT_SENTENCE}`;
  if (!KEPT.includes(ext)) {
    const old = OLD_OFFICE[ext];
    return `“${name}” is a .${ext} file. ${KEPT_SENTENCE}${old
      ? ` Open it in ${old} and use "Save as" to save it in the newer format (.${ext}x), then add that.`
      : ' Save it as one of those, then add it again.'}`;
  }
  if (size <= 0) return `“${name}” is empty, so there was nothing to add. Check the file opens on your computer, then add it again.`;
  if (size > MAX_DOCUMENT_BYTES) {
    return `That file is ${formatBytes(size)}. The most HESTIA can keep is 10 MB. Make it smaller (for example, scan at a lower resolution or save it as a PDF), then add it again.`;
  }
  return null;
}

const WHEN = new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

/** "Added by dana@example.org on Oct 10, 2026 · 820 KB" */
export function documentDetail(d: Pick<DocumentRow, 'uploaded_by' | 'uploaded_at' | 'size_bytes'>): string {
  const when = d.uploaded_at ? new Date(d.uploaded_at) : null;
  const on = when && !Number.isNaN(when.getTime()) ? ` on ${WHEN.format(when)}` : '';
  return `Added by ${d.uploaded_by || 'someone'}${on} · ${formatBytes(Number(d.size_bytes))}`;
}

/** What the tab says after a save, so a save is never silent. */
export const addedNotice = (fileName: string) => `Saved. “${fileName}” was added.`;
/* With "Show archived" ticked the file stays in view, so "It no longer shows
   here" was untrue (clicked 31 Oct, book Test 28.10). */
export const archivedNotice = (fileName: string, showingArchived = false) => showingArchived
  ? `“${fileName}” was archived. It stays listed here, marked Archived, while “Show archived” is ticked; Restore brings it back.`
  : `“${fileName}” was archived. It no longer shows here; tick “Show archived” to see it or bring it back.`;
export const restoredNotice = (fileName: string) => `“${fileName}” is back in the list.`;

/**
 * What an empty Documents tab says. "Yet" only when the record has never had
 * one: right after a document was archived it said "No documents yet."
 * (clicked, 10 Oct).
 */
export function emptyDocumentsText(showArchived: boolean, archivedCount: number): string {
  if (showArchived) return 'No documents, archived or not.';
  if (archivedCount > 0) {
    return `No documents showing. ${archivedCount === 1 ? '1 archived document is' : `${archivedCount} archived documents are`} under “Show archived”.`;
  }
  return 'No documents yet.';
}

/** The sentence at the foot of the tab: honest about what is not done. */
export const NO_SCAN_NOTE = 'Files are kept privately for your organization and are not scanned for viruses. Only open files you expect.';

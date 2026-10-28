// CompanyDeleteDialog.tsx - delete a company, and with it everyone at it
// (Brandon 28 Oct 2026: "I need an option to delete the company and the
// records"). The company page and the Contacts list's "..." both open this one
// dialog, so the two never say or do different things.
//
// It uses the deletes that already exist: the people go through
// POST /contacts/bulk/delete (soft delete, the OLIVER archive cascade, back
// from the trash for 30 days), then the company through
// DELETE /lumen-accounts/:id. "Company only" keeps today's behavior.
import { useEffect, useState } from "react";
import { AlertTriangle, Trash2 } from "lucide-react";
import type { PersonRole } from "../../lib/customerModel";
import { personName } from "../../lib/customerModel";

type Get = <T>(path: string) => Promise<T>;
type Post = <T>(path: string, body: unknown) => Promise<T>;
type Del = <T>(path: string) => Promise<T>;

interface Person { id: number; name: string }

/** Everyone at the company: the people holding a role there and the contacts
 *  filed under it, once each. */
export async function companyPeople(get: Get, companyId: number | string): Promise<Person[]> {
  const [roles, filed] = await Promise.all([
    get<{ data: PersonRole[] }>(`/api/v1/customers/company/${companyId}/people`).then(r => r?.data || []),
    get<{ data: Array<{ id: number; first_name?: string; last_name?: string; display_name?: string; email?: string }> }>(`/api/v1/lumen-accounts/${companyId}/contacts`).then(r => r?.data || []),
  ]);
  const out = new Map<number, Person>();
  for (const r of roles) out.set(Number(r.person_contact_id), { id: Number(r.person_contact_id), name: personName(r) });
  for (const c of filed) if (!out.has(Number(c.id))) {
    out.set(Number(c.id), { id: Number(c.id), name: personName({ display_name: c.display_name ?? null, first_name: c.first_name ?? null, last_name: c.last_name ?? null, email: c.email ?? null } as any) });
  }
  return [...out.values()];
}

export function CompanyDeleteDialog({ companyId, companyName, get, post, del, onClose, onDeleted }: {
  companyId: number | string;
  companyName: string;
  get: Get;
  post: Post;
  del: Del;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const [people, setPeople] = useState<Person[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    companyPeople(get, companyId)
      .then(p => { if (!cancelled) setPeople(p); })
      .catch(() => { if (!cancelled) setErr("We couldn't load the people at this company just now."); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId]);

  async function run(withPeople: boolean) {
    setBusy(true);
    setErr(null);
    try {
      if (withPeople && people && people.length) {
        await post("/api/v1/contacts/bulk/delete", { contact_ids: people.map(p => p.id) });
      }
      await del(`/api/v1/lumen-accounts/${companyId}`);
      onDeleted();
    } catch (e) {
      setErr((e as Error)?.message || "Delete failed");
      setBusy(false);
    }
  }

  const n = people?.length ?? 0;
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/50 p-4">
      <div role="dialog" aria-label={`Delete ${companyName}`} className="w-full max-w-md rounded-lg bg-white shadow-xl ring-1 ring-slate-200">
        <div className="border-b border-slate-200 px-4 py-3">
          <div className="flex items-center gap-2 text-rose-700">
            <AlertTriangle className="h-4 w-4" />
            <h3 className="text-sm font-semibold">Delete {companyName}?</h3>
          </div>
        </div>
        <div className="space-y-2 px-4 py-4 text-sm text-slate-700">
          {people == null && !err ? (
            <p className="text-slate-500">Checking who is at this company…</p>
          ) : n === 0 ? (
            <p>Nobody is at this company. Only the company is deleted.</p>
          ) : (
            <>
              <p>{n} {n === 1 ? "person is" : "people are"} at this company:</p>
              <ul className="ml-4 max-h-40 list-disc space-y-0.5 overflow-auto">
                {people!.map(p => <li key={p.id}>{p.name}</li>)}
              </ul>
              <p className="text-xs text-slate-500">Deleting them deletes them everywhere, with their invoices, subscriptions and proposals archived. Everything comes back from the trash for 30 days.</p>
            </>
          )}
          {err && <p className="text-rose-700">{err}</p>}
        </div>
        <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3">
          <button type="button" onClick={onClose} disabled={busy}
            className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50">
            Cancel
          </button>
          {n > 0 && (
            <button type="button" onClick={() => run(false)} disabled={busy}
              className="inline-flex items-center gap-1 rounded border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50">
              Company only
            </button>
          )}
          <button type="button" onClick={() => run(true)} disabled={busy || people == null}
            className="inline-flex items-center gap-1 rounded bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50">
            <Trash2 className="h-3.5 w-3.5" />
            {busy ? "Deleting…" : n > 0 ? `Delete the company and ${n === 1 ? "its person" : `its ${n} people`}` : "Delete the company"}
          </button>
        </div>
      </div>
    </div>
  );
}

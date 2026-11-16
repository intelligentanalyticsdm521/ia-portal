/**
 * AgencyBrandPage - "Your brand, and what your clients see"
 * (screen 5 of knowledge-base/walks/MOCKUP_AGENCY_PLATFORM_2026-11-10.html, built 16 Nov 2026).
 *
 * Where: Consulting > Your brand, and Settings > Your agency > Your brand (/app/settings/brand).
 * Shown only to an agency's own people with the agency platform switched on.
 *
 * Mockup rows, top to bottom: Name your clients see; Logo (light and dark backgrounds), icon;
 * Colors; Portal address (with the DNS record to add); Email sender (with "Domain not verified
 * yet. Until the domain is verified, mail goes out as <name> from IDA's address."); Support
 * contact; Save. Beside it, the preview of a client's screen with the footer "Help: <email> ·
 * Powered by IDA".
 *
 * Behind it: platform-api /me/agency-brand (one brand, blank = IDA's value, unsafe values
 * refused), oliver-api POST /settings/logo (purpose agency_brand: stored, the agency's own
 * business logo untouched), and the "Powered by" house rule (oliver-api PUT
 * /agency/house-rules/show_powered_by).
 *
 * Built on Recommended answers (listed for Brandon): question 9, own domain only; question 12,
 * "Powered by IDA" shown by default (his 15 Nov words) and switchable off only on the paid
 * white-label plan (his 10 Nov words): a per-agency setting.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { useAccessToken } from '../../auth/useAccessToken';
import { useAppState } from '../../app/AppState';
import { useOliverApi } from '../../hooks/useOliverApi';
import { useAgencyWorkspace } from '../../hooks/useAgencyWorkspace';
import { BRAND, brandColor } from '../../config/brand';
import {
  getAgencyBrand, saveAgencyBrand, addAgencyDomain, verifyAgencyDomain, disableAgencyDomain,
  type AgencyBrandSettings, type AgencyBrandView,
} from '../../lib/agencyApi';
import { agencyFooterLine, cleanHost } from '../../lib/agencyWorkspace';

type Fields = Record<keyof AgencyBrandSettings, string>;
const EMPTY: Fields = {
  display_name: '', logo_url: '', logo_on_dark_url: '', icon_url: '', primary_color: '', accent_color: '',
  support_email: '', support_phone: '', sender_name: '', sender_address: '',
};

interface AccountView { plan: { key: string; removes_powered_by: boolean }; status: string; house_rules: { key: string; value: boolean }[] }

function readAsBase64(file: File): Promise<{ contentType: string; dataBase64: string }> {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = () => reject(new Error('Could not read the file.'));
    fr.onload = () => {
      const m = /^data:([^;]+);base64,(.*)$/s.exec(String(fr.result || ''));
      if (!m) return reject(new Error('Could not read the file.'));
      resolve({ contentType: m[1], dataBase64: m[2] });
    };
    fr.readAsDataURL(file);
  });
}

const input = 'min-h-[38px] w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#ABDFF1]';

export function AgencyBrandPage() {
  const { agencyTenantId } = useAgencyWorkspace();
  const { getToken } = useAccessToken();
  const { activeTenantId } = useAppState();
  const oliver = useOliverApi();
  const [view, setView] = useState<AgencyBrandView | null>(null);
  const [fields, setFields] = useState<Fields>(EMPTY);
  const [account, setAccount] = useState<AccountView | null>(null);
  const [host, setHost] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const auth = useCallback(async () => ({ token: (await getToken()).accessToken, tenantId: String(activeTenantId || '') }), [getToken, activeTenantId]);

  const apply = (v: AgencyBrandView) => {
    setView(v);
    const f = { ...EMPTY };
    for (const k of Object.keys(EMPTY) as (keyof AgencyBrandSettings)[]) f[k] = v.settings[k] || '';
    setFields(f);
  };

  const load = useCallback(async () => {
    try {
      apply(await getAgencyBrand(await auth()));
      setAccount(await oliver.get<AccountView>('/agency/account').catch(() => null));
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [auth, oliver]);

  useEffect(() => { if (agencyTenantId) void load(); }, [agencyTenantId, load]);

  const poweredOn = useMemo(() => account?.house_rules.find((r) => r.key === 'show_powered_by')?.value !== false, [account]);

  if (!agencyTenantId) {
    return (
      <div className="mx-auto max-w-4xl p-6">
        <p className="text-sm text-gray-600">Your brand is set by an agency for its clients. This business isn't an agency.</p>
      </div>
    );
  }

  const set = (k: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement>) => setFields({ ...fields, [k]: e.target.value });

  async function save() {
    setBusy(true); setNote(null); setError(null);
    try {
      const patch: Partial<AgencyBrandSettings> = {};
      for (const k of Object.keys(EMPTY) as (keyof AgencyBrandSettings)[]) {
        if ((view?.settings[k] || '') !== fields[k]) patch[k] = fields[k].trim() || null;
      }
      if (Object.keys(patch).length) apply(await saveAgencyBrand(await auth(), patch));
      setNote('Saved. Your clients see it the next time a page opens.');
    } catch (e) {
      setError((e as Error).message);
    } finally { setBusy(false); }
  }

  async function upload(k: 'logo_url' | 'logo_on_dark_url' | 'icon_url', file: File | undefined) {
    if (!file) return;
    setBusy(true); setError(null);
    try {
      const { contentType, dataBase64 } = await readAsBase64(file);
      const r = await oliver.post<{ logoUrl: string }>('/settings/logo', { filename: file.name, contentType, dataBase64, purpose: 'agency_brand' });
      setFields((f) => ({ ...f, [k]: r.logoUrl }));
      setNote(`${file.name} is uploaded. Press Save to use it.`);
    } catch (e) {
      setError((e as Error).message || 'The upload did not work.');
    } finally { setBusy(false); }
  }

  async function domain(action: 'add' | 'verify' | 'remove', h: string) {
    setBusy(true); setError(null); setNote(null);
    try {
      const a = await auth();
      if (action === 'add') { await addAgencyDomain(a, cleanHost(h)); setHost(''); }
      if (action === 'verify') { await verifyAgencyDomain(a, h); setNote(`${h} is verified.`); }
      if (action === 'remove') await disableAgencyDomain(a, h);
      apply(await getAgencyBrand(a));
    } catch (e) {
      setError((e as Error).message);
    } finally { setBusy(false); }
  }

  async function setPoweredBy(on: boolean) {
    setBusy(true); setError(null);
    try {
      await oliver.put('/agency/house-rules/show_powered_by', { value: on });
      setAccount(await oliver.get<AccountView>('/agency/account'));
      apply(await getAgencyBrand(await auth()));
    } catch (e) {
      setError((e as Error).message);
    } finally { setBusy(false); }
  }

  const preview = view?.preview;
  const name = fields.display_name || preview?.name || view?.agency.name || '';
  const primary = /^#[0-9a-fA-F]{6}$/.test(fields.primary_color) ? fields.primary_color : brandColor('#0C4A60');
  const accent = /^#[0-9a-fA-F]{6}$/.test(fields.accent_color) ? fields.accent_color : '#F2C14E';
  const portal = view?.domains.find((d) => d.status === 'verified')?.host || view?.domains[0]?.host || '';
  const footer = agencyFooterLine({ source: 'agency', supportEmail: fields.support_email || preview?.supportEmail || null, poweredBy: poweredOn ? BRAND.platformName : null });

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6" data-testid="agency-brand-page">
      <Link to="/app/settings" className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700">
        <ChevronLeft className="h-3.5 w-3.5" /> All settings
      </Link>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-lg border bg-white p-5 space-y-4" data-tour="agency-brand-form">
          <h1 className="text-2xl font-semibold">Your brand</h1>

          <div data-tour="agency-brand-name">
            <label className="text-sm font-semibold text-gray-900" htmlFor="ab-name">Name your clients see</label>
            <input id="ab-name" className={input} value={fields.display_name} onChange={set('display_name')} placeholder={view?.agency.name} />
          </div>

          <div data-tour="agency-brand-logos">
            <span className="text-sm font-semibold text-gray-900">Logo (light and dark backgrounds), icon</span>
            <div className="mt-1 grid gap-2 sm:grid-cols-3">
              {([['logo_url', 'Logo'], ['logo_on_dark_url', 'Logo on dark'], ['icon_url', 'Icon']] as const).map(([k, label]) => (
                <label key={k} className="flex flex-col items-start gap-1 rounded-md border border-dashed border-gray-300 p-2 text-xs text-gray-600">
                  <span>{label}</span>
                  {fields[k] ? <img src={fields[k]} alt={label} className="h-8 max-w-full object-contain" style={k === 'logo_on_dark_url' ? { background: primary } : undefined} /> : <span className="text-gray-400">IDA's until you add one</span>}
                  <input type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" disabled={busy} onChange={(e) => void upload(k, e.target.files?.[0])} className="text-xs" />
                </label>
              ))}
            </div>
          </div>

          <div data-tour="agency-brand-colors">
            <span className="text-sm font-semibold text-gray-900">Colors</span>
            <div className="mt-1 flex gap-3">
              <input aria-label="Main color" className={input} value={fields.primary_color} onChange={set('primary_color')} placeholder="#1E3A2F" />
              <input aria-label="Second color" className={input} value={fields.accent_color} onChange={set('accent_color')} placeholder="#F2C14E" />
            </div>
          </div>

          <div data-tour="agency-brand-address">
            <span className="text-sm font-semibold text-gray-900">Portal address</span>
            {view?.domains.map((d) => (
              <div key={d.host} className="mt-1 rounded-md border border-gray-200 p-2 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">{d.host}</span>
                  <span className={d.status === 'verified' ? 'text-[#1D9E75]' : 'text-[#B54708]'}>{d.status === 'verified' ? 'Verified' : 'Add this DNS record to verify'}</span>
                </div>
                {d.record && (
                  <div className="mt-1 text-xs text-gray-600" data-testid="agency-brand-dns">
                    Type {d.record.type}, name <code>{d.record.name}</code>, value <code>{d.record.value}</code>
                  </div>
                )}
                <div className="mt-1 flex gap-2">
                  {d.status === 'pending' && <button type="button" disabled={busy} onClick={() => void domain('verify', d.host)} className="rounded border px-2 py-1 text-xs font-semibold">Check the record</button>}
                  <button type="button" disabled={busy} onClick={() => void domain('remove', d.host)} className="rounded border px-2 py-1 text-xs">Stop using it</button>
                </div>
              </div>
            ))}
            {!view?.domains.length && (
              <div className="mt-1 flex gap-2">
                <input aria-label="Portal address" className={input} value={host} onChange={(e) => setHost(e.target.value)} placeholder="portal.youragency.com" />
                <button type="button" disabled={busy || !host.trim()} onClick={() => void domain('add', host)} className="rounded-md border border-gray-300 px-3 text-sm font-semibold">Add</button>
              </div>
            )}
          </div>

          <div data-tour="agency-brand-sender">
            <span className="text-sm font-semibold text-gray-900">Email sender</span>
            <div className="mt-1 grid gap-2 sm:grid-cols-2">
              <input aria-label="Sender name" className={input} value={fields.sender_name} onChange={set('sender_name')} placeholder={name} />
              <input aria-label="Sender address" className={input} value={fields.sender_address} onChange={set('sender_address')} placeholder="hello@youragency.com" />
            </div>
            {!view?.sender_domain_verified && (
              <p className="mt-1 text-xs text-[#B54708]">Domain not verified yet. Until the domain is verified, mail goes out as "{fields.sender_name || name}" from {BRAND.platformName}'s address.</p>
            )}
          </div>

          <div data-tour="agency-brand-support">
            <span className="text-sm font-semibold text-gray-900">Support contact</span>
            <div className="mt-1 grid gap-2 sm:grid-cols-2">
              <input aria-label="Support email" className={input} value={fields.support_email} onChange={set('support_email')} placeholder="help@youragency.com" />
              <input aria-label="Support phone" className={input} value={fields.support_phone} onChange={set('support_phone')} placeholder="(555) 010-2000" />
            </div>
          </div>

          <div data-tour="agency-brand-powered-by">
            <label className="flex items-start gap-2 text-sm text-gray-800">
              <input type="checkbox" className="mt-1" checked={poweredOn} disabled={busy || (!account?.plan.removes_powered_by && poweredOn)}
                onChange={(e) => void setPoweredBy(e.target.checked)} />
              <span>
                Show "Powered by {BRAND.platformName}" on your clients' screens
                <span className="block text-xs text-gray-500">
                  {account?.plan.removes_powered_by ? 'Your white-label plan lets you switch it off.' : 'Shown on your plan. The white-label plan can switch it off.'}
                </span>
              </span>
            </label>
          </div>

          {error && <div role="alert" className="text-sm text-[#B42318]">{error}</div>}
          {note && <div className="text-sm text-[#1D9E75]">{note}</div>}
          <button type="button" disabled={busy} onClick={() => void save()} data-tour="agency-brand-save"
            className="rounded-md border border-[#0C4A60] bg-[#0C4A60] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">Save</button>
        </section>

        <section className="rounded-lg border bg-white p-5" data-tour="agency-brand-preview">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">What your clients see</h2>
          <div className="mt-3 overflow-hidden rounded-lg border">
            <div className="flex items-center gap-3 px-4 py-3 text-white" style={{ background: primary }}>
              {fields.logo_on_dark_url || fields.logo_url
                ? <img src={fields.logo_on_dark_url || fields.logo_url} alt={name} className="h-7 max-w-[160px] object-contain" />
                : <span className="font-semibold">{name}</span>}
              {portal && <span className="ml-auto text-xs opacity-80">{portal}</span>}
            </div>
            <div className="space-y-3 p-4">
              <div className="text-lg font-semibold text-gray-900">Good morning, your client</div>
              <button type="button" className="rounded-md px-3 py-1.5 text-sm font-semibold" style={{ background: accent, color: '#111827' }}>Get help from {name}</button>
            </div>
            {footer && <div className="border-t px-4 py-2 text-xs text-gray-500" data-testid="agency-brand-footer">{footer}</div>}
          </div>
        </section>
      </div>
    </div>
  );
}

export default AgencyBrandPage;

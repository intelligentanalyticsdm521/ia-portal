/**
 * Digital Presence (ARION) > Hosting > Mailboxes (PLAN_IDA_WORK item 7.7), built 16 Nov 2026 to
 * knowledge-base/walks/MOCKUP_BUSINESS_MAILBOXES_2026-11-10.html on its Recommended answers:
 *   1  the mailbox list: Mailbox, Status, Included, New password / Remove; "2 of 3 used (ARION Pro)";
 *      the plan's mailbox size and daily sends (question 5: the IT add-on line is dropped, no IT
 *      add-on is sold), and where to read mail
 *   2  Add mailbox: Mailbox name @domain, Name people see (optional), Cancel / Make mailbox; the
 *      password shown once with Copy; the refusals with their link to Plan & Pricing > Add-ons,
 *      where the add-on purchase flow (item 3.8) sells the extra mailbox and the own domain
 *   3  Email records for the domain: mail that goes elsewhere today waits for Switch my mail here
 * Mailbox changes stay a dry run on arion-api (MAILBOX_WRITES); the page says so above the list.
 * While the catalog row arion_mailboxes is "coming soon" the page shows the coming-soon banner
 * (founder decision 12 Jun 2026: a coming-soon page still renders).
 */
import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { Card, EmptyPanel, ErrorBanner, Loading, StatusPill } from '../../components/Ui';
import { ComingSoonBanner } from '../../../components/ComingSoonBanner';
import {
  addRefusal, DNS_STATUS_WORDS, DOMAIN_DNS_ROUTE, includedWords, MAIL_APP_LINE, MailboxError, refusalLink,
  statusPill, usedLine, useMailboxesApi, writesNote,
  type Mailbox, type MailboxesAnswer, type MailboxesApi,
} from '../../../lib/mailboxesApi';

type Notice =
  | { kind: 'password'; address: string; password: string; note: string; made: boolean }
  | { kind: 'waiting'; text: string }
  | { kind: 'error'; text: string; code: string | null }
  | { kind: 'done'; text: string };

const TONE = { ok: 'active', warn: 'warning', off: 'info' } as const;

export function HostingMailboxes({ status }: { status?: string }) {
  const api = useMailboxesApi();
  return <MailboxesScreen api={api} comingSoon={status === 'coming_soon'} />;
}

export function MailboxesScreen({ api, comingSoon = false }: { api: Pick<MailboxesApi, 'list' | 'make' | 'newPassword' | 'remove' | 'switchMail'>; comingSoon?: boolean }) {
  const [data, setData] = useState<MailboxesAnswer | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [shown, setShown] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    try { setData(await api.list()); setLoadError(null); } catch (e) { setLoadError((e as Error).message); }
  }, [api]);
  useEffect(() => { void load(); }, [load]);

  const fail = (e: unknown) => {
    const err = e as MailboxError;
    setNotice({ kind: 'error', text: err.message, code: err.code || null });
  };

  const openAdd = () => {
    setCopied(false);
    const refused = addRefusal(data?.allowance);
    if (refused) { setAdding(false); setNotice({ kind: 'error', text: refused.message, code: refused.code }); return; }
    setNotice(null);
    setAdding(true);
  };

  const make = async () => {
    if (!data?.domain) return;
    setBusy('make');
    setNotice(null);
    try {
      const r = await api.make({ domain: data.domain, localPart: name.trim(), displayName: shown.trim() || null });
      setAdding(false); setName(''); setShown(''); setCopied(false);
      if (r.password) setNotice({ kind: 'password', address: r.mailbox.address, password: r.password, note: r.password_note || '', made: true });
      else setNotice({ kind: 'waiting', text: r.next_step || `${r.mailbox.address} is being set up.` });
      await load();
    } catch (e) { fail(e); } finally { setBusy(null); }
  };

  const newPassword = async (m: Mailbox) => {
    setBusy(`pw-${m.id}`);
    setNotice(null);
    try {
      const r = await api.newPassword(m.id);
      setCopied(false);
      setNotice({ kind: 'password', address: m.address, password: r.password, note: r.password_note, made: false });
    } catch (e) { fail(e); } finally { setBusy(null); }
  };

  const remove = async (m: Mailbox) => {
    if (!window.confirm(`Remove ${m.address}? The mailbox and the mail in it are removed.`)) return;
    setBusy(`rm-${m.id}`);
    setNotice(null);
    try {
      await api.remove(m.id);
      setNotice({ kind: 'done', text: `${m.address} was removed.` });
      await load();
    } catch (e) { fail(e); } finally { setBusy(null); }
  };

  const switchMail = async () => {
    setBusy('switch');
    setNotice(null);
    try {
      await api.switchMail();
      setNotice({ kind: 'done', text: `Your mail for ${data?.domain} now comes to these mailboxes. It can take a few hours to reach everyone.` });
      await load();
    } catch (e) { fail(e); } finally { setBusy(null); }
  };

  const copy = async (text: string) => {
    try { await navigator.clipboard?.writeText(text); setCopied(true); } catch { setCopied(false); }
  };

  if (!data && !loadError) return <Loading />;

  const banner = comingSoon ? (
    <ComingSoonBanner feature="Business mailboxes" detail="Mailboxes on your own domain are being finished. You can look around; a mailbox you ask for waits until IDA switches them on." />
  ) : null;

  if (!data) return <div data-testid="arion-mailboxes">{banner}<ErrorBanner message={loadError || 'Your mailboxes could not be read just now. Try again in a minute.'} /></div>;

  const a = data.allowance;
  const link = notice?.kind === 'error' ? refusalLink(notice.code) : null;
  const note = writesNote(data.writes);

  const noticeBox = notice && (
    <div data-testid="mailbox-notice">
      {notice.kind === 'password' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="mbx-good" style={GOOD}><strong>{notice.made ? `${notice.address} is ready.` : `A new password for ${notice.address}.`}</strong></div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <span>Password:</span>
            <code data-testid="mailbox-password" style={{ fontFamily: 'ui-monospace, Consolas, monospace', wordBreak: 'break-all' }}>{notice.password}</code>
            <button type="button" className="abtn" onClick={() => void copy(notice.password)}>{copied ? 'Copied' : 'Copy'}</button>
          </div>
          <div style={NOTE}>{notice.note || 'Shown once. Write it down now: IDA does not keep it. You can set a new one at any time.'}</div>
        </div>
      )}
      {notice.kind === 'waiting' && <div style={NOTE}>{notice.text}</div>}
      {notice.kind === 'done' && <div style={GOOD}>{notice.text}</div>}
      {notice.kind === 'error' && (
        <div style={BAD} data-testid="mailbox-error">
          {notice.text}{link && <> <Link to={link.href} style={{ fontWeight: 600, textDecoration: 'underline' }} data-testid="mailbox-buy-link">{link.label}</Link></>}
        </div>
      )}
    </div>
  );

  if (!data.domain) {
    const refused = addRefusal(a);
    return (
      <div data-testid="arion-mailboxes">
        {banner}
        <Card title="Mailboxes">
          {refused?.code === 'needs_own_domain' ? (
            <div style={BAD} data-testid="mailbox-error">
              {refused.message} <Link to={refusalLink('needs_own_domain')!.href} style={{ fontWeight: 600, textDecoration: 'underline' }} data-testid="mailbox-buy-link">Add your own domain</Link>
            </div>
          ) : (
            <div style={NOTE} data-testid="mailbox-no-domain">
              Your mailboxes go on your own domain. Connect your domain to your website first on{' '}
              <Link to={DOMAIN_DNS_ROUTE} style={{ fontWeight: 600, textDecoration: 'underline' }}>Domain &amp; DNS</Link>, then come back here.
            </div>
          )}
        </Card>
      </div>
    );
  }

  return (
    <div data-testid="arion-mailboxes">
      {banner}
      <Card>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }} data-tour="mailboxes-header">
            <h3 className="card-ttl" style={{ marginRight: 'auto' }}>Mailboxes on {data.domain}</h3>
            <span style={SMALL} data-testid="mailboxes-used">{usedLine(a)}</span>
            <button type="button" className="abtn abtn-sky" onClick={openAdd} data-tour="mailboxes-add" data-testid="mailboxes-add">Add mailbox</button>
          </div>
          {note && <div style={SMALL} data-testid="mailboxes-writes-note">{note}</div>}

          {adding && (
            <div style={SCREEN} data-testid="mailbox-form" data-tour="mailbox-form">
              <label htmlFor="mbx-name"><strong>Mailbox name</strong></label>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <input id="mbx-name" value={name} onChange={(e) => setName(e.target.value)} aria-label="Mailbox name" placeholder="info" style={INPUT} data-testid="mailbox-name" />
                <span>@{data.domain}</span>
              </div>
              <label htmlFor="mbx-shown"><strong>Name people see</strong> (optional)</label>
              <div><input id="mbx-shown" value={shown} onChange={(e) => setShown(e.target.value)} aria-label="Name people see" style={{ ...INPUT, width: 260, maxWidth: '100%' }} data-testid="mailbox-shown" /></div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" className="abtn" onClick={() => { setAdding(false); setName(''); setShown(''); }} data-testid="mailbox-cancel">Cancel</button>
                <button type="button" className="abtn abtn-sky" disabled={!name.trim() || busy === 'make'} onClick={() => void make()} data-testid="mailbox-make">{busy === 'make' ? 'Making...' : 'Make mailbox'}</button>
              </div>
            </div>
          )}

          {noticeBox}

          {data.mailboxes.length === 0 ? (
            <EmptyPanel message="No mailboxes yet. Add mailbox makes your first one, for example info@." />
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="tbl" data-testid="mailboxes-table" data-tour="mailboxes-table">
                <thead><tr><th>Mailbox</th><th>Status</th><th>Included</th><th /></tr></thead>
                <tbody>
                  {data.mailboxes.map((m) => {
                    const pill = statusPill(m.status);
                    return (
                      <tr key={m.id} data-testid="mailbox-row">
                        <td>{m.address}{m.display_name ? <div style={SMALL}>{m.display_name}</div> : null}</td>
                        <td>
                          <StatusPill status={TONE[pill.tone]} label={pill.text} />
                        </td>
                        <td>{includedWords(m, a)}</td>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          {/* The mockup: a ready mailbox has New password and Remove; one IDA is setting up has none. */}
                          {m.status === 'active' && (
                            <>
                              <button type="button" className="abtn" disabled={busy === `pw-${m.id}`} onClick={() => void newPassword(m)} data-testid="mailbox-new-password">New password</button>{' '}
                              <button type="button" className="abtn" disabled={busy === `rm-${m.id}`} onClick={() => void remove(m)} data-testid="mailbox-remove">Remove</button>
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <p style={SMALL} data-testid="mailboxes-limits">{data.limits.sentence}</p>
          <p style={SMALL}>{MAIL_APP_LINE}</p>
        </div>
      </Card>

      {data.dns && (
        <Card title={`Email records for ${data.domain}`} style={{ marginTop: 16 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} data-tour="mailboxes-records">
            {data.dns.mail_elsewhere && (
              <div style={NOTE} data-testid="mail-elsewhere">
                {data.dns.mail_elsewhere}{' '}
                <button type="button" className="abtn" disabled={busy === 'switch'} onClick={() => void switchMail()} data-testid="switch-mail">Switch my mail here</button>
              </div>
            )}
            <div style={{ overflowX: 'auto' }}>
              <table className="tbl" data-testid="mailbox-records">
                <thead><tr><th>Type</th><th>Name</th><th>Value</th><th>Status</th></tr></thead>
                <tbody>
                  {data.dns.rows.map((r) => (
                    <tr key={`${r.kind}-${r.name}`}>
                      <td>{r.kind}</td>
                      <td>{r.name}</td>
                      <td style={{ fontFamily: 'ui-monospace, Consolas, monospace', fontSize: 12, wordBreak: 'break-all' }}>{r.value}</td>
                      <td>{DNS_STATUS_WORDS[r.status] || r.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p style={SMALL}>Where IDA looks after your domain, IDA adds these for you. Otherwise, add them where your domain is managed.</p>
          </div>
        </Card>
      )}
    </div>
  );
}

const SMALL: CSSProperties = { fontSize: 13, color: 'var(--text-muted)', margin: 0 };
const NOTE: CSSProperties = { background: '#FFF4D6', color: '#8A5A00', borderRadius: 6, padding: '8px 10px', fontSize: 14 };
const GOOD: CSSProperties = { background: '#DDF3EB', color: '#14724F', borderRadius: 6, padding: '8px 10px', fontSize: 14 };
const BAD: CSSProperties = { background: '#FDECEA', color: '#B42318', borderRadius: 6, padding: '8px 10px', fontSize: 14 };
const SCREEN: CSSProperties = { border: '1px dashed var(--border, #D5E2E8)', borderRadius: 8, padding: 14, display: 'flex', flexDirection: 'column', gap: 10 };
const INPUT: CSSProperties = { border: '1px solid var(--border, #D5E2E8)', borderRadius: 6, padding: '6px 8px', font: 'inherit' };

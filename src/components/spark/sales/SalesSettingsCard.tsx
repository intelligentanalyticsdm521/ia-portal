// SalesSettingsCard — the two "gone quiet" numbers on the Deals page (SPARK
// Sales Essentials, 23 Oct 2026): after how many days a sent proposal has gone
// quiet (no view or reply; default 5) and a deal has gone quiet (no activity;
// default 7, and its owner is told once). LUMEN GET/PUT /api/v1/deals/sales-settings.
import { useState } from "react";
import { SIGNAL_WORDS, readDaysInput, type SalesSettings } from "../../../lib/salesSignals";

interface Api { put: <T>(path: string, body: unknown) => Promise<T> }

export function SalesSettingsCard({ api, settings, onSaved, errorWords }: {
  api: Api; settings: SalesSettings; onSaved: (s: SalesSettings) => void; errorWords: (err: unknown) => string;
}) {
  const [quote, setQuote] = useState(String(settings.quote_quiet_days));
  const [deal, setDeal] = useState(String(settings.deal_quiet_days));
  const [words, setWords] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    const q = readDaysInput(quote);
    const d = readDaysInput(deal);
    if (typeof q !== "number") { setWords(q.error); return; }
    if (typeof d !== "number") { setWords(d.error); return; }
    setBusy(true); setWords(null);
    try {
      const r = await api.put<{ data: SalesSettings }>("/api/v1/deals/sales-settings", { quote_quiet_days: q, deal_quiet_days: d });
      onSaved(r.data);
      setWords(SIGNAL_WORDS.saved);
    } catch (err) {
      setWords(errorWords(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="spark-mini-card mb-3" data-sales-settings>
      <div className="spark-mini-card-header">
        <span className="spark-mini-card-title">{SIGNAL_WORDS.settingsTitle}</span>
      </div>
      <div className="grid gap-2 md:grid-cols-2">
        <label className="text-xs text-slate-600">
          {SIGNAL_WORDS.quoteQuietLabel}
          <input type="number" min={1} max={90} className="spark-field-input mt-1" value={quote} onChange={(e) => setQuote(e.target.value)} data-quote-quiet-days />
        </label>
        <label className="text-xs text-slate-600">
          {SIGNAL_WORDS.dealQuietLabel}
          <input type="number" min={1} max={90} className="spark-field-input mt-1" value={deal} onChange={(e) => setDeal(e.target.value)} data-deal-quiet-days />
        </label>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <button onClick={() => void save()} disabled={busy} className="spark-btn spark-btn-primary" data-save-sales-settings>Save</button>
        {words && <span className="text-xs text-slate-600" role="status" data-sales-settings-words>{words}</span>}
      </div>
    </div>
  );
}

export default SalesSettingsCard;

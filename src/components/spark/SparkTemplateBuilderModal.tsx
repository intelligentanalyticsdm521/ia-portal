/**
 * SparkTemplateBuilderModal — the TEMPLATE door onto Email Studio.
 *
 * One Creative Studio (Brandon, 11 Nov 2026: "The idea is to have one
 * Creative Studio so all the different studios look and function the exact
 * same, just with the appropriate widgets"): an email template opens in the
 * same Design Studio every studio is (design/ui/EmailStudio). A new one opens
 * on the shared start screen (pick a template or start blank). The older
 * email builder this door opened is deleted.
 *
 * This file is only the two things a TEMPLATE has that an email does not:
 * where its row is read from and written to (components/spark/emailTemplateRow,
 * pure and driven by `node --test`), and the settings that belong to a
 * template (its name, category, who it comes from, whether it is active),
 * which sit in the studio's right panel as "This template".
 */
import { useCallback, useEffect, useState } from "react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { IadmModal, IadmButton } from "../IadmModal";
import { EmailStudio } from "../../design/ui/EmailStudio";
import type { FinishedEmail } from "../../design/email/finish";
import {
  settingsFromRow, storedOfTemplate, templateBlockers, templateCreateBody, templatePatchBody,
  DEFAULT_TEMPLATE_SETTINGS, type EmailTemplateRow, type TemplateCategory, type TemplateSettings,
} from "./emailTemplateRow";
import { apiErrorMessage } from "../../lib/apiErrorMessage";

interface Sender {
  id: number;
  display_name: string | null;
  effective_display_name?: string | null;
  email_address: string;
  is_default: boolean;
}

export interface SparkTemplateBuilderModalProps {
  open: boolean;
  /** The row to design, or null to start a new one. */
  templateId: number | null;
  onClose: () => void;
  /** Called after a save so the library refreshes. */
  onChanged?: () => void;
}

export function SparkTemplateBuilderModal({
  open, templateId, onClose, onChanged,
}: SparkTemplateBuilderModalProps) {
  const spark = useSparkApi();
  const { get, post, patch, ready } = spark;

  const [row, setRow] = useState<EmailTemplateRow | null>(null);
  const [settings, setSettings] = useState<TemplateSettings>(DEFAULT_TEMPLATE_SETTINGS);
  const [senders, setSenders] = useState<Sender[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  /**
   * The id a save writes to.
   *
   * It is NOT `templateId`. A system-seeded row (tenant `iadm-platform`) is
   * readable by every business and writable by none: the route answers a PATCH
   * on one by CLONING it into the tenant and returning the clone. Without
   * carrying that new id, a second Save would clone the system row again and
   * the business would collect a fresh copy per press.
   */
  const [savingToId, setSavingToId] = useState<number | null>(templateId);

  /* ── Open the row ────────────────────────────────────────────────────────
     A new template loads nothing and lands on the builder's own starter
     gallery, which is the one place a shape is chosen. */
  useEffect(() => {
    if (!open || !ready) return;
    setLoadError(null);
    setSavingToId(templateId);

    get<{ data?: Sender[] } | Sender[]>("/api/v1/senders")
      .then((r) => setSenders((r as { data?: Sender[] })?.data || (Array.isArray(r) ? r : [])))
      .catch(() => setSenders([]));

    if (templateId == null) {
      setRow(null);
      setSettings({ ...DEFAULT_TEMPLATE_SETTINGS });
      return;
    }
    setLoading(true);
    get<EmailTemplateRow>(`/api/v1/email-templates/${templateId}`)
      .then((t) => { setRow(t); setSettings(settingsFromRow(t)); })
      .catch((e) => setLoadError(apiErrorMessage(e)))
      .finally(() => setLoading(false));
  }, [open, ready, templateId, get]);

  /* ── Saving ────────────────────────────────────────────────────────────── */
  const save = useCallback(async (f: FinishedEmail): Promise<EmailTemplateRow | null> => {
    const missing = templateBlockers(f, settings);
    if (missing.length) throw new Error(`This template still needs ${missing.join(" and ")}.`);
    if (savingToId == null) {
      const created = await post<EmailTemplateRow>("/api/v1/email-templates", templateCreateBody(f, settings));
      const saved = (created as { data?: EmailTemplateRow })?.data ?? created;
      if (saved?.id) { setSavingToId(saved.id); setRow(saved); }
      onChanged?.();
      return saved;
    }
    const updated = await patch<EmailTemplateRow>(`/api/v1/email-templates/${savingToId}`, templatePatchBody(f, settings));
    const saved = (updated as { data?: EmailTemplateRow })?.data ?? updated;
    if (saved?.id && saved.id !== savingToId) { setSavingToId(saved.id); setRow(saved); }
    onChanged?.();
    return saved;
  }, [onChanged, patch, post, savingToId, settings]);

  if (!open) return null;

  if (loading || loadError) {
    return (
      <IadmModal
        open
        onClose={onClose}
        product="spark"
        eyebrow="SPARK · Email template"
        title={loadError ? "That template could not be opened" : "Opening…"}
        size="info"
        footer={<IadmButton variant="ghost" onClick={onClose}>Close</IadmButton>}
      >
        <div style={{ padding: 20, fontSize: 13, color: loadError ? "#B91C1C" : "#5A7A8A" }}>
          {loadError || "Reading the template."}
        </div>
      </IadmModal>
    );
  }

  const isSystem = !!row?.is_system && savingToId === templateId;

  return (
    <EmailStudio
      kind="email"
      initial={null}
      stored={row ? storedOfTemplate(row) : null}
      subject={row?.subject || ""}
      draftKey={`template-${templateId ?? "new"}`}
      // A marketing template carries the unsubscribe footer; a transactional one does not need it.
      marketing={settings.category === "marketing"}
      applyLabel={savingToId == null ? "Create template" : "Save template"}
      onClose={onClose}
      onSaveDraft={async (f) => {
        const saved = await save(f);
        return saved?.name ? `Saved “${saved.name}”.` : "Saved.";
      }}
      onUse={async (f) => { await save(f); onClose(); }}
      panel={
        <TemplateSettingsPanel
          settings={settings}
          onChange={setSettings}
          senders={senders}
          templateKey={row?.template_key || null}
          isSystem={isSystem}
          isNew={savingToId == null}
        />
      }
    />
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   The settings a TEMPLATE has and an email does not
   ══════════════════════════════════════════════════════════════════════════ */

function TemplateSettingsPanel({
  settings, onChange, senders, templateKey, isSystem, isNew,
}: {
  settings: TemplateSettings;
  onChange: (next: TemplateSettings) => void;
  senders: Sender[];
  templateKey: string | null;
  isSystem: boolean;
  isNew: boolean;
}) {
  const set = <K extends keyof TemplateSettings>(k: K, v: TemplateSettings[K]) =>
    onChange({ ...settings, [k]: v });

  return (
    <div style={{ padding: "12px 16px", borderBottom: "1px solid #E2E8F0", background: "#F8FAFC", display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={LABEL}>This template</div>

      <Field label="Name" help="Only your team sees it.">
        <input
          style={INPUT}
          data-testid="template-name"
          value={settings.name}
          onChange={(e) => set("name", e.target.value)}
          placeholder="e.g. Spring offer"
        />
      </Field>

      {isSystem && (
        <div style={{ fontSize: 10, color: "#B45309", background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 4, padding: "6px 8px", lineHeight: 1.45 }}>
          This is one of the templates that ship with the platform. Saving makes
          your business its own copy to change. The original stays as it was.
        </div>
      )}

      <Field label="Category" help="Marketing sends carry the unsubscribe footer and obey the suppression list.">
        <select
          style={INPUT}
          value={settings.category}
          onChange={(e) => set("category", e.target.value as TemplateCategory)}
        >
          <option value="marketing">Marketing</option>
          <option value="transactional">Transactional</option>
          <option value="system">System</option>
        </select>
      </Field>

      <Field label="What it is for" help="A note for your team. Nobody receiving the email sees it.">
        <input
          style={INPUT}
          value={settings.description}
          onChange={(e) => set("description", e.target.value)}
          placeholder="e.g. Sent the day after a first visit"
        />
      </Field>

      <Field label="Comes from" help="Leave it on the business default unless this one template needs its own address.">
        <select
          style={INPUT}
          value={settings.from_email}
          onChange={(e) => {
            const v = e.target.value;
            const picked = senders.find((s) => s.email_address === v);
            onChange({
              ...settings,
              from_email: v,
              from_name: settings.from_name || (picked ? (picked.effective_display_name || picked.display_name || "") : ""),
            });
          }}
        >
          <option value="">Your business default</option>
          {senders.map((s) => (
            <option key={s.id} value={s.email_address}>
              {s.email_address}{s.is_default ? " (default)" : ""}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Name on the envelope">
        <input
          style={INPUT}
          value={settings.from_name}
          onChange={(e) => set("from_name", e.target.value)}
          placeholder="Your business name"
        />
      </Field>

      <Field label="Replies go to" help="Blank sends replies back to the address above.">
        <input
          style={INPUT}
          value={settings.reply_to}
          onChange={(e) => set("reply_to", e.target.value)}
          placeholder="you@yourbusiness.com"
        />
      </Field>

      {!isNew && (
        <>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12 }}
            title="An inactive template stays in the library but nothing can send it.">
            <input type="checkbox" checked={settings.is_active}
              onChange={(e) => set("is_active", e.target.checked)} />
            Ready to use
          </label>
          {templateKey && (
            <div style={{ fontSize: 10, color: "#94A3B8", lineHeight: 1.45 }}>
              Referred to in your automations as{" "}
              <span style={{ fontFamily: "ui-monospace, monospace", color: "#5A7A8A" }}>{templateKey}</span>.
              Renaming the template here does not change that, on purpose.
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Field({ label, help, children }: { label: string; help?: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
      <span style={{ ...LABEL, textTransform: "none", letterSpacing: 0, fontWeight: 500 }}>{label}</span>
      {children}
      {help && <span style={{ fontSize: 10, color: "#94A3B8", lineHeight: 1.4 }}>{help}</span>}
    </div>
  );
}

const LABEL: React.CSSProperties = {
  fontSize: 10, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "#5A7A8A",
};

const INPUT: React.CSSProperties = {
  border: "1px solid #CBD5E1", borderRadius: 4, padding: "5px 7px", fontSize: 12,
  background: "#fff", color: "#0B1C24", width: "100%",
};

export default SparkTemplateBuilderModal;

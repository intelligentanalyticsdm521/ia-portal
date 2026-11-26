// The Integrations hub's look, from the approved mockup's own CSS
// (walks/MOCKUP_ARGUS_INTEGRATIONS_REDESIGN_2026-11-16.html: .tw-head, .tabs, .search, .chips, .tiles,
// .tile, .logo, .pill, .btn, .lnk, .card, .kv, .strip, .conn, .banner). Every class starts "ih-" so
// nothing else on the page is touched. Used by IntegrationsHubPage and IntegrationAppPage.
export const HUB_CSS = `
.ih{max-width:1100px;margin:0 auto;padding:24px;display:flex;flex-direction:column;gap:14px;color:#0B1C24;font-size:13px}
.ih-head{background:#fff;border:1px solid #E5E7EB;border-radius:8px;padding:16px 18px;display:flex;flex-direction:column;gap:10px}
.ih-t{font-size:22px;font-weight:600;color:#111827;margin:0}
.ih-s{font-size:13px;color:#6B7280;margin:0}
.ih-tabs{display:flex;gap:4px;border-bottom:1px solid #E2E8F0;flex-wrap:wrap}
.ih-tabs button{padding:7px 12px;font-size:12.5px;font-weight:600;color:#5A7A8A;border:0;border-bottom:2px solid transparent;margin-bottom:-1px;background:none;cursor:pointer}
.ih-tabs button.on{color:#111827;border-color:#97CC04}
.ih-ct{display:inline-block;margin-left:5px;font-size:10.5px;padding:0 6px;border-radius:99px;background:#F1F5F9;color:#475569}
.ih-ct.w{background:#FEF3C7;color:#92400E}
.ih-search{display:flex;align-items:center;gap:8px;border:1px solid #CBD5E1;border-radius:8px;background:#fff;padding:8px 11px}
.ih-search input{border:0;outline:0;flex:1;font-size:13px;color:#0B1C24;background:transparent;min-width:0}
.ih-chips{display:flex;gap:6px;flex-wrap:wrap}
.ih-chips button{padding:4px 10px;border-radius:99px;font-size:11.5px;font-weight:600;background:#fff;border:1px solid #E2E8F0;color:#475569;white-space:nowrap;cursor:pointer}
.ih-chips button.on{background:#0F1630;border-color:#0F1630;color:#fff}
.ih-chips em{font-style:normal;color:#94A3B8;margin-left:3px;font-weight:500}
.ih-chips button.on em{color:#B6C2D9}
.ih-cat{font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#5A7A8A;margin-top:4px}
.ih-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,230px),1fr));gap:10px}
.ih-tile{background:#fff;border:1px solid #E5E7EB;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:6px;min-width:0}
.ih-tile.hl{box-shadow:0 0 0 2px #97CC04}
.ih-top{display:flex;align-items:center;gap:8px;min-width:0}
.ih-n{font-weight:700;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ih-d{font-size:11.5px;color:#5A7A8A;flex:1;margin:0}
.ih-used{font-size:10.5px;color:#94A3B8;min-height:1em}
.ih-ft{display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap}
.ih-logo{display:inline-grid;place-items:center;width:28px;height:28px;border-radius:7px;font-size:11px;font-weight:800;color:#fff;flex:none}
.ih-logo.lg{width:44px;height:44px;border-radius:10px;font-size:16px}
.ih-pill{display:inline-flex;align-items:center;gap:4px;padding:2px 9px;border-radius:99px;font-size:11px;font-weight:600;white-space:nowrap}
.ih-ok{background:#D1FAE5;color:#047857}.ih-warn{background:#FEF3C7;color:#92400E}.ih-grey{background:#F1F5F9;color:#475569}
.ih-soon{background:#EEF2FF;color:#3730A3}.ih-argus{background:#F1F8DC;color:#3F5A00}
.ih-btn{display:inline-flex;align-items:center;gap:5px;padding:6px 11px;font-weight:600;font-size:12px;border-radius:6px;white-space:nowrap;border:1px solid #CBD5E1;background:#fff;color:#0B1C24;cursor:pointer;text-decoration:none}
.ih-btn.pri{background:#0F1630;border-color:#0F1630;color:#fff}
.ih-btn.sm{padding:3px 8px;font-size:11px}
.ih-btn.ghost{border-color:transparent;color:#5A7A8A;background:none}
.ih-btn:disabled,.ih-btn.off{color:#94A3B8;border-color:#E2E8F0;background:#fff;cursor:not-allowed}
.ih-btns{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.ih-lnk{font-size:11.5px;color:#2563EB;text-decoration:underline;text-underline-offset:2px;background:none;border:0;padding:0;cursor:pointer}
.ih-card{background:#fff;border:1px solid #E2E8F0;border-radius:10px;padding:14px;min-width:0;display:flex;flex-direction:column;gap:8px}
.ih-card-ttl{font-size:14px;font-weight:700;margin:0}
.ih-kv{display:flex;justify-content:space-between;gap:12px;padding:6px 0;border-bottom:1px dashed #E2E8F0;font-size:12px}
.ih-kv:last-child{border-bottom:0}
.ih-kv>span:first-child{color:#5A7A8A}
.ih-kv b{font-weight:600;text-align:right}
.ih-strip{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:8px}
.ih-strip div{background:#fff;border:1px solid #E2E8F0;border-radius:8px;padding:9px 11px}
.ih-strip b{display:block;font-size:17px}
.ih-strip small{color:#5A7A8A;font-size:11px}
.ih-strip .w{border-color:#FDE68A;background:#FFFBEB}
.ih-conn{display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:start;padding:10px 0;border-bottom:1px solid #F1F5F9}
.ih-conn:last-child{border-bottom:0}
.ih-conn .n{font-weight:700;display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.ih-conn .d{font-size:12px;color:#5A7A8A}
.ih-conn .why{font-size:12px;color:#92400E;margin-top:3px}
.ih-act{display:flex;flex-direction:column;align-items:flex-end;gap:4px}
.ih-banner{border-radius:8px;padding:10px 12px;font-size:12.5px}
.ih-banner.warn{background:#FFFBEB;border:1px solid #FDE68A;color:#78350F}
.ih-banner.plain{background:#F8FAFC;border:1px solid #E2E8F0;color:#334155}
.ih-em{font-size:11.5px;color:#5A7A8A}
.ih-list{margin:0;padding-left:18px;font-size:12.5px;display:flex;flex-direction:column;gap:3px}
.ih-table{width:100%;border-collapse:collapse;font-size:12px}
.ih-table th{text-align:left;color:#5A7A8A;font-weight:600;padding:6px 4px;border-bottom:1px solid #E2E8F0}
.ih-table td{padding:7px 4px;border-bottom:1px solid #F1F5F9;vertical-align:top}
.ih-cols2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:12px}
.ih-back{font-size:12px;color:#6B7280;text-decoration:none}
.ih-modal-bg{position:fixed;inset:0;background:rgba(15,22,48,.35);display:grid;place-items:center;z-index:60;padding:16px}
.ih-modal{background:#fff;border-radius:12px;padding:18px;width:min(100%,440px);display:flex;flex-direction:column;gap:10px;box-shadow:0 20px 50px rgba(0,0,0,.2)}
.ih-field{display:flex;flex-direction:column;gap:4px}
.ih-field label{font-size:12px;font-weight:600;color:#334155}
.ih-field input,.ih-field textarea{border:1px solid #CBD5E1;border-radius:7px;padding:8px 10px;font-size:13px;font-family:inherit}
.ih-radio{display:flex;gap:9px;align-items:flex-start;border:1px solid #E2E8F0;border-radius:8px;padding:9px 11px;cursor:pointer}
.ih-radio.on{border-color:#97CC04;background:#FBFDF4}
.ih-note{font-size:12px;border-radius:8px;padding:8px 11px;background:#ECFDF5;color:#065F46}
.ih-err{font-size:12px;border-radius:8px;padding:8px 11px;background:#FEF2F2;color:#991B1B}
.ih-phone-only{display:none}
.ih-panes{display:none}
.ih-wrap{overflow-wrap:anywhere;word-break:break-word}
.ih-code{width:100%;box-sizing:border-box;border:1px solid #E2E8F0;border-radius:6px;background:#F8FAFC;padding:6px 8px;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:11.5px;color:#334155}
.ih-radio input[type=radio]{margin-top:3px;accent-color:#97CC04}
.ih-warn-text{color:#92400E;font-weight:600}
.ih-stack{display:flex;flex-direction:column;gap:8px;min-width:0}
@media (max-width:640px){.ih-panes{display:flex;flex-wrap:nowrap;gap:0;justify-content:space-between;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;-webkit-overflow-scrolling:touch}.ih-panes::-webkit-scrollbar{display:none}.ih-panes button{white-space:nowrap;padding:7px 6px;font-size:11.5px;margin-bottom:0}.ih-paned .ih-head{padding:14px 10px}.ih-paned [data-pane]:not(.on){display:none}.ih-paned .ih-cols2{display:contents}.ih-paned .ih-kv{flex-direction:column;gap:2px}.ih-paned .ih-kv b{text-align:left}.ih-paned .ih-head .ih-act{align-items:flex-start}.ih-chips{flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch;padding-bottom:4px}.ih{padding:12px}.ih-phone-only{display:block}.ih-desk-only{display:none}.ih-conn{grid-template-columns:auto 1fr}.ih-act{grid-column:1/-1;align-items:flex-start}}
`;

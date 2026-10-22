import React from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useArionContext } from '../useArionContext';
import { useProductAccess } from '../../hooks/useProductAccess';
import { featureContext } from '../../components/navVisibility';
import { PlanWall } from '../../components/PlanWall';
import { isWordPressSite, tabOpen, tabsFor } from '../arionNavMap';

/**
 * ArionPageTabs — the tab bar of a page that holds what used to be several
 * pages (arionNavMap.ARION_TABBED_PAGES). The open tab is ?tab=<id>, so an old
 * address that redirects here (Indexing -> Site Audit ?tab=indexing) opens on
 * the right tab and the browser's back button works.
 *
 * Each tab is gated on its OLD page's catalog key: a tab the plan does not
 * include shows a lock beside its name and, when opened, the same "Not in your
 * plan" card the old page showed. WordPress-only tabs are left off a site that
 * is not WordPress.
 */
export function ArionPageTabs({ pageKey, render }: {
  pageKey: string;
  render: (tabId: string) => React.ReactNode;
}) {
  const { selectedSite } = useArionContext();
  const { pathname } = useLocation();
  const { payload } = useProductAccess(pathname);
  const ctx = featureContext(payload);
  const [params, setParams] = useSearchParams();
  const tabs = tabsFor(pageKey, isWordPressSite(selectedSite as any));
  if (tabs.length === 0) return null;
  const asked = params.get('tab');
  const active = tabs.find((t) => t.id === asked) || tabs[0];

  const choose = (id: string) => {
    const next = new URLSearchParams(params);
    if (id === tabs[0].id) next.delete('tab'); else next.set('tab', id);
    setParams(next, { replace: false });
  };

  return (
    <div>
      {tabs.length > 1 && (
        <div className="ptabs" role="tablist" aria-label="Sections of this page" style={{ marginBottom: 16 }}>
          {tabs.map((t) => {
            const open = tabOpen(t, ctx);
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active.id === t.id}
                data-tour={`tab-${t.id}`}
                className={`ptab${active.id === t.id ? ' active' : ''}`}
                onClick={() => choose(t.id)}
                title={open ? undefined : 'Not in your plan'}
              >
                {t.label}
                {!open && <Lock size={11} style={{ marginLeft: 4, verticalAlign: '-1px' }} aria-label="Not in your plan" />}
              </button>
            );
          })}
        </div>
      )}
      <div role="tabpanel">
        {active.gate ? (
          <PlanWall serviceKey={active.gate}>{render(active.id)}</PlanWall>
        ) : (
          render(active.id)
        )}
      </div>
    </div>
  );
}

/** A row of buttons that open pop-ups, each named in the address as ?open=<id>. */
export function usePopup(): [string | null, (id: string | null) => void] {
  const [params, setParams] = useSearchParams();
  const open = params.get('open');
  const set = (id: string | null) => {
    const next = new URLSearchParams(params);
    if (id) next.set('open', id); else next.delete('open');
    setParams(next, { replace: !id });
  };
  return [open, set];
}

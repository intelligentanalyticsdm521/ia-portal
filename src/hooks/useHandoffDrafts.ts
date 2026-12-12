// useHandoffDrafts - the AI hand-off batches' API calls (LUMEN /api/v1/drafts/*, 16 Nov 2026; approved
// walks/MOCKUP_AI_HANDOFF_BATCHES_2026-11-16.html). sparkApi does NOT strip the { data } envelope.
// Read when a page asks (no polling, convention_data_fetching).
import { useMemo } from "react";
import { useSparkApi } from "./useSparkApi";
import { readBatch, readDetail, readRow, type Batch, type DraftDetail, type DraftRow, type Learned, type Mark } from "../lib/handoffBatches";

type Env<T> = { data?: T };

export function useHandoffDrafts() {
  const spark = useSparkApi();
  return useMemo(() => ({
    ready: spark.ready,
    async batches(waiting = false, batchId: string | null = null): Promise<Batch[]> {
      const q = new URLSearchParams();
      if (waiting) q.set("waiting", "1");
      if (batchId) q.set("batch", batchId);
      const out = await spark.get<Env<{ batches?: unknown[] }>>(`/api/v1/drafts/batches${q.toString() ? `?${q}` : ""}`);
      return (out?.data?.batches || []).map(readBatch).filter((x): x is Batch => !!x);
    },
    async items(batchId: string | null): Promise<{ rows: DraftRow[]; others: DraftRow[] }> {
      const out = await spark.get<Env<{ rows?: unknown[]; others?: unknown[] }>>(`/api/v1/drafts/items${batchId ? `?batch=${encodeURIComponent(batchId)}` : ""}`);
      const read = (xs?: unknown[]) => (xs || []).map(readRow).filter((x): x is DraftRow => !!x);
      return { rows: read(out?.data?.rows), others: read(out?.data?.others) };
    },
    async item(itemId: string): Promise<DraftDetail | null> {
      const out = await spark.get<Env<{ item?: unknown }>>(`/api/v1/drafts/items/${encodeURIComponent(itemId)}`);
      return readDetail(out?.data?.item);
    },
    async mark(itemId: string, mark: Mark, reasons: string[] = [], note: string | null = null): Promise<{ nMarks: number; words: string }> {
      const out = await spark.post<Env<{ nMarks?: number; words?: string }>>(`/api/v1/drafts/items/${encodeURIComponent(itemId)}/mark`, { mark, reasons, note });
      return { nMarks: Number(out?.data?.nMarks) || 0, words: out?.data?.words || "" };
    },
    async markPost(postId: string, mark: Mark, reasons: string[] = []): Promise<{ nMarks: number; words: string }> {
      const out = await spark.post<Env<{ nMarks?: number; words?: string }>>("/api/v1/brand-check/mark", { refTable: "core.tenant_social_post", refId: postId, mark, reasons, surface: "handoff_list" });
      return { nMarks: Number(out?.data?.nMarks) || 0, words: out?.data?.words || "" };
    },
    async fix(itemId: string, key: string, undo = false): Promise<DraftDetail | null> {
      const out = await spark.post<Env<{ item?: unknown }>>(`/api/v1/drafts/items/${encodeURIComponent(itemId)}/fix`, { key, undo });
      return readDetail(out?.data?.item ? { ...(out.data.item as object), itemId } : null);
    },
    /** Edit on a draft (8 Dec 2026): the owner's words on the same draft; LUMEN checks them again and says what is still flagged. */
    async edit(itemId: string, texts: Record<string, string>): Promise<{ item: DraftDetail | null; words: string }> {
      const out = await spark.post<Env<{ item?: unknown; words?: string }>>(`/api/v1/drafts/items/${encodeURIComponent(itemId)}/version`, { texts, by: "person" });
      return { item: readDetail(out?.data?.item ? { ...(out.data.item as object), itemId } : null), words: out?.data?.words || "" };
    },
    async approve(itemIds: string[], when: string | null): Promise<string> {
      const out = await spark.post<Env<{ words?: string }>>("/api/v1/drafts/approve", { itemIds, when });
      return out?.data?.words || "Done.";
    },
    async skip(itemIds: string[]): Promise<string> {
      const out = await spark.post<Env<{ words?: string }>>("/api/v1/drafts/skip", { itemIds });
      return out?.data?.words || "Done.";
    },
    async notNow(batchId: string): Promise<string> {
      const out = await spark.post<Env<{ words?: string }>>(`/api/v1/drafts/batches/${encodeURIComponent(batchId)}/not-now`, {});
      return out?.data?.words || "OK.";
    },
    async learned(): Promise<Learned | null> {
      const out = await spark.get<Env<{ learned?: Learned }>>("/api/v1/drafts/answers?ask=learned");
      return out?.data?.learned || null;
    },
  }), [spark]);
}

export type HandoffApi = ReturnType<typeof useHandoffDrafts>;

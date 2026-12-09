// calendarDay - which calendar day a click landed on, through the day dialog's backdrop (Codex r13 schedule-next-week: with a
// day's detail open, another day could not be opened). PURE (reads the page it is given).
export interface HasDay { dataset?: DOMStringMap | { dayKey?: string } }
export interface PointDoc { elementsFromPoint?: (x: number, y: number) => ReadonlyArray<HasDay | Element> }

/** The calendar day under a point of the page, through anything stacked over it. null for none. */
export function dayAtPoint(x: number, y: number, doc: PointDoc | undefined = typeof document === "undefined" ? undefined : document): string | null {
  if (!doc || !doc.elementsFromPoint) return null;
  const cell = (doc.elementsFromPoint(x, y) as ReadonlyArray<HasDay>).find((el) => !!el.dataset?.dayKey);
  return cell?.dataset?.dayKey || null;
}

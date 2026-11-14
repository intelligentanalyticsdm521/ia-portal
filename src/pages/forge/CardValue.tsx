import { useState } from 'react';
/**
 * One value on a record card: one line ending in an ellipsis when it does not fit, the whole
 * value on hover (title) and on a tap or a press of Enter (it wraps, breaking anywhere; a second
 * tap folds it back). A long email no longer runs over the column beside it (13 Nov 2026).
 */
export function CardValue({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <span
      role="button"
      tabIndex={0}
      title={text}
      aria-expanded={open}
      data-card-value
      onClick={() => setOpen((o) => !o)}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen((o) => !o); } }}
      className={`block cursor-text ${open ? 'whitespace-normal break-all' : 'truncate'}`}
    >
      {text}
    </span>
  );
}

// useSettledInput: props for a typed year / month / date box that calls
// `onCommit` only for a complete, valid value, after typing pauses (500 ms) or
// on Enter / blur. Leaving the box with a partial value puts the last good one
// back without an error. See lib/settledInput.ts (D-REPORT-YEAR-FIRES-PER-KEYSTROKE).
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type KeyboardEvent } from "react";
import { createSettledCommitter, SETTLE_MS } from "../lib/settledInput";

export function useSettledInput(
  value: string,
  onCommit: (v: string) => void,
  isComplete: (raw: string) => boolean,
  delay: number = SETTLE_MS,
) {
  const [draft, setDraft] = useState(value);
  const commitRef = useRef(onCommit);
  const completeRef = useRef(isComplete);
  commitRef.current = onCommit;
  completeRef.current = isComplete;
  const committer = useMemo(
    () => createSettledCommitter({
      isComplete: (r) => completeRef.current(r),
      commit: (r) => commitRef.current(r),
      delay,
      committed: value,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [delay],
  );
  useEffect(() => { setDraft(value); committer.setCommitted(value); }, [value, committer]);
  useEffect(() => () => committer.dispose(), [committer]);
  return {
    value: draft,
    onChange: (e: ChangeEvent<HTMLInputElement>) => { setDraft(e.target.value); committer.change(e.target.value); },
    onBlur: () => { if (!committer.flush(draft)) setDraft(value); },
    onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => { if (e.key === "Enter") committer.flush(draft); },
  };
}

// Production click 1 Nov 2026: "Deleted button. Undo" never went away. The
// timer was keyed on onClose, which the builder recreates on every redraw.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const MENUS = readFileSync(new URL("../src/design/ui/EditorMenus.tsx", import.meta.url), "utf8");
const BUILDER = readFileSync(new URL("../src/design/ui/DesignBuilder.tsx", import.meta.url), "utf8");

test("the note's timer follows its text only, not the onClose function", () => {
  assert.match(MENUS, /setTimeout\(\(\) => closeRef\.current\(\), TOAST_MS\); return \(\) => clearTimeout\(t\); \}, \[text\]\)/);
  assert.doesNotMatch(MENUS, /\[text, onClose\]/);
});

test("any undo (button, Ctrl+Z or the note) clears an undo note", () => {
  assert.match(BUILDER, /const undo = \(\) => \{[^}]*setToast\(\(t\) => \(t\?\.undo \? null : t\)\)/);
});

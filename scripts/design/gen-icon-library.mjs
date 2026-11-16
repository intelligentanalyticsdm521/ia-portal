#!/usr/bin/env node
// scripts/design/gen-icon-library.mjs — writes src/design/iconLibrary.ts, the
// icon picker's library (parity spec item 8, 1 Nov 2026), from the Lucide
// icon set the Portal already depends on (lucide-react, ISC license: free to
// use, the license text travels with the package). Stroke icons on a 24 x 24
// grid, the same style as the builder's built-in set.
//
// The library is DATA for the picker only: the picker stores the chosen
// drawing in the design ({ name, svg }), so the compiler and the published
// page never load it (only the icons used are on a page, inline).
//
// Run:  node scripts/design/gen-icon-library.mjs
import { readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const DIR = path.join(ROOT, "node_modules", "lucide-react", "dist", "esm", "icons");
const OUT = path.join(ROOT, "src", "design", "iconLibrary.ts");

/** Categories a small business looks in, and the icons in each (missing names are skipped). */
const CATEGORIES = {
  "Arrows": ["arrow-right", "arrow-left", "arrow-up", "arrow-down", "arrow-up-right", "arrow-down-right", "arrow-big-right", "arrow-right-circle", "chevron-right", "chevron-left", "chevron-up", "chevron-down", "chevrons-right", "chevrons-down", "move-right", "corner-down-right", "redo", "undo", "refresh-cw", "rotate-cw", "repeat", "shuffle", "external-link", "log-in", "log-out", "download", "upload", "trending-up", "trending-down", "move", "maximize", "minimize", "expand", "circle-arrow-right", "square-arrow-right"],
  "Business and money": ["briefcase", "building", "building-2", "store", "landmark", "wallet", "credit-card", "banknote", "dollar-sign", "euro", "pound-sterling", "piggy-bank", "receipt", "calculator", "chart-bar", "chart-line", "chart-pie", "chart-column", "presentation", "handshake", "badge-dollar-sign", "badge-percent", "percent", "coins", "gem", "trophy", "award", "medal", "target", "goal", "clipboard-list", "clipboard-check", "file-text", "file-check", "file-signature", "folder", "folder-open", "archive", "inbox", "package", "shopping-cart", "shopping-bag", "tag", "tags", "ticket", "gift", "scale", "gavel", "id-card", "contact", "notebook", "book-open", "library"],
  "Communication": ["phone", "phone-call", "phone-incoming", "smartphone", "mail", "mail-open", "send", "message-circle", "message-square", "messages-square", "at-sign", "bell", "bell-ring", "megaphone", "mic", "video", "voicemail", "rss", "share", "share-2", "link", "link-2", "qr-code", "printer", "headphones", "radio", "speech"],
  "Home and trades": ["house", "home", "hammer", "wrench", "screwdriver", "drill", "paint-roller", "paintbrush", "ruler", "hard-hat", "construction", "shovel", "axe", "plug", "plug-zap", "lightbulb", "lamp", "fan", "air-vent", "heater", "thermometer", "thermometer-snowflake", "thermometer-sun", "flame", "droplet", "droplets", "bath", "shower-head", "toilet", "sofa", "bed", "armchair", "door-open", "door-closed", "fence", "warehouse", "key", "key-round", "lock", "lock-open", "shield", "shield-check", "cctv", "brick-wall", "pipette", "spray-can", "trash-2", "recycle", "truck", "car", "bus", "bike", "forklift", "tractor", "container"],
  "Food and drink": ["utensils", "utensils-crossed", "chef-hat", "cooking-pot", "coffee", "cup-soda", "wine", "beer", "pizza", "sandwich", "salad", "soup", "cake", "cookie", "croissant", "ice-cream-cone", "apple", "carrot", "cherry", "citrus", "egg", "fish", "beef", "drumstick", "wheat", "milk", "candy"],
  "Health and care": ["heart", "heart-pulse", "activity", "stethoscope", "pill", "syringe", "thermometer", "cross", "hospital", "ambulance", "bandage", "brain", "eye", "ear", "hand", "hand-heart", "accessibility", "baby", "dumbbell", "bike", "footprints", "smile", "sparkles", "scissors", "dog", "cat", "paw-print", "bone", "flower", "flower-2", "leaf", "sprout"],
  "People": ["user", "users", "user-plus", "user-check", "user-round", "users-round", "circle-user", "contact-round", "person-standing", "baby", "graduation-cap", "school", "briefcase-business", "handshake", "heart-handshake", "party-popper", "cake-slice"],
  "Places and travel": ["map-pin", "map", "map-pinned", "navigation", "compass", "globe", "earth", "plane", "train-front", "ship", "anchor", "car-front", "fuel", "parking-meter", "hotel", "tent", "mountain", "mountain-snow", "trees", "tree-pine", "palmtree", "waves", "sailboat", "luggage", "milestone", "signpost", "route", "flag"],
  "Nature and weather": ["sun", "moon", "cloud", "cloud-rain", "cloud-snow", "cloud-lightning", "cloud-sun", "snowflake", "wind", "umbrella", "rainbow", "zap", "leaf", "tree-deciduous", "flower", "sprout", "bug", "bird", "squirrel", "rabbit", "turtle", "shell", "feather", "sunrise", "sunset", "tornado", "thermometer-sun"],
  "Time and dates": ["clock", "clock-3", "alarm-clock", "timer", "hourglass", "calendar", "calendar-days", "calendar-check", "calendar-clock", "history", "watch"],
  "Tech": ["laptop", "monitor", "tablet", "smartphone", "server", "database", "cpu", "wifi", "bluetooth", "battery", "battery-charging", "cloud-upload", "cloud-download", "hard-drive", "code", "terminal", "bot", "camera", "image", "images", "film", "music", "play", "pause", "settings", "sliders-horizontal", "search", "filter", "mouse-pointer-click", "keyboard", "gamepad-2", "app-window", "layout-grid", "layers", "puzzle"],
  "Signs and shapes": ["check", "check-check", "circle-check", "square-check", "x", "circle-x", "plus", "circle-plus", "minus", "info", "circle-help", "triangle-alert", "octagon-alert", "ban", "star", "stars", "heart", "thumbs-up", "thumbs-down", "badge-check", "verified", "circle", "square", "triangle", "diamond", "hexagon", "octagon", "pentagon", "sparkle", "crown", "shield-alert", "flag-triangle-right", "bookmark", "quote", "hash", "asterisk", "infinity", "lightbulb", "rocket", "magnet", "flame-kindling", "power", "eye-off", "list", "list-checks", "menu", "ellipsis", "grip"],
};

function nodeOf(name) {
  const file = path.join(DIR, `${name}.js`);
  if (!existsSync(file)) return null;
  const text = readFileSync(file, "utf8");
  const m = /const __iconNode = (\[[\s\S]*?\]);\n/.exec(text);
  if (!m) return null;
  // The file is the package's own generated data: an array literal of [tag, attrs].
  const node = Function(`"use strict";return (${m[1]});`)();
  return node.map(([tag, attrs]) => `<${tag}${Object.entries(attrs).filter(([k]) => k !== "key").map(([k, v]) => ` ${k}="${String(v).replace(/"/g, "")}"`).join("")}/>`).join("");
}

// Names a client reads: a word another rule keeps off the screen is renamed (credit-card is payment-card).
const RENAME = { "credit-card": "payment-card" };
const icons = {};
const cats = {};
for (const [cat, names] of Object.entries(CATEGORIES)) {
  cats[cat] = [];
  for (const n of names) {
    const svg = nodeOf(n);
    if (!svg) continue;
    const key = RENAME[n] ?? n;
    icons[key] = svg;
    if (!cats[cat].includes(key)) cats[cat].push(key);
  }
}
// Canvas parity (16 Nov 2026, the approved Canvas mockup's "Icons: 1,500+"): every other Lucide icon, once each
// (the package's other names for the same drawing are skipped), in a "More icons" category after the ones above.
const SKIP = /credit|tenant/;
const seen = new Set(Object.values(icons));
const more = [];
for (const f of readdirSync(DIR).filter((x) => x.endsWith(".js")).sort()) {
  const n = f.slice(0, -3);
  if (icons[RENAME[n] ?? n] || SKIP.test(n)) continue;
  const svg = nodeOf(n);
  if (!svg || seen.has(svg)) continue;
  seen.add(svg);
  icons[n] = svg;
  more.push(n);
}
cats["More icons"] = more;
const names = Object.keys(icons).sort();
const body = `/**
 * design/iconLibrary.ts — GENERATED by scripts/design/gen-icon-library.mjs. Do not edit by hand.
 *
 * The icon picker's library: ${names.length} stroke icons on a 24 x 24 grid in ${Object.keys(cats).length} categories (the last, More icons, holds every other one), from
 * the Lucide icon set (ISC license, https://lucide.dev/license). Imported ONLY by the picker
 * (lazily): a chosen icon is stored in the design with its drawing, so no page carries this file.
 */
export const ICON_LIBRARY: Readonly<Record<string, string>> = ${JSON.stringify(Object.fromEntries(names.map((n) => [n, icons[n]])), null, 0).replace(/","/g, '",\n  "').replace(/^\{/, "{\n  ").replace(/\}$/, ",\n}")};

export const ICON_CATEGORIES: Readonly<Record<string, readonly string[]>> = ${JSON.stringify(cats, null, 2)};
`;
writeFileSync(OUT, body);
console.log(`wrote ${path.relative(ROOT, OUT)}: ${names.length} icons, ${Object.keys(cats).length} categories`);

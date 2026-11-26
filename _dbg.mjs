import { grade } from "./scripts/ida-basic-eval.mjs";
import { loadCodeBank } from "./scripts/train-ida-basic.mjs";
const mine = loadCodeBank().filter((q) => String(q.added || "").startsWith("26 Nov: the offered widgets"));
let ok = 0;
for (const q of mine) { const g = grade(q); if (g.ok) ok++; else console.log("MISS", q.split, "|", q.q, "=>", g.got, JSON.stringify(g.options).slice(0, 200)); }
console.log(ok, "of", mine.length);

// flowLook - the icon and color of each step on the flow builder's canvas.
//
// convention_flow_builder_look (Brandon, 13 Oct 2026): icons per step, the
// owning product's color (SPARK steps in SPARK colors, an OLIVER task in
// OLIVER's), the neutral look for steps no one product owns (waits, the end).
// Colors come only from config/productTheme.ts.
import type { ComponentType } from "react";
import {
  CalendarClock, Zap, UserPlus, Megaphone, Mail, Tag, Tags, PencilLine, RefreshCw, PhoneCall, Flag,
  MailOpen, Gauge, GitBranch, Clock, Hourglass, CircleStop, CircleQuestionMark,
} from "lucide-react";
import { productColor } from "../../config/productTheme";
import type { CatalogConnector, CatalogStep } from "../../lib/flowDefinition";

type Icon = ComponentType<{ className?: string }>;

const BY_SUFFIX: Array<[RegExp, Icon]> = [
  [/start_schedule$/, CalendarClock],
  [/start_event$/, Zap],
  [/start_manual$/, UserPlus],
  [/send_campaign$/, Megaphone],
  [/send_email$/, Mail],
  [/add_tag$/, Tag],
  [/remove_tag$/, Tags],
  [/update_field$/, PencilLine],
  [/rescore$/, RefreshCw],
  [/create_call_task$/, PhoneCall],
  [/set_stage$/, Flag],
  [/split_engagement$/, MailOpen],
  [/split_score$/, Gauge],
  [/split_/, GitBranch],
  [/wait_until$/, CalendarClock],
  [/\.wait$/, Hourglass],
  [/\.end$/, CircleStop],
];

export function stepIcon(stepKey: string | undefined, kind?: string): Icon {
  const k = String(stepKey || "");
  for (const [re, icon] of BY_SUFFIX) if (re.test(k)) return icon;
  if (kind === "wait") return Clock;
  if (kind === "split") return GitBranch;
  return CircleQuestionMark;
}

/** The product color for a step's connector, or null for a neutral (global / custom) step. */
export function stepColor(step: Pick<CatalogStep, "connector_key"> | undefined, catalog: CatalogConnector[]): string | null {
  if (!step) return null;
  const c = catalog.find((x) => x.connector_key === step.connector_key);
  const product = c?.product_key ?? null;
  return product ? productColor(product) : null;
}

/** Dark or light text on a product color, so the icon stays readable on OLIVER yellow. */
export function inkOn(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return "text-white";
  const n = parseInt(m[1], 16);
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.62 ? "text-slate-900" : "text-white";
}

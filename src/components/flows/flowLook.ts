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
  Webhook, Send, Wrench, FileInput, Star, Inbox, Newspaper, PenLine, Receipt, ChartColumn, CalendarCheck,
  MessagesSquare, MessageSquare, MessageCircleQuestionMark, MousePointerClick, Headset, FileText,
  Bell, Smartphone, StickyNote, ListPlus, ListMinus, Handshake, ClipboardList, Search, Workflow, BadgeCheck,
} from "lucide-react";
import { productColor } from "../../config/productTheme";
import type { CatalogConnector, CatalogStep } from "../../lib/flowDefinition";
import { appLogo } from "../../lib/flowConnectedApps";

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
  // Phase 4 (SCOPE 7.2): matched by what the key says, before the generic split.
  [/record_date|date_on_record|wait_until_date|wait_record_date/, CalendarClock],
  [/business_hours|inside_hours/, Clock],
  [/has_plan|has_product/, BadgeCheck],
  [/send_text$|send_sms$/, Smartphone],
  [/notify/, Bell],
  [/add_note$/, StickyNote],
  [/add_to_list$/, ListPlus],
  [/remove_from_list$/, ListMinus],
  [/create_deal$/, Handshake],
  [/service_request$/, ClipboardList],
  [/playbook/, MessagesSquare],
  [/research/, Search],
  [/start_workflow$|start_flow$|start_another|enter_flow$/, Workflow],
  [/split_/, GitBranch],
  // Phase 3: the Custom connector (a web address in and out), ARION, STELLA,
  // OLIVER records and the website chat's steps. Matched by what the key says,
  // so a new row of the same kind gets the same icon without a change here.
  [/start_webhook$|webhook_received$|hook_in$/, Webhook],
  [/start_weekly$/, CalendarClock],
  [/web_writer|marketer/, PenLine],
  [/call_webhook$|send_webhook$/, Send],
  [/run_tool$|call_tool$/, Wrench],
  [/chat_message$|start_chat/, MessagesSquare],
  [/\.say$/, MessageSquare],
  [/\.ask$/, MessageCircleQuestionMark],
  [/\.choose$/, MousePointerClick],
  [/\.handoff$/, Headset],
  [/form/, FileInput],
  [/review/, Star],
  [/inquiry/, Inbox],
  [/publish/, Newspaper],
  [/draft/, PenLine],
  [/expense|invoice/, Receipt],
  [/report/, ChartColumn],
  [/month_close|period_close|booking/, CalendarCheck],
  [/quote/, FileText],
  [/job/, Wrench],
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
  // An outside app (QuickBooks, Gusto): its own logo color, never the color of the IDA product that lists it.
  if (c?.app) return appLogo(c.app.key).bg;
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

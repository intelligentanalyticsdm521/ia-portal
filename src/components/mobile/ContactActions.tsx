/**
 * ContactActions — Call · Text · Email · Directions as four 44px buttons
 * (mobile app scope). Each is a plain link, so the phone does the work:
 * tel: rings, sms: opens Messages, the map opens the Maps app. A missing
 * phone or address says so instead of showing a dead button.
 */
import { Mail, MapPin, MessageSquare, Phone } from "lucide-react";
import { directionsHref, mailHref, smsHref, telHref, type AddressParts } from "./contactLinks";

export function ContactActions({
  phone, email, address, compact = false,
}: {
  phone?: string | null;
  email?: string | null;
  address?: AddressParts | string | null;
  /** Icons with short words, for a card. */
  compact?: boolean;
}) {
  const items = [
    { key: "call", label: "Call", href: telHref(phone), icon: <Phone className="h-4 w-4" aria-hidden /> },
    { key: "text", label: "Text", href: smsHref(phone), icon: <MessageSquare className="h-4 w-4" aria-hidden /> },
    { key: "email", label: "Email", href: mailHref(email), icon: <Mail className="h-4 w-4" aria-hidden /> },
    { key: "map", label: "Directions", href: directionsHref(address), icon: <MapPin className="h-4 w-4" aria-hidden /> },
  ];
  const usable = items.filter((i) => i.href);
  if (usable.length === 0) {
    return <p data-contact-actions="none" className="text-xs text-slate-500">No phone, email or address on file yet.</p>;
  }
  return (
    <div data-contact-actions className={`flex flex-wrap gap-2 ${compact ? "" : "mt-1"}`}>
      {usable.map((i) => (
        <a
          key={i.key}
          href={i.href!}
          target={i.key === "map" ? "_blank" : undefined}
          rel={i.key === "map" ? "noreferrer" : undefined}
          onClick={(e) => e.stopPropagation()}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 hover:bg-slate-50"
        >
          {i.icon}
          {i.label}
        </a>
      ))}
    </div>
  );
}

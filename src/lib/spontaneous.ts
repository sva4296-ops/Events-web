/** Spontaneous events (karaoke / party / tasting / trip / outing / limited), ported from the app's
 * utils/spontaneous.ts and types/spontaneous.ts. Copy from the app's locales/ro.json (spontaneous.*). */
import type { EventType, RsvpStatus, SpontaneousTemplate } from "@/lib/types";

export type PlanItemKind = "song" | "bring" | "wine";

export interface PollOption {
  id: string;
  label: string;
}

export interface PlanItem {
  id: string;
  kind: PlanItemKind;
  title: string;
  /** Artist for a song, style for a wine. */
  detail: string | null;
  addedBy: string | null;
  addedByLabel: string | null;
  claimedBy: string | null;
  claimedByLabel: string | null;
  createdAt: string;
}

export interface BillSplit {
  title: string;
  totalAmount: number;
  peopleCount: number;
  paymentMethod: string;
}

/** A guest who said yes or maybe (get_event_attendees RPC). */
export interface Attendee {
  guestId: string;
  name: string;
  status: "confirmed" | "maybe";
  plusOne: boolean;
  billSentAt: string | null;
  billConfirmedAt: string | null;
  isMe: boolean;
}

export interface SpontaneousContent {
  poll: { id: string; question: string; options: PollOption[] } | null;
  pollVotes: { userId: string; optionId: string }[];
  planItems: PlanItem[];
  itemVotes: { itemId: string; userId: string }[];
  ratings: { itemId: string; userId: string; stars: number }[];
  bill: BillSplit | null;
  attendees: Attendee[];
}

export interface TemplateMeta {
  planKind: PlanItemKind | null;
  band: readonly [string, string, string];
  planTitle: string;
  planSub: string;
  planCta: string;
}

export const TEMPLATES: Record<SpontaneousTemplate, TemplateMeta> = {
  karaoke: {
    planKind: "song",
    band: ["#2B1B4F", "#7A2E8E", "#E8457A"],
    planTitle: "Coada de melodii",
    planSub: "Votează melodiile.",
    planCta: "Ce cântăm? Votează coada de melodii.",
  },
  party: {
    planKind: "bring",
    band: ["#FFB547", "#FF7A3D", "#E8457A"],
    planTitle: "Cine ce aduce",
    planSub: "Cine ce aduce.",
    planCta: "Ce aduci? Alege din listă, ca să nu venim toți cu chipsuri.",
  },
  tasting: {
    planKind: "wine",
    band: ["#C2738C", "#8E2C48", "#4A1A2E"],
    planTitle: "Vinurile serii",
    planSub: "Dă note fiecărui vin.",
    planCta: "Dă note vinurilor în timpul degustării.",
  },
  trip: {
    planKind: "bring",
    band: ["#3FB5C6", "#3A6BD6", "#2A3F8A"],
    planTitle: "Echipament de luat",
    planSub: "Cine ce aduce.",
    planCta: "Ce iei cu tine? Alege din listă.",
  },
  outing: {
    planKind: null,
    band: ["#B05CFF", "#E8457A", "#7A2E8E"],
    planTitle: "Planul serii",
    planSub: "Unde și când ne vedem.",
    planCta: "Vezi planul serii.",
  },
  limited: {
    planKind: null,
    band: ["#C2738C", "#8E2C48", "#4A1A2E"],
    planTitle: "Planul",
    planSub: "Unde și când ne vedem.",
    planCta: "Vezi planul.",
  },
};

export function templateMeta(template: SpontaneousTemplate | null): TemplateMeta {
  return TEMPLATES[template ?? "party"] ?? TEMPLATES.party;
}

/** Who gets the event tabs: confirmed guests, plus "maybe" on a spontaneous event. */
export function canOpenEventPage(type: EventType, status: RsvpStatus | undefined): boolean {
  return status === "confirmed" || (type === "spontaneous" && status === "maybe");
}

/** "vineri, 30 octombrie · 21:00": no year, the event is days away. */
export function formatSpontaneousWhen(date: string | null, startTime: string | null): string {
  if (date === null) return "Data va fi anunțată";
  const parsed = new Date(`${date}T00:00:00Z`);
  const day = Number.isNaN(parsed.getTime())
    ? date
    : new Intl.DateTimeFormat("ro-RO", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(parsed);
  return startTime !== null ? `${day} · ${startTime}` : day;
}

/** Rounded up to the leu so the shares never come out short of the total. */
export function billPerPerson(bill: BillSplit): number {
  return Math.ceil(bill.totalAmount / Math.max(1, bill.peopleCount));
}

/** "1.250 lei", like the app's formatMoney(amount, "lei"). */
export function formatLei(amount: number): string {
  return `${new Intl.NumberFormat("ro-RO", { maximumFractionDigits: 2 }).format(amount)} lei`;
}

/** "AD" from "Ana Dumitru", "M" from "Mihai". */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter((part) => part.length > 0);
  const letters = parts.length > 1 ? `${parts[0][0]}${parts[parts.length - 1][0]}` : (parts[0]?.[0] ?? "?");
  return letters.toUpperCase();
}

/** Avatar fills from the app; text on them is always dark ink. */
export const AVATAR_COLORS = ["#FFD23F", "#FF6B8A", "#C9A7F5", "#8FD3FE", "#7FD8B5", "#FFB547"] as const;
export const AVATAR_INK = "#2B2740";

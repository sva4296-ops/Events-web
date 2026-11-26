import type { EventType } from "@/lib/invites";
import type { SpontaneousTemplate } from "@/lib/types";

export interface EventTypeMeta {
  /** Romanian noun used in copy, e.g. "Nuntă". */
  label: string;
}

const EVENT_TYPES: Record<EventType, EventTypeMeta> = {
  wedding: { label: "Nuntă" },
  baptism: { label: "Botez" },
  birthday: { label: "Aniversare" },
  cause: { label: "Cauză" },
  corporate: { label: "Eveniment corporate" },
  memorial: { label: "Comemorare" },
  other: { label: "Eveniment" },
  spontaneous: { label: "Spontan" },
  venue: { label: "Local" },
};

export function getEventTypeMeta(type: EventType): EventTypeMeta {
  return EVENT_TYPES[type] ?? EVENT_TYPES.other;
}

/** Template names from the app's spontaneous.templates.<id>.name. */
const TEMPLATE_NAMES: Record<SpontaneousTemplate, string> = {
  karaoke: "Karaoke",
  party: "Petrecere",
  tasting: "Degustare de vin",
  trip: "Excursie",
  outing: "Ieșire în oraș",
  limited: "Cu locuri limitate",
};

/** "Nuntă", or "Spontan · Karaoke" for a spontaneous event with a template. */
export function eventTypeLabel(type: EventType, template: SpontaneousTemplate | null = null): string {
  const label = getEventTypeMeta(type).label;
  const templateName = type === "spontaneous" && template !== null ? TEMPLATE_NAMES[template] : undefined;
  return templateName !== undefined ? `${label} · ${templateName}` : label;
}

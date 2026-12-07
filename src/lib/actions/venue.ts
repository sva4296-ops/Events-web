"use server";

import { revalidatePath } from "next/cache";

import { getSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getVenueByFollowToken, venueConsentText } from "@/lib/venues";

/** `title` set: show it bold above `error` (the app's dialog title + body). */
export interface VenueActionState {
  error: string | null;
  title?: string;
}

function messageOf(error: unknown): string {
  return typeof error === "object" && error !== null && "message" in error ? String((error as { message: unknown }).message) : "";
}

/** The booking shows on /i/<token> and on the night's /event pages; refresh both. */
function revalidate(eventId: string, token: string | null) {
  if (token !== null) revalidatePath(`/i/${token}`);
  revalidatePath(`/event/${eventId}`, "layout");
}

/** Books (or changes) the signed-in visitor's spot; book_venue_event checks capacity under a lock. */
export async function bookVenue(
  token: string | null,
  eventId: string,
  _previous: VenueActionState,
  formData: FormData,
): Promise<VenueActionState> {
  if ((await getSessionUser()) === null) return { error: "Intră în cont ca să rezervi." };

  const partySize = Number(formData.get("partySize"));
  const zoneId = formData.get("zoneId");
  const time = formData.get("time");
  const follow = formData.get("follow") === "on";
  if (!Number.isInteger(partySize) || partySize < 1 || typeof zoneId !== "string" || zoneId.length === 0) {
    return { error: "Alege câte persoane și zona." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("book_venue_event", {
    p_event_id: eventId,
    p_token: token,
    p_party_size: partySize,
    p_zone_id: zoneId,
    p_time: typeof time === "string" ? time : "",
    p_follow: follow,
  });
  if (error) {
    const message = messageOf(error);
    if (message.includes("zone_full")) {
      // Free spots changed under us: reload them so the form shows the real numbers.
      revalidate(eventId, token);
      return { title: "Zona s-a umplut", error: "Între timp s-au ocupat locurile. Alege altă zonă sau mai puține persoane." };
    }
    if (message.includes("organizer_cannot_book")) return { error: "Ești organizatorul: nu poți rezerva la propria seară." };
    return { error: "Nu am putut face rezervarea. Încearcă din nou." };
  }

  revalidate(eventId, token);
  return { error: null };
}

/** Cancels the visitor's own booking: RLS lets them update only their own event_guests row. */
export async function cancelVenueBooking(token: string | null, eventId: string, guestId: string): Promise<VenueActionState> {
  if ((await getSessionUser()) === null) return { error: "Intră în cont." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("event_guests")
    .update({ rsvp_status: "declined", responded_at: new Date().toISOString() })
    .eq("id", guestId);
  if (error) return { error: "Nu am putut anula rezervarea. Încearcă din nou." };
  revalidate(eventId, token);
  return { error: null };
}

/** „Urmărește” / „Urmărești”: the visitor's own venue_followers row (name/phone are filled by a trigger). */
export async function setFollowingVenue(agencyId: string, follow: boolean, path: string): Promise<VenueActionState> {
  const user = await getSessionUser();
  if (user === null) return { error: "Intră în cont." };
  const supabase = await createClient();
  const { error } = follow
    ? await supabase
        .from("venue_followers")
        .upsert({ agency_id: agencyId, source: "follow" }, { onConflict: "agency_id,user_id", ignoreDuplicates: true })
    : await supabase.from("venue_followers").delete().eq("agency_id", agencyId).eq("user_id", user.id);
  if (error) return { error: "Nu am putut salva. Încearcă din nou." };
  revalidatePath(path);
  return { error: null };
}

/** Organizer at the door: „Intrare” / „A intrat” sets or clears checked_in_at (RLS: organizers only). */
export async function setCheckedIn(eventId: string, guestId: string, checkedIn: boolean): Promise<VenueActionState> {
  if ((await getSessionUser()) === null) return { error: "Intră în cont." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("event_guests")
    .update({ checked_in_at: checkedIn ? new Date().toISOString() : null })
    .eq("id", guestId)
    .eq("event_id", eventId);
  if (error) return { error: "Nu am putut salva intrarea. Încearcă din nou." };
  revalidatePath(`/event/${eventId}`, "layout");
  return { error: null };
}

export interface VenueSetupInput {
  /** `id` null = a new zone. */
  zones: { id: string | null; name: string; detail: string; capacity: number }[];
  bookingTimes: string[];
  priceInfo: string;
  maxPartySize: number;
}

/**
 * app/venue-setup/[id].tsx: zones (venue_zones, same delete/update/insert as the
 * app's saveVenueZones), arrival times, the entry text and the party cap.
 * A zone can't shrink below the people already booked in it.
 */
export async function saveVenueSetup(eventId: string, input: VenueSetupInput): Promise<VenueActionState> {
  if ((await getSessionUser()) === null) return { error: "Intră în cont." };
  const zones = input.zones.map((zone) => ({ ...zone, name: zone.name.trim(), detail: zone.detail.trim() }));
  if (zones.length === 0) return { error: "Adaugă cel puțin o zonă." };
  if (zones.some((zone) => zone.name.length === 0)) return { error: "Dă un nume zonei (textul gri e doar un exemplu)." };
  if (zones.some((zone) => !Number.isInteger(zone.capacity) || zone.capacity < 1 || zone.capacity > 5000)) {
    return { error: "Câte persoane?" };
  }
  const maxPartySize = Number.isInteger(input.maxPartySize) ? Math.min(50, Math.max(1, input.maxPartySize)) : 8;
  const times = [...new Set(input.bookingTimes.filter((time) => /^([01]\d|2[0-3]):[0-5]\d$/.test(time)))].sort();

  const supabase = await createClient();
  const { data: existing, error: readError } = await supabase.from("venue_zones").select("id").eq("event_id", eventId);
  if (readError) return { error: "Nu am putut salva. Încearcă din nou." };

  // Bookings per zone, from the organizer's view of the guest rows.
  const { data: guests, error: guestsError } = await supabase
    .from("event_guests")
    .select("zone_id, party_size")
    .eq("event_id", eventId)
    .eq("rsvp_status", "confirmed");
  if (guestsError) return { error: "Nu am putut salva. Încearcă din nou." };
  const booked = new Map<string, number>();
  for (const g of guests) if (g.zone_id !== null) booked.set(g.zone_id, (booked.get(g.zone_id) ?? 0) + (g.party_size ?? 0));
  const tooSmall = zones.find((zone) => zone.id !== null && zone.capacity < (booked.get(zone.id) ?? 0));
  if (tooSmall !== undefined) return { error: `Zona „${tooSmall.name}” are deja mai multe persoane rezervate decât noua capacitate.` };

  const ownIds = new Set(existing.map((row) => row.id as string));
  const keep = new Set(zones.map((zone) => zone.id).filter((id): id is string => id !== null && ownIds.has(id)));
  const removed = [...ownIds].filter((id) => !keep.has(id));
  if (removed.length > 0) {
    const { error } = await supabase.from("venue_zones").delete().in("id", removed);
    if (error) return { error: "Nu am putut salva. Încearcă din nou." };
  }
  for (const [index, zone] of zones.entries()) {
    const row = { event_id: eventId, name: zone.name, detail: zone.detail, capacity: zone.capacity, sort_order: index };
    const { error } =
      zone.id !== null && ownIds.has(zone.id)
        ? await supabase.from("venue_zones").update(row).eq("id", zone.id)
        : await supabase.from("venue_zones").insert(row);
    if (error) return { error: "Nu am putut salva. Încearcă din nou." };
  }

  const { error } = await supabase
    .from("events")
    .update({ booking_times: times, price_info: input.priceInfo.trim() || null, max_party_size: maxPartySize })
    .eq("id", eventId);
  if (error) return { error: "Nu am putut salva. Încearcă din nou." };

  revalidatePath(`/event/${eventId}`, "layout");
  return { error: null };
}

/**
 * The table QR's „Vreau invitații”. The token is resolved again here and the
 * consent text rebuilt from it, so what's logged is exactly the label shown.
 * user_id, name and phone are set by the DB trigger, never sent from here.
 */
export async function followVenueFromTable(token: string): Promise<VenueActionState> {
  if ((await getSessionUser()) === null) return { error: "Intră în cont." };
  const venue = await getVenueByFollowToken(token);
  if (venue === null) return { error: "Localul nu a fost găsit." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("venue_followers")
    .upsert(
      { agency_id: venue.agencyId, source: "table", consent_text: venueConsentText(venue.companyName) },
      { onConflict: "agency_id,user_id", ignoreDuplicates: true },
    );
  if (error) return { error: "Nu am putut salva. Încearcă din nou." };
  revalidatePath(`/i/${token}`);
  return { error: null };
}

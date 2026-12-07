import "server-only";

import { getSupabase } from "@/lib/supabase/anon";
import { createClient } from "@/lib/supabase/server";
import { isValidToken } from "@/lib/invites";

/**
 * Venue nights ("Local") on the website: the bar/restaurant's public link
 * https://<site>/i/<public_token>. Same /i/ path as personal invites; the
 * page tries the personal token first, then this. Schema lives in the app
 * repo: supabase/migrations/20261023000002_venue_events.sql (+ 000004 for
 * get_venue_public).
 */

export interface VenueZone {
  id: string;
  name: string;
  detail: string;
  capacity: number;
  booked: number;
}

export interface VenueNight {
  eventId: string;
  agencyId: string | null;
  name: string;
  hostName: string | null;
  eventDate: string | null;
  startTime: string | null;
  location: string | null;
  welcomeMessage: string | null;
  priceInfo: string | null;
  bookingTimes: string[];
  maxPartySize: number;
  zones: VenueZone[];
  lineup: { time: string; title: string }[];
  bookedPeople: number;
}

export interface MyVenueBooking {
  guestId: string;
  status: "pending" | "confirmed" | "declined" | "maybe";
  partySize: number | null;
  zoneId: string | null;
  bookingTime: string | null;
  bookingCode: string | null;
  checkedInAt: string | null;
}

interface VenueRow {
  event_id: string;
  agency_id: string | null;
  name: string;
  host_name: string | null;
  event_date: string | null;
  start_time: string | null;
  location: string | null;
  welcome_message: string | null;
  price_info: string | null;
  booking_times: string[] | null;
  max_party_size: number;
  zones: { id: string; name: string; detail: string; capacity: number; booked: number | string }[];
  lineup: { time: string; title: string }[];
  booked_people: number | string;
}

function blankToNull(value: string | null): string | null {
  return value !== null && value.trim().length > 0 ? value.trim() : null;
}

function toNight(row: VenueRow): VenueNight {
  return {
    eventId: row.event_id,
    agencyId: row.agency_id,
    name: row.name,
    hostName: blankToNull(row.host_name),
    eventDate: row.event_date,
    startTime: blankToNull(row.start_time),
    location: blankToNull(row.location),
    welcomeMessage: blankToNull(row.welcome_message),
    priceInfo: blankToNull(row.price_info),
    bookingTimes: row.booking_times ?? [],
    maxPartySize: row.max_party_size,
    zones: row.zones.map((zone) => ({ ...zone, booked: Number(zone.booked) })),
    lineup: row.lineup,
    bookedPeople: Number(row.booked_people),
  };
}

/** Public data, no session needed. Null for an unknown token or a non-venue event. */
export async function getVenueByToken(token: string): Promise<VenueNight | null> {
  if (!isValidToken(token)) return null;
  const { data, error } = await getSupabase().rpc("get_venue_public", { p_token: token });
  // Unknown function (migration 20261023000004 not applied yet) reads as "no
  // such venue", so the page shows "not found" instead of crashing.
  if (error) {
    console.warn("get_venue_public failed", error.message);
    return null;
  }
  const row = data as VenueRow | null;
  return row === null ? null : toNight(row);
}

export interface UpcomingNight {
  eventId: string;
  name: string;
  eventDate: string | null;
  startTime: string | null;
  publicToken: string;
}

/** get_venue_booking: the public night plus the signed-in visitor's side of it. */
export interface VenueBooking extends VenueNight {
  /** Only a confirmed booking; a cancelled one reads as none (the row is kept server-side). */
  mine: MyVenueBooking | null;
  /** Any own row, even cancelled: rebooking reuses it, so the opt-in only shows on the very first booking. */
  hasRow: boolean;
  following: boolean;
  /** Organizer or co-organizer: sees the page as a preview, can't book (organizer_cannot_book). */
  isOrganizer: boolean;
  bookerInitials: string[];
  upcoming: UpcomingNight[];
}

/**
 * Signed-in only. `token` is the public link's token; null works for someone
 * who can already see the event (a confirmed guest, the organizer).
 */
export async function getVenueBooking(eventId: string, token: string | null): Promise<VenueBooking | null> {
  const supabase = await createClient();
  const [{ data, error }, organizer] = await Promise.all([
    supabase.rpc("get_venue_booking", { p_event_id: eventId, p_token: token }),
    supabase.rpc("is_event_organizer", { target_event: eventId }),
  ]);
  if (error) throw error;
  const row = data as (VenueRow & {
    my_booking: {
      guest_id: string;
      rsvp_status: MyVenueBooking["status"];
      party_size: number | null;
      zone_id: string | null;
      booking_time: string | null;
      booking_code: string | null;
      checked_in_at: string | null;
    } | null;
    following: boolean;
    booker_initials: string[] | null;
    upcoming: { event_id: string; name: string; event_date: string | null; start_time: string | null; public_token: string }[] | null;
  }) | null;
  if (row === null) return null;
  const b = row.my_booking;
  return {
    ...toNight(row),
    mine:
      b !== null && b.rsvp_status === "confirmed"
        ? {
            guestId: b.guest_id,
            status: b.rsvp_status,
            partySize: b.party_size,
            zoneId: b.zone_id,
            bookingTime: blankToNull(b.booking_time),
            bookingCode: b.booking_code,
            checkedInAt: b.checked_in_at,
          }
        : null,
    hasRow: b !== null,
    following: row.following,
    isOrganizer: organizer.data === true,
    bookerInitials: row.booker_initials ?? [],
    upcoming: (row.upcoming ?? []).map((u) => ({
      eventId: u.event_id,
      name: u.name,
      eventDate: u.event_date,
      startTime: blankToNull(u.start_time),
      publicToken: u.public_token,
    })),
  };
}

/** One booking as the organizer sees it (app/venue-bookings/[id].tsx). */
export interface OrganizerBooking {
  guestId: string;
  name: string;
  partySize: number;
  zoneId: string | null;
  bookingTime: string | null;
  bookingCode: string | null;
  checkedInAt: string | null;
}

/** Organizer only (RLS shows them every row): confirmed bookings, by arrival time then name. */
export async function getOrganizerBookings(eventId: string): Promise<OrganizerBooking[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("event_guests")
    .select("id, guest_name, guest_phone, party_size, zone_id, booking_time, booking_code, checked_in_at")
    .eq("event_id", eventId)
    .eq("rsvp_status", "confirmed")
    .not("party_size", "is", null);
  if (error) throw error;
  return data
    .map((row) => ({
      guestId: row.id as string,
      name: (row.guest_name as string | null)?.trim() || (row.guest_phone as string | null) || "Client",
      partySize: row.party_size as number,
      zoneId: row.zone_id as string | null,
      bookingTime: blankToNull(row.booking_time as string | null),
      bookingCode: row.booking_code as string | null,
      checkedInAt: row.checked_in_at as string | null,
    }))
    .sort((a, b) => (a.bookingTime ?? "").localeCompare(b.bookingTime ?? "") || a.name.localeCompare(b.name, "ro"));
}

export interface VenueFollower {
  userId: string;
  name: string | null;
  phone: string | null;
  source: "booking" | "follow";
}

/** The venue owner's opted-in customers, plus the night's public token for the link. */
export async function getVenueSendData(eventId: string, agencyId: string | null) {
  const supabase = await createClient();
  const [event, followers] = await Promise.all([
    supabase.from("events").select("public_token").eq("id", eventId).maybeSingle(),
    agencyId !== null
      ? supabase.from("venue_followers").select("user_id, name, phone, source").eq("agency_id", agencyId).order("created_at")
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (event.error) throw event.error;
  if (followers.error) throw followers.error;
  return {
    publicToken: (event.data?.public_token as string | undefined) ?? null,
    followers: (followers.data ?? []).map(
      (row): VenueFollower => ({
        userId: row.user_id as string,
        name: blankToNull(row.name as string | null),
        phone: blankToNull(row.phone as string | null),
        source: row.source as VenueFollower["source"],
      }),
    ),
  };
}

/** A venue's permanent table QR: https://<site>/i/<agencies.follow_token> opens the subscribe page. */
export interface VenueFollowTarget {
  agencyId: string;
  companyName: string;
}

export async function getVenueByFollowToken(token: string): Promise<VenueFollowTarget | null> {
  if (!isValidToken(token)) return null;
  const { data, error } = await getSupabase().rpc("resolve_venue_follow_token", { p_token: token });
  if (error) {
    console.warn("resolve_venue_follow_token failed", error.message);
    return null;
  }
  type Row = { agency_id: string; company_name: string };
  const row = Array.isArray(data) ? (data[0] as Row | undefined) : (data as Row | null);
  return row == null ? null : { agencyId: row.agency_id, companyName: row.company_name };
}

/** The checkbox label; stored verbatim as consent_text, so the log keeps exactly what the customer ticked. */
export function venueConsentText(companyName: string): string {
  return `Da, vreau invitații de la ${companyName} pe WhatsApp. Mă pot dezabona oricând din aplicație.`;
}

export async function isFollowingVenue(agencyId: string, userId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase.from("venue_followers").select("agency_id").eq("agency_id", agencyId).eq("user_id", userId).maybeSingle();
  return data !== null;
}

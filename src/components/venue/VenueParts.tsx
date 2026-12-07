import { MapPin, Store } from "lucide-react";
import Link from "next/link";

import { Avatar, Eyebrow } from "@/components/spontaneous/parts";
import { ui } from "@/components/ui/styles";
import { formatSpontaneousWhen } from "@/lib/spontaneous";
import { peopleLabel } from "@/lib/venueCopy";
import type { VenueBooking, VenueNight } from "@/lib/venues";

import { FollowButton } from "./FollowButton";
import { VenueBookingPanel } from "./VenueBookingPanel";
import { VenueTicket } from "./VenueTicket";

/** "vineri, 30 octombrie · 21:00" */
export const venueWhen = (night: VenueNight) => formatSpontaneousWhen(night.eventDate, night.startTime);

/**
 * The booking panel for whoever is looking: signed out (form, sign-in on submit),
 * the organizer (a preview note), or a customer (ticket or form).
 */
export function VenuePanel({
  token,
  night,
  booking,
  loginHref,
}: {
  token: string | null;
  night: VenueNight;
  /** get_venue_booking; null when signed out. */
  booking: VenueBooking | null;
  loginHref: string | null;
}) {
  if (booking?.isOrganizer) {
    return <p className={`${ui.cardPadded} text-center text-sm text-muted`}>Așa văd clienții pagina de rezervare.</p>;
  }
  const mine = booking?.mine ?? null;
  return (
    <VenueBookingPanel
      // A new booking code remounts the panel, so its picks start from the saved booking.
      key={mine?.bookingCode ?? "new"}
      token={token}
      night={booking ?? night}
      mine={mine}
      canOptIn={booking !== null && !booking.hasRow && night.agencyId !== null && !booking.following}
      loginHref={loginHref}
      ticket={mine !== null ? <VenueTicket night={booking ?? night} booking={mine} /> : null}
    />
  );
}

/** VenueLineup: "Programul serii", from schedule_items. */
export function VenueLineup({ night }: { night: VenueNight }) {
  if (night.lineup.length === 0) return null;
  return (
    <section className="flex flex-col gap-3">
      <Eyebrow>Programul serii</Eyebrow>
      <div className={`${ui.card} flex flex-col px-5`}>
        {night.lineup.map((item, index) => (
          <div key={`${index}-${item.time}`} className="flex gap-4 border-t border-surface-border py-3 first:border-t-0">
            <span className="w-14 shrink-0 font-bold text-accent-text">{item.time}</span>
            <span className="font-semibold">{item.title}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

/** VenuePlaceCard: the venue's name and address, with Follow for signed-in customers. */
export function VenuePlaceCard({ night, booking }: { night: VenueNight; booking: VenueBooking | null }) {
  const title = night.hostName ?? night.location;
  if (title === null) return null;
  return (
    <div className={`${ui.card} flex items-center gap-3 p-4`}>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-accent-tint text-accent-text">
        <Store size={22} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold">{title}</span>
        {night.hostName !== null && night.location !== null ? (
          <span className="flex items-center gap-1 text-[13px] text-muted">
            <MapPin size={13} aria-hidden="true" className="shrink-0" />
            {night.location}
          </span>
        ) : null}
      </span>
      {booking !== null && !booking.isOrganizer && night.agencyId !== null ? (
        <FollowButton agencyId={night.agencyId} venueName={title} following={booking.following} />
      ) : null}
    </div>
  );
}

/** VenueUpcoming: the venue's next nights (max 3), each to its public booking link. */
export function VenueUpcoming({ booking }: { booking: VenueBooking | null }) {
  if (booking === null || booking.upcoming.length === 0) return null;
  return (
    <section className="flex flex-col gap-3">
      <Eyebrow>{`Urmează la ${booking.hostName ?? "acest local"}`}</Eyebrow>
      {booking.upcoming.map((night) => (
        <div key={night.eventId} className={`${ui.card} flex items-center gap-3 p-4`}>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">{night.name}</span>
            <span className="block text-[13px] text-muted first-letter:uppercase">
              {formatSpontaneousWhen(night.eventDate, night.startTime)}
            </span>
          </span>
          <Link
            href={`/i/${night.publicToken}`}
            className="flex min-h-9 shrink-0 items-center rounded-full bg-accent-tint px-4 text-sm font-semibold text-accent-text"
          >
            Rezervă
          </Link>
        </div>
      ))}
    </section>
  );
}

/** "AU REZERVAT DEJA · N persoane", with the last bookers' initials (never names). */
export function AlreadyBooked({ booking }: { booking: VenueBooking }) {
  const initials = booking.bookerInitials.slice(0, 6);
  const more = booking.bookedPeople - initials.length;
  return (
    <div className={`${ui.cardPadded} flex flex-col gap-3`}>
      <Eyebrow right={peopleLabel(booking.bookedPeople)}>Au rezervat deja</Eyebrow>
      {booking.bookedPeople === 0 ? (
        <p className="text-muted">Fii primul care rezervă.</p>
      ) : (
        <div className="flex -space-x-2">
          {initials.map((value, index) => (
            // Avatar takes a name and draws its initials; these already are initials.
            <Avatar key={index} name={value.split("").join(" ")} index={index} />
          ))}
          {more > 0 ? (
            <span className="flex h-[34px] min-w-[34px] items-center justify-center rounded-full border-2 border-surface bg-surface-2 px-1.5 text-xs font-bold">
              +{more}
            </span>
          ) : null}
        </div>
      )}
    </div>
  );
}

import Link from "next/link";

import { AppBanner } from "@/components/AppBanner";
import { BrandHeader } from "@/components/BrandMark";
import { EventCover } from "@/components/EventCover";
import { LiveRefresh } from "@/components/spontaneous/LiveRefresh";
import { ui } from "@/components/ui/styles";
import { VenueLineup, VenuePanel, VenuePlaceCard, VenueUpcoming, venueWhen } from "@/components/venue/VenueParts";
import { getSessionUser } from "@/lib/auth";
import { getVenueBooking, type VenueNight } from "@/lib/venues";

/**
 * A venue night's public page (app/book/[id].tsx), the bar/restaurant's link.
 * Anyone sees the night and the form; booking needs the same phone sign-in as
 * the rest of the site, then comes back here.
 */
export async function VenuePage({ token, venue }: { token: string; venue: VenueNight }) {
  const user = await getSessionUser();
  const booking = user !== null ? await getVenueBooking(venue.eventId, token) : null;
  const night = booking ?? venue;

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 md:max-w-2xl lg:max-w-none lg:gap-10">
      {/* Free spots change as people book: the app refetches every 20s. */}
      <LiveRefresh />
      <BrandHeader />

      <div className="grid items-start gap-6 lg:grid-cols-5 lg:grid-rows-[auto_1fr] lg:gap-10">
        <section className="flex flex-col gap-5 lg:col-span-3">
          <EventCover type="venue" coverTheme="local" className="rounded-[26px] p-[22px] text-white shadow-card">
            {night.hostName !== null ? (
              <p className="relative text-[11.5px] font-semibold uppercase tracking-[1.4px] opacity-90">{night.hostName} te invită</p>
            ) : null}
            <h1 className="relative mt-1 font-display text-[30px] font-semibold leading-9">{night.name}</h1>
            <p className="relative mt-1 text-sm opacity-90 first-letter:uppercase">{venueWhen(night)}</p>
            <span className="relative mt-4 inline-flex min-h-7 items-center rounded-full bg-white/90 px-3 text-[13px] font-bold text-[#2B2740]">
              {night.priceInfo ?? "Intrare liberă"}
            </span>
          </EventCover>

          {night.welcomeMessage !== null ? <p className="text-[15px] leading-[22px]">{night.welcomeMessage}</p> : null}
        </section>

        <aside className="flex flex-col gap-6 lg:sticky lg:top-10 lg:col-span-2 lg:row-span-2">
          <VenuePanel
            token={token}
            night={night}
            booking={booking}
            loginHref={user === null ? `/login?next=${encodeURIComponent(`/i/${token}`)}` : null}
          />
          {booking?.mine != null ? (
            <Link href={`/event/${night.eventId}`} className={ui.buttonPrimary}>
              Deschide pagina serii
            </Link>
          ) : null}
          <AppBanner />
        </aside>

        {/* After the form on a phone, like the app; under the cover on a wide screen. */}
        <div className="flex flex-col gap-5 lg:col-span-3">
          <VenueLineup night={night} />
          <VenuePlaceCard night={night} booking={booking} />
          <VenueUpcoming booking={booking} />
        </div>
      </div>
    </div>
  );
}

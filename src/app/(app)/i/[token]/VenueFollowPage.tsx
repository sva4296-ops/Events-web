import { Store } from "lucide-react";
import Link from "next/link";

import { AppBanner } from "@/components/AppBanner";
import { BrandHeader } from "@/components/BrandMark";
import { ui } from "@/components/ui/styles";
import { getSessionUser, requireUser, getProfile } from "@/lib/auth";
import { formatStoredPhone } from "@/lib/phone";
import { isFollowingVenue, venueConsentText, type VenueFollowTarget } from "@/lib/venues";

import { VenueFollowForm } from "./VenueFollowForm";

/**
 * The venue's permanent table QR (/i/<agencies.follow_token>): subscribe to its
 * WhatsApp invitations. The SMS-confirmed phone stands in for the "DA" reply.
 */
export async function VenueFollowPage({ token, venue }: { token: string; venue: VenueFollowTarget }) {
  const path = `/i/${token}`;
  const signedIn = (await getSessionUser()) !== null;
  // Signed in without a name yet: /welcome first, the trigger copies the name onto the follower row.
  const user = signedIn ? await requireUser(path) : null;
  const [profile, following] =
    user !== null ? await Promise.all([getProfile(user.id), isFollowingVenue(venue.agencyId, user.id)]) : [null, false];
  const name = profile?.displayName ?? [profile?.firstName, profile?.lastName].filter(Boolean).join(" ");

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6">
      <BrandHeader />
      <section className={`${ui.cardPadded} flex flex-col gap-5`}>
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-accent-tint text-accent-text">
            <Store size={22} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className={ui.eyebrow}>Invitații de la local</p>
            <h1 className={ui.title1}>{venue.companyName}</h1>
          </div>
        </div>

        {user === null ? (
          <>
            <p className="text-[15px] text-muted">Intră cu numărul de telefon ca să primești invitațiile serilor pe WhatsApp.</p>
            <Link href={`/login?next=${encodeURIComponent(path)}`} className={ui.buttonPrimary}>
              Intră în cont
            </Link>
          </>
        ) : (
          <>
            <div className="rounded-2xl bg-surface-2 px-4 py-3">
              <p className="font-semibold">{name}</p>
              {user.phone !== null ? <p className="text-sm text-muted">{formatStoredPhone(user.phone)}</p> : null}
            </div>
            <VenueFollowForm
              token={token}
              agencyId={venue.agencyId}
              venueName={venue.companyName}
              consentText={venueConsentText(venue.companyName)}
              following={following}
            />
          </>
        )}
      </section>
      <AppBanner />
    </div>
  );
}

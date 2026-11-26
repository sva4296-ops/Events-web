import Link from "next/link";

import { NewMomentButton } from "@/components/event/MomentComposer";
import { StoryStages } from "@/components/event/StoryTimeline";
import { ui } from "@/components/ui/styles";
import { daysUntilEvent } from "@/lib/format";
import { templateMeta, type SpontaneousContent } from "@/lib/spontaneous";
import type { Moment, MyEvent } from "@/lib/types";

import { HostUpdates, PollCard } from "./HomeParts";
import { LiveRefresh } from "./LiveRefresh";
import { Avatar, Bar, Eyebrow, spCard } from "./parts";

const MAX_AVATARS = 6;

/** Acasă for a spontaneous event — the app's SpontaneousHome: who's coming, the group vote,
 * the host's updates, a nudge to the Plan tab, then the bill. */
export function SpontaneousHome({
  event,
  userId,
  content,
  moments,
}: {
  event: MyEvent;
  userId: string;
  content: SpontaneousContent;
  moments: Moment[];
}) {
  const base = `/event/${event.id}`;
  const going = content.attendees.filter((a) => a.status === "confirmed");
  const maybe = content.attendees.filter((a) => a.status === "maybe");
  const people = [...going, ...maybe];
  // The +1s count as people coming, like the app.
  const goingPeople = going.reduce((sum, a) => sum + 1 + (a.plusOne ? 1 : 0), 0);
  const paid = 1 + content.attendees.filter((a) => a.billConfirmedAt !== null).length;
  const meta = templateMeta(event.template);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      <LiveRefresh />
      <nav aria-label="Etapele poveștii" className="w-full">
        <StoryStages days={daysUntilEvent(event.date)} type={event.type} />
      </nav>

      {people.length === 0 ? (
        // Nobody yet: a slim outlined row instead of a card full of zeros.
        <div className="rounded-[18px] border border-surface-border px-4 py-3.5">
          <Eyebrow right="Încă nimeni">Cine vine</Eyebrow>
        </div>
      ) : (
        <section className={spCard} aria-label="Cine vine">
          <Eyebrow right={`${goingPeople} vin · ${maybe.length} poate`}>Cine vine</Eyebrow>
          <div className="flex items-center">
            {people.slice(0, MAX_AVATARS).map((attendee, index) => (
              <span key={attendee.guestId} className={index > 0 ? "-ml-2" : undefined} title={attendee.name}>
                <Avatar name={attendee.name} index={index} />
              </span>
            ))}
            {people.length > MAX_AVATARS ? (
              <span className="-ml-2 flex size-[34px] items-center justify-center rounded-full border-2 border-surface bg-accent-tint text-xs font-bold text-accent-text">
                +{people.length - MAX_AVATARS}
              </span>
            ) : null}
          </div>
        </section>
      )}

      {content.poll !== null ? (
        <PollCard eventId={event.id} poll={content.poll} votes={content.pollVotes} userId={userId} />
      ) : null}

      <section className="flex flex-col gap-3" aria-labelledby="sp-updates">
        <div className="flex items-center justify-between gap-3">
          <Eyebrow id="sp-updates">Noutăți de la organizator</Eyebrow>
          {event.isOwner ? <NewMomentButton eventId={event.id} compact /> : null}
        </div>
        <HostUpdates moments={moments} />
      </section>

      <section className="flex flex-col gap-3 rounded-3xl bg-accent-tint p-5 sm:p-6">
        <p className="text-center text-[15px] leading-[21px] font-semibold">{meta.planCta}</p>
        <Link href={`${base}/details`} className={ui.buttonPrimary}>
          Vezi planul
        </Link>
      </section>

      {content.bill !== null ? (
        <section className={spCard} aria-labelledby="sp-bill">
          <Eyebrow id="sp-bill">Împărțirea notei</Eyebrow>
          <Bar ratio={paid / Math.max(1, content.bill.peopleCount)} label="Cine a plătit" />
          <Link href={`${base}/fund`} className={ui.buttonGold}>
            Vezi nota
          </Link>
        </section>
      ) : null}
    </div>
  );
}

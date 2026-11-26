"use client";

import { Bell } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";

import { PhotoLightbox } from "@/components/event/PhotoLightbox";
import { votePoll } from "@/lib/actions/spontaneous";
import { timeAgo } from "@/lib/format";
import type { SpontaneousContent } from "@/lib/spontaneous";
import type { Moment } from "@/lib/types";

import { Eyebrow, spCard } from "./parts";

/** The group vote: one row per option, filled to its share of the votes. A click changes your vote. */
export function PollCard({
  eventId,
  poll,
  votes,
  userId,
}: {
  eventId: string;
  poll: NonNullable<SpontaneousContent["poll"]>;
  votes: SpontaneousContent["pollVotes"];
  userId: string;
}) {
  const [optimisticVotes, setVote] = useOptimistic(votes, (current, optionId: string) => [
    ...current.filter((vote) => vote.userId !== userId),
    { userId, optionId },
  ]);
  const [, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const mine = optimisticVotes.find((vote) => vote.userId === userId)?.optionId ?? null;
  const total = optimisticVotes.length;

  const vote = (optionId: string) => {
    if (optionId === mine) return;
    setError(null);
    startTransition(async () => {
      setVote(optionId);
      const result = await votePoll(eventId, poll.id, optionId);
      setError(result.error);
    });
  };

  return (
    <section className={spCard} aria-labelledby="sp-poll">
      <Eyebrow id="sp-poll">Votul grupului</Eyebrow>
      <p className="text-base font-bold">{poll.question}</p>
      <div role="radiogroup" aria-label={poll.question} className="flex flex-col gap-2">
        {poll.options.map((option) => {
          const count = optimisticVotes.filter((v) => v.optionId === option.id).length;
          const checked = mine === option.id;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={checked}
              onClick={() => vote(option.id)}
              className={`relative flex min-h-[46px] items-center overflow-hidden rounded-[14px] px-3.5 text-left transition ${
                checked ? "border-2 border-accent" : "border border-surface-border hover:bg-surface-2"
              }`}
            >
              <span
                className="absolute inset-y-0 left-0 bg-accent-tint transition-[width]"
                style={{ width: `${total > 0 ? Math.round((count / total) * 100) : 0}%` }}
                aria-hidden="true"
              />
              <span className="relative flex-1 text-[15px]">{option.label}</span>
              <span className="relative text-[15px] font-bold tabular-nums">{count}</span>
            </button>
          );
        })}
      </div>
      <p className="text-xs text-muted">{mine !== null ? "Ai votat ✓ Poți schimba oricând." : "Apasă ca să votezi."}</p>
      {error !== null ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </section>
  );
}

/** The host's updates: title and time, the photo under them (full screen on click). */
export function HostUpdates({ moments }: { moments: Moment[] }) {
  const [open, setOpen] = useState<Moment | null>(null);

  if (moments.length === 0) return <p className="text-sm leading-5 text-muted">Încă nicio noutate.</p>;

  return (
    <>
      {moments.map((moment) => (
        <article key={moment.id} className="flex flex-col gap-3 rounded-[18px] border border-surface-border bg-surface p-3.5">
          <div className="flex items-center gap-3">
            <span className="flex size-[34px] shrink-0 items-center justify-center rounded-full bg-accent-tint text-accent-text">
              <Bell size={15} aria-hidden="true" />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <h3 className="text-[14.5px]">{moment.title}</h3>
              <p className="text-xs text-muted">{timeAgo(moment.createdAt)}</p>
            </div>
          </div>
          {moment.photoUrl !== null ? (
            <button
              type="button"
              onClick={() => setOpen(moment)}
              aria-label={`Deschide poza: ${moment.title}`}
              className="block overflow-hidden rounded-[14px]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- signed Supabase Storage URL */}
              <img src={moment.photoUrl} alt="" loading="lazy" className="h-[196px] w-full bg-surface-2 object-cover" />
            </button>
          ) : null}
        </article>
      ))}
      {open !== null && open.photoUrl !== null ? (
        <PhotoLightbox src={open.photoUrl} caption={open.title} onClose={() => setOpen(null)} />
      ) : null}
    </>
  );
}

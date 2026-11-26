"use client";

import { Check, ChevronUp, Plus } from "lucide-react";
import { useState, useTransition } from "react";

import { ui } from "@/components/ui/styles";
import {
  addPlanItem,
  claimPlanItem,
  ratePlanItem,
  setPlanItemVote,
  type SpontaneousResult,
} from "@/lib/actions/spontaneous";
import type { PlanItem, PlanItemKind, SpontaneousContent } from "@/lib/spontaneous";

import { spCard } from "./parts";

const listCard = `${ui.card} flex flex-col divide-y divide-surface-border px-[18px] py-1`;
const row = "flex items-center gap-3 py-3";
const pill = "inline-flex h-8 shrink-0 items-center gap-1 rounded-full border-[1.5px] px-3 text-[13px] font-bold transition";
// No fixed height: min-height plus vertical padding keeps the text centered.
const input =
  "w-full min-w-0 min-h-[46px] rounded-[14px] border border-surface-border bg-surface px-3.5 py-3 text-[15px] text-ink outline-none transition placeholder:text-faint focus:border-accent focus:ring-4 focus:ring-accent-tint";

/** Runs a server action and keeps its error for the inline alert. */
function useAction() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (action: () => Promise<SpontaneousResult>, onDone?: () => void) => {
    setError(null);
    startTransition(async () => {
      const result = await action();
      setError(result.error);
      if (result.error === null) onDone?.();
    });
  };
  return { pending, error, run };
}

function Alert({ error }: { error: string | null }) {
  return error !== null ? (
    <p role="alert" className="text-sm text-danger">
      {error}
    </p>
  ) : null;
}

/** One-line input (two for songs and wines) + "+"; the fields clear only once the insert worked. */
function AddRow({
  eventId,
  kind,
  placeholder,
  secondPlaceholder,
}: {
  eventId: string;
  kind: PlanItemKind;
  placeholder: string;
  secondPlaceholder?: string;
}) {
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const { pending, error, run } = useAction();
  const canAdd = title.trim().length > 0 && !pending;

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!canAdd) return;
        run(
          () => addPlanItem(eventId, kind, title, secondPlaceholder !== undefined ? detail : null),
          () => {
            setTitle("");
            setDetail("");
          },
        );
      }}
    >
      <div className="flex items-start gap-2">
        <div className="flex flex-1 flex-col gap-2">
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={placeholder}
            aria-label={placeholder}
            maxLength={120}
            className={input}
          />
          {secondPlaceholder !== undefined ? (
            <input
              value={detail}
              onChange={(event) => setDetail(event.target.value)}
              placeholder={secondPlaceholder}
              aria-label={secondPlaceholder}
              maxLength={120}
              className={input}
            />
          ) : null}
        </div>
        <button
          type="submit"
          disabled={!canAdd}
          aria-label="Adaugă"
          className="flex size-[46px] shrink-0 items-center justify-center rounded-[14px] bg-accent-fill text-on-accent transition disabled:bg-surface-2 disabled:text-faint"
        >
          <Plus size={22} aria-hidden="true" />
        </button>
      </div>
      <Alert error={error} />
    </form>
  );
}

export function SongQueue({
  eventId,
  items,
  votes,
  userId,
}: {
  eventId: string;
  items: PlanItem[];
  votes: SpontaneousContent["itemVotes"];
  userId: string;
}) {
  const { pending, error, run } = useAction();
  const count = (id: string) => votes.filter((v) => v.itemId === id).length;
  // Most votes first; a tie goes to the oldest.
  const ranked = [...items].sort((a, b) => count(b.id) - count(a.id) || a.createdAt.localeCompare(b.createdAt));

  return (
    <>
      {ranked.length > 0 ? (
        <ol className={listCard}>
          {ranked.map((item, index) => {
            const voted = votes.some((v) => v.itemId === item.id && v.userId === userId);
            const sub = [item.detail, item.addedByLabel !== null ? `propusă de ${item.addedByLabel}` : null]
              .filter((part) => part !== null && part.length > 0)
              .join(" · ");
            return (
              <li key={item.id} className={row}>
                <span className="w-7 text-sm font-bold text-accent-text">#{index + 1}</span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-[15px] font-semibold">{item.title}</span>
                  {sub.length > 0 ? <span className="text-[12.5px] text-muted">{sub}</span> : null}
                </span>
                <button
                  type="button"
                  disabled={pending}
                  aria-pressed={voted}
                  aria-label={`Votează, ${count(item.id)} voturi`}
                  onClick={() => run(() => setPlanItemVote(eventId, item.id, !voted))}
                  className={`${pill} ${voted ? "border-accent-fill bg-accent-fill text-on-accent" : "border-surface-border bg-surface"}`}
                >
                  <ChevronUp size={15} aria-hidden="true" />
                  {count(item.id)}
                </button>
              </li>
            );
          })}
        </ol>
      ) : null}
      <Alert error={error} />
      <AddRow eventId={eventId} kind="song" placeholder="Melodia" secondPlaceholder="Artistul (opțional)" />
    </>
  );
}

export function BringList({
  eventId,
  items,
  userId,
  owner,
}: {
  eventId: string;
  items: PlanItem[];
  userId: string;
  owner: boolean;
}) {
  const { pending, error, run } = useAction();

  return (
    <>
      {/* The owner sees only the add field below; an empty card here read like an input. */}
      {items.length === 0 && owner ? null : items.length === 0 ? (
        <div className={spCard}>
          <p className="text-sm leading-5 text-muted">Organizatorul n-a pus încă lista.</p>
        </div>
      ) : (
        <ul className={listCard}>
          {items.map((item) => {
            const mine = item.claimedBy !== null && item.claimedBy === userId;
            const taken = item.claimedBy !== null && !mine;
            return (
              <li key={item.id} className={row}>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-[15px] font-semibold">{item.title}</span>
                  <span className="text-[12.5px] text-muted">
                    {item.claimedBy === null
                      ? "Încă nimeni. Îl iei tu?"
                      : mine
                        ? "Aduci tu"
                        : `Aduce ${item.claimedByLabel ?? ""}`}
                  </span>
                </span>
                {taken ? (
                  <span
                    className="flex size-[30px] shrink-0 items-center justify-center rounded-full bg-confirmed-soft text-confirmed"
                    aria-label="Luat"
                  >
                    <Check size={15} aria-hidden="true" />
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={pending}
                    aria-pressed={mine}
                    onClick={() => run(() => claimPlanItem(eventId, item.id))}
                    className={`${pill} ${
                      mine ? "border-accent-fill bg-accent-fill text-on-accent" : "border-accent bg-surface text-accent-text"
                    }`}
                  >
                    {mine ? <Check size={14} aria-hidden="true" /> : null}
                    {mine ? "Tu" : "Aduc eu"}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <Alert error={error} />
      {owner ? <AddRow eventId={eventId} kind="bring" placeholder="Adaugă ceva" /> : null}
    </>
  );
}

export function WineSheet({
  eventId,
  items,
  ratings,
  userId,
  owner,
}: {
  eventId: string;
  items: PlanItem[];
  ratings: SpontaneousContent["ratings"];
  userId: string;
  owner: boolean;
}) {
  const { pending, error, run } = useAction();
  const myRating = (id: string) => ratings.find((r) => r.itemId === id && r.userId === userId)?.stars ?? 0;
  const average = (id: string) => {
    const list = ratings.filter((r) => r.itemId === id);
    return list.length === 0 ? null : list.reduce((sum, r) => sum + r.stars, 0) / list.length;
  };
  const favourite = [...items].filter((item) => myRating(item.id) > 0).sort((a, b) => myRating(b.id) - myRating(a.id))[0];

  return (
    <>
      {/* The owner sees only the add field below; an empty card here read like an input. */}
      {items.length === 0 && owner ? null : items.length === 0 ? (
        <div className={spCard}>
          <p className="text-sm leading-5 text-muted">Organizatorul n-a pus încă vinurile.</p>
        </div>
      ) : (
        <ul className={listCard}>
          {items.map((item) => {
            const mine = myRating(item.id);
            const avg = average(item.id);
            const sub = [item.detail, avg !== null ? `media grupului ${avg.toFixed(1)}` : null]
              .filter((part) => part !== null && part.length > 0)
              .join(" · ");
            return (
              <li key={item.id} className={row}>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-[15px] font-semibold">{item.title}</span>
                  {sub.length > 0 ? <span className="text-[12.5px] text-muted">{sub}</span> : null}
                </span>
                <span className="flex shrink-0" role="group" aria-label={`Nota ta pentru ${item.title}`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      disabled={pending}
                      aria-pressed={n <= mine}
                      aria-label={n === 1 ? "1 stea" : `${n} stele`}
                      onClick={() => run(() => ratePlanItem(eventId, item.id, n))}
                      className={`px-0.5 text-[22px] leading-none transition ${n <= mine ? "text-gold" : "text-surface-border hover:text-muted"}`}
                    >
                      ★
                    </button>
                  ))}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {items.length > 0 ? (
        <p className="text-center text-[12.5px] text-muted">
          {favourite !== undefined ? `Favoritul tău până acum: ${favourite.title}` : "Apasă pe stele ca să dai note."}
        </p>
      ) : null}
      <Alert error={error} />
      {owner ? <AddRow eventId={eventId} kind="wine" placeholder="Vinul" secondPlaceholder="Stilul (opțional)" /> : null}
    </>
  );
}

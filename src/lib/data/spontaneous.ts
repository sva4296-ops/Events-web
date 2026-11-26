import "server-only";

import { cache } from "react";

import { createClient } from "@/lib/supabase/server";
import type { Attendee, PlanItem, PlanItemKind, PollOption, SpontaneousContent } from "@/lib/spontaneous";

/** Same queries as the app's loadSpontaneous (data/spontaneousRepository.ts). */
export const getSpontaneous = cache(async (eventId: string): Promise<SpontaneousContent> => {
  const supabase = await createClient();
  const [pollResult, itemsResult, billResult, attendeesResult] = await Promise.all([
    supabase.from("event_polls").select("id, question, options").eq("event_id", eventId).maybeSingle(),
    supabase
      .from("plan_items")
      .select("id, kind, title, detail, added_by, added_by_label, claimed_by, claimed_by_label, created_at")
      .eq("event_id", eventId)
      .order("sort_order")
      .order("created_at"),
    supabase
      .from("bill_splits")
      .select("title, total_amount, people_count, payment_method")
      .eq("event_id", eventId)
      .maybeSingle(),
    supabase.rpc("get_event_attendees", { p_event_id: eventId }),
  ]);
  if (pollResult.error) throw pollResult.error;
  if (itemsResult.error) throw itemsResult.error;
  if (billResult.error) throw billResult.error;
  if (attendeesResult.error) throw attendeesResult.error;

  const pollRow = pollResult.data as { id: string; question: string; options: PollOption[] | null } | null;
  const planItems = (
    itemsResult.data as {
      id: string;
      kind: PlanItemKind;
      title: string;
      detail: string | null;
      added_by: string | null;
      added_by_label: string | null;
      claimed_by: string | null;
      claimed_by_label: string | null;
      created_at: string;
    }[]
  ).map(
    (row): PlanItem => ({
      id: row.id,
      kind: row.kind,
      title: row.title,
      detail: row.detail,
      addedBy: row.added_by,
      addedByLabel: row.added_by_label,
      claimedBy: row.claimed_by,
      claimedByLabel: row.claimed_by_label,
      createdAt: row.created_at,
    }),
  );
  const itemIds = planItems.map((item) => item.id);

  // Needs the poll/item ids, so after the first batch.
  const empty = Promise.resolve({ data: [], error: null });
  const [votesResult, itemVotesResult, ratingsResult] = await Promise.all([
    pollRow !== null ? supabase.from("event_poll_votes").select("user_id, option_id").eq("poll_id", pollRow.id) : empty,
    itemIds.length > 0 ? supabase.from("plan_item_votes").select("item_id, user_id").in("item_id", itemIds) : empty,
    itemIds.length > 0
      ? supabase.from("plan_item_ratings").select("item_id, user_id, stars").in("item_id", itemIds)
      : empty,
  ]);
  if (votesResult.error) throw votesResult.error;
  if (itemVotesResult.error) throw itemVotesResult.error;
  if (ratingsResult.error) throw ratingsResult.error;

  const billRow = billResult.data as {
    title: string;
    total_amount: number | string;
    people_count: number;
    payment_method: string;
  } | null;

  return {
    poll:
      pollRow === null
        ? null
        : { id: pollRow.id, question: pollRow.question, options: Array.isArray(pollRow.options) ? pollRow.options : [] },
    pollVotes: ((votesResult.data ?? []) as { user_id: string; option_id: string }[]).map((row) => ({
      userId: row.user_id,
      optionId: row.option_id,
    })),
    planItems,
    itemVotes: ((itemVotesResult.data ?? []) as { item_id: string; user_id: string }[]).map((row) => ({
      itemId: row.item_id,
      userId: row.user_id,
    })),
    ratings: ((ratingsResult.data ?? []) as { item_id: string; user_id: string; stars: number }[]).map((row) => ({
      itemId: row.item_id,
      userId: row.user_id,
      stars: row.stars,
    })),
    bill:
      billRow === null
        ? null
        : {
            title: billRow.title,
            // numeric comes back as a string from PostgREST.
            totalAmount: Number(billRow.total_amount),
            peopleCount: billRow.people_count,
            paymentMethod: billRow.payment_method,
          },
    attendees: (
      (attendeesResult.data ?? []) as {
        guest_id: string;
        name: string;
        rsvp_status: "confirmed" | "maybe";
        plus_one: boolean;
        bill_sent_at: string | null;
        bill_confirmed_at: string | null;
        is_me: boolean;
      }[]
    ).map(
      (row): Attendee => ({
        guestId: row.guest_id,
        name: row.name,
        status: row.rsvp_status,
        plusOne: row.plus_one,
        billSentAt: row.bill_sent_at,
        billConfirmedAt: row.bill_confirmed_at,
        isMe: row.is_me,
      }),
    ),
  };
});

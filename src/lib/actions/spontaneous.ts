"use server";

import { revalidatePath } from "next/cache";

import { getSessionUser } from "@/lib/auth";
import type { PlanItemKind } from "@/lib/spontaneous";
import { createClient } from "@/lib/supabase/server";

/** Same writes as the app's spontaneousRepository; RLS decides who may do what. */
export interface SpontaneousResult {
  error: string | null;
}

const FAILED = "Nu am putut salva. Încearcă din nou.";

async function session() {
  const user = await getSessionUser();
  if (user === null) return null;
  return { user, supabase: await createClient() };
}

function done(eventId: string, error: { message: string } | null, failed = FAILED): SpontaneousResult {
  if (error) return { error: failed };
  // Every tab reads the same content (Acasă's poll and bill, Plan, Notă).
  revalidatePath(`/event/${eventId}`, "layout");
  return { error: null };
}

const SIGNED_OUT = { error: "Sesiunea a expirat. Intră din nou în cont." };

export async function votePoll(eventId: string, pollId: string, optionId: string): Promise<SpontaneousResult> {
  const s = await session();
  if (s === null) return SIGNED_OUT;
  const { error } = await s.supabase
    .from("event_poll_votes")
    .upsert({ poll_id: pollId, user_id: s.user.id, option_id: optionId }, { onConflict: "poll_id,user_id" });
  return done(eventId, error);
}

export async function addPlanItem(
  eventId: string,
  kind: PlanItemKind,
  title: string,
  detail: string | null,
): Promise<SpontaneousResult> {
  const cleanTitle = title.trim().slice(0, 120);
  const cleanDetail = detail?.trim().slice(0, 120) || null;
  if (cleanTitle.length === 0) return { error: "Scrie ceva mai întâi." };
  const s = await session();
  if (s === null) return SIGNED_OUT;
  // Goes last, like the app (sort_order = count). added_by* come from a trigger.
  const { count } = await s.supabase
    .from("plan_items")
    .select("id", { count: "exact", head: true })
    .eq("event_id", eventId)
    .eq("kind", kind);
  const { error } = await s.supabase
    .from("plan_items")
    .insert({ event_id: eventId, kind, title: cleanTitle, detail: cleanDetail, sort_order: count ?? 0 });
  return done(eventId, error);
}

export async function setPlanItemVote(eventId: string, itemId: string, voted: boolean): Promise<SpontaneousResult> {
  const s = await session();
  if (s === null) return SIGNED_OUT;
  const { error } = voted
    ? await s.supabase.from("plan_item_votes").insert({ item_id: itemId, user_id: s.user.id })
    : await s.supabase.from("plan_item_votes").delete().eq("item_id", itemId).eq("user_id", s.user.id);
  return done(eventId, error);
}

export async function ratePlanItem(eventId: string, itemId: string, stars: number): Promise<SpontaneousResult> {
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) return { error: FAILED };
  const s = await session();
  if (s === null) return SIGNED_OUT;
  const { error } = await s.supabase
    .from("plan_item_ratings")
    .upsert({ item_id: itemId, user_id: s.user.id, stars }, { onConflict: "item_id,user_id" });
  return done(eventId, error);
}

/** Claims an unclaimed 'bring' item, or releases one the caller holds. */
export async function claimPlanItem(eventId: string, itemId: string): Promise<SpontaneousResult> {
  const s = await session();
  if (s === null) return SIGNED_OUT;
  const { error } = await s.supabase.rpc("claim_plan_item", { p_item_id: itemId });
  if (error?.message.includes("already_claimed")) {
    revalidatePath(`/event/${eventId}`, "layout");
    return { error: "Între timp l-a luat altcineva." };
  }
  return done(eventId, error);
}

/** The guest's own row ("I've sent my share"). RLS: own row only. */
export async function setBillSent(eventId: string, guestId: string, sent: boolean): Promise<SpontaneousResult> {
  const s = await session();
  if (s === null) return SIGNED_OUT;
  const { error } = await s.supabase
    .from("event_guests")
    .update({ bill_sent_at: sent ? new Date().toISOString() : null })
    .eq("id", guestId)
    .eq("guest_user_id", s.user.id);
  return done(eventId, error);
}

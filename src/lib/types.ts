/** Shapes mirrored from the app (Events repo: types/supabase.ts, types/guest.ts). */

/** "maybe" only on spontaneous events. */
export type RsvpStatus = "pending" | "confirmed" | "maybe" | "declined";
export type SpontaneousTemplate = "karaoke" | "party" | "tasting" | "trip" | "outing" | "limited";
export type EventType =
  | "wedding"
  | "baptism"
  | "birthday"
  | "cause"
  | "corporate"
  | "memorial"
  | "other"
  /** Karaoke, party, tasting (the app's spontaneous wizard). */
  | "spontaneous"
  /** A bar/restaurant night customers book. */
  | "venue";
export type ReactionType = "love" | "celebrate";
export type AlbumStatus = "not_started" | "generating" | "ready";

export interface GuestRow {
  id: string;
  event_id: string;
  guest_user_id: string | null;
  guest_phone: string | null;
  guest_name: string | null;
  rsvp_status: RsvpStatus;
  dietary_preferences: string[];
  table_id: string | null;
  /** Picked menu_options row (chosen in the app, see Events' 20261001000005). */
  menu_option_id?: string | null;
  /** Spontaneous only: coming with someone. */
  plus_one?: boolean;
}

export interface EventRow {
  id: string;
  organizer_id: string;
  type: EventType;
  name: string;
  event_date: string | null;
  location: string | null;
  welcome_message: string | null;
  plan_tier: string | null;
  album_status: AlbumStatus;
  cover_theme: string | null;
  cover_photo_path: string | null;
  template: SpontaneousTemplate | null;
  start_time: string | null;
  event_guests: GuestRow[];
  /** RLS: the owner and co-organizers see every row, a guest sees none. */
  event_members?: { user_id: string | null; role: "co_organizer" | "restaurant" }[];
}

export interface AppEvent {
  id: string;
  ownerId: string;
  type: EventType;
  name: string;
  date: string | null;
  location: string | null;
  welcomeMessage: string | null;
  planTier: string | null;
  albumStatus: AlbumStatus;
  /** utils/coverThemes id; null = the themed default cover. */
  coverTheme: string | null;
  /** Signed URL of the organizer's cover photo. */
  coverPhotoUrl: string | null;
  /** Spontaneous only: the Plan tab's tool (null = party). */
  template: SpontaneousTemplate | null;
  /** Spontaneous only: "HH:MM". */
  startTime: string | null;
  /** Owner: every guest. Guest: RLS limits this to their own single row. */
  guests: GuestRow[];
  /** Signed-in co-organizers (event_members, role co_organizer). */
  coOrganizerIds: string[];
}

/** An event seen from the signed-in user's side. */
export interface MyEvent extends AppEvent {
  /** Organizer or co-organizer: manages the event (app's isOwner). */
  isOwner: boolean;
  /** events.organizer_id only: fund, plan, co-organizer roles (app's isPrimaryOwner). */
  isPrimaryOwner: boolean;
  /** The caller's own guest row; null for the owner. */
  myGuest: GuestRow | null;
}

export interface Moment {
  id: string;
  title: string;
  photoUrl: string | null;
  createdAt: string;
  /** moments.icon (see lib/momentIcons). */
  icon: string | null;
  /** moments.organizer_id: who posted it. */
  authorId: string;
}

export interface MomentReaction {
  momentId: string;
  userId: string;
  type: ReactionType;
}

export interface Message {
  id: string;
  senderId: string;
  senderLabel: string;
  content: string;
  createdAt: string;
}

export interface Photo {
  id: string;
  uploadedBy: string;
  uploadedByLabel: string | null;
  thumbUrl: string | null;
  fullUrl: string | null;
  createdAt: string;
}

export interface Fund {
  id: string;
  title: string;
  description: string;
  targetAmount: number;
  currentAmount: number;
  currency: string;
}

export interface ScheduleItem {
  id: string;
  time: string;
  title: string;
  location: string;
}

export interface Venue {
  name: string;
  address: string;
  notes: string[];
}

/** One whole menu guests pick from in the app (menu_options). */
export interface MenuOption {
  id: string;
  name: string;
  /** In serving order (menu_options.courses jsonb). */
  courses: { name: string; dish: string; photoUrl: string | null; photoPath: string | null }[];
}

export type TableShape = "round" | "rect";

export interface SeatingTable {
  id: string;
  name: string;
  label: string;
  seatCount: number;
  shape: TableShape;
}

export interface Accommodation {
  id: string;
  name: string;
  detailLine: string;
  priceLine: string;
  location: string;
}

export interface Vendor {
  id: string;
  name: string;
  category: string;
  handle: string;
  externalUrl: string;
}

export interface PlanCapabilities {
  maxGuests: number | null;
  contributionsEnabled: boolean;
  liveScreenEnabled: boolean;
  chatEnabled: boolean;
  lodgingTransportEnabled: boolean;
  vendorTaggingEnabled: boolean;
}

import { ui } from "@/components/ui/styles";
import { AVATAR_COLORS, AVATAR_INK, initials } from "@/lib/spontaneous";

/** The bordered card every spontaneous section sits in (the app's SpCard). */
export const spCard = `${ui.cardPadded} flex flex-col gap-3`;

/** Small uppercase label with an optional quiet note on the right ("CINE VINE · 3 vin"). */
export function Eyebrow({ children, right, id }: { children: string; right?: string; id?: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <h2 id={id} className={ui.eyebrow}>
        {children}
      </h2>
      {right !== undefined ? <span className="text-[13px] text-muted">{right}</span> : null}
    </div>
  );
}

export function Avatar({ name, index, size = 34 }: { name: string; index: number; size?: number }) {
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-full border-2 border-surface font-bold"
      style={{
        width: size,
        height: size,
        backgroundColor: AVATAR_COLORS[index % AVATAR_COLORS.length],
        color: AVATAR_INK,
        fontSize: size * 0.36,
      }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

/** Horizontal progress bar, `ratio` 0..1. */
export function Bar({ ratio, label }: { ratio: number; label: string }) {
  const percent = Math.round(Math.max(0, Math.min(1, ratio)) * 100);
  return (
    <div
      className="h-2 overflow-hidden rounded-full bg-surface-2"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <div className="h-full rounded-full bg-accent-fill" style={{ width: `${percent}%` }} />
    </div>
  );
}

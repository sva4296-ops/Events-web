import { ReceiptText } from "lucide-react";

import { EmptyState } from "@/components/ui/EmptyState";
import { billPerPerson, formatLei, templateMeta, type Attendee, type SpontaneousContent } from "@/lib/spontaneous";
import type { MyEvent } from "@/lib/types";

import { BillPay } from "./BillPay";
import { LiveRefresh } from "./LiveRefresh";
import { Avatar, Bar, Eyebrow, spCard } from "./parts";

type PayStatus = "paid" | "sent" | "due";

const STATUS: Record<PayStatus, { label: string; className: string }> = {
  paid: { label: "plătit", className: "bg-confirmed-soft text-confirmed" },
  sent: { label: "trimis", className: "bg-accent-tint text-accent-text" },
  due: { label: "de plătit", className: "bg-pending-soft text-pending" },
};

function payStatus(attendee: Attendee): PayStatus {
  if (attendee.billConfirmedAt !== null) return "paid";
  return attendee.billSentAt !== null ? "sent" : "due";
}

function PayerRow({ name, index, status }: { name: string; index: number; status: PayStatus }) {
  return (
    <li className="flex items-center gap-2.5">
      <Avatar name={name} index={index} size={32} />
      <span className="min-w-0 flex-1 truncate text-[14.5px]">{name}</span>
      <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${STATUS[status].className}`}>{STATUS[status].label}</span>
    </li>
  );
}

/** Notă for a spontaneous event — the app's SpontaneousBill: total ÷ people, who has paid, how to pay.
 * Confirming payments stays in the app (guard_bill_confirmation is organizer-only). */
export function SpontaneousBill({ event, content }: { event: MyEvent; content: SpontaneousContent }) {
  const { bill } = content;
  if (bill === null) {
    return (
      <div className="mx-auto w-full max-w-2xl">
        <LiveRefresh />
        <EmptyState
          icon={ReceiptText}
          message={
            event.isOwner
              ? "Împarte costul (camera, mâncarea, biletul) și vezi cine a plătit. Nota se adaugă din aplicație."
              : "Organizatorul n-a adăugat încă nota."
          }
        />
      </div>
    );
  }

  const [from, via, to] = templateMeta(event.template).band;
  const per = billPerPerson(bill);
  const payers = content.attendees.filter((a) => a.status === "confirmed");
  // The organizer counts as paid.
  const paid = 1 + payers.filter((a) => a.billConfirmedAt !== null).length;
  const me = content.attendees.find((a) => a.isMe);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <LiveRefresh />
      <section
        className="flex flex-col gap-1.5 rounded-3xl p-5 text-white sm:p-6"
        style={{ backgroundImage: `linear-gradient(135deg, ${from}, ${via}, ${to})` }}
        aria-label="Nota"
      >
        <p className="text-[11.5px] font-bold tracking-[1.2px] opacity-90">NOTA</p>
        <h2 className="font-display text-[22px] leading-7 font-semibold">{bill.title}</h2>
        <div className="mt-2.5 flex items-center gap-1.5 text-center">
          <div className="flex flex-1 flex-col">
            <span className="text-lg font-bold">{formatLei(bill.totalAmount)}</span>
            <span className="text-[11px] opacity-85">total</span>
          </div>
          <span className="text-lg opacity-70" aria-hidden="true">÷</span>
          <div className="flex flex-1 flex-col">
            <span className="text-lg font-bold">{bill.peopleCount}</span>
            <span className="text-[11px] opacity-85">persoane</span>
          </div>
          <span className="text-lg opacity-70" aria-hidden="true">=</span>
          <div className="flex flex-1 flex-col">
            <span className="text-xl font-bold">{formatLei(per)}</span>
            <span className="text-[11px] opacity-85">de persoană</span>
          </div>
        </div>
      </section>

      <section className={spCard} aria-labelledby="sp-paid">
        <Eyebrow id="sp-paid" right={`${Math.min(paid, bill.peopleCount)} / ${bill.peopleCount}`}>
          Cine a plătit
        </Eyebrow>
        <Bar ratio={paid / Math.max(1, bill.peopleCount)} label="Cine a plătit" />
        <ul className="flex flex-col gap-2.5">
          <PayerRow name="Organizatorul" index={0} status="paid" />
          {payers.map((attendee, index) => (
            <PayerRow
              key={attendee.guestId}
              name={attendee.isMe ? `${attendee.name} (tu)` : attendee.name}
              index={index + 1}
              status={payStatus(attendee)}
            />
          ))}
        </ul>
      </section>

      <section className={spCard} aria-labelledby="sp-how">
        <h2 id="sp-how" className="text-[15px] font-bold">
          Cum plătești
        </h2>
        <p className="text-sm leading-5 whitespace-pre-line text-muted">
          {bill.paymentMethod.trim().length > 0 ? bill.paymentMethod : "Organizatorul îți spune cum."}
        </p>
        {!event.isOwner && me?.status === "confirmed" ? (
          me.billConfirmedAt !== null ? (
            <p className="text-sm font-semibold text-confirmed">✓ Plătit. Mersi!</p>
          ) : (
            <BillPay eventId={event.id} guestId={me.guestId} sent={me.billSentAt !== null} amount={formatLei(per)} />
          )
        ) : null}
        {!event.isOwner && me?.status === "maybe" ? (
          <p className="text-sm leading-5 text-muted">Partea ta apare după ce confirmi că vii.</p>
        ) : null}
      </section>

      <p className="text-center text-xs leading-[17px] text-muted">
        PovesteaNoastra nu ține banii, doar evidența. Fiecare plătește direct organizatorului.
      </p>
    </div>
  );
}

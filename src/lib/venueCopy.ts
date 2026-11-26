import { pluralRo } from "@/lib/format";

/** venue.book.* plurals from the app's locales/ro.json (_one / _few / _other). */
export const peopleLabel = (n: number) => pluralRo(n, `${n} persoană`, `${n} persoane`, `${n} de persoane`);
export const freeLabel = (n: number) => pluralRo(n, `${n} loc liber`, `${n} locuri libere`, `${n} de locuri libere`);
export const tooManyLabel = (n: number) =>
  pluralRo(n, `Mai e doar ${n} loc în zona asta.`, `Mai sunt doar ${n} locuri în zona asta.`, `Mai sunt doar ${n} de locuri în zona asta.`);

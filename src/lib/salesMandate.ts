/**
 * The sales mandate between an organiser and Ticket Safe: the organiser is the seller, Ticket Safe sells and
 * collects payment in the organiser's name and on its behalf. It is what makes the ticket price the organiser's
 * money in Ticket Safe's books, and only the service fee Ticket Safe's revenue.
 *
 * The organiser accepts it in writing in Studio (StudioAccessGate); accept_sales_mandate (SQL) records who
 * accepted which version, when, with the text itself. The text below and the one in the migration must be the
 * same, word for word (src/__tests__/salesMandate.test.ts). To change the text: new version here, new
 * migration that makes accept_sales_mandate store the new text, and every organiser is asked again.
 */
export const SALES_MANDATE_VERSION = "2026-12-21";

/** What the organiser accepts, in the first person. */
export const SALES_MANDATE_TEXT =
  "For the tickets my organisation sells through TicketSafe, my organisation is the seller. " +
  "It appoints Ticket Safe SAS to sell these tickets and to collect payment from buyers in its name and on its behalf. " +
  "Ticket Safe SAS charges buyers its service fee for its own account.";

/** The same rule as buyers read it in the Terms (section 4.1). */
export const SALES_MANDATE_TERMS_SENTENCE =
  "For tickets sold directly by an organiser, the organiser is the seller. " +
  "TicketSafe sells the tickets and collects payment in the organiser's name and on its behalf.";

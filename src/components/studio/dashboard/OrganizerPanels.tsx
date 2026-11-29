import { Link } from "react-router-dom";
import { ArrowRight, Banknote, Check, Clock, Download, QrCode, Tag, Ticket, UserPlus, Users } from "lucide-react";
import { DAY_MS, fmtDay, fmtMoney } from "@/lib/studioFormat";

/**
 * The dashboard's second row: what an organizer asks once they have seen the sales.
 * "Am I ready?", "where is my money?", "when should I post?" and the pages they go to most.
 * Everything here is worked out from numbers the dashboard has already loaded.
 */

interface PanelEvent {
  id: string;
  title: string;
  date: string;
  ends_at: string | null;
  status: string | null;
  currency: string;
  sold_count: number;
  total_capacity: number;
  revenue_cents: number;
}

const panel = "bg-card border border-border p-4 md:p-5";

/** Am I ready? The steps between creating an event and opening the doors, ticked as they are done. */
export function ReadyChecklist({ event, paymentsActive, hasDoorStaff }: { event: PanelEvent; paymentsActive: boolean | null; hasDoorStaff: boolean }) {
  const steps: { label: string; done: boolean; to: string; hint: string }[] = [
    { label: "Ticket types added", done: event.total_capacity > 0, to: `/studio/events/${event.id}#tickets`, hint: "Add at least one ticket type" },
    { label: "Payments set up", done: paymentsActive === true, to: "/studio/payments", hint: "Connect Stripe to get paid" },
    { label: "Event published", done: event.status === "published" || event.status === "sold_out", to: `/studio/events/${event.id}`, hint: "Publish to start selling" },
    { label: "First ticket sold", done: event.sold_count > 0, to: `/studio/events/${event.id}`, hint: "Share your link" },
    { label: "Door staff link created", done: hasDoorStaff, to: `/studio/events/${event.id}#door-access`, hint: "So your team can scan tickets" },
  ];
  const done = steps.filter((s) => s.done).length;
  const pct = Math.round((done / steps.length) * 100);
  const nextStep = steps.find((s) => !s.done);

  return (
    <section className={`${panel} md:col-span-2`} aria-labelledby="ready-heading">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="ready-heading" className="text-sm font-bold">Ready for the night</h2>
        <span className="text-xs tabular-nums text-muted-foreground">{done} of {steps.length}</span>
      </div>
      <div className="mt-3 h-1.5 bg-muted overflow-hidden" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Steps done">
        <div className="h-full bg-emerald-400 origin-left motion-safe:transition-transform motion-safe:duration-700" style={{ transform: `scaleX(${pct / 100})` }} />
      </div>
      <ul className="mt-3 space-y-1">
        {steps.map((s) => (
          <li key={s.label}>
            <Link to={s.to} className="group flex items-center gap-3 py-1.5 text-sm">
              <span className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${s.done ? "bg-emerald-400 border-emerald-400 text-[hsl(224_65%_11%)]" : "border-border text-transparent"}`}>
                <Check className="w-3 h-3" strokeWidth={3} />
              </span>
              <span className={`flex-1 min-w-0 truncate ${s.done ? "text-muted-foreground" : "text-foreground font-medium"}`}>
                {s.label}
                {!s.done && <span className="text-muted-foreground font-normal"> · {s.hint}</span>}
              </span>
              {!s.done && <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-foreground group-hover:translate-x-0.5 transition-all shrink-0" />}
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-3 pt-3 border-t border-border text-xs text-muted-foreground">
        {nextStep ? <>Next: <span className="text-foreground font-medium">{nextStep.hint.toLowerCase()}</span>.</> : "Everything is in place. Enjoy the night."}
      </p>
    </section>
  );
}

/** Where is my money? What this event has made, what the organizer keeps, and when it reaches the bank. */
export function MoneyCard({ event, paymentsActive }: { event: PanelEvent; paymentsActive: boolean | null }) {
  const end = new Date(event.ends_at ?? event.date).getTime();
  const payoutDay = new Date(end + 2 * DAY_MS).toISOString();
  const perTicket = event.sold_count > 0 ? Math.round(event.revenue_cents / event.sold_count) : null;
  return (
    <section className={`${panel} md:col-span-3`} aria-labelledby="money-heading">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="money-heading" className="text-sm font-bold">Your money</h2>
        <Link to="/studio/payments" className="text-xs font-semibold text-primary hover:underline">Payments</Link>
      </div>
      <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-4">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Ticket sales</div>
          <div className="font-display text-2xl md:text-3xl font-bold tabular-nums leading-tight mt-0.5 text-emerald-400">{fmtMoney(event.revenue_cents, event.currency)}</div>
          <div className="text-xs text-muted-foreground mt-0.5">{event.title}</div>
        </div>
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">You keep</div>
          <div className="font-display text-2xl md:text-3xl font-bold tabular-nums leading-tight mt-0.5">100%</div>
          <div className="text-xs text-muted-foreground mt-0.5">of the ticket price. Buyers pay the service fee.</div>
        </div>
        <div className="col-span-2 sm:col-span-1">
          <div className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Average ticket</div>
          <div className="font-display text-2xl md:text-3xl font-bold tabular-nums leading-tight mt-0.5">{perTicket != null ? fmtMoney(perTicket, event.currency, 2) : "—"}</div>
          <div className="text-xs text-muted-foreground mt-0.5">{event.sold_count > 0 ? `over ${event.sold_count} tickets` : "no ticket sold yet"}</div>
        </div>
      </div>
      <div className="mt-4 pt-3 border-t border-border flex items-start gap-2.5 text-sm">
        <Banknote className="w-4 h-4 mt-0.5 shrink-0 text-muted-foreground" />
        {paymentsActive ? (
          <p className="text-muted-foreground">
            Paid to your bank after the event, around <span className="text-foreground font-medium">{fmtDay(payoutDay)}</span>. You can also cash out earlier from Payments.
          </p>
        ) : (
          <p className="text-muted-foreground">
            <Link to="/studio/payments" className="text-primary font-semibold hover:underline">Set up payments</Link> so this money can reach your bank.
          </p>
        )}
      </div>
    </section>
  );
}

/** When should I post? Tickets sold per hour of the day over the last 14 days, and the best window. */
export function BuyingHours({ hours }: { hours: number[] }) {
  const total = hours.reduce((n, h) => n + h, 0);
  if (total < 5) return null;
  // The best three hours in a row, wrapping past midnight.
  let best = 0;
  let bestSum = -1;
  for (let h = 0; h < 24; h++) {
    const sum = hours[h] + hours[(h + 1) % 24] + hours[(h + 2) % 24];
    if (sum > bestSum) { bestSum = sum; best = h; }
  }
  const max = Math.max(...hours, 1);
  const hh = (h: number) => `${String(h % 24).padStart(2, "0")}:00`;
  const inBest = (h: number) => ((h - best + 24) % 24) < 3;
  return (
    <section className={`${panel} md:col-span-3`} aria-labelledby="hours-heading">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="hours-heading" className="text-sm font-bold">When people buy</h2>
        <span className="text-xs text-muted-foreground">last 14 days, by hour</span>
      </div>
      <div className="mt-4 flex items-end gap-[3px] h-20" role="img" aria-label={`Most tickets sell between ${hh(best)} and ${hh(best + 3)}`}>
        {hours.map((n, h) => (
          <div
            key={h}
            title={`${hh(h)}: ${n} ticket${n === 1 ? "" : "s"}`}
            className={`flex-1 min-h-[2px] rounded-t-sm ${inBest(h) ? "bg-[hsl(222_100%_72%)]" : "bg-primary/35"}`}
            style={{ height: `${Math.max(3, (n / max) * 100)}%` }}
          />
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[10px] tabular-nums text-muted-foreground">
        <span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>23:00</span>
      </div>
      <p className="mt-3 pt-3 border-t border-border flex items-start gap-2.5 text-sm text-muted-foreground">
        <Clock className="w-4 h-4 mt-0.5 shrink-0" />
        <span>
          Most tickets sell between <span className="text-foreground font-medium">{hh(best)} and {hh(best + 3)}</span> ({Math.round((bestSum / total) * 100)}% of sales).
          Post your link just before.
        </span>
      </p>
    </section>
  );
}

/** The pages an organizer opens most for an event, one click away. */
export function Shortcuts({ event }: { event: PanelEvent }) {
  const items = [
    { icon: Users, label: "Guest list", sub: "Who is coming", to: `/studio/events/${event.id}/attendees` },
    { icon: QrCode, label: "Scan tickets", sub: "At the door", to: "/organizer/scan" },
    { icon: Tag, label: "Promo codes", sub: "Discounts", to: `/studio/events/${event.id}#sales` },
    { icon: UserPlus, label: "Door staff", sub: "Scan links", to: `/studio/events/${event.id}#door-access` },
    { icon: Ticket, label: "Ticket types", sub: "Prices and stock", to: `/studio/events/${event.id}#tickets` },
    { icon: Download, label: "Export", sub: "Buyers as CSV", to: `/studio/events/${event.id}/attendees` },
  ];
  return (
    <section className={`${panel} md:col-span-2`} aria-labelledby="shortcuts-heading">
      <h2 id="shortcuts-heading" className="text-sm font-bold">Shortcuts</h2>
      <ul className="mt-3 grid grid-cols-2 gap-2">
        {items.map(({ icon: Icon, label, sub, to }) => (
          <li key={label}>
            <Link to={to} className="flex items-center gap-2.5 p-2.5 border border-border bg-background/40 hover:bg-accent/60 transition-colors">
              <span className="w-8 h-8 flex items-center justify-center bg-primary/15 text-[hsl(222_100%_80%)] shrink-0"><Icon className="w-4 h-4" /></span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-foreground truncate">{label}</span>
                <span className="block text-[11px] text-muted-foreground truncate">{sub}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

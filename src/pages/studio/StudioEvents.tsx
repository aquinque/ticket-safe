import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Plus,
  Search,
  Calendar,
  Pencil,
  ExternalLink,
  Copy,
  Loader2,
  AlertCircle,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";
import { StudioLayout } from "@/components/studio/StudioLayout";
import { SEOHead } from "@/components/SEOHead";
import { useAuth } from "@/hooks/useAuth";
import { useOrganizer } from "@/hooks/useOrganizer";
import { useThemeMode } from "@/hooks/useThemeMode";
import { supabase } from "@/integrations/supabase/client";
import EventStatusBadge, { deriveEventStatusKind, type EventStatus } from "@/components/studio/EventStatusBadge";
import { FilterChips } from "@/components/studio/FilterChips";
import { toCurrency } from "@/lib/money";
import { fmtMoney, plural, whenLabel, relativeTime, DAY_MS } from "@/lib/studioFormat";
import { eventPhase } from "@/lib/eventTime";
import { isArchivedEvent } from "@/lib/eventStatus";

interface Activity { sold7: number; sold14: number; lastSale: string | null }

interface EventRow {
  id: string;
  title: string;
  date: string;
  ends_at: string | null;
  location: string | null;
  status: EventStatus;
  slug: string | null;
  banner_url: string | null;
  primary_color: string | null;
  /** 'EUR' | 'GBP': revenue_cents is in this currency. */
  currency: string;
  sold_count: number;
  total_capacity: number;
  revenue_cents: number;
}

type Filter = "all" | "live" | "draft";

const slugify = (input: string): string =>
  input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

/**
 * /studio/events — event MANAGEMENT: a dense, filterable, searchable list
 * with status/date/sold-capacity/actions, built for organizers juggling
 * several events at once. Deliberately not the dashboard's card-grid
 * "browse" view (see StudioDashboard.tsx) — this is where you come to
 * find and act on a specific event, not to admire a KPI overview. Past
 * events (ended, by the product's end-of-event rule) are not here: they
 * have moved to Sales, read-only.
 */
const StudioEvents = () => {
  useThemeMode("studio");
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { organizer, loading: orgLoading } = useOrganizer();

  const [events, setEvents] = useState<EventRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [activity, setActivity] = useState<Record<string, Activity>>({});
  const [pastCount, setPastCount] = useState(0);

  const load = useCallback(async () => {
    if (!organizer) return;
    setLoading(true);
    const { data: evRows } = await supabase
      .from("events")
      .select("id, title, date, ends_at, location, status, slug, banner_url, primary_color")
      .eq("organizer_id", organizer.id)
      .neq("status", "cancelled")
      .order("date", { ascending: false });

    // Past events have moved to Sales: only current ones are managed here.
    type Loaded = Omit<EventRow, "currency" | "sold_count" | "total_capacity" | "revenue_cents">;
    const now = new Date();
    const currentRows = ((evRows ?? []) as Loaded[]).filter((e) => !isArchivedEvent(e, now));
    setPastCount((evRows ?? []).length - currentRows.length);
    const ids = currentRows.map((e) => e.id);
    // The event's currency comes from its tiers (event_tiers.currency always
    // equals the event's); an event with no tier yet counts as euros.
    type Agg = { sold: number; total: number; revenue: number; currency: string };
    let agg: Record<string, Agg> = {};
    if (ids.length) {
      const { data: tiers } = await supabase
        .from("event_tiers")
        .select("event_id, sold_qty, total_qty, price_cents, currency")
        .in("event_id", ids);
      agg = (tiers ?? []).reduce((acc, t: { event_id: string; sold_qty: number; total_qty: number; price_cents: number; currency: string | null }) => {
        const cur = acc[t.event_id] ?? { sold: 0, total: 0, revenue: 0, currency: toCurrency(t.currency) };
        cur.sold += t.sold_qty;
        cur.total += t.total_qty;
        cur.revenue += t.sold_qty * t.price_cents;
        acc[t.event_id] = cur;
        return acc;
      }, {} as Record<string, Agg>);
    }

    // Recent movement per event: tickets in the last 7 and 14 days, and the
    // last sale, so a row can say "+5 this week · last sale 2 h ago".
    if (ids.length) {
      const since = new Date(Date.now() - 14 * DAY_MS).toISOString();
      const { data: recent } = await supabase
        .from("event_orders")
        .select("event_id, quantity, created_at")
        .eq("organizer_id", organizer.id)
        .eq("status", "paid")
        .gte("created_at", since);
      const weekAgo = Date.now() - 7 * DAY_MS;
      const act: Record<string, Activity> = {};
      for (const r of (recent ?? []) as { event_id: string; quantity: number; created_at: string }[]) {
        const cur = act[r.event_id] ?? { sold7: 0, sold14: 0, lastSale: null };
        cur.sold14 += r.quantity;
        if (new Date(r.created_at).getTime() >= weekAgo) cur.sold7 += r.quantity;
        if (!cur.lastSale || r.created_at > cur.lastSale) cur.lastSale = r.created_at;
        act[r.event_id] = cur;
      }
      setActivity(act);
    }

    setEvents(
      currentRows.map((e) => ({
        ...e,
        currency: agg[e.id]?.currency ?? "EUR",
        sold_count: agg[e.id]?.sold ?? 0,
        total_capacity: agg[e.id]?.total ?? 0,
        revenue_cents: agg[e.id]?.revenue ?? 0,
      })),
    );
    setLoading(false);
  }, [organizer]);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(
    () => ({
      all: events.length,
      live: events.filter((e) => deriveEventStatusKind(e.status, e.date, e.sold_count >= e.total_capacity && e.total_capacity > 0, e.ends_at) === "live").length,
      draft: events.filter((e) => (e.status ?? "draft") === "draft").length,
    }),
    [events],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events
      .filter((e) => {
        if (filter === "draft") return (e.status ?? "draft") === "draft";
        if (filter === "live") return deriveEventStatusKind(e.status, e.date, e.sold_count >= e.total_capacity && e.total_capacity > 0, e.ends_at) === "live";
        return true;
      })
      .filter((e) => (q ? e.title.toLowerCase().includes(q) || (e.location ?? "").toLowerCase().includes(q) : true));
  }, [events, filter, search]);

  // One group, soonest first: what is on now and what is coming. The list
  // reads as a timeline, not a database.
  const upcoming = useMemo(
    () => [...filtered].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()),
    [filtered],
  );

  const summary = useMemo(() => {
    const parts: string[] = [];
    if (counts.live) parts.push(`${plural(counts.live, "event")} on sale`);
    if (counts.draft) parts.push(plural(counts.draft, "draft"));
    return parts.join(" · ") || "No events yet";
  }, [counts]);

  const duplicateEvent = async (eventId: string) => {
    if (!organizer || !user) return;
    setDuplicatingId(eventId);
    try {
      const { data: source, error: srcErr } = await supabase.from("events").select("*").eq("id", eventId).single();
      if (srcErr || !source) throw new Error(srcErr?.message ?? "Could not load the source event.");

      let finalSlug = slugify(`${source.title}-copy`) || `event-${Date.now()}`;
      for (let attempt = 0; attempt < 5; attempt++) {
        const { data: clash } = await supabase.from("events").select("id").eq("slug", finalSlug).maybeSingle();
        if (!clash) break;
        finalSlug = `${finalSlug}-${Math.random().toString(36).slice(2, 5)}`.slice(0, 60);
      }

      const { data: newEvent, error: insErr } = await supabase
        .from("events")
        .insert({
          title: `${source.title} (Copy)`,
          description: source.description,
          date: source.date,
          ends_at: source.ends_at,
          location: source.location,
          category: source.category,
          campus: source.campus,
          university: source.university,
          base_price: source.base_price,
          // Before the tiers below: the database copies the event's currency
          // onto every tier, so a London copy must be created in pounds.
          // Only sent when the source row has the column (older databases don't).
          ...(source.currency ? { currency: source.currency } : {}),
          organizer_id: organizer.id,
          slug: finalSlug,
          primary_color: source.primary_color,
          banner_url: source.banner_url,
          video_url: source.video_url,
          logo_url: source.logo_url,
          max_tickets_per_buyer: source.max_tickets_per_buyer,
          status: "draft",
          sold_via_studio: true,
          is_active: true,
        })
        .select("id")
        .single();
      if (insErr || !newEvent) throw new Error(insErr?.message ?? "Could not create the duplicate.");

      const { data: sourceTiers } = await supabase
        .from("event_tiers")
        .select("id, opens_after_tier_id, name, description, price_cents, currency, total_qty, sort_order, is_active, sales_start_at, sales_end_at, max_per_order, kind, capacity_per_unit, source")
        .eq("event_id", eventId)
        .neq("source", "external");

      if (sourceTiers && sourceTiers.length > 0) {
        // Each copy gets a fresh id up front so drops can be re-pointed at the copied tiers, not the original event's.
        const newIdOf = new Map(sourceTiers.map((t) => [t.id, crypto.randomUUID()]));
        const { error: tierErr } = await supabase.from("event_tiers").insert(
          sourceTiers.map(({ id, opens_after_tier_id: _drop, ...t }) => ({
            ...t,
            id: newIdOf.get(id),
            event_id: newEvent.id,
            sold_qty: 0,
            reserved_qty: 0,
          })),
        );
        if (tierErr) console.warn("[StudioEvents] tier duplication partially failed:", tierErr);
        else {
          for (const t of sourceTiers) {
            const parent = t.opens_after_tier_id ? newIdOf.get(t.opens_after_tier_id) : undefined;
            if (!parent) continue;
            const { error: dErr } = await supabase
              .from("event_tiers")
              .update({ opens_after_tier_id: parent })
              .eq("id", newIdOf.get(t.id) as string);
            if (dErr) console.warn("[StudioEvents] drop link not copied:", dErr);
          }
        }
      }

      toast.success("Event duplicated — opening the draft.");
      navigate(`/studio/events/${newEvent.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not duplicate the event.");
    } finally {
      setDuplicatingId(null);
    }
  };

  if (!user || orgLoading) {
    return (
      <StudioLayout active="events" organizer={null}>
        <div className="p-10 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
      </StudioLayout>
    );
  }

  return (
    <StudioLayout active="events" organizer={organizer ? { name: organizer.name, logo_url: organizer.logo_url } : null}>
      <SEOHead title="Events · Studio" description="Manage all your events." />
      <div className="p-4 md:p-6 max-w-6xl mx-auto">
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="min-w-0">
            <h1 className="text-xl md:text-2xl font-bold text-foreground">Events</h1>
            <p className="text-xs text-muted-foreground mt-0.5">{summary}</p>
          </div>
          <Link
            to="/studio/events/new"
            className="inline-flex items-center justify-center gap-2 px-4 min-h-[44px] font-bold text-sm bg-primary text-primary-foreground hover:bg-primary-hover transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            New event
          </Link>
        </div>

        {/* Search + filters */}
        <div className="flex flex-wrap items-center gap-2 mb-5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Find an event"
              aria-label="Find an event"
              className="w-full pl-9 pr-3 h-11 border border-border bg-card text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
          <FilterChips<Filter>
            label="Filter events"
            value={filter}
            onChange={setFilter}
            items={[
              { key: "all", label: "All", count: counts.all },
              { key: "live", label: "On sale", count: counts.live },
              { key: "draft", label: "Drafts", count: counts.draft },
            ]}
          />
        </div>

        {loading ? (
          <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-20 bg-muted animate-pulse" />)}</div>
        ) : events.length === 0 && pastCount > 0 ? (
          <div className="text-center py-14 px-6 bg-card border border-border">
            <p className="text-[11px] uppercase tracking-wider font-bold text-muted-foreground mb-2">Nothing coming up</p>
            <p className="text-sm text-muted-foreground mb-5 max-w-sm mx-auto">
              Create your next event, or look back at what your past events sold.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Link
                to="/studio/events/new"
                className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] font-bold bg-primary text-primary-foreground hover:bg-primary-hover"
              >
                <Plus className="w-4 h-4" />
                Create event
              </Link>
              <Link
                to="/studio/sales"
                className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] font-bold border border-border bg-card hover:bg-muted"
              >
                Past events
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ) : events.length === 0 ? (
          <div className="text-center py-14 px-6 bg-card border border-border">
            <div className="inline-flex w-14 h-14 items-center justify-center mb-4 text-white" style={{ background: "var(--gradient-hero)" }}>
              <Calendar className="w-7 h-7" />
            </div>
            <h3 className="font-display text-2xl font-bold mb-1.5">Your first event starts here</h3>
            <p className="text-sm text-muted-foreground mb-5 max-w-sm mx-auto">
              Name it, add ticket types, share the page. It takes a few minutes.
            </p>
            <Link
              to="/studio/events/new"
              className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] font-bold bg-primary text-primary-foreground hover:bg-primary-hover"
            >
              <Plus className="w-4 h-4" />
              Create an event
            </Link>
          </div>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-10 bg-card border border-border">
            {search ? `Nothing matches "${search}".` : "Nothing here."}
          </p>
        ) : (
          <section aria-labelledby="upcoming-heading">
            <h2 id="upcoming-heading" className="text-sm font-bold mb-2">
              Coming up <span className="text-muted-foreground font-medium">{upcoming.length}</span>
            </h2>
            <ul className="bg-card border border-border divide-y divide-border">
              {upcoming.map((e, i) => (
                <EventRow key={e.id} event={e} index={i} activity={activity[e.id]} duplicating={duplicatingId === e.id} onDuplicate={() => duplicateEvent(e.id)} />
              ))}
            </ul>
          </section>
        )}

        {!loading && pastCount > 0 && (
          <p className="mt-6 text-xs text-muted-foreground">
            Past events have moved to{" "}
            <Link to="/studio/sales" className="font-semibold text-primary hover:underline">
              Past events ({pastCount})
            </Link>
          </p>
        )}
      </div>
    </StudioLayout>
  );
};

/**
 * One event, read left to right as a sentence: when, what, how it is doing,
 * what it has made. Actions sit at the end and only ask for attention on
 * hover (always visible on touch screens, which have no hover).
 */
const EventRow = ({ event: e, index, activity, duplicating, onDuplicate }: { event: EventRow; index: number; activity?: Activity; duplicating: boolean; onDuplicate: () => void }) => {
  const d = new Date(e.date);
  const phase = eventPhase(e);
  const soldPct = e.total_capacity > 0 ? Math.min(100, Math.round((e.sold_count / e.total_capacity) * 100)) : 0;
  const soldOut = e.total_capacity > 0 && e.sold_count >= e.total_capacity;
  const left = e.total_capacity - e.sold_count;
  const accent = e.primary_color && /^#[0-9a-fA-F]{6}$/.test(e.primary_color) ? e.primary_color : "hsl(var(--primary))";
  const salesNote =
    e.total_capacity === 0 ? "No ticket types yet" : soldOut ? "Sold out" : phase === "past" ? `${e.sold_count} attended` : `${left.toLocaleString("en-GB")} left`;
  // Movement, for events still selling: this week's tickets and the last sale.
  const movement = (() => {
    if (phase === "past" || e.total_capacity === 0 || soldOut) return null;
    if (!activity || activity.sold14 === 0) return e.sold_count > 0 ? "No sales in the last 2 weeks" : null;
    const parts = [activity.sold7 > 0 ? `+${activity.sold7} this week` : "none this week"];
    if (activity.lastSale) parts.push(`last sale ${relativeTime(activity.lastSale)}`);
    return parts.join(" · ");
  })();
  const iconBtn = "w-10 h-10 border border-border flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/40 disabled:opacity-50 transition-colors";

  return (
    <li className="group relative motion-safe:animate-fade-in" style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}>
      <span aria-hidden className="absolute left-0 top-0 bottom-0 w-[3px]" style={{ background: accent, opacity: phase === "past" ? 0.35 : 1 }} />
      <div className="grid grid-cols-[auto_1fr] md:grid-cols-[auto_1fr_auto_auto_auto] items-center gap-x-4 gap-y-2 pl-5 pr-4 py-3 min-h-[72px]">
        <Link to={`/studio/events/${e.id}`} className="w-11 text-center leading-tight self-start md:self-center">
          <div className={`font-display text-xl font-bold tabular-nums ${phase === "past" ? "text-muted-foreground" : "text-foreground"}`}>{d.getDate()}</div>
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{d.toLocaleDateString("en-GB", { month: "short" })}</div>
        </Link>
        <div className="min-w-0">
          <Link to={`/studio/events/${e.id}`} className="block">
            <div className="text-sm font-semibold truncate hover:text-primary transition-colors">{e.title}</div>
            <div className="text-[11px] text-muted-foreground truncate">
              {whenLabel(e.date)}{e.location ? ` · ${e.location}` : ""}
              {movement ? <span className={activity && activity.sold7 > 0 ? " text-emerald-700" : ""}> · {movement}</span> : null}
            </div>
          </Link>
          {/* Phone: numbers under the title */}
          <div className="md:hidden mt-2 flex items-center gap-3 text-[11px] text-muted-foreground">
            <EventStatusBadge status={e.status} date={e.date} endsAt={e.ends_at} soldOut={soldOut} size="sm" />
            <span className="tabular-nums">{e.total_capacity > 0 ? `${e.sold_count}/${e.total_capacity} · ${salesNote}` : salesNote}</span>
            <span className="font-bold text-foreground tabular-nums ml-auto">{fmtMoney(e.revenue_cents, e.currency)}</span>
          </div>
        </div>
        <div className="hidden md:block"><EventStatusBadge status={e.status} date={e.date} endsAt={e.ends_at} soldOut={soldOut} size="sm" /></div>
        <div className="hidden md:block w-44">
          {e.total_capacity > 0 ? (
            <>
              <div className="h-1.5 w-full bg-muted overflow-hidden" aria-hidden>
                <div className="h-full" style={{ width: `${soldPct}%`, background: accent }} />
              </div>
              <div className="flex justify-between text-[11px] text-muted-foreground mt-1 tabular-nums">
                <span>{e.sold_count}/{e.total_capacity}</span>
                <span className={soldOut ? "font-bold text-foreground" : ""}>{salesNote}</span>
              </div>
            </>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] text-amber-700"><AlertCircle className="w-3 h-3" /> {salesNote}</span>
          )}
        </div>
        <div className="hidden md:block text-sm font-bold tabular-nums text-right w-20">{fmtMoney(e.revenue_cents, e.currency)}</div>
        {/* Actions */}
        <div className="col-span-2 md:col-span-1 md:absolute md:right-4 md:top-1/2 md:-translate-y-1/2 flex items-center gap-1.5 md:bg-card md:pl-2 md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100 transition-opacity">
          <Link to={`/studio/events/${e.id}`} title="Edit" aria-label={`Edit ${e.title}`} className={iconBtn}><Pencil className="w-3.5 h-3.5" /></Link>
          {e.status === "published" && e.slug && (
            <a href={`/e/${e.slug}`} target="_blank" rel="noopener noreferrer" title="Public page" aria-label={`Open the public page of ${e.title}`} className={iconBtn}><ExternalLink className="w-3.5 h-3.5" /></a>
          )}
          <button type="button" onClick={onDuplicate} disabled={duplicating} title="Duplicate" aria-label={`Duplicate ${e.title}`} className={iconBtn}>
            {duplicating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
          <Link to={`/studio/events/${e.id}/attendees`} className="ml-auto md:ml-0 inline-flex items-center gap-1 h-10 md:h-9 px-3 text-xs font-bold border border-border hover:border-primary/40 hover:text-primary transition-colors">
            Guests <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>
    </li>
  );
};

export default StudioEvents;

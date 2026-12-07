import { useEffect, useMemo, useState, useCallback, type ReactNode } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import {
  Calendar,
  MapPin,
  Loader2,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Users,
  TrendingUp,
  AlertCircle,
  ExternalLink,
  Save,
  Image as ImageIcon,
  Tag,
  Type,
  FileText,
  Pencil,
  CheckCircle2,
  Banknote,
  Link2,
  Copy,
  Check,
  Share2,
  Video,
  Search,
  ChevronDown,
  ArrowRight,
  Lock,
  Armchair,
  Ticket,
} from "lucide-react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { StudioLayout } from "@/components/studio/StudioLayout";
import { SectionTabs, useSectionTab } from "@/components/studio/SectionTabs";
import { TABLE_TYPES, tableSummary } from "@/lib/tableTiers";
import { DESCRIPTION_FONTS, descriptionFontFamily } from "@/lib/descriptionFonts";
import { currencySymbol } from "@/lib/money";
import { fmtMoney } from "@/lib/studioFormat";
import { eventPhase } from "@/lib/eventTime";
import { isArchivedEvent } from "@/lib/eventStatus";
import { dropParentOptions, isUpcomingDrop, studioDropStatus, tierReleaseState, type DropTier } from "@/lib/tierDrops";
import { ImageCropDialog } from "@/components/ImageCropDialog";
import { PromoVideo } from "@/components/PromoVideo";
import { SEOHead } from "@/components/SEOHead";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useAuth } from "@/hooks/useAuth";
import { useOrganizer } from "@/hooks/useOrganizer";
import { useThemeMode } from "@/hooks/useThemeMode";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import EventStatusBadge from "@/components/studio/EventStatusBadge";
import EventPreviewCard from "@/components/studio/EventPreviewCard";
import { ExternalTicketsSection } from "@/components/studio/ExternalTickets";
import { ScanStaffPanel } from "@/components/studio/ScanStaffPanel";
import { PromoterLinksPanel } from "@/components/studio/PromoterLinksPanel";
import { PromoCodesPanel } from "@/components/studio/PromoCodesPanel";
import { GuestlistsPanel } from "@/components/studio/GuestlistsPanel";
import { FinancialStatementCard } from "@/components/studio/FinancialStatementCard";
import { authPathHere } from "@/lib/returnTo";
import { eventShareUrl } from "@/lib/shareUrl";

interface EventRow {
  id: string;
  title: string;
  description: string | null;
  description_font: string | null;
  date: string;
  ends_at: string | null;
  /** Last entry, printed on the ticket. */
  last_entry_at?: string | null;
  location: string | null;
  category: string | null;
  status: "draft" | "published" | "cancelled" | "sold_out" | null;
  slug: string | null;
  primary_color: string | null;
  banner_url: string | null;
  video_url: string | null;
  organizer_id: string;
  published_at: string | null;
  max_tickets_per_buyer: number | null;
  og_image_url: string | null;
  seo_description: string | null;
  payment_provider?: string | null;
  /** "EUR" or "GBP"; every tier follows it. */
  currency?: string | null;
}

interface TierRow {
  id: string;
  event_id: string;
  name: string;
  description: string | null;
  price_cents: number;
  currency?: string | null;
  total_qty: number;
  sold_qty: number;
  reserved_qty: number;
  sort_order: number;
  is_active: boolean;
  sales_start_at: string | null;
  sales_end_at: string | null;
  /** This ticket admits only before this time (early entry); printed on the ticket. */
  entry_until?: string | null;
  max_per_order: number | null;
  // 'external' tiers are imported partner/club allocations — managed in the
  // dedicated External tickets section, not the native tier editor below.
  source: "platform" | "external" | null;
  kind: "ticket" | "table";
  capacity_per_unit: number;
  /** Drop: opens when this tier (same event) sells out. See src/lib/tierDrops.ts. */
  opens_after_tier_id?: string | null;
  /** Drop: when it opened (set by the database when the tier above sold out, or by "Open now"). */
  released_at?: string | null;
}

interface OrderRow {
  id: string;
  buyer_email: string;
  quantity: number;
  total_cents: number;
  fee_cents: number;
  status: string;
  created_at: string;
  tier_id: string;
  promo_code_id: string | null;
  discount_cents: number | null;
}

interface AttendeeRow {
  id: string;
  order_id: string;
  holder_first_name: string | null;
  holder_last_name: string | null;
  holder_email: string | null;
  holder_gender: string | null;
  status: string;
  scanned_at: string | null;
}

const GENDER_LABEL: Record<string, string> = { female: "Female", male: "Male", other: "Other" };

// Mirrors the database trigger that refuses tier changes once the event has ended.
const TIERS_ENDED_MESSAGE = "This event has ended: its ticket tiers are read-only.";

// CSV export for door staff. We never leak qr_token in the export — that
// would let anyone with the file walk anyone in. Just the buyer, the
// attendee name, and scan state.
function exportAttendeesCsv(
  event: EventRow,
  orders: OrderRow[],
  tiers: TierRow[],
  attendees: AttendeeRow[],
  attendeesByOrder: Map<string, AttendeeRow[]>,
) {
  const esc = (v: unknown): string => {
    const s = String(v ?? "");
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const rows: string[] = [];
  rows.push(["Attendee name", "Email on file", "Gender", "Tier", "Buyer email", "Order ref", "Status", "Scanned at"].join(","));
  for (const o of orders) {
    if (o.status === "refunded" || o.status === "cancelled") continue;
    const tier = tiers.find((t) => t.id === o.tier_id);
    const att = attendeesByOrder.get(o.id) ?? [];
    if (att.length === 0) {
      rows.push([
        esc("(unnamed)"),
        esc(o.buyer_email),
        esc(""),
        esc(tier?.name ?? ""),
        esc(o.buyer_email),
        esc(o.id.slice(0, 8)),
        esc(o.status),
        esc(""),
      ].join(","));
    } else {
      for (const a of att) {
        rows.push([
          esc([a.holder_first_name, a.holder_last_name].filter(Boolean).join(" ") || "(unnamed)"),
          esc(a.holder_email ?? ""),
          esc(a.holder_gender ?? ""),
          esc(tier?.name ?? ""),
          esc(o.buyer_email),
          esc(o.id.slice(0, 8)),
          esc(a.scanned_at ? "SCANNED" : a.status),
          esc(a.scanned_at ? new Date(a.scanned_at).toISOString() : ""),
        ].join(","));
      }
    }
  }
  const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const slug = (event.slug ?? event.id).replace(/[^a-z0-9-]/gi, "-").slice(0, 40);
  a.href = url;
  a.download = `door-list_${slug}_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// Thin visual divider between dashboard sections, so related cards (setup,
// performance, sales, door access) read as groups instead of one long,
// undifferentiated stack.
const GROUP_HELP: Record<string, string> = {
  Performance: "How it is selling, and who is coming.",
  Details: "What buyers see on your event page.",
  Tickets: "Ticket types, prices and limits.",
  Sales: "Payments, buyers and promo codes.",
  "Door & access": "Who scans tickets at the entrance.",
};

const GroupLabel = ({ children }: { children: string }) => (
  <div className="mt-6 mb-4">
    <div className="flex items-center gap-3">
      <span className="h-5 w-1 rounded-full bg-primary shrink-0" aria-hidden />
      <h3 className="text-xl font-bold text-foreground shrink-0">{children}</h3>
      <div className="flex-1 h-px bg-border" />
    </div>
    {GROUP_HELP[children] && <p className="mt-1 ml-4 text-sm text-muted-foreground">{GROUP_HELP[children]}</p>}
  </div>
);

const StudioEventEdit = () => {
  const [tab, setTab] = useSectionTab(["performance", "details", "tickets", "sales", "door-access"]);
  useThemeMode("studio");
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { organizer, loading: orgLoading } = useOrganizer();

  const [event, setEvent] = useState<EventRow | null>(null);
  // Every amount on this page is in the event's currency: pounds for a London event.
  const sym = currencySymbol(event?.currency);
  // Ended by the product's end-of-event rule (ends_at, or the start plus 8 h):
  // the event is then kept read-only here; its sales and exports are in Sales.
  const phase = event ? eventPhase({ date: event.date, ends_at: event.ends_at }) : "upcoming";
  const readOnly = !!event && isArchivedEvent(event);
  const [tiers, setTiers] = useState<TierRow[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [attendees, setAttendees] = useState<AttendeeRow[]>([]);
  // The buyers list can be long — keep it folded until the organizer asks for it.
  const [buyersOpen, setBuyersOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  // Buyers list search/filter — scoped to this one event, so a plain
  // client-side filter is plenty even at a few hundred orders.
  const [buyerSearch, setBuyerSearch] = useState("");
  const [buyerStatusFilter, setBuyerStatusFilter] = useState<"all" | "paid" | "pending" | "refunded" | "cancelled">("all");
  // Track the "copied!" feedback on the share-link button. Resets after 2s.
  const [shareCopied, setShareCopied] = useState(false);

  // Cancel-event modal state. Replaces the previous window.confirm/prompt
  // chain — the actual refund call still hits the cancel-event edge function.
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelConfirmText, setCancelConfirmText] = useState("");

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    const [{ data: ev }, { data: tr }, { data: ord }, { data: tix }] = await Promise.all([
      supabase.from("events").select("*").eq("id", id).maybeSingle(),
      supabase.from("event_tiers").select("*").eq("event_id", id).order("sort_order"),
      supabase
        .from("event_orders")
        .select("id, buyer_email, quantity, total_cents, fee_cents, status, created_at, tier_id, promo_code_id, discount_cents")
        .eq("event_id", id)
        .order("created_at", { ascending: false })
        .limit(500),
      supabase
        .from("event_tickets")
        .select("id, order_id, holder_first_name, holder_last_name, holder_email, holder_gender, status, scanned_at")
        .eq("event_id", id)
        .order("created_at", { ascending: false })
        .limit(2000),
    ]);
    setEvent((ev as EventRow) ?? null);
    setTiers((tr as TierRow[]) ?? []);
    setOrders((ord as OrderRow[]) ?? []);
    setAttendees((tix as AttendeeRow[]) ?? []);
    setLoading(false);
  }, [id]);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate(authPathHere(), { replace: true });
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (!authLoading && !orgLoading) {
      if (!organizer || organizer.status !== "approved") {
        navigate("/studio");
      } else {
        load();
      }
    }
  }, [organizer, orgLoading, authLoading, navigate, load]);

  // Realtime: refresh when orders or tier inventory change
  useEffect(() => {
    if (!id) return;
    const ch = supabase
      .channel(`studio-event-${id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "event_orders", filter: `event_id=eq.${id}` },
        () => load(),
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "event_tiers", filter: `event_id=eq.${id}` },
        () => load(),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [id, load]);

  const updateEventField = async (patch: Partial<EventRow>) => {
    if (!event) return;
    setSaving(true);
    const { error } = await supabase.from("events").update(patch).eq("id", event.id);
    setSaving(false);
    if (error) {
      toast.error(error.message);
    } else {
      setEvent({ ...event, ...patch });
      toast.success("Saved");
    }
  };

  const publish = async () => {
    if (!event) return;
    if (tiers.length === 0) {
      toast.error("Add at least one ticket tier before publishing.");
      return;
    }
    // Xceed-style payout flow: payments always work via the platform Stripe
    // account, so publishing no longer gates on the organizer's Connect
    // status. Payouts are handled later via a transfer triggered after the
    // event ends (or when the organizer hits "Get paid" in the dashboard).
    await updateEventField({ status: "published", published_at: new Date().toISOString() });
    // Notify the organizer by email that their event is live (best-effort).
    if (organizer) {
      supabase.functions
        .invoke("organizer-notify", {
          body: { kind: "event_published", organizer_id: organizer.id, event_id: event.id },
        })
        .catch((err) => console.warn("[studio-event-edit] publish notify failed:", err));
    }
  };

  const unpublish = () => updateEventField({ status: "draft" });

  const openCancelDialog = () => {
    setCancelReason("");
    setCancelConfirmText("");
    setCancelOpen(true);
  };

  const confirmCancel = async () => {
    if (!event) return;
    setSaving(true);
    try {
      const { data, error } = await supabase.functions.invoke("cancel-event", {
        body: { event_id: event.id, reason: cancelReason.trim() },
      });
      if (error || !data?.ok) {
        toast.error((data as { error?: string })?.error ?? error?.message ?? "Could not cancel.");
        return;
      }
      const c = (data as { refunded_count?: number; refunded_total_cents?: number; failures?: unknown[] }).refunded_count ?? 0;
      const failedCount = ((data as { failures?: unknown[] }).failures ?? []).length;
      toast.success(
        failedCount > 0
          ? `Event cancelled. ${c} refund${c !== 1 ? "s" : ""} issued, ${failedCount} need manual review.`
          : `Event cancelled. ${c} buyer${c !== 1 ? "s" : ""} refunded.`,
      );
      setCancelOpen(false);
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Unexpected error.");
    } finally {
      setSaving(false);
    }
  };

  // A table is a ticket type sold whole: one price, one purchase, for a group (clubs' bottle tables).
  const addTier = async (kind: "ticket" | "table" = "ticket") => {
    if (!event) return;
    if (readOnly) {
      toast.error(TIERS_ENDED_MESSAGE);
      return;
    }
    const { error } = await supabase.from("event_tiers").insert({
      event_id: event.id,
      sort_order: tiers.length,
      is_active: true,
      ...(kind === "table"
        ? { name: "Standard table", price_cents: 15000, total_qty: 10, kind: "table", capacity_per_unit: 6, max_per_order: 1 }
        : { name: "New tier", price_cents: 2000, total_qty: 50 }),
    });
    if (error) toast.error(error.message);
    else load();
  };

  // A drop: a new tier that opens by itself when the last tier sells out. Same price as that tier, editable after.
  const addDrop = async () => {
    if (!event) return;
    if (readOnly) {
      toast.error(TIERS_ENDED_MESSAGE);
      return;
    }
    const native = tiers.filter((t) => t.source !== "external");
    const last = native[native.length - 1];
    if (!last) return addTier("ticket");
    const { error } = await supabase.from("event_tiers").insert({
      event_id: event.id,
      name: `Drop ${native.length + 1}`,
      price_cents: last.price_cents,
      total_qty: 50,
      sort_order: tiers.length,
      is_active: true,
      opens_after_tier_id: last.id,
    });
    if (error) toast.error(error.message);
    else {
      toast.success(`Drop ${native.length + 1} added. It opens by itself when ${last.name} sells out.`);
      load();
    }
  };

  const updateTier = async (tierId: string, patch: Partial<TierRow>) => {
    if (readOnly) {
      toast.error(TIERS_ENDED_MESSAGE);
      return;
    }
    const { error } = await supabase.from("event_tiers").update(patch).eq("id", tierId);
    if (error) toast.error(error.message);
    else load();
  };

  const removeTier = async (tierId: string) => {
    if (readOnly) {
      toast.error(TIERS_ENDED_MESSAGE);
      return;
    }
    const t = tiers.find((x) => x.id === tierId);
    if (t && t.sold_qty > 0) {
      toast.error("Cannot delete a tier with sales. Mark inactive instead.");
      return;
    }
    if (!confirm("Delete this tier? This cannot be undone.")) return;
    const { error } = await supabase.from("event_tiers").delete().eq("id", tierId);
    if (error) toast.error(error.message);
    else load();
  };

  if (authLoading || orgLoading || loading) {
    return (
      <div className="theme-studio min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="theme-studio min-h-screen bg-background flex flex-col items-center justify-center p-6">
        <p className="text-sm text-muted-foreground mb-4">Event not found.</p>
        <Link to="/studio" className="text-primary font-bold">
          Back to dashboard
        </Link>
      </div>
    );
  }

  const totalSold = tiers.reduce((a, t) => a + t.sold_qty, 0);
  const totalCapacity = tiers.reduce((a, t) => a + t.total_qty, 0);
  const totalRevenueCents = tiers.reduce((a, t) => a + t.sold_qty * t.price_cents, 0);

  // ── Analytics derivations ────────────────────────────────────────────────
  const paidOrders = orders.filter((o) => o.status === "paid");
  const salesSeries: { t: number; label: string; cumQty: number; cumRev: number }[] = (() => {
    if (paidOrders.length === 0) return [];
    const sorted = [...paidOrders].sort((a, b) => +new Date(a.created_at) - +new Date(b.created_at));
    let cumQty = 0;
    let cumRev = 0;
    return sorted.map((o) => {
      cumQty += o.quantity;
      cumRev += (o.total_cents - (o.fee_cents ?? 0)) / 100;
      const d = new Date(o.created_at);
      return {
        t: d.getTime(),
        label:
          d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) +
          " " +
          d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
        cumQty,
        cumRev: Math.round(cumRev * 100) / 100,
      };
    });
  })();

  const grossCents = paidOrders.reduce((a, o) => a + o.total_cents, 0);
  const feeTotalCents = paidOrders.reduce((a, o) => a + (o.fee_cents ?? 0), 0);
  const payoutCents = grossCents - feeTotalCents;
  const scannedCount = attendees.filter((a) => a.scanned_at != null).length;
  const eventDateMs = new Date(event.date).getTime();
  const daysToGo = Math.max(0, Math.ceil((eventDateMs - Date.now()) / 86_400_000));
  const pctSold = totalCapacity > 0 ? Math.min(100, Math.round((totalSold / totalCapacity) * 100)) : 0;

  const attendeesByOrder = new Map<string, AttendeeRow[]>();
  for (const a of attendees) {
    if (!a.order_id) continue;
    const arr = attendeesByOrder.get(a.order_id) ?? [];
    arr.push(a);
    attendeesByOrder.set(a.order_id, arr);
  }

  // Gender breakdown — only counts active tickets (cancelled/refunded excluded,
  // same convention as the door-list CSV export above).
  const genderEligible = attendees.filter((a) => a.status !== "cancelled" && a.status !== "refunded");
  const genderCounts = genderEligible.reduce(
    (acc, a) => {
      const g = a.holder_gender;
      if (g === "female" || g === "male" || g === "other") acc[g] += 1;
      else acc.unspecified += 1;
      return acc;
    },
    { female: 0, male: 0, other: 0, unspecified: 0 } as Record<"female" | "male" | "other" | "unspecified", number>,
  );
  const genderTotal = genderEligible.length;

  // Buyers list — filter by status and by buyer email / attendee name.
  const buyerQuery = buyerSearch.trim().toLowerCase();
  const filteredOrders = orders.filter((o) => {
    if (buyerStatusFilter !== "all" && o.status !== buyerStatusFilter) return false;
    if (!buyerQuery) return true;
    if (o.buyer_email.toLowerCase().includes(buyerQuery)) return true;
    const att = attendeesByOrder.get(o.id) ?? [];
    return att.some((a) =>
      [a.holder_first_name, a.holder_last_name, a.holder_email].filter(Boolean).join(" ").toLowerCase().includes(buyerQuery),
    );
  });

  return (
    <StudioLayout active="events" organizer={organizer ? { name: organizer.name, logo_url: organizer.logo_url } : null}>
      <SEOHead title={`${event.title} · Studio`} description={`Manage ${event.title}.`} />

      <div className="p-4 md:p-6 max-w-5xl mx-auto">
          <div className="mb-4">
            <Link to="/studio" className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-primary">
              ← Back to dashboard
            </Link>
          </div>

          {/* Ended: kept read-only here; the figures and exports live in Sales. */}
          {readOnly && (
            <section className="bg-card border border-border p-4 md:p-5 mb-4 flex flex-col sm:flex-row sm:items-center gap-3" aria-labelledby="ended-heading">
              <div className="flex items-start gap-3 flex-1 min-w-0">
                <Lock className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                <div>
                  <h2 id="ended-heading" className="text-sm font-bold">This event has ended</h2>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    It is kept read-only: ticket tiers and prices can no longer be changed and no new ticket can be sold. Its sales and exports are in Sales.
                  </p>
                </div>
              </div>
              <Link
                to={`/studio/sales/${event.id}`}
                className="inline-flex items-center justify-center gap-2 px-4 min-h-[44px] font-bold text-sm bg-primary text-primary-foreground hover:bg-primary-hover transition-colors shrink-0"
              >
                View sales
                <ArrowRight className="w-4 h-4" />
              </Link>
            </section>
          )}

          {/* Header — same language as the dashboard's "next up" hero: the event's
              own color and banner, display font, square edges, 44px actions. */}
          {(() => {
            const accent = event.primary_color && /^#[0-9a-fA-F]{6}$/.test(event.primary_color) ? event.primary_color : null;
            const btnPrimary =
              "inline-flex items-center justify-center gap-2 px-4 min-h-[44px] font-bold text-sm bg-white text-background hover:bg-white/90 transition-colors disabled:opacity-60";
            const btnGhost =
              "inline-flex items-center justify-center gap-2 px-4 min-h-[44px] font-bold text-sm text-white border border-white/40 hover:bg-white/10 transition-colors disabled:opacity-60";
            return (
              <section
                className="studio-hero relative overflow-hidden text-white mb-6"
                style={{ background: accent ?? "hsl(var(--primary))" }}
                aria-labelledby="event-heading"
              >
                {event.banner_url && (
                  <img src={event.banner_url} alt="" className="absolute inset-0 w-full h-full object-cover opacity-35" />
                )}
                <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/35 to-black/20" />
                <div className="relative p-5 md:p-7">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] uppercase tracking-wider font-bold text-white/75">
                        {new Date(event.date).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                      </p>
                      <h1 id="event-heading" className="font-display text-3xl md:text-[40px] leading-[1.05] font-bold mt-1.5 text-balance break-words">
                        {event.title}
                      </h1>
                      {event.location && (
                        <p className="text-sm text-white/80 mt-1.5 flex items-center gap-1.5 min-w-0">
                          <MapPin className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{event.location}</span>
                        </p>
                      )}
                    </div>
                    <EventStatusBadge
                      status={event.status}
                      date={event.date}
                      endsAt={event.ends_at}
                      soldOut={totalCapacity > 0 && totalSold >= totalCapacity}
                      size="sm"
                      className="shrink-0"
                    />
                  </div>

                  <div className="mt-6 grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
                    {!readOnly && event.status !== "published" && (
                      <button onClick={publish} disabled={saving} className={`${btnPrimary} col-span-2 sm:col-span-1`}>
                        <Eye className="w-4 h-4" />
                        Publish
                      </button>
                    )}
                    {event.status === "published" && event.slug && (
                      <a href={`/e/${event.slug}`} target="_blank" rel="noopener noreferrer" className={btnGhost}>
                        Public page
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    {!readOnly && event.status === "published" && (
                      <button onClick={unpublish} disabled={saving} className={btnGhost}>
                        <EyeOff className="w-4 h-4" />
                        Unpublish
                      </button>
                    )}
                    {!readOnly && event.status !== "cancelled" && (
                      <button
                        onClick={openCancelDialog}
                        disabled={saving}
                        className={`${btnGhost} col-span-2 sm:col-span-1 sm:ml-auto`}
                        title="Cancel event and refund all buyers"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Cancel event
                      </button>
                    )}
                  </div>
                </div>
              </section>
            );
          })()}

          {/* Share link — right under the header so the organizer can grab it
              first. The whole link row is the Copy button (big tap target,
              small on screen); the phone's share sheet sits beside it when
              there is one. A light wash of the brand blue, nothing louder. */}
          {!readOnly && event.status === "published" && event.slug && (() => {
            const shareUrl = eventShareUrl(event.slug);
            const shortUrl = shareUrl.replace(/^https?:\/\//, "");
            const canNativeShare = typeof navigator !== "undefined" && "share" in navigator;
            const copyLink = async () => {
              try {
                await navigator.clipboard.writeText(shareUrl);
                setShareCopied(true);
                toast.success("Link copied");
                setTimeout(() => setShareCopied(false), 2000);
              } catch {
                toast.error("Could not copy the link.");
              }
            };
            const nativeShare = async () => {
              try {
                await navigator.share({ title: event.title, url: shareUrl });
              } catch {
                /* the share sheet was closed */
              }
            };
            return (
              <section
                className="border border-primary/20 p-3.5 md:p-4"
                style={{
                  background:
                    "linear-gradient(120deg, hsl(var(--primary) / 0.10), hsl(var(--primary) / 0.03) 60%, hsl(var(--card)))",
                }}
                aria-labelledby="share-heading"
              >
                <div className="flex items-center justify-between gap-3">
                  <h2 id="share-heading" className="text-sm font-bold">Share your event</h2>
                  {canNativeShare && (
                    <button
                      type="button"
                      onClick={nativeShare}
                      className="shrink-0 inline-flex items-center gap-1.5 h-9 px-3 bg-card border border-border text-[13px] font-semibold text-foreground hover:border-primary/40 transition-colors"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      Share
                    </button>
                  )}
                </div>
                <p className="text-[13px] text-muted-foreground mt-0.5">Send this link. It opens your ticket page.</p>

                <button
                  type="button"
                  onClick={copyLink}
                  aria-label={`Copy link ${shortUrl}`}
                  className="mt-3 w-full md:max-w-xl flex items-center gap-2 h-12 pl-3 pr-1.5 bg-card border border-border text-left hover:border-primary/40 transition-colors"
                >
                  <Link2 className="w-4 h-4 text-muted-foreground shrink-0" />
                  <span className="flex-1 min-w-0 truncate text-[13px] font-medium text-foreground">{shortUrl}</span>
                  <span className="shrink-0 inline-flex items-center gap-1.5 h-9 px-3 bg-primary text-primary-foreground text-[13px] font-semibold">
                    {shareCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {shareCopied ? "Copied" : "Copy"}
                  </span>
                </button>
              </section>
            );
          })()}

          <SectionTabs
            tabs={[
              { id: "performance", label: "Performance" },
              ...(readOnly ? [] : [{ id: "details" as const, label: "Details" }]),
              { id: "tickets", label: "Tickets" },
              { id: "sales", label: "Sales", count: orders.filter((o) => o.status === "paid").length },
              ...(readOnly ? [] : [{ id: "door-access" as const, label: "Door & access" }]),
            ]}
            current={tab}
            onChange={setTab}
          />


          <div hidden={tab !== "performance"}>
          <GroupLabel>Performance</GroupLabel>

          {/* Highlights — 4 KPI cards at a glance */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-4">
            <Highlight
              icon={Banknote}
              label="Revenue"
              value={`${sym}${(payoutCents / 100).toFixed(0)}`}
              sub={`${paidOrders.length} paid order${paidOrders.length === 1 ? "" : "s"}`}
              accent="emerald"
            />
            <Highlight
              icon={Users}
              label="Tickets sold"
              value={`${totalSold}/${totalCapacity}`}
              sub={`${pctSold}% of capacity`}
              accent="blue"
            />
            <Highlight
              icon={CheckCircle2}
              label="Checked in"
              value={`${scannedCount}`}
              sub={totalSold > 0 ? `${Math.round((scannedCount / totalSold) * 100)}% of sold` : "0% of sold"}
              accent="violet"
            />
            <Highlight
              icon={Calendar}
              label={readOnly ? "Event ended" : phase === "live" ? "On now" : daysToGo === 0 ? "Today" : `${daysToGo}d to go`}
              value={new Date(event.date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
              sub={new Date(event.date).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
              accent="amber"
            />
          </div>

          {/* Sales over time chart */}
          <section className="bg-card border border-border p-4 md:p-5 mb-6" aria-labelledby="sales-heading">
            <div className="flex items-baseline justify-between gap-3 mb-3">
              <h2 id="sales-heading" className="text-sm font-bold">Sales over time</h2>
              <span className="text-[11px] text-muted-foreground text-right">
                {salesSeries.length > 0 ? `${salesSeries.length} order${salesSeries.length > 1 ? "s" : ""}` : "Waiting for the first sale"}
              </span>
            </div>
            {salesSeries.length === 0 ? (
              <div className="h-32 flex items-center justify-center text-sm text-muted-foreground text-center px-4">
                The chart fills in as orders come in.
              </div>
            ) : (
              <div className="h-48 md:h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={salesSeries} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="revGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={event.primary_color ?? "#3a5fe6"} stopOpacity={0.45} />
                        <stop offset="100%" stopColor={event.primary_color ?? "#3a5fe6"} stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                      tickLine={false}
                      axisLine={false}
                      minTickGap={48}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v) => `${sym}${v}`}
                      width={48}
                    />
                    <Tooltip
                      contentStyle={{ borderRadius: 0, border: "1px solid hsl(var(--border))" }}
                      labelStyle={{ fontSize: 11 }}
                      formatter={(v: number, name: string) =>
                        name === "cumRev" ? [`${sym}${v}`, "Revenue"] : [v, "Tickets"]
                      }
                    />
                    <Area
                      type="monotone"
                      dataKey="cumRev"
                      stroke={event.primary_color ?? "#3a5fe6"}
                      strokeWidth={2}
                      fill="url(#revGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          {/* Promoter links — right under Performance: one link per promoter to the
              same page, with the visits and sales each one brought. */}
          {!readOnly && event.status === "published" && event.slug && (
            <PromoterLinksPanel eventId={event.id} slug={event.slug} userId={user?.id ?? null} />
          )}

          {/* Financial statement from Stripe, once the event is over */}
          <FinancialStatementCard eventId={event.id} eventDate={event.date} eventEndsAt={event.ends_at} paymentProvider={event.payment_provider ?? null} />

          {/* Guestlists — high on the page: organizers add names and check
              people in from here, mostly on a phone. */}
          {!readOnly && (
            <div className="mb-6">
              <GuestlistsPanel eventId={event.id} />
            </div>
          )}

          {/* Event statistics — one consolidated, detailed table: overview,
              ticket types (with check-in rate), tables, promo codes,
              demographics. This is the main reporting surface for the
              event, so it leads with the numbers an organizer checks most
              (revenue, net, check-in rate) before drilling into tiers. */}
          {(tiers.length > 0 || genderTotal > 0) && (() => {
            const tableTiers = tiers.filter((t) => t.kind === "table");
            const tablesSold = tableTiers.reduce((a, t) => a + t.sold_qty, 0);
            const peopleViaTables = tableTiers.reduce((a, t) => a + t.sold_qty * (t.capacity_per_unit || 1), 0);
            const promoOrders = orders.filter((o) => o.promo_code_id && o.status === "paid");
            const totalDiscountCents = promoOrders.reduce((a, o) => a + (o.discount_cents ?? 0), 0);
            const refundedOrders = orders.filter((o) => o.status === "refunded");
            const refundCount = refundedOrders.reduce((a, o) => a + o.quantity, 0);
            const refundCents = refundedOrders.reduce((a, o) => a + o.total_cents, 0);
            const checkedInPct = totalSold > 0 ? Math.round((scannedCount / totalSold) * 100) : 0;
            const GroupRow = ({ label }: { label: string }) => (
              <tr>
                <td colSpan={2} className="pt-5 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-primary first:pt-0">
                  {label}
                </td>
              </tr>
            );
            const StatRow = ({ label, value, bar }: { label: string; value: string; bar?: number }) => (
              <tr className="border-t border-border/60 first:border-t-0">
                <td className="py-2 pr-4 text-sm text-muted-foreground align-top">
                  {label}
                  {bar != null && (
                    <div className="h-1.5 w-32 rounded-full bg-muted overflow-hidden mt-1.5">
                      <div className="h-full rounded-full" style={{ width: `${bar}%`, background: event.primary_color ?? "#3a5fe6" }} />
                    </div>
                  )}
                </td>
                <td className="py-2 text-sm font-bold text-foreground text-right tabular-nums align-top">{value}</td>
              </tr>
            );
            const barColor = event.primary_color ?? "#3a5fe6";
            const hasCapacity = totalCapacity > 0;
            const hasCheckInBase = totalSold > 0;
            const hasSecondary = refundCount > 0 || tablesSold > 0 || promoOrders.length > 0 || genderTotal > 0;
            return (
              <section className="bg-card border border-border rounded-2xl p-5 md:p-6 mb-6">
                <h2 className="text-lg font-bold mb-4">Event statistics</h2>

                {/* Headline numbers — revenue is what the organizer receives
                    (the buyer pays the service fee on top). */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
                  <KpiCard label="Revenue" value={`${sym}${(payoutCents / 100).toFixed(0)}`} emphasize />
                  <KpiCard label="Paid orders" value={String(paidOrders.length)} />
                  <KpiCard
                    label="Tickets sold"
                    value={`${totalSold} / ${totalCapacity}`}
                    sub={
                      <>
                        <MiniBar pct={pctSold} color={barColor} />
                        <div className="text-xs text-muted-foreground mt-1.5">{hasCapacity ? `${pctSold}%` : "—"}</div>
                      </>
                    }
                  />
                  <KpiCard
                    label="Checked in"
                    value={`${scannedCount} / ${totalSold}`}
                    sub={
                      <>
                        <MiniBar pct={hasCheckInBase ? checkedInPct : 0} color={barColor} />
                        <div className="text-xs text-muted-foreground mt-1.5">{hasCheckInBase ? `${checkedInPct}%` : "—"}</div>
                      </>
                    }
                  />
                </div>

                {/* Ticket types — one card per tier, dynamic */}
                {tiers.length > 0 && (
                  <>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mt-5 mb-2">
                      Ticket types
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
                      {tiers.map((t) => {
                        const typePct = t.total_qty > 0 ? Math.round((t.sold_qty / t.total_qty) * 100) : 0;
                        const typeRevenue = (t.sold_qty * t.price_cents) / 100;
                        return (
                          <KpiCard
                            key={t.id}
                            label={`${t.name}${t.kind === "table" ? " (table)" : ""}`}
                            value={`${t.sold_qty} / ${t.total_qty}`}
                            sub={
                              <>
                                <MiniBar pct={typePct} color={barColor} />
                                <div className="text-xs text-muted-foreground mt-1.5">{sym}{typeRevenue.toFixed(0)} revenue</div>
                              </>
                            }
                          />
                        );
                      })}
                    </div>
                  </>
                )}

                {/* Secondary detail — refunds, tables & promo codes, demographics */}
                {hasSecondary && (
                  <div className="overflow-x-auto mt-5">
                    <table className="w-full">
                      <tbody>
                        {refundCount > 0 && (
                          <>
                            <GroupRow label="Refunds" />
                            <StatRow label="Refunded" value={`${refundCount} · ${sym}${(refundCents / 100).toFixed(0)}`} />
                          </>
                        )}

                        {(tablesSold > 0 || promoOrders.length > 0) && (
                          <>
                            <GroupRow label="Tables & promo codes" />
                            {tablesSold > 0 && (
                              <>
                                <StatRow label="Tables sold" value={String(tablesSold)} />
                                <StatRow label="People via tables" value={String(peopleViaTables)} />
                              </>
                            )}
                            {promoOrders.length > 0 && (
                              <>
                                <StatRow label="Orders with a promo code" value={String(promoOrders.length)} />
                                <StatRow label="Total discounted" value={`${sym}${(totalDiscountCents / 100).toFixed(0)}`} />
                              </>
                            )}
                          </>
                        )}

                        {genderTotal > 0 && (
                          <>
                            <GroupRow label="Attendee demographics" />
                            {(
                              [
                                ["female", "Female"],
                                ["male", "Male"],
                                ["other", "Other"],
                                ["unspecified", "Not specified"],
                              ] as const
                            ).map(([key, label]) => {
                              const count = genderCounts[key];
                              if (count === 0) return null;
                              const pct = Math.round((count / genderTotal) * 100);
                              return <StatRow key={key} label={label} value={`${count} · ${pct}%`} bar={pct} />;
                            })}
                          </>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            );
          })()}

          </div>
          <div hidden={tab !== "details"}>
          {!readOnly && <GroupLabel>Details</GroupLabel>}

          {/* Editable event details (draft only) */}
          {!readOnly && (
          <EventDetailsEditor
            event={event}
            onSaved={(patch) => setEvent({ ...event, ...patch })}
            disabled={event.status !== "draft"}
            userId={user?.id ?? ""}
            organizerName={organizer?.name}
            organizerLogoUrl={organizer?.logo_url}
            priceFromEuros={tiers.length ? Math.min(...tiers.map((t) => t.price_cents)) / 100 : null}
            currency={tiers[0]?.currency}
          />
          )}

          {/* Published events get a narrower editor instead — description,
              banner, location only. Title/date/price/tiers are locked once
              tickets are on sale (see restrict_published_event_updates()
              trigger for the server-side enforcement of the same limits). */}
          {!readOnly && event.status === "published" && (
            <LiveEventDetailsEditor
              event={event}
              onSaved={(patch) => setEvent({ ...event, ...patch })}
              userId={user?.id ?? ""}
            />
          )}

          {!readOnly && <EntryTimesCard event={event} saving={saving} onSave={(patch) => updateEventField(patch)} />}

          </div>
          <div hidden={tab !== "tickets"}>
          <GroupLabel>Tickets</GroupLabel>

          {/* Tiers manager; a read-only list once the event has ended */}
          <section className="bg-card border border-border rounded-2xl p-5 md:p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">Ticket tiers</h2>
              {!readOnly && (
                <div className="flex items-center gap-4">
                  {tiers.some((t) => t.source !== "external") && (
                    <button
                      onClick={addDrop}
                      className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline"
                      title="A new tier that opens by itself when the last tier sells out"
                    >
                      <Plus className="w-4 h-4" />
                      Add next drop
                    </button>
                  )}
                  <button
                    onClick={() => addTier("ticket")}
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline"
                  >
                    <Plus className="w-4 h-4" />
                    Add ticket
                  </button>
                  <button
                    onClick={() => addTier("table")}
                    className="inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-lg text-sm font-bold border border-border bg-background text-foreground hover:border-primary/50"
                    title="For clubs: a table sold whole to a group, with its own price and size"
                  >
                    <Armchair className="w-4 h-4" />
                    Add table
                  </button>
                </div>
              )}
            </div>

            {tiers.filter((t) => t.source !== "external").length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {readOnly ? "This event had no ticket tiers." : "No tiers yet. Add at least one before publishing."}
              </p>
            ) : readOnly ? (
              <ul className="border border-border divide-y divide-border">
                {tiers.filter((t) => t.source !== "external").map((t) => (
                  <li key={t.id} className="flex items-center gap-3 px-4 py-3 min-h-[44px] text-sm">
                    <span className="flex-1 min-w-0 truncate font-semibold">
                      {t.name}
                      {t.kind === "table" && <span className="font-normal text-muted-foreground"> (table)</span>}
                      {!t.is_active && <span className="ml-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">inactive</span>}
                    </span>
                    <span className="shrink-0 tabular-nums text-muted-foreground">{t.sold_qty} / {t.total_qty} sold</span>
                    <span className="w-20 shrink-0 text-right tabular-nums font-bold">
                      {fmtMoney(t.price_cents, t.currency ?? event.currency, t.price_cents % 100 === 0 ? 0 : 2)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="space-y-3">
                {/* External (imported) tiers are managed in the External tickets
                    section below — exclude them here so their auto-synced
                    capacity isn't edited by hand. */}
                {tiers.filter((t) => t.source !== "external").map((t) => (
                  <TierEditor
                    key={t.id}
                    tier={t}
                    allTiers={tiers.filter((x) => x.source !== "external")}
                    onChange={(patch) => updateTier(t.id, patch)}
                    onRemove={() => removeTier(t.id)}
                  />
                ))}
              </div>
            )}
          </section>

          {/* External ticket import — partner/nightclub allocations resold via
              Ticket Safe. Lives attached to this event. */}
          {!readOnly && (
            <ExternalTicketsSection
              eventId={event.id}
              eventPublished={event.status === "published"}
              onChanged={load}
            />
          )}

          {/* Per-buyer limit — editable at any status (only affects new purchases) */}
          {!readOnly && <PerBuyerLimitControl event={event} onSaved={(patch) => setEvent({ ...event, ...patch })} />}


          </div>
          <div hidden={tab !== "sales"}>
          <GroupLabel>Sales</GroupLabel>

          {/* Which rail buyers pay through. Stripe for every event; events created
              before the switch may still sit on the legacy Revolut checkout and can
              be moved here. */}
          {!readOnly && <PaymentRailControl event={event} onSaved={(patch) => setEvent({ ...event, ...patch })} />}

          {/* Buyers — every order, with the named attendees that order issued */}
          <section className="bg-card border border-border rounded-2xl p-5 md:p-6">
            <div className="flex items-center justify-between mb-4 gap-3">
              <h2 className="text-lg font-bold">Buyers</h2>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground hidden sm:inline">
                  {orders.length} order{orders.length === 1 ? "" : "s"} · {attendees.length} ticket{attendees.length === 1 ? "" : "s"}
                </span>
                <button
                  type="button"
                  onClick={() => setBuyersOpen((v) => !v)}
                  aria-expanded={buyersOpen}
                  className="inline-flex items-center gap-1.5 px-3 min-h-[34px] rounded-lg text-xs font-bold bg-muted hover:bg-muted/80 border border-border"
                >
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${buyersOpen ? "rotate-180" : ""}`} />
                  {buyersOpen ? "Hide list" : "Show list"}
                </button>
                <Link
                  to={`/studio/events/${event.id}/attendees`}
                  className="inline-flex items-center gap-1.5 px-3 min-h-[34px] rounded-lg text-xs font-bold bg-primary text-primary-foreground hover:bg-primary-hover"
                >
                  <Users className="w-3.5 h-3.5" />
                  Full attendee list
                </Link>
                {attendees.length > 0 && (
                  <button
                    type="button"
                    onClick={() => exportAttendeesCsv(event, orders, tiers, attendees, attendeesByOrder)}
                    className="inline-flex items-center gap-1.5 px-3 min-h-[34px] rounded-lg text-xs font-bold bg-muted hover:bg-muted/80 border border-border"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Door list CSV
                  </button>
                )}
              </div>
            </div>

            {buyersOpen && (
            <>
            {orders.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-4">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    value={buyerSearch}
                    onChange={(e) => setBuyerSearch(e.target.value)}
                    placeholder="Search buyer or attendee name…"
                    className="w-full pl-8 pr-3 py-2 rounded-lg border border-border bg-background text-sm"
                  />
                </div>
                <select
                  value={buyerStatusFilter}
                  onChange={(e) => setBuyerStatusFilter(e.target.value as typeof buyerStatusFilter)}
                  className="px-3 py-2 rounded-lg border border-border bg-background text-sm"
                >
                  <option value="all">All statuses</option>
                  <option value="paid">Paid</option>
                  <option value="pending">Pending</option>
                  <option value="refunded">Refunded</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            )}

            {orders.length === 0 ? (
              <p className="text-sm text-muted-foreground">No orders yet. They will appear here in real time.</p>
            ) : filteredOrders.length === 0 ? (
              <p className="text-sm text-muted-foreground">No orders match your search.</p>
            ) : (
              <div className="space-y-3">
                {filteredOrders.map((o) => {
                  const tier = tiers.find((t) => t.id === o.tier_id);
                  const att = attendeesByOrder.get(o.id) ?? [];
                  return (
                    <div key={o.id} className="border border-border rounded-xl p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-semibold text-sm break-all">{o.buyer_email}</div>
                          <div className="text-xs text-muted-foreground mt-0.5">
                            {tier?.name ?? "—"} × {o.quantity} ·{" "}
                            {new Date(o.created_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <div className="text-sm font-bold">{sym}{(o.total_cents / 100).toFixed(2)}</div>
                          <StatusBadge status={o.status} />
                        </div>
                      </div>
                      {att.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {att.map((a) => (
                            <span
                              key={a.id}
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold ${
                                a.scanned_at
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : a.status === "cancelled" || a.status === "refunded"
                                  ? "bg-red-50 text-red-700 border border-red-200"
                                  : "bg-muted text-muted-foreground border border-border"
                              }`}
                              title={a.scanned_at ? `Scanned ${new Date(a.scanned_at).toLocaleString("en-GB")}` : a.status}
                            >
                              {a.scanned_at ? <CheckCircle2 className="w-3 h-3" /> : null}
                              {[a.holder_first_name, a.holder_last_name].filter(Boolean).join(" ") ||
                                a.holder_email ||
                                "Unnamed ticket"}
                              {a.holder_gender && GENDER_LABEL[a.holder_gender] && (
                                <span className="opacity-70">· {GENDER_LABEL[a.holder_gender]}</span>
                              )}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            </>
            )}
          </section>

          {!readOnly && <PromoCodesPanel eventId={event.id} />}

          </div>
          {!readOnly && (
            <div hidden={tab !== "door-access"}>
              <GroupLabel>Door & access</GroupLabel>

              {/* Door-scan access for staff/volunteers — no login needed, see
                  src/components/studio/ScanStaffPanel.tsx */}
              <ScanStaffPanel eventId={event.id} />
            </div>
          )}
      </div>

      {/* Cancel-event confirmation dialog. Surfaces the real impact (buyer
          count + total refund €) before the irreversible action, and gates
          the action behind a typed "CANCEL" + a free-text reason that's
          carried into every refund email. */}
      <AlertDialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <AlertDialogContent className="max-w-lg">
          {(() => {
            const paid = orders.filter((o) => o.status === "paid");
            const refundEuros = paid.reduce((s, o) => s + o.total_cents, 0) / 100;
            // Stripe keeps its card fee on a refund. Estimate for European cards:
            // 1.5 % + €0.25 per paid order (free orders never reach Stripe).
            const stripeOrders = paid.filter((o) => o.total_cents > 0);
            const stripeFeeEuros =
              event.payment_provider === "stripe"
                ? stripeOrders.reduce((s, o) => s + o.total_cents * 0.015 + 25, 0) / 100
                : null;
            const ready =
              cancelReason.trim().length >= 5 && cancelConfirmText.trim().toUpperCase() === "CANCEL";
            return (
              <>
                <AlertDialogTitle>Cancel "{event.title}"?</AlertDialogTitle>
                <AlertDialogDescription asChild>
                  <div className="space-y-3 text-sm text-foreground/85">
                    <p>
                      {paid.length > 0 ? (
                        <>
                          This will <strong>refund {paid.length} buyer{paid.length === 1 ? "" : "s"}</strong>{" "}
                          a total of <strong>{sym}{refundEuros.toFixed(2)}</strong> to their original
                          payment method, invalidate every ticket, and mark the event as cancelled.
                        </>
                      ) : (
                        <>The event will be hidden from the public marketplace. No buyers are affected (no paid orders).</>
                      )}
                    </p>
                    {stripeOrders.length > 0 && (
                      <p>
                        <strong>Stripe keeps its card fee on every refunded payment</strong>
                        {stripeFeeEuros !== null && <>: about {sym}{stripeFeeEuros.toFixed(2)} for these orders, more for non-European cards</>}.
                        As the organizer, you cover that cost; otherwise TicketSafe has to pay it.
                      </p>
                    )}
                    <p className="text-destructive font-semibold">This cannot be undone.</p>
                  </div>
                </AlertDialogDescription>

                <div className="mt-2 space-y-3">
                  <div>
                    <label className="text-xs font-bold text-muted-foreground mb-1.5 block">
                      Reason (shown to buyers in the refund email)
                    </label>
                    <textarea
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm min-h-[80px]"
                      placeholder="Venue cancelled at short notice — we're sorry."
                      maxLength={500}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-muted-foreground mb-1.5 block">
                      Type CANCEL to confirm
                    </label>
                    <input
                      value={cancelConfirmText}
                      onChange={(e) => setCancelConfirmText(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm font-mono"
                      placeholder="CANCEL"
                      autoComplete="off"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 mt-5 pt-4 border-t border-border">
                  <button
                    type="button"
                    onClick={() => setCancelOpen(false)}
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-4 min-h-[40px] rounded-lg text-sm font-bold bg-muted text-foreground hover:bg-muted/70 disabled:opacity-60"
                  >
                    Keep event
                  </button>
                  <button
                    type="button"
                    onClick={confirmCancel}
                    disabled={!ready || saving}
                    className="inline-flex items-center gap-1.5 px-4 min-h-[40px] rounded-lg text-sm font-bold bg-destructive text-destructive-foreground hover:bg-destructive/90 disabled:opacity-60"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Cancelling…
                      </>
                    ) : (
                      <>
                        <Trash2 className="w-3.5 h-3.5" />
                        Cancel & refund
                      </>
                    )}
                  </button>
                </div>
              </>
            );
          })()}
        </AlertDialogContent>
      </AlertDialog>
    </StudioLayout>
  );
};


// ── Payment rail ────────────────────────────────────────────────────────────
// Sales go through Stripe. Events created before 2026-10-29 were left on the
// legacy Revolut checkout by the old column default; this card says which rail
// the event is on and moves it to Stripe once the organizer's Stripe account can
// take payments (stripe-connect-create-checkout refuses otherwise). Refunds stay
// right either way: cancel-event and admin-refund-order pick the rail per order.
const PaymentRailControl = ({
  event,
  onSaved,
}: {
  event: EventRow;
  onSaved: (patch: Partial<EventRow>) => void;
}) => {
  const [stripeReady, setStripeReady] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase
      .from("stripe_connect_accounts")
      .select("charges_enabled")
      .eq("organizer_id", event.organizer_id)
      .maybeSingle()
      .then(({ data }) => setStripeReady(!!data?.charges_enabled));
  }, [event.organizer_id]);

  const onStripe = event.payment_provider !== "revolut";

  const switchToStripe = async () => {
    if (
      !window.confirm(
        "Move this event to Stripe? New purchases are paid through Stripe from now on. Tickets already bought are not affected.",
      )
    )
      return;
    setSaving(true);
    const { error } = await supabase.from("events").update({ payment_provider: "stripe" }).eq("id", event.id);
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    onSaved({ payment_provider: "stripe" });
    toast.success("This event now sells through Stripe.");
  };

  const notReady = (
    <p className="mt-3 flex items-start gap-2 text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
      <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
      <span>
        Your Stripe account can't take payments yet, so buyers can't check out on Stripe.{" "}
        <Link to="/studio/payments" className="font-bold underline underline-offset-2">
          Finish setting up payments
        </Link>
        .
      </span>
    </p>
  );

  return (
    <section
      className={`bg-card border rounded-2xl p-5 md:p-6 mb-6 ${onStripe ? "border-border" : "border-amber-300"}`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
            onStripe ? "bg-primary/10 text-primary" : "bg-amber-100 text-amber-700"
          }`}
        >
          <Banknote className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-lg font-bold">Payments</h2>
          {onStripe ? (
            <>
              <p className="text-sm text-muted-foreground mt-1">
                Buyers pay through <strong className="text-foreground">Stripe</strong>. The ticket price lands in your
                Stripe account; the service fee is paid by the buyer.
              </p>
              {stripeReady === false && notReady}
            </>
          ) : (
            <>
              <p className="text-sm text-foreground/85 mt-1">
                <strong>This event still sells through Revolut</strong>, the old checkout. New purchases should go
                through Stripe.
              </p>
              {stripeReady === false && notReady}
              <button
                type="button"
                onClick={switchToStripe}
                disabled={saving || stripeReady !== true}
                className="mt-3 inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl font-bold bg-primary text-primary-foreground hover:bg-primary-hover disabled:opacity-60 transition-colors"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                Switch to Stripe
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
};

const PerBuyerLimitControl = ({
  event,
  onSaved,
}: {
  event: EventRow;
  onSaved: (patch: Partial<EventRow>) => void;
}) => {
  const [enabled, setEnabled] = useState<boolean>(event.max_tickets_per_buyer != null);
  const [value, setValue] = useState<string>(String(event.max_tickets_per_buyer ?? 1));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setEnabled(event.max_tickets_per_buyer != null);
    setValue(String(event.max_tickets_per_buyer ?? 1));
  }, [event.max_tickets_per_buyer]);

  const dirty =
    enabled !== (event.max_tickets_per_buyer != null) ||
    (enabled && parseInt(value, 10) !== event.max_tickets_per_buyer);

  const handleSave = async () => {
    setSaving(true);
    const n = parseInt(value, 10);
    const next = enabled && Number.isFinite(n) && n >= 1 && n <= 50 ? n : null;
    const { error } = await supabase
      .from("events")
      .update({ max_tickets_per_buyer: next })
      .eq("id", event.id);
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    onSaved({ max_tickets_per_buyer: next });
    toast.success(next ? `Limit set to ${next} per buyer` : "Limit removed");
  };

  return (
    <section className="bg-card border border-border rounded-2xl p-5 md:p-6 mb-6">
      <div className="flex items-start gap-3 mb-3">
        <Users className="w-5 h-5 text-primary mt-0.5" />
        <div className="flex-1">
          <h2 className="text-lg font-bold leading-tight">Tickets per buyer</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            By default each buyer can purchase 1 ticket. Raise the cap below if you want to allow more, or uncheck to disable the limit entirely.
            Changes only affect future purchases.
          </p>
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm mb-3 cursor-pointer">
        <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
        Enforce a maximum
      </label>
      {enabled && (
        <div className="flex items-center gap-3 mb-3">
          <input
            type="number"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="w-24 px-3 py-2 rounded-lg border border-border bg-background text-sm"
            min="1"
            max="50"
          />
          <span className="text-sm text-muted-foreground">max tickets per person</span>
        </div>
      )}
      {dirty && (
        <button
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-4 min-h-[36px] rounded-lg text-sm font-bold bg-primary text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          Save
        </button>
      )}
    </section>
  );
};

const slugify = (input: string): string =>
  input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

/** Convert an ISO timestamp to a value compatible with <input type="datetime-local">. */
const toDatetimeLocal = (iso: string | null | undefined): string => {
  if (!iso) return "";
  const d = new Date(iso);
  // Pad each part to 2 digits in the user's local timezone (which is what
  // datetime-local expects).
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const EventDetailsEditor = ({
  event,
  onSaved,
  disabled,
  userId,
  organizerName,
  organizerLogoUrl,
  priceFromEuros,
  currency,
}: {
  event: EventRow;
  onSaved: (patch: Partial<EventRow>) => void;
  disabled: boolean;
  userId: string;
  organizerName?: string;
  organizerLogoUrl?: string | null;
  priceFromEuros?: number | null;
  /** The event's currency, from its tiers; euros when absent. */
  currency?: string | null;
}) => {
  const [open, setOpen] = useState(!disabled);
  const [title, setTitle] = useState(event.title);
  const [description, setDescription] = useState(event.description ?? "");
  const [descriptionFont, setDescriptionFont] = useState(event.description_font ?? "default");
  const [date, setDate] = useState(toDatetimeLocal(event.date));
  const [endsAt, setEndsAt] = useState(toDatetimeLocal(event.ends_at));
  const [location, setLocation] = useState(event.location ?? "");
  const [category, setCategory] = useState(event.category ?? "party");
  // Brand colour is fixed (colour customisation removed) — the banner photo is
  // the event's visual; everything else stays Ticket Safe blue.
  const primaryColor = "#003399";
  const [slug, setSlug] = useState(event.slug ?? "");
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(event.banner_url ?? null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(event.video_url ?? null);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [cropOpen, setCropOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Keep form synced if the parent re-renders with new event data
  useEffect(() => {
    setTitle(event.title);
    setDescription(event.description ?? "");
    setDescriptionFont(event.description_font ?? "default");
    setDate(toDatetimeLocal(event.date));
    setEndsAt(toDatetimeLocal(event.ends_at));
    setLocation(event.location ?? "");
    setCategory(event.category ?? "party");
    setSlug(event.slug ?? "");
    setBannerPreview(event.banner_url ?? null);
    setBannerFile(null);
    setVideoPreview(event.video_url ?? null);
    setVideoFile(null);
  }, [event]);

  const onCropped = (file: File) => {
    setBannerFile(file);
    setBannerPreview(URL.createObjectURL(file));
  };

  const onBannerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      toast.error("Please choose an image file.");
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      toast.error("Banner image must be under 5 MB.");
      return;
    }
    setCropSrc(URL.createObjectURL(f));
    setCropOpen(true);
    e.target.value = "";
  };

  const onVideoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith("video/")) {
      toast.error("Please choose a video file.");
      return;
    }
    if (f.size > 2048 * 1024 * 1024) {
      toast.error("Video must be under 2 GB.");
      return;
    }
    setVideoFile(f);
    setVideoPreview(URL.createObjectURL(f));
    e.target.value = "";
  };

  const validate = (): string | null => {
    if (title.trim().length < 3) return "Title must be at least 3 characters.";
    if (!date) return "Pick a start date and time.";
    if (endsAt && new Date(endsAt) <= new Date(date)) return "End date must be after the start.";
    if (slug.length < 3 || !/^[a-z0-9](?:[a-z0-9-]{0,78}[a-z0-9])?$/.test(slug))
      return "Slug must be 3+ chars, lowercase letters, numbers, dashes.";
    if (!/^#[0-9A-Fa-f]{6}$/.test(primaryColor)) return "Primary color must be a hex like #003399.";
    return null;
  };

  const handleSave = async () => {
    setError(null);
    const v = validate();
    if (v) {
      setError(v);
      return;
    }
    setSaving(true);
    try {
      // Upload a new banner if the user picked one
      let bannerUrl = event.banner_url;
      if (bannerFile && userId) {
        const ext = bannerFile.name.split(".").pop()?.toLowerCase() ?? "jpg";
        const path = `${userId}/banners/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("organizer-assets")
          .upload(path, bannerFile, { cacheControl: "3600", upsert: false });
        if (upErr) throw new Error(`Banner upload failed: ${upErr.message}`);
        const { data: pub } = supabase.storage.from("organizer-assets").getPublicUrl(path);
        bannerUrl = pub.publicUrl;
      }

      // Upload a new promo video if the user picked one
      // "Remove" clears the preview without a new file → drop the stored video
      let videoUrl = videoPreview ? event.video_url : null;
      if (videoFile && userId) {
        setUploadingVideo(true);
        const ext = videoFile.name.split(".").pop()?.toLowerCase() ?? "mp4";
        const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: vidErr } = await supabase.storage
          .from("event-media")
          .upload(path, videoFile, { cacheControl: "3600", upsert: false, contentType: videoFile.type || "video/mp4" });
        setUploadingVideo(false);
        if (vidErr) throw new Error(`Video upload failed: ${vidErr.message}`);
        const { data: pub } = supabase.storage.from("event-media").getPublicUrl(path);
        videoUrl = pub.publicUrl;
      }

      // Check slug uniqueness if it changed
      const finalSlug = slug;
      if (finalSlug !== event.slug) {
        const { data: clash } = await supabase
          .from("events")
          .select("id")
          .eq("slug", finalSlug)
          .neq("id", event.id)
          .maybeSingle();
        if (clash) {
          setError("This public URL is already taken. Try another.");
          return;
        }
      }

      const patch: Partial<EventRow> = {
        title: title.trim(),
        description: description.trim() || null,
        description_font: descriptionFont === "default" ? null : descriptionFont,
        date: new Date(date).toISOString(),
        ends_at: endsAt ? new Date(endsAt).toISOString() : null,
        location: location.trim() || null,
        category,
        primary_color: primaryColor.toUpperCase(),
        slug: finalSlug,
        banner_url: bannerUrl,
        video_url: videoUrl,
      };

      const { error: updErr } = await supabase
        .from("events")
        .update(patch)
        .eq("id", event.id);
      if (updErr) throw updErr;

      onSaved(patch);
      setBannerFile(null);
      setVideoFile(null);
      toast.success("Event details saved");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not save.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  // If the event is published, don't surface the editor at all — most fields
  // shouldn't move once tickets are on sale. Organizers can still edit tiers below.
  if (disabled) return null;

  return (
    <section className="bg-card border border-border rounded-2xl mb-6 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-3 px-5 md:px-6 py-4 hover:bg-muted/40 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Pencil className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-bold">Edit event details</h2>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-700">
            Draft
          </span>
        </div>
        <span className="text-xs text-muted-foreground">{open ? "Hide" : "Show"}</span>
      </button>

      {open && (
        <div className="px-5 md:px-6 pb-6 space-y-4 border-t border-border pt-5">
          {/* Live marketplace preview — what buyers see once published. Updates
              as the organizer edits the fields below. */}
          <div className="rounded-xl bg-muted/30 border border-border p-4">
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3 inline-flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5" /> Marketplace preview
            </div>
            <div className="max-w-sm">
              <EventPreviewCard
                title={title}
                organizerName={organizerName}
                organizerLogoUrl={organizerLogoUrl}
                dateISO={date ? new Date(date).toISOString() : null}
                location={location}
                category={category}
                bannerUrl={bannerPreview}
                primaryColor={primaryColor}
                priceFromEuros={priceFromEuros}
                currency={currency}
              />
            </div>
            <p className="text-xs text-muted-foreground mt-3">
              This is how buyers will see your event once it's published.
            </p>
          </div>

          <Field label="Event title" icon={Type}>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="ts-edit"
              maxLength={120}
            />
          </Field>

          <Field label="Short description" icon={FileText} hint="2-3 sentences shown above the buy button.">
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="ts-edit min-h-[100px]"
              maxLength={1000}
            />
          </Field>

          <Field label="Description font" icon={Type} hint="How the description reads on your public event page.">
            <select
              value={descriptionFont}
              onChange={(e) => setDescriptionFont(e.target.value)}
              className="ts-edit"
              style={{ fontFamily: descriptionFontFamily(descriptionFont) }}
            >
              {DESCRIPTION_FONTS.map((f) => (
                <option key={f.id} value={f.id} style={{ fontFamily: f.family }}>{f.label}</option>
              ))}
            </select>
            {description.trim() && (
              <p
                className="mt-2 rounded-lg border border-border bg-muted/30 p-3 text-sm text-foreground/85 leading-relaxed whitespace-pre-line"
                style={{ fontFamily: descriptionFontFamily(descriptionFont) }}
              >
                {description}
              </p>
            )}
          </Field>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Start date & time" icon={Calendar}>
              <input
                type="datetime-local"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="ts-edit"
              />
            </Field>
            <Field label="End date & time (optional)" icon={Calendar}>
              <input
                type="datetime-local"
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
                className="ts-edit"
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Location" icon={MapPin}>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="ts-edit"
                placeholder="Pavillon d'Armenonville, Paris"
                maxLength={200}
              />
            </Field>
            <Field label="Category" icon={Tag}>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="ts-edit">
                <option value="party">Party</option>
                <option value="gala">Gala</option>
                <option value="conference">Conference</option>
                <option value="sports">Sports</option>
                <option value="other">Other</option>
              </select>
            </Field>
          </div>

          <Field label="Banner image" icon={ImageIcon} hint="Cropped to 16:9. Max 5 MB. This is your event's visual.">
            {bannerPreview ? (
              <div className="relative rounded-xl overflow-hidden">
                <img src={bannerPreview} alt="Banner preview" className="w-full aspect-[16/9] object-cover" />
                <div className="absolute top-2 right-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => { if (bannerPreview) { setCropSrc(bannerPreview); setCropOpen(true); } }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-black/60 text-white text-xs font-bold hover:bg-black/75"
                  >
                    Reframe
                  </button>
                  <label className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-black/60 text-white text-xs font-bold cursor-pointer hover:bg-black/75">
                    <Pencil className="w-3 h-3" />
                    Replace
                    <input type="file" accept="image/*" onChange={onBannerChange} className="hidden" />
                  </label>
                </div>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center aspect-[16/9] rounded-xl border-2 border-dashed border-border bg-muted/30 cursor-pointer hover:border-primary/50">
                <ImageIcon className="w-7 h-7 text-muted-foreground mb-1" />
                <span className="text-sm font-semibold text-muted-foreground">Click to upload banner</span>
                <input type="file" accept="image/*" onChange={onBannerChange} className="hidden" />
              </label>
            )}
          </Field>

          <ImageCropDialog src={cropSrc} open={cropOpen} onOpenChange={setCropOpen} onCropped={onCropped} />

          <Field label="Promo video (optional)" icon={Video} hint="Autoplays muted on your event page. Max 2 GB.">
            {videoPreview ? (
              <div className="relative rounded-xl overflow-hidden">
                <PromoVideo src={videoPreview} poster={bannerPreview} className="w-full aspect-[16/9] object-cover" />
                <div className="absolute top-2 right-2 flex gap-2">
                  <label className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-black/60 text-white text-xs font-bold cursor-pointer hover:bg-black/75">
                    <Pencil className="w-3 h-3" />
                    Replace
                    <input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={onVideoChange} className="hidden" />
                  </label>
                  <button
                    type="button"
                    onClick={() => { setVideoFile(null); setVideoPreview(null); }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-black/60 text-white text-xs font-bold hover:bg-black/75"
                  >
                    Remove
                  </button>
                </div>
                {uploadingVideo && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                    <Loader2 className="w-6 h-6 text-white animate-spin" />
                  </div>
                )}
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center aspect-[16/9] rounded-xl border-2 border-dashed border-border bg-muted/30 cursor-pointer hover:border-primary/50">
                <Video className="w-7 h-7 text-muted-foreground mb-1" />
                <span className="text-sm font-semibold text-muted-foreground">Click to upload a promo video</span>
                <input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={onVideoChange} className="hidden" />
              </label>
            )}
          </Field>

          <Field
            label="Public URL slug"
            icon={Tag}
            hint={`https://ticket-safe.eu/e/${slug || "your-slug"}`}
          >
            <input
              value={slug}
              onChange={(e) => setSlug(slugify(e.target.value))}
              className="ts-edit font-mono"
              maxLength={60}
            />
          </Field>

          {error && (
            <div className="flex items-start gap-2 px-3 py-2 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center justify-center gap-1.5 px-5 min-h-[44px] rounded-lg font-bold bg-primary text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save changes
            </button>
          </div>

          <style>{`
            .ts-edit { width: 100%; padding: 12px 14px; border: 1px solid hsl(var(--border)); border-radius: 12px; background: hsl(var(--background)); font-size: 16px; line-height: 1.4; color: hsl(var(--foreground)); transition: border-color .15s, box-shadow .15s; }
            .ts-edit:focus { outline: none; border-color: hsl(var(--primary)); box-shadow: 0 0 0 3px hsl(var(--primary) / 0.15); }
          `}</style>
        </div>
      )}
    </section>
  );
};

/**
 * LiveEventDetailsEditor — the ONLY way to edit a published event from
 * Studio. Deliberately a separate, narrower component from
 * EventDetailsEditor (which stays draft-only and untouched): editing
 * description/banner/location once tickets are on sale must never share a
 * code path with the full draft form, so there's no risk of a future
 * change to that form accidentally re-exposing price/date/capacity on a
 * live event. The matching DB trigger (restrict_published_event_updates)
 * enforces the same allow-list server-side regardless of what this form
 * sends.
 */
const LiveEventDetailsEditor = ({
  event,
  onSaved,
  userId,
}: {
  event: EventRow;
  onSaved: (patch: Partial<EventRow>) => void;
  userId: string;
}) => {
  const [description, setDescription] = useState(event.description ?? "");
  const [descriptionFont, setDescriptionFont] = useState(event.description_font ?? "default");
  const [location, setLocation] = useState(event.location ?? "");
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(event.banner_url ?? null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(event.video_url ?? null);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [cropOpen, setCropOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDescription(event.description ?? "");
    setDescriptionFont(event.description_font ?? "default");
    setLocation(event.location ?? "");
    setBannerPreview(event.banner_url ?? null);
    setBannerFile(null);
    setVideoPreview(event.video_url ?? null);
    setVideoFile(null);
  }, [event]);

  const dirty =
    description.trim() !== (event.description ?? "") ||
    descriptionFont !== (event.description_font ?? "default") ||
    videoFile !== null ||
    location.trim() !== (event.location ?? "") ||
    bannerFile !== null;

  const onCropped = (file: File) => {
    setBannerFile(file);
    setBannerPreview(URL.createObjectURL(file));
  };

  const onBannerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      toast.error("Please choose an image file.");
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      toast.error("Banner image must be under 5 MB.");
      return;
    }
    setCropSrc(URL.createObjectURL(f));
    setCropOpen(true);
    e.target.value = "";
  };

  const onVideoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith("video/")) {
      toast.error("Please choose a video file.");
      return;
    }
    if (f.size > 2048 * 1024 * 1024) {
      toast.error("Video must be under 2 GB.");
      return;
    }
    setVideoFile(f);
    setVideoPreview(URL.createObjectURL(f));
    e.target.value = "";
  };

  const handleSave = async () => {
    setError(null);
    setSaving(true);
    try {
      let bannerUrl = event.banner_url;
      if (bannerFile && userId) {
        const ext = bannerFile.name.split(".").pop()?.toLowerCase() ?? "jpg";
        const path = `${userId}/banners/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("organizer-assets")
          .upload(path, bannerFile, { cacheControl: "3600", upsert: false });
        if (upErr) throw new Error(`Banner upload failed: ${upErr.message}`);
        const { data: pub } = supabase.storage.from("organizer-assets").getPublicUrl(path);
        bannerUrl = pub.publicUrl;
      }

      // "Remove" clears the preview without a new file → drop the stored video
      let videoUrl = videoPreview ? event.video_url : null;
      if (videoFile && userId) {
        setUploadingVideo(true);
        const ext = videoFile.name.split(".").pop()?.toLowerCase() ?? "mp4";
        const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: vidErr } = await supabase.storage
          .from("event-media")
          .upload(path, videoFile, { cacheControl: "3600", upsert: false, contentType: videoFile.type || "video/mp4" });
        setUploadingVideo(false);
        if (vidErr) throw new Error(`Video upload failed: ${vidErr.message}`);
        const { data: pub } = supabase.storage.from("event-media").getPublicUrl(path);
        videoUrl = pub.publicUrl;
      }

      // Only these columns — none of them is in the DB trigger's protected list.
      const patch: Partial<EventRow> = {
        description: description.trim() || null,
        description_font: descriptionFont === "default" ? null : descriptionFont,
        location: location.trim() || null,
        banner_url: bannerUrl,
        video_url: videoUrl,
      };

      const { error: updErr } = await supabase.from("events").update(patch).eq("id", event.id);
      if (updErr) throw updErr;

      onSaved(patch);
      setBannerFile(null);
      setVideoFile(null);
      toast.success("Event updated");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not save.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="bg-card border border-border rounded-2xl mb-6 overflow-hidden">
      <div className="flex items-center gap-2 px-5 md:px-6 py-4 border-b border-border">
        <Pencil className="w-5 h-5 text-primary" />
        <h2 className="text-lg font-bold">Edit live event</h2>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-700">
          Published
        </span>
      </div>

      <div className="px-5 md:px-6 py-5 space-y-4">
        <p className="text-xs text-muted-foreground">
          Tickets are on sale — only the description, banner image, promo video, and location can change now.
          Title, date, price, and ticket types are locked to protect buyers who already purchased.
        </p>

        <Field label="Short description" icon={FileText} hint="2-3 sentences shown above the buy button.">
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="ts-edit min-h-[100px]"
            maxLength={1000}
          />
        </Field>

        <Field label="Description font" icon={Type} hint="How the description reads on your public event page.">
          <select
            value={descriptionFont}
            onChange={(e) => setDescriptionFont(e.target.value)}
            className="ts-edit"
            style={{ fontFamily: descriptionFontFamily(descriptionFont) }}
          >
            {DESCRIPTION_FONTS.map((f) => (
              <option key={f.id} value={f.id} style={{ fontFamily: f.family }}>{f.label}</option>
            ))}
          </select>
          {description.trim() && (
            <p
              className="mt-2 rounded-lg border border-border bg-muted/30 p-3 text-sm text-foreground/85 leading-relaxed whitespace-pre-line"
              style={{ fontFamily: descriptionFontFamily(descriptionFont) }}
            >
              {description}
            </p>
          )}
        </Field>

        <Field label="Location" icon={MapPin}>
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="ts-edit"
            placeholder="Pavillon d'Armenonville, Paris"
            maxLength={200}
          />
        </Field>

        <Field label="Banner image" icon={ImageIcon} hint="Cropped to 16:9. Max 5 MB.">
          {bannerPreview ? (
            <div className="relative rounded-xl overflow-hidden">
              <img src={bannerPreview} alt="Banner preview" className="w-full aspect-[16/9] object-cover" />
              <div className="absolute top-2 right-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => { if (bannerPreview) { setCropSrc(bannerPreview); setCropOpen(true); } }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-black/60 text-white text-xs font-bold hover:bg-black/75"
                >
                  Reframe
                </button>
                <label className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-black/60 text-white text-xs font-bold cursor-pointer hover:bg-black/75">
                  <Pencil className="w-3 h-3" />
                  Replace
                  <input type="file" accept="image/*" onChange={onBannerChange} className="hidden" />
                </label>
              </div>
            </div>
          ) : (
            <label className="flex flex-col items-center justify-center aspect-[16/9] rounded-xl border-2 border-dashed border-border bg-muted/30 cursor-pointer hover:border-primary/50">
              <ImageIcon className="w-7 h-7 text-muted-foreground mb-1" />
              <span className="text-sm font-semibold text-muted-foreground">Click to upload banner</span>
              <input type="file" accept="image/*" onChange={onBannerChange} className="hidden" />
            </label>
          )}
        </Field>

        <ImageCropDialog src={cropSrc} open={cropOpen} onOpenChange={setCropOpen} onCropped={onCropped} />

        <Field label="Promo video (optional)" icon={Video} hint="Autoplays muted on your event page. Max 2 GB.">
          {videoPreview ? (
            <div className="relative rounded-xl overflow-hidden">
              <PromoVideo src={videoPreview} poster={bannerPreview} className="w-full aspect-[16/9] object-cover" />
              <div className="absolute top-2 right-2 flex gap-2">
                <label className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-black/60 text-white text-xs font-bold cursor-pointer hover:bg-black/75">
                  <Pencil className="w-3 h-3" />
                  Replace
                  <input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={onVideoChange} className="hidden" />
                </label>
                <button
                  type="button"
                  onClick={() => { setVideoFile(null); setVideoPreview(null); }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-black/60 text-white text-xs font-bold hover:bg-black/75"
                >
                  Remove
                </button>
              </div>
              {uploadingVideo && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                  <Loader2 className="w-6 h-6 text-white animate-spin" />
                </div>
              )}
            </div>
          ) : (
            <label className="flex flex-col items-center justify-center aspect-[16/9] rounded-xl border-2 border-dashed border-border bg-muted/30 cursor-pointer hover:border-primary/50">
              <Video className="w-7 h-7 text-muted-foreground mb-1" />
              <span className="text-sm font-semibold text-muted-foreground">Click to upload a promo video</span>
              <input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={onVideoChange} className="hidden" />
            </label>
          )}
        </Field>

        {error && (
          <div className="flex items-start gap-2 px-3 py-2 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive text-sm">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            onClick={handleSave}
            disabled={saving || !dirty}
            className="inline-flex items-center justify-center gap-1.5 px-5 min-h-[44px] rounded-lg font-bold bg-primary text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save changes
          </button>
        </div>

        <style>{`
          .ts-edit { width: 100%; padding: 12px 14px; border: 1px solid hsl(var(--border)); border-radius: 12px; background: hsl(var(--background)); font-size: 16px; line-height: 1.4; color: hsl(var(--foreground)); transition: border-color .15s, box-shadow .15s; }
          .ts-edit:focus { outline: none; border-color: hsl(var(--primary)); box-shadow: 0 0 0 3px hsl(var(--primary) / 0.15); }
        `}</style>
      </div>
    </section>
  );
};

const Field = ({
  label,
  icon: Icon,
  hint,
  children,
}: {
  label: string;
  icon?: typeof Calendar;
  hint?: string;
  children: React.ReactNode;
}) => (
  <div>
    <label className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground mb-1.5">
      {Icon ? <Icon className="w-3.5 h-3.5" /> : null}
      {label}
    </label>
    {children}
    {hint ? <p className="text-xs text-muted-foreground mt-1.5">{hint}</p> : null}
  </div>
);

const Stat = ({ icon: Icon, label, value }: { icon: typeof Calendar; label: string; value: string }) => (
  <div className="bg-card border border-border rounded-xl px-4 py-4">
    <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
      <Icon className="w-3.5 h-3.5" />
      {label}
    </div>
    <div className="text-2xl font-black">{value}</div>
  </div>
);

const Highlight = ({
  icon: Icon,
  label,
  value,
  sub,
  accent,
}: {
  icon: typeof Calendar;
  label: string;
  value: string;
  sub: string;
  accent?: "emerald" | "blue" | "violet" | "amber";
}) => (
  <div className="bg-card border border-border p-4 md:p-5 min-w-0">
    <div className="flex items-center gap-1.5 text-muted-foreground">
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span className="text-[10px] uppercase tracking-wider font-bold truncate">{label}</span>
    </div>
    <div
      className={`font-display text-2xl md:text-3xl font-bold tabular-nums leading-tight mt-1 truncate ${
        accent === "emerald" ? "text-emerald-700" : "text-foreground"
      }`}
    >
      {value}
    </div>
    <div className="text-xs text-muted-foreground mt-0.5 truncate">{sub}</div>
  </div>
);

// Plain KPI card for the "Event statistics" grid — label + big number + an
// optional sub line (progress bar, %, revenue). No icon by design: this
// section is read at a glance, an icon per card would just add noise.
const MiniBar = ({ pct, color }: { pct: number; color: string }) => (
  <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
    <div
      className="h-full rounded-full"
      style={{ width: `${Math.min(100, Math.max(0, pct))}%`, background: color }}
    />
  </div>
);

const KpiCard = ({
  label,
  value,
  sub,
  emphasize,
  muted,
}: {
  label: string;
  value: string;
  sub?: ReactNode;
  emphasize?: boolean;
  muted?: boolean;
}) => (
  <div className={`rounded-xl px-4 py-4 border ${emphasize ? "bg-primary/5 border-primary/30" : "bg-card border-border"}`}>
    <div className={`text-[11px] uppercase tracking-wider font-bold mb-1.5 ${emphasize ? "text-primary" : "text-muted-foreground"}`}>
      {label}
    </div>
    <div
      className={`text-2xl md:text-3xl font-black tabular-nums leading-tight ${
        muted ? "text-muted-foreground" : emphasize ? "text-primary" : "text-foreground"
      }`}
    >
      {value}
    </div>
    {sub && <div className="mt-2">{sub}</div>}
  </div>
);

const StatusBadge = ({ status }: { status: string }) => {
  const map: Record<string, string> = {
    pending: "bg-amber-100 text-amber-700",
    paid: "bg-green-100 text-green-700",
    cancelled: "bg-red-100 text-red-700",
    refunded: "bg-muted text-muted-foreground",
    expired: "bg-muted text-muted-foreground",
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${map[status] ?? "bg-muted text-muted-foreground"}`}>
      {status}
    </span>
  );
};

// Convert a Postgres timestamptz to the YYYY-MM-DDTHH:mm shape required by
// <input type="datetime-local">. Returns "" when the value is null so the
// input renders as empty (browser shows the placeholder).
const toLocalInput = (iso: string | null): string => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const fromLocalInput = (s: string): string | null =>
  s.trim() ? new Date(s).toISOString() : null;

/** Doors, last entry and closing time, printed on every ticket. Editable once published, unlike the details editor. */
const EntryTimesCard = ({
  event,
  saving,
  onSave,
}: {
  event: EventRow;
  saving: boolean;
  onSave: (patch: Partial<EventRow>) => void;
}) => {
  const [lastEntry, setLastEntry] = useState(toLocalInput(event.last_entry_at ?? null));
  const [endsAt, setEndsAt] = useState(toLocalInput(event.ends_at));
  useEffect(() => {
    setLastEntry(toLocalInput(event.last_entry_at ?? null));
    setEndsAt(toLocalInput(event.ends_at));
  }, [event.last_entry_at, event.ends_at]);
  const dirty = lastEntry !== toLocalInput(event.last_entry_at ?? null) || endsAt !== toLocalInput(event.ends_at);
  const start = new Date(event.date);
  const error =
    lastEntry && new Date(lastEntry) < start
      ? "Last entry must be after the doors open."
      : endsAt && new Date(endsAt) <= start
        ? "Closing time must be after the doors open."
        : lastEntry && endsAt && new Date(lastEntry) > new Date(endsAt)
          ? "Last entry must be before closing time."
          : null;
  return (
    <section className="bg-card border border-border rounded-2xl p-5 md:p-6 mb-6">
      <h2 className="text-lg font-bold">Entry times</h2>
      <p className="text-sm text-muted-foreground mt-1">Printed on every ticket, in the email and on the PDF.</p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4">
        <div>
          <label className="text-xs font-bold text-muted-foreground mb-1 block">Doors open</label>
          <div className="px-3 py-2 rounded-lg border border-border bg-muted/40 text-sm tabular-nums">
            {start.toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
          </div>
          <p className="text-[10px] text-muted-foreground mt-1">The event's start time.</p>
        </div>
        <div>
          <label className="text-xs font-bold text-muted-foreground mb-1 block">Last entry (optional)</label>
          <input
            type="datetime-local"
            value={lastEntry}
            onChange={(e) => setLastEntry(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
          />
        </div>
        <div>
          <label className="text-xs font-bold text-muted-foreground mb-1 block">Closes (optional)</label>
          <input
            type="datetime-local"
            value={endsAt}
            onChange={(e) => setEndsAt(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
          />
        </div>
      </div>
      <p className="text-[11px] text-muted-foreground mt-2">An early-entry ticket's own limit is set on its tier, under Advanced.</p>
      {error && <p className="text-sm text-destructive mt-2">{error}</p>}
      {dirty && (
        <button
          onClick={() => onSave({ last_entry_at: fromLocalInput(lastEntry), ends_at: fromLocalInput(endsAt) })}
          disabled={saving || !!error}
          className="mt-3 inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-lg text-sm font-bold bg-primary text-primary-foreground disabled:opacity-60"
        >
          <Save className="w-3.5 h-3.5" />
          Save
        </button>
      )}
    </section>
  );
};

type ReleaseMode = "now" | "after" | "date";

const releaseModeOf = (tier: TierRow): ReleaseMode =>
  tier.opens_after_tier_id ? "after" : tier.sales_start_at ? "date" : "now";

const TierEditor = ({
  tier,
  allTiers,
  onChange,
  onRemove,
}: {
  tier: TierRow;
  allTiers: TierRow[];
  onChange: (patch: Partial<TierRow>) => void;
  onRemove: () => void;
}) => {
  const [draft, setDraft] = useState({
    name: tier.name,
    description: tier.description ?? "",
    price_cents: tier.price_cents,
    total_qty: tier.total_qty,
    is_active: tier.is_active,
    release: releaseModeOf(tier),
    opens_after_tier_id: tier.opens_after_tier_id ?? "",
    sales_start_at: toLocalInput(tier.sales_start_at),
    sales_end_at: toLocalInput(tier.sales_end_at),
    entry_until: toLocalInput(tier.entry_until ?? null),
    max_per_order: tier.max_per_order != null ? String(tier.max_per_order) : "",
    kind: tier.kind ?? "ticket",
    capacity_per_unit: String(tier.capacity_per_unit ?? 1),
  });
  const dirty =
    draft.name !== tier.name ||
    draft.description !== (tier.description ?? "") ||
    draft.price_cents !== tier.price_cents ||
    draft.total_qty !== tier.total_qty ||
    draft.is_active !== tier.is_active ||
    draft.release !== releaseModeOf(tier) ||
    draft.opens_after_tier_id !== (tier.opens_after_tier_id ?? "") ||
    draft.sales_start_at !== toLocalInput(tier.sales_start_at) ||
    draft.sales_end_at !== toLocalInput(tier.sales_end_at) ||
    draft.entry_until !== toLocalInput(tier.entry_until ?? null) ||
    draft.max_per_order !== (tier.max_per_order != null ? String(tier.max_per_order) : "") ||
    draft.kind !== (tier.kind ?? "ticket") ||
    draft.capacity_per_unit !== String(tier.capacity_per_unit ?? 1);

  const available = tier.total_qty - tier.sold_qty - tier.reserved_qty;

  // Drop state, as buyers see it right now (the database enforces the same rule at checkout).
  const dropTier = (t: TierRow): DropTier => ({
    id: t.id,
    name: t.name,
    is_active: t.is_active,
    total_qty: t.total_qty,
    sold_qty: t.sold_qty,
    reserved_qty: t.reserved_qty,
    sales_start_at: t.sales_start_at,
    sales_end_at: t.sales_end_at,
    opens_after_tier_id: t.opens_after_tier_id ?? null,
    released_at: t.released_at ?? null,
  });
  const state = tierReleaseState(dropTier(tier), allTiers);
  const upcoming = isUpcomingDrop(state);
  const parentOptions = dropParentOptions(
    tier.id,
    allTiers.map((t) => ({ id: t.id, name: t.name, opens_after_tier_id: t.opens_after_tier_id ?? null })),
  );
  const chosenParent = allTiers.find((t) => t.id === draft.opens_after_tier_id);
  const missingParent = draft.release === "after" && !draft.opens_after_tier_id;
  const missingDate = draft.release === "date" && !draft.sales_start_at;

  const openNow = () => {
    if (state.kind === "waiting") onChange({ released_at: new Date().toISOString() });
    else if (state.kind === "scheduled") onChange({ sales_start_at: null });
  };

  const save = () => {
    if (missingParent) {
      toast.error("Choose which ticket has to sell out first.");
      return;
    }
    if (missingDate) {
      toast.error("Choose the date and time sales open.");
      return;
    }
    onChange({
      name: draft.name,
      description: draft.description || null,
      price_cents: draft.price_cents,
      total_qty: draft.total_qty,
      is_active: draft.is_active,
      opens_after_tier_id: draft.release === "after" ? draft.opens_after_tier_id : null,
      sales_start_at: draft.release === "date" ? fromLocalInput(draft.sales_start_at) : null,
      sales_end_at: fromLocalInput(draft.sales_end_at),
      entry_until: fromLocalInput(draft.entry_until),
      // max_per_order is NOT NULL in the DB (default 10) — fall back to
      // 10 when cleared rather than null, which would be rejected.
      max_per_order: draft.max_per_order.trim()
        ? Math.max(1, Math.min(50, Number(draft.max_per_order)))
        : 10,
      kind: draft.kind,
      capacity_per_unit: draft.kind === "table" ? Math.max(1, Number(draft.capacity_per_unit) || 1) : 1,
    });
  };

  const isTable = draft.kind === "table";
  const releaseChoices: { id: ReleaseMode; label: string }[] = [
    { id: "now", label: "On sale now" },
    { id: "after", label: "When another ticket sells out" },
    { id: "date", label: "At a date & time" },
  ];

  return (
    <div className="bg-muted/40 border border-border rounded-xl p-4">
      <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
        <span className="text-xs uppercase tracking-wider font-bold text-muted-foreground">
          {tier.sold_qty} sold · {available} available
        </span>
        <div className="flex items-center gap-3">
          <span
            className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
              upcoming ? "bg-warning/15 text-warning" : state.kind === "open" ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"
            }`}
          >
            {studioDropStatus(state, tier.released_at ?? null)}
          </span>
          {upcoming && (
            <button
              onClick={openNow}
              className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
              title="Put this tier on sale right now"
            >
              Open now
            </button>
          )}
          <button
            onClick={onRemove}
            className="inline-flex items-center gap-1 text-xs text-destructive font-bold"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Remove
          </button>
        </div>
      </div>
      {/* Ticket or table: a table is sold whole to a group, with its own price and size. */}
      <div className="flex flex-wrap items-center gap-2 mb-3" role="radiogroup" aria-label="What this is">
        {([["ticket", "Ticket", Ticket], ["table", "Table", Armchair]] as const).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={draft.kind === id}
            onClick={() =>
              setDraft((d) => ({
                ...d,
                kind: id,
                // A table seats a group and is bought one at a time, unless the organizer says otherwise.
                capacity_per_unit: id === "table" && Number(d.capacity_per_unit) < 2 ? "6" : d.capacity_per_unit,
                max_per_order: id === "table" && d.kind !== "table" ? "1" : d.max_per_order,
              }))
            }
            className={`inline-flex items-center gap-1.5 px-3.5 min-h-[36px] rounded-full text-sm font-semibold border transition-colors ${
              draft.kind === id ? "bg-primary text-primary-foreground border-primary" : "bg-background text-foreground border-border hover:border-primary/50"
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
        {isTable && <span className="text-xs text-muted-foreground">Sold whole: one price for the table, one QR code for the group.</span>}
      </div>
      {isTable && (
        <div className="flex flex-wrap items-center gap-1.5 mb-3">
          <span className="text-xs font-bold text-muted-foreground mr-1">Table type</span>
          {TABLE_TYPES.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setDraft((d) => ({ ...d, name }))}
              className={`px-2.5 min-h-[30px] rounded-full text-xs font-semibold border transition-colors ${
                draft.name === name ? "bg-primary/20 border-primary text-foreground" : "bg-background border-border text-muted-foreground hover:text-foreground hover:border-primary/50"
              }`}
            >
              {name}
            </button>
          ))}
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-3">
        <div className="md:col-span-2">
          <label className="text-xs font-bold text-muted-foreground mb-1 block">{isTable ? "Table name" : "Name"}</label>
          <input
            value={draft.name}
            onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
            className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
            maxLength={80}
          />
        </div>
        <div>
          <label className="text-xs font-bold text-muted-foreground mb-1 block">{isTable ? "Price per table" : "Price"} ({currencySymbol(tier.currency)})</label>
          <input
            type="number"
            value={draft.price_cents / 100}
            onChange={(e) =>
              setDraft((d) => ({ ...d, price_cents: Math.round(Number(e.target.value) * 100) }))
            }
            className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
            min="0"
            max="5000"
            step="0.5"
          />
        </div>
        <div>
          <label className="text-xs font-bold text-muted-foreground mb-1 block">{isTable ? "Number of tables" : "Quantity"}</label>
          <input
            type="number"
            value={draft.total_qty}
            onChange={(e) => setDraft((d) => ({ ...d, total_qty: Number(e.target.value) }))}
            className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
            min={tier.sold_qty}
            max="20000"
          />
        </div>
      </div>

      {isTable && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-3">
          <div>
            <label className="text-xs font-bold text-muted-foreground mb-1 block">People per table</label>
            <input
              type="number"
              value={draft.capacity_per_unit}
              onChange={(e) => setDraft((d) => ({ ...d, capacity_per_unit: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
              min="2"
              max="30"
            />
          </div>
          <div className="md:col-span-3">
            <label className="text-xs font-bold text-muted-foreground mb-1 block">What's included (shown to buyers)</label>
            <input
              value={draft.description}
              onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
              placeholder="e.g. 1 bottle of vodka + mixers, held until 01:00"
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
              maxLength={160}
            />
          </div>
          <p className="md:col-span-4 text-xs text-muted-foreground -mt-1">
            {tableSummary(draft.price_cents, draft.total_qty, Number(draft.capacity_per_unit), currencySymbol(tier.currency))}
          </p>
        </div>
      )}

      {/* Opening: a drop can open by itself when another tier sells out, at a date, or right away. */}
      <div className="pt-3 border-t border-border">
        <span className="text-xs font-bold text-muted-foreground mb-1.5 block">Opening</span>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="When this ticket goes on sale">
          {releaseChoices.map((c) => (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={draft.release === c.id}
              onClick={() =>
                setDraft((d) => ({
                  ...d,
                  release: c.id,
                  opens_after_tier_id:
                    c.id === "after" && !d.opens_after_tier_id ? (parentOptions[parentOptions.length - 1]?.id ?? "") : d.opens_after_tier_id,
                }))
              }
              className={`px-3 min-h-[36px] rounded-full text-sm font-semibold border transition-colors ${
                draft.release === c.id
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-background text-foreground border-border hover:border-primary/50"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
        {draft.release === "after" && (
          <div className="mt-3 max-w-sm">
            <label className="text-xs font-bold text-muted-foreground mb-1 block">Opens when this ticket sells out</label>
            {parentOptions.length === 0 ? (
              <p className="text-xs text-muted-foreground">Add another tier first (for example "Drop 1").</p>
            ) : (
              <select
                value={draft.opens_after_tier_id}
                onChange={(e) => setDraft((d) => ({ ...d, opens_after_tier_id: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
              >
                <option value="" disabled>Choose a ticket…</option>
                {parentOptions.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            )}
            <p className="text-[10px] text-muted-foreground mt-1">
              {chosenParent
                ? `Buyers see "${draft.name || "this ticket"}" as "Opens when ${chosenParent.name} sells out", then it goes on sale by itself the moment ${chosenParent.name} is sold out.`
                : "It goes on sale by itself the moment that ticket is sold out."}
            </p>
          </div>
        )}
        {draft.release === "date" && (
          <div className="mt-3 max-w-xs">
            <label className="text-xs font-bold text-muted-foreground mb-1 block">Sales open at</label>
            <input
              type="datetime-local"
              value={draft.sales_start_at}
              onChange={(e) => setDraft((d) => ({ ...d, sales_start_at: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
            />
            <p className="text-[10px] text-muted-foreground mt-1">Shown as "Opens …" until then, and on sale from this moment.</p>
          </div>
        )}
      </div>

      {/* Advanced — sales end, entry time & per-order cap.
          Hidden in a disclosure so the basic editor stays uncluttered. */}
      <details className="mt-3 pt-3 border-t border-border group">
        <summary className="cursor-pointer list-none inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors select-none">
          <span className="inline-block transition-transform group-open:rotate-90">›</span>
          Advanced — sales end, entry time & per-order cap
        </summary>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3">
          <div>
            <label className="text-xs font-bold text-muted-foreground mb-1 block">Sales end (optional)</label>
            <input
              type="datetime-local"
              value={draft.sales_end_at}
              onChange={(e) => setDraft((d) => ({ ...d, sales_end_at: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
            />
            <p className="text-[10px] text-muted-foreground mt-1">No purchases after this date.</p>
          </div>
          <div>
            <label className="text-xs font-bold text-muted-foreground mb-1 block">Max per order</label>
            <input
              type="number"
              value={draft.max_per_order}
              onChange={(e) => setDraft((d) => ({ ...d, max_per_order: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
              placeholder="No limit"
              min="1"
              max="50"
            />
            <p className="text-[10px] text-muted-foreground mt-1">e.g. "2" for VIP, leave blank otherwise.</p>
          </div>
        </div>

        <div className="mt-3 max-w-xs">
          <label className="text-xs font-bold text-muted-foreground mb-1 block">Entry before (optional)</label>
          <input
            type="datetime-local"
            value={draft.entry_until}
            onChange={(e) => setDraft((d) => ({ ...d, entry_until: e.target.value }))}
            className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
          />
          <p className="text-[10px] text-muted-foreground mt-1">For early-entry tickets. Printed on the ticket: "Entry before 00:30".</p>
        </div>

      </details>

      <div className="flex items-center justify-between gap-3 mt-3">
        <label className="flex items-center gap-2 text-sm text-foreground cursor-pointer">
          <input
            type="checkbox"
            checked={draft.is_active}
            onChange={(e) => setDraft((d) => ({ ...d, is_active: e.target.checked }))}
          />
          Active (visible & buyable)
        </label>
        {dirty && (
          <button
            onClick={save}
            className="inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-lg text-sm font-bold bg-primary text-primary-foreground"
          >
            <Save className="w-3.5 h-3.5" />
            Save
          </button>
        )}
      </div>
    </div>
  );
};

export default StudioEventEdit;

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Armchair, Banknote, CalendarDays, FileText, Landmark, LayoutDashboard, LifeBuoy, LineChart, Plus, QrCode, Repeat2, Search, Settings, Tag, UserPlus, Users,
  type LucideIcon,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";

interface PaletteEvent {
  id: string;
  title: string;
  date: string;
  status: string;
}

interface Place {
  label: string;
  /** What it is for, shown beside the name. */
  hint: string;
  to: string;
  icon: LucideIcon;
  /** The words an organizer might type when looking for this, beyond its name. */
  words: string;
}

// Where things are, findable by what people call them ("refund", "bank", "invoice", "QR").
const PLACES: Place[] = [
  { label: "Home", hint: "How your next event is selling", to: "/studio", icon: LayoutDashboard, words: "dashboard overview stats numbers" },
  { label: "Events", hint: "On sale and drafts", to: "/studio/events", icon: CalendarDays, words: "edit publish draft duplicate my events list" },
  { label: "Past events", hint: "Results, buyers, statements", to: "/studio/sales", icon: LineChart, words: "sales archive finished ended results history export csv" },
  { label: "Statements and invoices", hint: "PDF per finished event", to: "/studio/sales", icon: FileText, words: "invoice receipt statement accounting pdf download tax facture" },
  { label: "Scan tickets", hint: "Check guests in at the door", to: "/organizer/scan", icon: QrCode, words: "qr check-in checkin door entry scanner camera" },
  { label: "Door staff", hint: "Scan links for your team", to: "/studio/team", icon: UserPlus, words: "team staff volunteers bouncer scan link access" },
  { label: "Money: card payments", hint: "Balance and Stripe payouts", to: "/studio/payments", icon: Banknote, words: "stripe payout paid balance earnings revenue cash out when do i get paid" },
  { label: "Money: bank withdrawals", hint: "Balances from earlier events", to: "/studio/payouts", icon: Landmark, words: "bank iban withdraw transfer payout account holder" },
  { label: "Settings", hint: "Name, logo, contact, legal details", to: "/studio/profile", icon: Settings, words: "profile logo colour color contact email address siren association legal organisation organization" },
  { label: "Resale marketplace", hint: "Where buyers resell tickets", to: "/resale", icon: Repeat2, words: "resell second hand transfer" },
  { label: "Help and contact", hint: "Write to Ticket Safe", to: "/contact", icon: LifeBuoy, words: "support problem question bug refund help" },
];

// What an organizer goes to inside one event, and the tab it lives in.
const EVENT_PLACES: { label: string; path: string; icon: LucideIcon; words: string }[] = [
  { label: "guest list", path: "/attendees", icon: Users, words: "attendees buyers who is coming names emails export csv door list" },
  { label: "tickets and tables", path: "#tickets", icon: Armchair, words: "ticket types tiers prices stock quantity table vip drop early bird" },
  { label: "promo codes", path: "#sales", icon: Tag, words: "discount code coupon promotion sales buyers payments" },
  { label: "door staff", path: "#door-access", icon: UserPlus, words: "scan link team staff access" },
];

/** An item matches when every word typed starts a word of it ("ban" finds "bank"), accents aside. Nothing looser. */
const plain = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
function matchWords(value: string, search: string): number {
  const words = plain(value).split(/[^a-z0-9]+/);
  return plain(search).split(/[^a-z0-9]+/).filter(Boolean).every((q) => words.some((w) => w.startsWith(q))) ? 1 : 0;
}

/**
 * "Search or jump to": every place in the Studio, and each of the organizer's events with what is
 * inside it, one keystroke away (⌘K or Ctrl+K). It only moves around the Studio; it changes
 * nothing. The events are read the first time it opens.
 */
export function StudioCommandPalette() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [events, setEvents] = useState<PaletteEvent[] | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!open || events) return;
    let cancelled = false;
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) return;
      const { data: org } = await supabase.from("organizer_profiles").select("id").eq("user_id", session.user.id).maybeSingle();
      if (!org) return;
      const { data } = await supabase
        .from("events")
        .select("id, title, date, status")
        .eq("organizer_id", org.id)
        .neq("status", "cancelled")
        .order("date", { ascending: false })
        .limit(30);
      if (!cancelled) setEvents((data as PaletteEvent[] | null) ?? []);
    })();
    return () => { cancelled = true; };
  }, [open, events]);

  const go = (to: string) => {
    setOpen(false);
    navigate(to);
  };
  const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="hidden md:flex items-center gap-2 h-9 w-64 lg:w-80 px-3 rounded-md border border-border bg-card/60 text-sm text-muted-foreground hover:border-[hsl(222_100%_72%/0.5)] hover:text-foreground transition-colors"
      >
        <Search className="w-4 h-4 shrink-0" />
        <span className="flex-1 text-left truncate">Find anything: guests, money, promo codes…</span>
        <kbd className="text-[10px] font-semibold tracking-wide border border-border rounded px-1.5 py-0.5">⌘K</kbd>
      </button>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search the Studio"
        className="md:hidden w-9 h-9 rounded-md flex items-center justify-center text-muted-foreground hover:bg-accent hover:text-foreground"
      >
        <Search className="w-5 h-5" />
      </button>

      <CommandDialog open={open} onOpenChange={setOpen} filter={matchWords}>
        <CommandInput placeholder="What are you looking for? Try “guests”, “bank” or “invoice”" />
        <CommandList>
          <CommandEmpty>Nothing by that name. Try another word, or write to us from Help and contact.</CommandEmpty>
          <CommandGroup heading="Do">
            <CommandItem value="new event create add party" onSelect={() => go("/studio/events/new")}>
              <Plus className="mr-2" /> New event
            </CommandItem>
          </CommandGroup>
          <CommandGroup heading="Go to">
            {PLACES.map((p) => {
              const Icon = p.icon;
              return (
                <CommandItem key={p.label} value={`${p.label} ${p.hint} ${p.words}`} onSelect={() => go(p.to)}>
                  <Icon className="mr-2" />
                  <span className="flex-1 truncate">{p.label}</span>
                  <span className="ml-3 text-xs text-muted-foreground shrink-0 hidden sm:inline">{p.hint}</span>
                </CommandItem>
              );
            })}
          </CommandGroup>
          {events && events.length > 0 && (
            <CommandGroup heading="Your events">
              {events.flatMap((e) => [
                <CommandItem key={e.id} value={`${e.title} ${e.id} event open edit performance`} onSelect={() => go(`/studio/events/${e.id}`)}>
                  <CalendarDays className="mr-2" />
                  <span className="flex-1 truncate">{e.title}</span>
                  <span className="ml-3 text-xs text-muted-foreground shrink-0">{e.status === "draft" ? "Draft · " : ""}{day(e.date)}</span>
                </CommandItem>,
                ...EVENT_PLACES.map((x) => {
                  const Icon = x.icon;
                  return (
                    <CommandItem key={`${e.id}${x.path}`} value={`${e.title} ${x.label} ${x.words} ${e.id}`} onSelect={() => go(`/studio/events/${e.id}${x.path}`)}>
                      <Icon className="mr-2 opacity-70" />
                      <span className="flex-1 truncate text-muted-foreground">{e.title} · <span className="text-foreground">{x.label}</span></span>
                    </CommandItem>
                  );
                }),
              ])}
            </CommandGroup>
          )}
        </CommandList>
      </CommandDialog>
    </>
  );
}

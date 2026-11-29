import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarDays, Plus, Search, Users, type LucideIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";

interface PaletteEvent {
  id: string;
  title: string;
  date: string;
  status: string;
}

/**
 * "Search or jump to": every Studio page and each of the organizer's events, one keystroke away
 * (⌘K or Ctrl+K). It only moves around the Studio; it changes nothing. The events are read the
 * first time it opens.
 */
export function StudioCommandPalette({ pages }: { pages: { key: string; label: string; to: string; icon: LucideIcon }[] }) {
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
        .limit(50);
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
        <span className="flex-1 text-left truncate">Search or jump to…</span>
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

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder="A page or an event…" />
        <CommandList>
          <CommandEmpty>Nothing by that name.</CommandEmpty>
          <CommandGroup heading="Do">
            <CommandItem value="new event create" onSelect={() => go("/studio/events/new")}>
              <Plus className="mr-2" /> New event
            </CommandItem>
          </CommandGroup>
          {events && events.length > 0 && (
            <CommandGroup heading="Your events">
              {events.flatMap((e) => [
                <CommandItem key={e.id} value={`${e.title} ${e.id}`} onSelect={() => go(`/studio/events/${e.id}`)}>
                  <CalendarDays className="mr-2" />
                  <span className="flex-1 truncate">{e.title}</span>
                  <span className="ml-3 text-xs text-muted-foreground shrink-0">{e.status === "draft" ? "Draft · " : ""}{day(e.date)}</span>
                </CommandItem>,
                <CommandItem key={`${e.id}-guests`} value={`${e.title} guests attendees ${e.id}`} onSelect={() => go(`/studio/events/${e.id}/attendees`)}>
                  <Users className="mr-2" />
                  <span className="flex-1 truncate">{e.title} · guests</span>
                </CommandItem>,
              ])}
            </CommandGroup>
          )}
          <CommandGroup heading="Go to">
            {pages.map((p) => {
              const Icon = p.icon;
              return (
                <CommandItem key={p.key} value={p.label} onSelect={() => go(p.to)}>
                  <Icon className="mr-2" /> {p.label}
                </CommandItem>
              );
            })}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}

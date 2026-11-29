import { useEffect, useState } from "react";

/**
 * A sticky row of links to a long page's sections, with the one on screen lit. It reads the page
 * for elements carrying `data-studio-section` (their `id` and that label), so the page only marks
 * its sections; nothing here knows what they contain.
 */
export function SectionJumpNav({ watch }: { watch?: unknown }) {
  const [sections, setSections] = useState<{ id: string; label: string }[]>([]);
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    const els = [...document.querySelectorAll<HTMLElement>("[data-studio-section]")].filter((el) => el.id);
    setSections(els.map((el) => ({ id: el.id, label: el.dataset.studioSection ?? el.id })));
    if (els.length === 0) return;

    // The section on screen is the last one whose top has passed under the two sticky bars.
    const onScroll = () => {
      let on = els[0].id;
      for (const el of els) if (el.getBoundingClientRect().top <= 150) on = el.id;
      // At the very bottom the last section can't reach the top: it is still the one being read.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) on = els[els.length - 1].id;
      setCurrent(on);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [watch]);

  if (sections.length < 2) return null;

  const go = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 130, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <nav
      aria-label="Sections of this page"
      className="sticky top-16 z-10 -mx-4 md:-mx-6 px-4 md:px-6 py-2 mt-6 border-y border-border bg-background/85 backdrop-blur-md"
    >
      <ul className="studio-jump flex gap-1 overflow-x-auto">
        {sections.map((s) => {
          const on = s.id === current;
          return (
            <li key={s.id} className="shrink-0">
              <button
                type="button"
                onClick={() => go(s.id)}
                aria-current={on ? "true" : undefined}
                className={`h-9 px-3.5 rounded-full text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  on ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground"
                }`}
              >
                {s.label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

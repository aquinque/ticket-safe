import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";

/**
 * Tabs for a long Studio page: each part gets its own screen. The parts stay mounted (the page hides
 * the ones not shown), so a form half filled in one tab is still there after a look at another.
 * The tab is kept in the address (#sales), so a link can open the page on the right one.
 */

/** The current tab, read from and written to the address's #hash. The first id is the default. */
export function useSectionTab<T extends string>(ids: readonly T[]): [T, (id: T) => void] {
  const { hash } = useLocation();
  const fromHash = useCallback((h: string): T => {
    const id = h.replace(/^#/, "") as T;
    return ids.includes(id) ? id : ids[0];
    // ids is a literal list at every call site
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [tab, setTabState] = useState<T>(() => fromHash(window.location.hash));

  // A link to the same page with another #hash (a shortcut, the quick search) switches tab.
  useEffect(() => {
    if (hash) setTabState(fromHash(hash));
  }, [hash, fromHash]);

  const setTab = useCallback((id: T) => {
    setTabState(id);
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${window.location.search}#${id}`);
  }, []);
  return [tab, setTab];
}

export function SectionTabs<T extends string>({
  tabs, current, onChange,
}: {
  tabs: { id: T; label: string; count?: number }[];
  current: T;
  onChange: (id: T) => void;
}) {
  const bar = useRef<HTMLElement>(null);
  // A tab that isn't offered (a past event has no "Door" tab) falls back to the first.
  const shown = tabs.some((t) => t.id === current) ? current : tabs[0].id;
  useEffect(() => {
    if (shown !== current) onChange(shown);
  }, [shown, current, onChange]);

  const pick = (id: T) => {
    onChange(id);
    // Further down the page than the bar: bring the new tab's top into view.
    const top = bar.current?.getBoundingClientRect().top ?? 0;
    if (top <= 65) {
      const y = (bar.current?.offsetTop ?? 0) - 64;
      window.scrollTo({ top: Math.max(0, y) });
    }
  };

  return (
    <nav
      ref={bar}
      aria-label="Parts of this page"
      className="sticky top-16 z-10 -mx-4 md:-mx-6 px-4 md:px-6 mt-6 border-b border-border bg-background/85 backdrop-blur-md"
    >
      <div role="tablist" className="studio-jump flex gap-1 overflow-x-auto">
        {tabs.map((t) => {
          const on = t.id === shown;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => pick(t.id)}
              className={`relative shrink-0 h-12 px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
                on ? "text-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.label}
              {t.count != null && t.count > 0 && (
                <span className={`ml-2 text-[11px] tabular-nums px-1.5 py-0.5 rounded-full ${on ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{t.count}</span>
              )}
              {on && <span className="absolute inset-x-3 bottom-0 h-[3px] rounded-t bg-[hsl(222_100%_72%)]" aria-hidden />}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

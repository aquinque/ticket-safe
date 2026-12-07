import { Link } from "react-router-dom";

/**
 * The two pages behind "Money" in the menu, side by side so neither is hidden: card sales paid out
 * through Stripe, and the bank withdrawals of balances from earlier events.
 */
export function MoneyTabs({ current }: { current: "payments" | "payouts" }) {
  const tabs = [
    { id: "payments", label: "Card payments", sub: "Sales paid out by Stripe", to: "/studio/payments" },
    { id: "payouts", label: "Bank withdrawals", sub: "Balances from earlier events", to: "/studio/payouts" },
  ] as const;
  return (
    <nav aria-label="Money" className="mb-5 border-b border-border">
      <ul className="flex gap-1 overflow-x-auto studio-jump">
        {tabs.map((t) => {
          const on = t.id === current;
          return (
            <li key={t.id} className="shrink-0">
              <Link
                to={t.to}
                aria-current={on ? "page" : undefined}
                className={`relative block px-4 pt-2 pb-3 transition-colors ${on ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                <span className="block text-sm font-semibold">{t.label}</span>
                <span className="block text-[11px] text-muted-foreground">{t.sub}</span>
                {on && <span className="absolute inset-x-3 bottom-0 h-[3px] rounded-t bg-[hsl(222_100%_72%)]" aria-hidden />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

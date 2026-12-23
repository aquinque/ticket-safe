import { useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { SEOHead } from "@/components/SEOHead";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ArrowRight, Check, Copy, Instagram } from "lucide-react";

const INSTAGRAM_URL = "https://www.instagram.com/ticketsafe.eu/";

const audiences = [
  { title: "Student associations", body: "Student unions, sports societies, galas" },
  { title: "Party collectives", body: "Promoters, club nights, DJ events" },
  { title: "Bars, clubs and venues", body: "Weekly events, live music" },
  { title: "Sports clubs", body: "Tournaments, matches, races" },
  { title: "Festivals and concerts", body: "Music, culture, local festivals" },
  { title: "Corporate events", body: "Afterworks, galas, networking" },
  { title: "Culture", body: "Theatre, comedy, exhibitions" },
  { title: "And more", body: "Workshops, dinners, conferences" },
];

const steps = [
  { title: "Tell us who", body: "DM us “REFER” on Instagram with the organizer's name and how to reach them." },
  { title: "We call them", body: "We confirm the referral is yours within 24 hours, then set up a 20-minute call with them. Join if you like." },
  { title: "You get paid", body: "Once they sell tickets, your share lands in your bank account every month." },
];

const tiers = [
  { who: "1 or 2", pct: "10%", width: "max-w-[34rem]" },
  { who: "3 or 4", pct: "15%", width: "max-w-[40rem]" },
  { who: "5 and more", pct: "20%", width: "max-w-[46rem]", hot: true },
];

const examples = [
  { what: "1 organizer, 2 events", rate: "10%", earn: "≈ €44" },
  { what: "2 organizers, 6 events", rate: "10%", earn: "≈ €130" },
  { what: "3 organizers, 12 events", rate: "15%", earn: "≈ €400" },
  { what: "5 organizers, 20 events", rate: "20%", earn: "≈ €880" },
];

const faq = [
  { q: "Who counts as a new organizer?", a: "Anyone who doesn't have a TicketSafe account yet and hasn't been in touch with us in the last 90 days." },
  { q: "What if someone else refers the same organizer?", a: "The first message wins. The referral then stays yours for 60 days; if no event is created by then, it's released." },
  { q: "Which events count?", a: "Events that sell at least 50 paid tickets. Free events don't count." },
  { q: "How long do I earn for?", a: "12 months for each organizer, starting from their first event on TicketSafe. Your rate applies to the tickets of all your organizers." },
  { q: "When and how am I paid?", a: "By bank transfer in the first week of each month, once you've earned at least €20. Below that, the amount rolls over. Refunded tickets are taken off." },
  { q: "Do I have to join the call?", a: "No. Join if it helps the organizer trust us, otherwise we take it from there." },
  { q: "Can I refer my own events?", a: "No. You can't refer your own events or an organization that pays you. You are responsible for declaring what you earn." },
];

const ORGANIZER_MESSAGE =
  "Hey! You should check out TicketSafe for your next events. Organizers pay 0% commission, you get paid through Stripe, and you have live stats, QR check-in and ticket resale built in. Can I give the team your contact so they call you for 20 minutes?";

/** You in the middle, your contacts around you, one of them throws events and the money comes back to you. */
const NetworkArt = () => {
  const c = { x: 260, y: 250 };
  const friends = [
    { l: "L", x: 95, y: 110, fill: "#E8590C" },
    { l: "H", x: 255, y: 60, fill: "#2F9E44" },
    { l: "K", x: 450, y: 330, fill: "#AE3EC9" },
    { l: "J", x: 330, y: 445, fill: "#F08C00" },
    { l: "M", x: 120, y: 415, fill: "#1098AD" },
    { l: "S", x: 50, y: 270, fill: "#C2255C" },
  ];
  const hot = { x: 440, y: 130 };
  return (
    <svg viewBox="0 0 520 500" className="w-full h-auto" role="img" aria-label="You in the middle of your contacts; one of them organizes events and pays you back">
      {friends.map((f) => (
        <line key={f.l} x1={c.x} y1={c.y} x2={f.x} y2={f.y} stroke="rgba(255,255,255,0.4)" strokeWidth="3" />
      ))}
      <line x1={c.x} y1={c.y} x2={hot.x} y2={hot.y} stroke="#FFD43B" strokeWidth="6" />
      {friends.map((f) => (
        <g key={f.l}>
          <circle cx={f.x} cy={f.y} r="34" fill={f.fill} stroke="#fff" strokeWidth="4" />
          <text x={f.x} y={f.y + 9} textAnchor="middle" fontSize="26" fontWeight="900" fill="#fff">{f.l}</text>
        </g>
      ))}
      <circle cx={hot.x} cy={hot.y} r="64" fill="none" stroke="#FFD43B" strokeWidth="5" />
      <circle cx={hot.x} cy={hot.y} r="46" fill="#0F1533" stroke="#fff" strokeWidth="4" />
      <text x={hot.x} y={hot.y + 11} textAnchor="middle" fontSize="32" fontWeight="900" fill="#fff">T</text>
      <rect x={hot.x - 92} y={hot.y - 122} width="184" height="40" fill="#FFD43B" />
      <text x={hot.x} y={hot.y - 95} textAnchor="middle" fontSize="19" fontWeight="900" fill="#0F1533">Throws events</text>
      <circle cx="355" cy="185" r="26" fill="#FFD43B" />
      <text x="355" y="194" textAnchor="middle" fontSize="26" fontWeight="900" fill="#0F1533">€</text>
      <circle cx={c.x} cy={c.y} r="62" fill="#fff" />
      <text x={c.x} y={c.y + 10} textAnchor="middle" fontSize="28" fontWeight="900" fill="#0F1533">YOU</text>
    </svg>
  );
};

const Referral = () => {
  const [copied, setCopied] = useState(false);
  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(ORGANIZER_MESSAGE);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead
        title="Referral program — Ticket Safe"
        description="Know an event organizer? Introduce them to TicketSafe and earn 10% to 20% of what we earn on every ticket they sell, for 12 months. It costs them nothing."
      />
      <Header />

      <main className="flex-1 pb-20 md:pb-0">
        {/* Hero */}
        <section className="text-white" style={{ background: "var(--gradient-hero)" }}>
          <div className="container mx-auto px-4 pt-10 pb-14 md:pt-16 md:pb-20 max-w-6xl">
            <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-10 lg:gap-14 items-center">
              <div>
                <p className="text-sm md:text-base font-semibold text-white/80 mb-4">TicketSafe referral program</p>
                <h1 className="text-5xl md:text-7xl font-black tracking-tight leading-[0.95] mb-5">
                  Get paid for knowing people.
                </h1>
                <p className="text-base md:text-xl text-white/90 max-w-xl leading-relaxed mb-8">
                  Know an event organizer or a venue that isn't on TicketSafe yet? Introduce them. We handle the call and
                  the setup, and you earn on every ticket they sell.
                </p>
                <div className="flex flex-col sm:flex-row gap-3 mb-10">
                  <a
                    href={INSTAGRAM_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-7 min-h-[52px] rounded-md font-bold bg-white text-primary hover:bg-white/90 transition-colors"
                  >
                    <Instagram className="w-5 h-5" />
                    DM us “REFER”
                  </a>
                  <a
                    href="#how"
                    className="inline-flex items-center justify-center gap-2 px-7 min-h-[52px] rounded-md font-bold border border-white/40 text-white hover:bg-white/10 transition-colors"
                  >
                    How it works
                  </a>
                </div>
                <dl className="grid grid-cols-3 max-w-lg border-t border-white/25">
                  {[
                    ["Up to 20%", "of what we earn"],
                    ["12 months", "per organizer"],
                    ["€0", "for them"],
                  ].map(([big, small]) => (
                    <div key={big} className="pt-4 pr-3">
                      <dt className="text-xl md:text-3xl font-black tracking-tight whitespace-nowrap">{big}</dt>
                      <dd className="text-xs md:text-sm text-white/75 mt-1">{small}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div className="max-w-md mx-auto w-full lg:max-w-none">
                <NetworkArt />
              </div>
            </div>
          </div>
        </section>

        {/* Who */}
        <section className="py-14 md:py-24">
          <div className="container mx-auto px-4 max-w-6xl grid grid-cols-1 lg:grid-cols-[1fr_1.6fr] gap-8 lg:gap-14">
            <div>
              <h2 className="text-3xl md:text-5xl font-black tracking-tight leading-[1.02] mb-4">Who we're looking for</h2>
              <p className="text-base md:text-lg text-muted-foreground leading-relaxed">
                Anyone who sells tickets to their events and isn't on TicketSafe yet. Think of your friends, your club, the
                bar you go to every week.
              </p>
              <p className="text-sm text-muted-foreground mt-5">
                <span className="font-semibold text-foreground">Doesn't count:</span> organizers already on TicketSafe, free
                events, your own events.
              </p>
            </div>
            <ul className="grid grid-cols-1 sm:grid-cols-2 border-t border-border">
              {audiences.map(({ title, body }) => (
                <li key={title} className="flex gap-3 py-4 sm:pr-6 border-b border-border">
                  <Check className="w-5 h-5 text-primary shrink-0 mt-1" />
                  <div>
                    <p className="font-bold text-base md:text-lg text-foreground leading-tight">{title}</p>
                    <p className="text-sm text-muted-foreground mt-1">{body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* How */}
        <section id="how" className="py-14 md:py-24 bg-muted/40 border-y border-border scroll-mt-20">
          <div className="container mx-auto px-4 max-w-6xl grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-start">
            <div>
              <h2 className="text-3xl md:text-5xl font-black tracking-tight leading-[1.02] mb-8">Three steps. We do the selling.</h2>
              <ol className="space-y-7">
                {steps.map(({ title, body }, i) => (
                  <li key={title} className="grid grid-cols-[3.5rem_1fr] gap-4">
                    <span className="text-4xl font-black text-primary leading-none">{i + 1}</span>
                    <div>
                      <h3 className="text-xl md:text-2xl font-black text-foreground mb-1.5">{title}</h3>
                      <p className="text-sm md:text-base text-muted-foreground leading-relaxed">{body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="space-y-5">
              <div className="rounded-md bg-card border border-border shadow-sm overflow-hidden" aria-label="Example of a referral message on Instagram">
                <div className="flex items-center gap-3 px-5 py-4 border-b border-border">
                  <img src="/favicon.svg" alt="" className="w-9 h-9 rounded-full" />
                  <span className="font-bold text-sm">ticketsafe.eu</span>
                  <span className="ml-auto text-xs text-muted-foreground">Instagram DM</span>
                </div>
                <div className="p-5 flex flex-col gap-3">
                  <div className="self-end max-w-[85%] bg-primary text-primary-foreground px-4 py-3 rounded-2xl rounded-br-sm">
                    <p className="font-black">REFER</p>
                    <p className="text-sm opacity-90">Tom, runs a party collective in Paris. His IG: @tom.nights</p>
                  </div>
                  <div className="self-start max-w-[85%] bg-muted px-4 py-3 rounded-2xl rounded-bl-sm text-sm">
                    Thanks! Tom is new to TicketSafe, so the referral is yours. We'll call him this week.
                  </div>
                </div>
              </div>

              <div className="rounded-md bg-card border border-border p-5">
                <p className="font-bold text-sm mb-2">Need words for the organizer? Send them this:</p>
                <p className="text-sm text-muted-foreground leading-relaxed mb-4">{ORGANIZER_MESSAGE}</p>
                <button
                  type="button"
                  onClick={copyMessage}
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-md bg-primary text-primary-foreground text-sm font-bold hover:opacity-90 transition-opacity"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? "Copied" : "Copy message"}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Share */}
        <section className="py-14 md:py-24">
          <div className="container mx-auto px-4 max-w-6xl">
            <h2 className="text-3xl md:text-5xl font-black tracking-tight leading-[1.02] mb-4 max-w-3xl">
              The more organizers you bring, the bigger your share.
            </h2>
            <p className="text-base md:text-lg text-muted-foreground max-w-2xl mb-10">
              Your share of what we earn on every ticket they sell. Reach a new level and it applies to all your organizers.
            </p>

            <div className="space-y-4 mb-14">
              {tiers.map(({ who, pct, width, hot }) => (
                <div
                  key={who}
                  className={`relative flex items-stretch ${width} rounded-md ${hot ? "bg-primary text-primary-foreground" : "bg-card border border-border"}`}
                >
                  <div className="flex-1 px-6 py-5 md:px-8 md:py-6">
                    <p className={`text-xs font-bold mb-1 ${hot ? "text-white/75" : "text-muted-foreground"}`}>Organizers you bring</p>
                    <p className="text-2xl md:text-3xl font-black">{who}</p>
                  </div>
                  <div className={`flex items-center px-6 md:px-10 border-l-2 border-dashed ${hot ? "border-white/40" : "border-border"}`}>
                    <span className={`text-5xl md:text-6xl font-black tracking-tight ${hot ? "" : "text-primary"}`}>{pct}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.3fr] gap-8 items-start">
              <div>
                <h3 className="text-2xl md:text-3xl font-black mb-3">What it can look like</h3>
                <p className="text-sm md:text-base text-muted-foreground leading-relaxed">
                  Over 12 months, with 250 tickets per event at €14. Every month you get a short statement with what you
                  earned on each event.
                </p>
              </div>
              <div className="rounded-md bg-card border border-border">
                {examples.map(({ what, rate, earn }, i) => (
                  <div key={what} className={`flex items-center gap-4 px-5 py-4 md:px-6 ${i ? "border-t border-dashed border-border" : ""}`}>
                    <span className="flex-1 text-sm md:text-base text-foreground">{what}</span>
                    <span className="text-sm text-muted-foreground w-12 text-right">{rate}</span>
                    <span className="text-xl md:text-2xl font-black text-primary w-24 text-right whitespace-nowrap">{earn}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-14 md:py-24 bg-muted/40 border-y border-border">
          <div className="container mx-auto px-4 max-w-3xl">
            <h2 className="text-3xl md:text-5xl font-black tracking-tight leading-[1.02] mb-8">The rules, in plain words</h2>
            <Accordion type="single" collapsible className="w-full">
              {faq.map(({ q, a }) => (
                <AccordionItem key={q} value={q}>
                  <AccordionTrigger className="text-left text-base md:text-lg font-bold">{q}</AccordionTrigger>
                  <AccordionContent className="text-sm md:text-base text-muted-foreground leading-relaxed">{a}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
            <p className="text-xs text-muted-foreground mt-6">TicketSafe may update these terms. Changes never affect money you have already earned.</p>
          </div>
        </section>

        {/* CTA */}
        <section className="py-14 md:py-24">
          <div className="container mx-auto px-4 max-w-6xl">
            <div className="rounded-md p-8 md:p-14 text-white grid grid-cols-1 md:grid-cols-[1.4fr_1fr] gap-6 items-center" style={{ background: "var(--gradient-hero)" }}>
              <div>
                <h3 className="text-3xl md:text-5xl font-black tracking-tight leading-[1.02] mb-3">Someone just came to mind?</h3>
                <p className="text-white/85 text-base md:text-lg leading-relaxed">Send us their name. We take it from there.</p>
              </div>
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="justify-self-start md:justify-self-end inline-flex items-center justify-center gap-2 px-7 min-h-[52px] rounded-md font-bold bg-white text-primary hover:bg-white/90 transition-colors"
              >
                DM us “REFER”
                <ArrowRight className="w-5 h-5" />
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* Sticky call to action on phones */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 p-3 bg-background/95 backdrop-blur border-t border-border">
        <a
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 min-h-[48px] rounded-md font-bold bg-primary text-primary-foreground"
        >
          <Instagram className="w-5 h-5" />
          DM us “REFER” on Instagram
        </a>
      </div>

      <Footer />
    </div>
  );
};

export default Referral;

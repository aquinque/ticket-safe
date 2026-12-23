import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { BackButton } from "@/components/BackButton";
import { SEOHead } from "@/components/SEOHead";
import { ArrowRight, Check, Instagram } from "lucide-react";

const INSTAGRAM_URL = "https://www.instagram.com/ticketsafe.eu/";

const audiences = [
  { title: "Student associations", body: "Student unions, sports societies, galas, parties" },
  { title: "Party collectives", body: "Promoters, club nights, DJ events" },
  { title: "Bars, clubs and venues", body: "Weekly events, live music, themed nights" },
  { title: "Sports clubs", body: "Tournaments, matches, races" },
  { title: "Festivals and concerts", body: "Music, culture, local festivals" },
  { title: "Corporate events", body: "Afterworks, galas, networking nights" },
  { title: "Culture", body: "Theatre, comedy, exhibitions" },
  { title: "And more", body: "Workshops, dinners, conferences" },
];

const steps = [
  { title: "Tell us who", body: "Send us a DM on Instagram with the word REFER, the organizer's name and a way to reach them." },
  { title: "We call them", body: "We confirm within 24 hours that the referral is yours, then set up a 20-minute call with the organizer." },
  { title: "You get paid", body: "Once they sell tickets, you get your share every month by bank transfer." },
];

const tiers = [
  { label: "1 or 2 organizers", pct: "10%", width: "50%" },
  { label: "3 or 4 organizers", pct: "15%", width: "75%" },
  { label: "5 organizers and more", pct: "20%", width: "100%" },
];

const examples = [
  { what: "1 organizer, 2 events", rate: "10%", earn: "≈ €44" },
  { what: "2 organizers, 6 events", rate: "10%", earn: "≈ €130" },
  { what: "3 organizers, 12 events", rate: "15%", earn: "≈ €400" },
  { what: "5 organizers, 20 events", rate: "20%", earn: "≈ €880" },
];

const rules = [
  "The organizer must be new to TicketSafe.",
  "If two people refer the same organizer, the first message wins. The referral stays yours for 60 days.",
  "An event counts once it has sold at least 50 paid tickets. Free events don't count.",
  "You earn on each organizer's tickets for 12 months from their first event.",
  "Refunded tickets are taken off. Payouts start from €20; below that, the amount rolls over.",
  "You can't refer your own events or an organization that pays you.",
];

const Referral = () => {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead
        title="Referral program — Ticket Safe"
        description="Know an event organizer? Introduce them to TicketSafe and earn 10% to 20% of what we earn on every ticket they sell, for 12 months. It costs them nothing."
      />
      <Header />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden text-white" style={{ background: "var(--gradient-hero)" }}>
          <div className="container mx-auto px-4 py-12 md:py-20 relative max-w-5xl">
            <div className="mb-5">
              <BackButton />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-[1.2fr_1fr] gap-8 md:gap-12 items-center">
              <div>
                <p className="text-sm md:text-base font-semibold text-white/80 mb-3">Referral program</p>
                <h1 className="text-3xl md:text-5xl lg:text-6xl font-black tracking-tight leading-[1.05] mb-4 md:mb-5">
                  Know an organizer? Bring them to TicketSafe and get paid.
                </h1>
                <p className="text-sm md:text-lg text-white/85 max-w-xl leading-relaxed mb-6">
                  Introduce an organizer or a venue that isn't on TicketSafe yet. We handle the call and the setup. You earn a
                  share of what we make on every ticket they sell, for 12 months. It costs them nothing: organizers still pay
                  0% commission.
                </p>
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-6 min-h-[48px] rounded-xl font-bold bg-white text-primary hover:bg-white/95 transition-all"
                >
                  <Instagram className="w-4 h-4" />
                  DM us “REFER” on Instagram
                </a>
              </div>

              <div className="relative rounded-md bg-white text-foreground grid grid-cols-[1.4fr_1fr]">
                <div className="p-6 md:p-7">
                  <p className="text-xs font-bold text-primary mb-3">Referral pass</p>
                  <p className="text-sm font-semibold">Up to</p>
                  <p className="text-6xl md:text-7xl font-black tracking-tight leading-none">20%</p>
                </div>
                <div className="p-6 md:p-7 border-l-2 border-dashed border-border">
                  <p className="text-sm font-bold leading-snug">of what we earn on every ticket they sell</p>
                  <p className="text-xs text-muted-foreground mt-3">For 12 months per organizer</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Who */}
        <section className="py-12 md:py-20">
          <div className="container mx-auto px-4 max-w-5xl">
            <h2 className="text-2xl md:text-4xl font-black mb-2 md:mb-3">Who we're looking for</h2>
            <p className="text-sm md:text-base text-muted-foreground max-w-2xl mb-8">
              Anyone who sells tickets to their events and isn't on TicketSafe yet.
            </p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {audiences.map(({ title, body }) => (
                <li key={title} className="flex gap-3 rounded-md bg-card border border-border p-4">
                  <Check className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-sm md:text-base text-foreground leading-tight">{title}</p>
                    <p className="text-xs md:text-sm text-muted-foreground mt-1">{body}</p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="text-sm text-muted-foreground mt-5">
              <span className="font-semibold text-foreground">Doesn't count:</span> organizers already on TicketSafe, free
              events, your own events.
            </p>
          </div>
        </section>

        {/* How */}
        <section className="py-12 md:py-20 bg-muted/30 border-y border-border">
          <div className="container mx-auto px-4 max-w-5xl">
            <h2 className="text-2xl md:text-4xl font-black mb-8">How it works</h2>
            <ol className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {steps.map(({ title, body }, i) => (
                <li key={title} className="rounded-md bg-card border border-border border-t-4 border-t-primary p-5 md:p-6">
                  <p className="text-xs font-bold text-primary mb-2">Step {i + 1}</p>
                  <h3 className="text-lg md:text-xl font-black text-foreground mb-2">{title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Share */}
        <section className="py-12 md:py-20">
          <div className="container mx-auto px-4 max-w-5xl">
            <h2 className="text-2xl md:text-4xl font-black mb-2 md:mb-3">The more organizers you bring, the bigger your share</h2>
            <p className="text-sm md:text-base text-muted-foreground max-w-2xl mb-8">
              Your share of what we earn on every ticket. Your rate applies to the tickets of all your organizers.
            </p>
            <div className="space-y-3 mb-10">
              {tiers.map(({ label, pct, width }) => (
                <div key={label} className="grid grid-cols-[7rem_1fr_4rem] md:grid-cols-[12rem_1fr_5rem] gap-3 md:gap-5 items-center">
                  <span className="text-sm md:text-base font-bold text-foreground">{label}</span>
                  <div className="h-10 rounded-md bg-muted overflow-hidden">
                    <div className="h-full bg-primary" style={{ width }} />
                  </div>
                  <span className="text-2xl md:text-3xl font-black text-foreground text-right">{pct}</span>
                </div>
              ))}
            </div>

            <div className="rounded-md bg-card border border-border p-5 md:p-6 max-w-2xl">
              <h3 className="font-bold text-base md:text-lg text-foreground mb-3">What it can look like over 12 months</h3>
              <table className="w-full text-sm md:text-base">
                <thead className="sr-only">
                  <tr>
                    <th>Organizers and events</th>
                    <th>Your rate</th>
                    <th>You earn</th>
                  </tr>
                </thead>
                <tbody>
                  {examples.map(({ what, rate, earn }) => (
                    <tr key={what} className="border-t border-dashed border-border">
                      <td className="py-2.5 text-foreground">{what}</td>
                      <td className="py-2.5 text-muted-foreground text-right">{rate}</td>
                      <td className="py-2.5 font-black text-primary text-right whitespace-nowrap">{earn}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="text-xs text-muted-foreground mt-3">Estimates with 250 tickets per event at €14.</p>
            </div>
          </div>
        </section>

        {/* Rules */}
        <section className="py-12 md:py-20 bg-muted/30 border-y border-border">
          <div className="container mx-auto px-4 max-w-5xl">
            <h2 className="text-2xl md:text-4xl font-black mb-6">The rules</h2>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-10">
              {rules.map((rule) => (
                <li key={rule} className="flex gap-3 py-3 border-b border-border text-sm md:text-base text-muted-foreground">
                  <Check className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground mt-5">
              TicketSafe may update these terms. Changes never affect money you have already earned. You are responsible for
              declaring what you earn.
            </p>
          </div>
        </section>

        {/* CTA */}
        <section className="py-12 md:py-20">
          <div className="container mx-auto px-4 max-w-5xl">
            <div className="rounded-2xl md:rounded-3xl p-6 md:p-12 text-white" style={{ background: "var(--gradient-hero)" }}>
              <div className="flex flex-col md:flex-row md:items-center gap-5 md:gap-8">
                <div className="flex-1">
                  <h3 className="text-xl md:text-3xl font-black mb-2 md:mb-3 leading-tight">Know an organizer? Send them our way.</h3>
                  <p className="text-white/85 text-sm md:text-base max-w-lg leading-relaxed">
                    DM us “REFER” with their name and how to reach them. We take it from there.
                  </p>
                </div>
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-6 min-h-[48px] rounded-xl font-bold bg-white text-primary hover:bg-white/95 transition-all"
                >
                  Message us on Instagram
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Referral;

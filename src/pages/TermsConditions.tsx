import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { BackButton } from "@/components/BackButton";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { SEOHead } from "@/components/SEOHead";
import { FileText, Scale, ShieldAlert, CreditCard, UserCheck, AlertTriangle } from "lucide-react";
import { STUDIO_FEE_RULE_LONG } from "@/lib/studioFee";
import { RESALE_BUYER_FEE_COPY } from "@/lib/fees";
import { LEGAL_UPDATED, formatLegalDate } from "@/lib/legalDates";
import { SALES_MANDATE_TERMS_SENTENCE } from "@/lib/salesMandate";

const TermsConditions = () => {
  const location = useLocation();

  useEffect(() => {
    // Handle hash navigation
    if (location.hash) {
      const element = document.querySelector(location.hash);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      window.scrollTo(0, 0);
    }
  }, [location]);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead
        titleKey="Terms & Conditions - TicketSafe"
        descriptionKey="Read TicketSafe's Terms and Conditions. Understand your rights and obligations when buying, selling or reselling event tickets on our platform."
      />
      <Header />

      <main className="flex-1 py-12">
        <div className="container mx-auto px-4 max-w-4xl">
          <BackButton />

          <div className="mt-6 mb-8">
            <div className="flex items-center gap-3 mb-4">
              <Scale className="h-8 w-8 text-primary" />
              <h1 className="text-4xl font-bold">Terms & Conditions</h1>
            </div>
            <p className="text-muted-foreground">
              Last updated: {formatLegalDate(LEGAL_UPDATED.terms)}
            </p>
          </div>

          <Card className="mb-6">
            <CardContent className="pt-6">
              <div className="space-y-8">
                {/* Introduction */}
                <section>
                  <h2 className="text-2xl font-semibold mb-4">1. Introduction & Acceptance</h2>
                  <div className="space-y-3 text-muted-foreground">
                    <p>
                      Welcome to TicketSafe ("we", "our", "us"). These Terms and Conditions ("Terms") govern your access to and use of the TicketSafe platform, website, and services (collectively, the "Service").
                    </p>
                    <p>
                      By accessing or using TicketSafe, you agree to be bound by these Terms. If you do not agree to these Terms, you may not use our Service.
                    </p>
                    <p className="font-medium text-foreground">
                      Ticket Safe is operated by Ticket Safe SAS, a simplified joint-stock company (SAS) registered in France with a share capital of €1 000. Registered office: 2 rue Wilhem, 75016 Paris. RCS Paris 105 533 632. VAT: not applicable, article 293 B of the French General Tax Code (CGI). President and Director of Publication: Adrien Menard. Managing Director: Achille Quinquenel.
                    </p>
                  </div>
                </section>

                <Separator />

                {/* Eligibility */}
                <section id="eligibility">
                  <div className="flex items-start gap-3 mb-4">
                    <UserCheck className="h-6 w-6 text-primary mt-1" />
                    <h2 className="text-2xl font-semibold">2. Eligibility & Account Requirements</h2>
                  </div>
                  <div className="space-y-3 text-muted-foreground">
                    <h3 className="font-semibold text-foreground text-lg">2.1 Who Can Use TicketSafe</h3>
                    <p>
                      TicketSafe is open to everyone, student or not, for all kinds of events. To create an account, you must:
                    </p>
                    <ul className="list-disc pl-6 space-y-2">
                      <li>Be at least 18 years of age</li>
                      <li>Have a valid email address</li>
                      <li>Provide accurate and complete registration information</li>
                      <li>Maintain the confidentiality of your account credentials</li>
                    </ul>
                    <p>
                      You can buy a ticket without creating an account; these Terms apply to that purchase in the same way.
                    </p>

                    <h3 className="font-semibold text-foreground text-lg mt-4">2.2 Account Responsibilities</h3>
                    <p>
                      You are responsible for all activities that occur under your account. You agree to:
                    </p>
                    <ul className="list-disc pl-6 space-y-2">
                      <li>Notify us immediately of any unauthorised use of your account</li>
                      <li>Not share your account credentials with others</li>
                      <li>Not create multiple accounts</li>
                      <li>Keep your contact information current and accurate</li>
                    </ul>
                  </div>
                </section>

                <Separator />

                {/* Platform Usage */}
                <section id="usage">
                  <div className="flex items-start gap-3 mb-4">
                    <FileText className="h-6 w-6 text-primary mt-1" />
                    <h2 className="text-2xl font-semibold">3. Platform Usage Rules</h2>
                  </div>
                  <div className="space-y-3 text-muted-foreground">
                    <h3 className="font-semibold text-foreground text-lg">3.1 Permitted Use</h3>
                    <p>
                      TicketSafe lets event organisers sell tickets to their events, and lets ticket holders resell a ticket they can no longer use. You may use the Service to:
                    </p>
                    <ul className="list-disc pl-6 space-y-2">
                      <li>Buy tickets sold directly by an event organiser</li>
                      <li>List authentic event tickets for resale at fair market prices</li>
                      <li>Buy tickets resold by other users</li>
                      <li>Browse available events and ticket listings</li>
                      <li>Communicate with other users through the platform</li>
                    </ul>
                    <p>
                      <strong className="text-foreground">Resale of tickets for UK events.</strong> When a ticket for an event in the United Kingdom is resold through TicketSafe, the resale is subject to Part 3, Chapter 5 of the Consumer Rights Act 2015 (secondary ticketing). The seller must give the buyer the information the Act requires where it applies (such as the seat or standing area, any restriction on who may use the ticket, and the ticket's face value), and must disclose when they are connected with TicketSafe or with the event organiser.
                    </p>

                    <h3 className="font-semibold text-foreground text-lg mt-4">3.2 Prohibited Activities</h3>
                    <p className="font-medium text-foreground">
                      You agree NOT to:
                    </p>
                    <ul className="list-disc pl-6 space-y-2">
                      <li>List counterfeit, fake, or invalid tickets</li>
                      <li>Use bots, scrapers, or automated tools to access the platform</li>
                      <li>Manipulate prices, ratings, or reviews</li>
                      <li>Harass, abuse, or threaten other users</li>
                      <li>Attempt to bypass security features or verification systems</li>
                      <li>Resell tickets obtained through TicketSafe on other platforms</li>
                      <li>Resell tickets as a trade or business: resale is for individuals reselling their own tickets (organisers sell their events through Studio, see section 5.5)</li>
                      <li>Interfere with the proper functioning of the Service</li>
                      <li>Violate any applicable laws or regulations</li>
                    </ul>
                  </div>
                </section>

                <Separator />

                {/* Buyer Terms */}
                <section id="buyers">
                  <h2 className="text-2xl font-semibold mb-4">4. Terms for Buyers</h2>
                  <div className="space-y-3 text-muted-foreground">
                    <h3 className="font-semibold text-foreground text-lg">4.1 Purchase Process</h3>
                    <p>
                      When you purchase a ticket through TicketSafe:
                    </p>
                    <ul className="list-disc pl-6 space-y-2">
                      <li>You enter into a binding contract with the seller: the organiser for a ticket sold directly by an organiser, the user reselling it for a resold ticket</li>
                      <li>Payment is processed securely through our payment partner (Stripe)</li>
                      <li>For a resold ticket, TicketSafe holds your payment and pays the seller only after the event (see section 6.3)</li>
                      <li>You agree to pay the ticket price plus the platform fee shown before you pay (see section 6.1)</li>
                    </ul>
                    <p className="font-medium text-foreground">
                      {SALES_MANDATE_TERMS_SENTENCE}
                    </p>
                    <p>
                      The service fee shown before you pay is charged by TicketSafe for its own service.
                    </p>

                    <h3 className="font-semibold text-foreground text-lg mt-4">4.2 Ticket Authenticity</h3>
                    <p>
                      While we verify all tickets before listing, you acknowledge that:
                    </p>
                    <ul className="list-disc pl-6 space-y-2">
                      <li>TicketSafe does not guarantee event occurrence or quality</li>
                      <li>You should independently verify ticket details before purchase</li>
                      <li>Event organisers may have their own terms and conditions</li>
                      <li>Some tickets may have transfer restrictions from the original issuer</li>
                    </ul>

                    <h3 className="font-semibold text-foreground text-lg mt-4">4.3 Buyer Protection</h3>
                    <p>
                      Our Buyer Guarantee covers:
                    </p>
                    <ul className="list-disc pl-6 space-y-2">
                      <li>Full refund if tickets are counterfeit or invalid</li>
                      <li>Full refund if event is officially cancelled by organiser</li>
                      <li>Dispute resolution assistance for delivery issues</li>
                    </ul>
                  </div>
                </section>

                <Separator />

                {/* Seller Terms */}
                <section id="sellers">
                  <h2 className="text-2xl font-semibold mb-4">5. Terms for Sellers & Organisers</h2>
                  <div className="space-y-3 text-muted-foreground">
                    <p>
                      Sections 5.1 to 5.4 apply to users who resell a ticket. Section 5.5 applies to organisers who sell tickets to their own events.
                    </p>
                    <h3 className="font-semibold text-foreground text-lg">5.1 Listing Requirements</h3>
                    <p>
                      When listing tickets for sale, you represent and warrant that:
                    </p>
                    <ul className="list-disc pl-6 space-y-2">
                      <li>You legally own the tickets or have authorisation to sell them</li>
                      <li>The tickets are authentic and valid for event entry</li>
                      <li>All ticket information (date, venue, seat details) is accurate</li>
                      <li>Tickets are not stolen, counterfeit, or obtained fraudulently</li>
                      <li>You have the right to transfer the tickets</li>
                    </ul>

                    <h3 className="font-semibold text-foreground text-lg mt-4">5.2 Pricing Guidelines</h3>
                    <ul className="list-disc pl-6 space-y-2">
                      <li>Sellers set their own price</li>
                      <li>Clearly state the original purchase price if available</li>
                      <li>Do not engage in price manipulation or artificial inflation</li>
                      <li>For events in the United Kingdom, include the information required by the Consumer Rights Act 2015, section 90 (see section 3.1)</li>
                    </ul>

                    <h3 className="font-semibold text-foreground text-lg mt-4">5.3 Seller Obligations</h3>
                    <p>
                      As a seller, you agree to:
                    </p>
                    <ul className="list-disc pl-6 space-y-2">
                      <li>Transfer tickets promptly after sale confirmation (within 24 hours)</li>
                      <li>Provide valid QR codes or ticket transfer information</li>
                      <li>Respond to buyer inquiries in a timely manner</li>
                      <li>Cancel listings immediately if tickets are sold elsewhere</li>
                      <li>Cooperate with TicketSafe in case of disputes</li>
                    </ul>

                    <h3 className="font-semibold text-foreground text-lg mt-4">5.4 Payment & Fees</h3>
                    <ul className="list-disc pl-6 space-y-2">
                      <li>Buyers pay a service fee of {RESALE_BUYER_FEE_COPY} on top of your price; a 5% Ticket Safe fee is deducted from your balance when you withdraw</li>
                      <li>TicketSafe holds the buyer's payment and pays your share to your bank account after the event has ended, once you have added your bank details (see section 6.3)</li>
                      <li>You are responsible for any applicable taxes on your sales</li>
                      <li>Chargebacks or fraudulent activity may result in withheld payments</li>
                    </ul>

                    <h3 id="organisers" className="font-semibold text-foreground text-lg mt-4">5.5 Organisers: Sales Mandate</h3>
                    <p>
                      An organiser who sells tickets through TicketSafe is the seller of those tickets and remains solely responsible for the event. The organiser appoints Ticket Safe SAS to sell the tickets and to collect payment from buyers in the organiser's name and on its behalf.
                    </p>
                    <ul className="list-disc pl-6 space-y-2">
                      <li>The ticket price belongs to the organiser. TicketSafe collects it for the organiser and it is paid to the organiser through Stripe (section 6.2)</li>
                      <li>TicketSafe charges buyers its service fee (section 6.1) for its own account; only this fee is TicketSafe's revenue</li>
                      <li>Refunds of the ticket price, including when an event is cancelled, are owed by the organiser and are taken from the organiser's sales</li>
                      <li>Each organiser accepts this mandate in writing in Studio before selling; TicketSafe keeps a dated record of that acceptance</li>
                    </ul>
                  </div>
                </section>

                <Separator />

                {/* Payment Terms */}
                <section id="payments">
                  <div className="flex items-start gap-3 mb-4">
                    <CreditCard className="h-6 w-6 text-primary mt-1" />
                    <h2 className="text-2xl font-semibold">6. Payment Terms</h2>
                  </div>
                  <div className="space-y-3 text-muted-foreground">
                    <h3 className="font-semibold text-foreground text-lg">6.1 Platform Fees</h3>
                    <ul className="list-disc pl-6 space-y-2">
                      <li>Tickets sold directly by an organiser: buyers pay a service fee on top of the ticket price, equal to {STUDIO_FEE_RULE_LONG}; there is no maximum fee; the organiser receives the full ticket price</li>
                      <li>Buyers pay a platform fee of {RESALE_BUYER_FEE_COPY} on top of the ticket price (resale); a 5% fee applies to the seller at withdrawal</li>
                      <li>All fees are clearly displayed before purchase confirmation</li>
                      <li>Currency: events in London are priced in pounds sterling (GBP) and your card is charged in GBP; all other events are priced and charged in euros (EUR). Any conversion into your card's currency is made by your bank or card issuer, which may apply its own exchange rate and fees</li>
                      <li>Service fees are refunded together with the ticket price whenever you are entitled to a full refund, for example when an organiser cancels an event; otherwise they are non-refundable, except in cases of platform error</li>
                    </ul>

                    <h3 className="font-semibold text-foreground text-lg mt-4">6.2 Payment Processing</h3>
                    <p>
                      Payments are processed by Stripe Payments Europe, Ltd. ("Stripe"). By paying on TicketSafe you also accept Stripe's terms of service. Organisers who receive payouts through Stripe accept the Stripe Connected Account Agreement when they set up payments. Orders placed before October 2026 were processed by Revolut Payments UAB.
                    </p>

                    <h3 className="font-semibold text-foreground text-lg mt-4">6.3 When Sellers Are Paid</h3>
                    <p>
                      <strong className="text-foreground">Resold tickets.</strong> For your protection:
                    </p>
                    <ul className="list-disc pl-6 space-y-2">
                      <li>The buyer's payment is received by TicketSafe and the ticket is transferred to the buyer as soon as the payment is confirmed</li>
                      <li>TicketSafe holds the payment and pays the seller only after the event has ended</li>
                      <li>If a payment is disputed, the seller is not paid for that sale until the dispute is resolved</li>
                    </ul>
                    <p>
                      <strong className="text-foreground">Tickets sold directly by an organiser.</strong> The ticket price is collected for the organiser (section 5.5) and credited to the organiser's Stripe account when you pay; it is not held by TicketSafe. Your refund rights are those set out in section 7.
                    </p>
                  </div>
                </section>

                <Separator />

                {/* Refunds & Cancellations */}
                <section id="refunds">
                  <h2 className="text-2xl font-semibold mb-4">7. Refunds & Cancellations</h2>
                  <div className="space-y-3 text-muted-foreground">
                    <p className="font-medium text-foreground">
                      Please see our separate Refund Policy page for detailed information. In summary:
                    </p>
                    <ul className="list-disc pl-6 space-y-2">
                      <li>Full refund if tickets are invalid or counterfeit</li>
                      <li>Full refund if event is officially cancelled</li>
                      <li>Refunds processed within 5-10 business days</li>
                      <li>Change of mind or schedule conflicts do not qualify for refunds</li>
                      <li>Sellers may cancel listings before purchase without penalty</li>
                    </ul>
                    {/* À VALIDER PAR UN JURISTE — draft mention, not yet
                        reviewed by counsel. Flagged separately in the
                        delivery report; do not treat as final legal text. */}
                    <p className="pt-2">
                      <strong className="text-foreground">No right of withdrawal.</strong> Tickets sold on TicketSafe
                      (whether sold directly by an organiser or resold between users) are leisure services supplied on
                      a specific date. In accordance with article L221-28, 12° of the French Consumer Code, the right of withdrawal does not apply to the supply of
                      accommodation, transport, catering, or leisure services which must be provided on a specific
                      date or at a specific frequency. Purchases are therefore final once confirmed, subject only to
                      the refund cases listed above.
                    </p>
                    <p>
                      <strong className="text-foreground">United Kingdom.</strong> For consumers in the UK, the 14-day
                      cancellation period under the Consumer Contracts (Information, Cancellation and Additional Charges)
                      Regulations 2013 does not apply to services related to leisure activities where the contract
                      provides for a specific date or period of performance (regulation 28(1)(b)), which covers tickets
                      for an event on a specific date. This does not affect your other statutory rights under the
                      Consumer Rights Act 2015, including your rights if a service is not provided with reasonable care
                      and skill or as described.
                    </p>
                  </div>
                </section>

                <Separator />

                {/* Intellectual Property */}
                <section id="ip">
                  <h2 className="text-2xl font-semibold mb-4">8. Intellectual Property</h2>
                  <div className="space-y-3 text-muted-foreground">
                    <h3 className="font-semibold text-foreground text-lg">8.1 Platform Content</h3>
                    <p>
                      All content on TicketSafe, including logos, design, text, graphics, and software, is owned by TicketSafe or licensed to us and protected by copyright, trademark, and other intellectual property laws.
                    </p>

                    <h3 className="font-semibold text-foreground text-lg mt-4">8.2 User Content</h3>
                    <p>
                      When you post listings, photos, or other content ("User Content"), you:
                    </p>
                    <ul className="list-disc pl-6 space-y-2">
                      <li>Retain ownership of your User Content</li>
                      <li>Grant TicketSafe a worldwide, non-exclusive licence to use, display, and distribute your content on the platform</li>
                      <li>Represent that you have all necessary rights to the content</li>
                      <li>Agree not to post copyrighted material without permission</li>
                    </ul>

                    <h3 className="font-semibold text-foreground text-lg mt-4">8.3 Copyright Complaints</h3>
                    <p>
                      If you believe content on TicketSafe infringes your copyright, contact us at: ticketsafe.friendly@gmail.com
                    </p>
                  </div>
                </section>

                <Separator />

                {/* Liability */}
                <section id="liability">
                  <div className="flex items-start gap-3 mb-4">
                    <ShieldAlert className="h-6 w-6 text-primary mt-1" />
                    <h2 className="text-2xl font-semibold">9. Limitation of Liability</h2>
                  </div>
                  <div className="space-y-3 text-muted-foreground">
                    <h3 className="font-semibold text-foreground text-lg">9.1 Platform Role</h3>
                    <p className="font-medium text-foreground">
                      TicketSafe is a ticketing and resale platform connecting buyers with organisers and resellers. We are NOT:
                    </p>
                    <ul className="list-disc pl-6 space-y-2">
                      <li>The seller of the tickets: the seller is the organiser, in whose name and on whose behalf we sell and collect payment (section 5.5), or, for a resold ticket, the user reselling it</li>
                      <li>Responsible for event organisation or quality</li>
                      <li>Liable for disputes between users</li>
                      <li>An event organiser</li>
                    </ul>

                    <h3 className="font-semibold text-foreground text-lg mt-4">9.2 Service Disclaimer</h3>
                    <p>
                      THE SERVICE IS PROVIDED "AS IS" WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, OR NON-INFRINGEMENT.
                    </p>

                    <h3 className="font-semibold text-foreground text-lg mt-4">9.3 Limitation of Damages</h3>
                    <p>
                      TO THE MAXIMUM EXTENT PERMITTED BY LAW, TICKETSAFE SHALL NOT BE LIABLE FOR:
                    </p>
                    <ul className="list-disc pl-6 space-y-2">
                      <li>Indirect, incidental, special, or consequential damages</li>
                      <li>Loss of profits, revenue, data, or business opportunities</li>
                      <li>Damages exceeding the amount paid by you to TicketSafe in the past 12 months</li>
                      <li>Issues arising from third-party services (payment processors, event organisers)</li>
                    </ul>

                    <h3 className="font-semibold text-foreground text-lg mt-4">9.4 Indemnification</h3>
                    <p>
                      You agree to indemnify and hold TicketSafe harmless from any claims, losses, or damages arising from:
                    </p>
                    <ul className="list-disc pl-6 space-y-2">
                      <li>Your violation of these Terms</li>
                      <li>Your violation of any rights of another user or third party</li>
                      <li>Your use of the Service</li>
                      <li>Fraudulent or illegal activity on your account</li>
                    </ul>

                    <h3 className="font-semibold text-foreground text-lg mt-4">9.5 Your Statutory Rights</h3>
                    <p>
                      Nothing in these Terms excludes or limits any liability that cannot be excluded or limited by law, or affects your statutory rights as a consumer. This includes, for EU consumers, the mandatory provisions of the French Consumer Code and of the law of your country of residence and, for UK consumers, the Consumer Rights Act 2015 (under which, for example, liability for death or personal injury caused by negligence cannot be excluded).
                    </p>
                  </div>
                </section>

                <Separator />

                {/* Dispute Resolution */}
                <section id="disputes">
                  <h2 className="text-2xl font-semibold mb-4">10. Dispute Resolution</h2>
                  <div className="space-y-3 text-muted-foreground">
                    <h3 className="font-semibold text-foreground text-lg">10.1 Complaints</h3>
                    <p>
                      If something goes wrong, including a disagreement with another user, write to our support team first at ticketsafe.friendly@gmail.com. We will look into it and try to settle it with you.
                    </p>

                    <h3 id="mediation" className="font-semibold text-foreground text-lg mt-4">10.2 Consumer Mediation</h3>
                    <p>
                      If you are a consumer and your written complaint to our support team has not settled the dispute, you may refer it free of charge to a consumer mediator, under articles L611-1 et seq. of the French Consumer Code. Ticket Safe SAS is a member of the following mediation service:
                    </p>
                    <div className="bg-muted/50 p-4 rounded-lg space-y-1 text-sm">
                      <p className="font-medium text-foreground">CMAP – Paris Mediation and Arbitration Centre</p>
                      <p>39 avenue Franklin D. Roosevelt, 75008 Paris</p>
                      <p>
                        <a href="https://www.cmap.fr" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                          cmap.fr
                        </a>
                      </p>
                    </div>
                    <p>
                      The mediator must be contacted within one year of your written complaint to us. Mediation does not prevent you from going to court.
                    </p>

                    <h3 className="font-semibold text-foreground text-lg mt-4">10.3 Governing Law</h3>
                    <p>
                      These Terms are governed by the laws of France. Any legal action must be brought in the courts of Paris, France, subject to the mandatory rules that protect consumers set out below.
                    </p>
                    <p>
                      If you are a consumer, the choice of French law does not deprive you of the protection of the mandatory consumer laws of the country where you live. If you live in the European Union, you may also bring proceedings in the courts of your country of residence. If you live in the United Kingdom, you keep the protection of mandatory UK consumer law (including the Consumer Rights Act 2015 and the Consumer Contracts Regulations 2013), and you may bring a claim in the courts of the part of the UK where you live (England and Wales, Scotland or Northern Ireland).
                    </p>
                  </div>
                </section>

                <Separator />

                {/* Termination */}
                <section id="termination">
                  <div className="flex items-start gap-3 mb-4">
                    <AlertTriangle className="h-6 w-6 text-primary mt-1" />
                    <h2 className="text-2xl font-semibold">11. Account Suspension & Termination</h2>
                  </div>
                  <div className="space-y-3 text-muted-foreground">
                    <h3 className="font-semibold text-foreground text-lg">11.1 Termination by You</h3>
                    <p>
                      You may close your account at any time through your account settings or by contacting support.
                    </p>

                    <h3 className="font-semibold text-foreground text-lg mt-4">11.2 Termination by TicketSafe</h3>
                    <p>
                      We reserve the right to suspend or terminate your account if:
                    </p>
                    <ul className="list-disc pl-6 space-y-2">
                      <li>You violate these Terms</li>
                      <li>You engage in fraudulent activity</li>
                      <li>You receive multiple user complaints</li>
                      <li>Your account is inactive for over 12 months</li>
                      <li>We are required by law to do so</li>
                    </ul>

                    <h3 className="font-semibold text-foreground text-lg mt-4">11.3 Effect of Termination</h3>
                    <p>
                      Upon termination:
                    </p>
                    <ul className="list-disc pl-6 space-y-2">
                      <li>Your access to the Service will cease immediately</li>
                      <li>Pending transactions will be completed or refunded as appropriate</li>
                      <li>Your listings will be removed from the platform</li>
                      <li>Some provisions of these Terms survive termination (liability, indemnification, dispute resolution)</li>
                    </ul>
                  </div>
                </section>

                <Separator />

                {/* Changes to Terms */}
                <section id="changes">
                  <h2 className="text-2xl font-semibold mb-4">12. Changes to Terms</h2>
                  <div className="space-y-3 text-muted-foreground">
                    <p>
                      We may modify these Terms at any time. When we make material changes:
                    </p>
                    <ul className="list-disc pl-6 space-y-2">
                      <li>We will notify you via email or platform notification</li>
                      <li>The updated Terms will be posted with a new "Last Updated" date</li>
                      <li>Continued use of the Service constitutes acceptance of the new Terms</li>
                      <li>If you disagree with changes, you must stop using the Service</li>
                    </ul>
                  </div>
                </section>

                <Separator />

                {/* Miscellaneous */}
                <section id="misc">
                  <h2 className="text-2xl font-semibold mb-4">13. Miscellaneous</h2>
                  <div className="space-y-3 text-muted-foreground">
                    <h3 className="font-semibold text-foreground text-lg">13.1 Entire Agreement</h3>
                    <p>
                      These Terms, along with our Privacy Policy and Refund Policy, constitute the entire agreement between you and TicketSafe.
                    </p>

                    <h3 className="font-semibold text-foreground text-lg mt-4">13.2 Severability</h3>
                    <p>
                      If any provision of these Terms is found unenforceable, the remaining provisions will remain in full effect.
                    </p>

                    <h3 className="font-semibold text-foreground text-lg mt-4">13.3 No Waiver</h3>
                    <p>
                      Our failure to enforce any provision does not constitute a waiver of that provision.
                    </p>

                    <h3 className="font-semibold text-foreground text-lg mt-4">13.4 Assignment</h3>
                    <p>
                      You may not assign these Terms without our consent. We may assign our rights and obligations without restriction.
                    </p>
                  </div>
                </section>

                <Separator />

                {/* Contact */}
                <section id="contact">
                  <h2 className="text-2xl font-semibold mb-4">14. Contact Information</h2>
                  <div className="space-y-3 text-muted-foreground">
                    <p>
                      For questions about these Terms, please contact us:
                    </p>
                    <div className="bg-muted/50 p-4 rounded-lg space-y-1">
                      <p className="font-medium text-foreground">Ticket Safe SAS</p>
                      <p>Email: ticketsafe.friendly@gmail.com</p>
                      <p>Address: 2 rue Wilhem, 75016 Paris, France</p>
                      <p>RCS Paris 105 533 632 · VAT not applicable (art. 293 B CGI)</p>
                      <p>Share capital: €1 000</p>
                    </div>
                  </div>
                </section>
              </div>
            </CardContent>
          </Card>

          <div className="text-center text-sm text-muted-foreground mb-8">
            <p>By using TicketSafe, you acknowledge that you have read, understood, and agree to be bound by these Terms & Conditions.</p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default TermsConditions;

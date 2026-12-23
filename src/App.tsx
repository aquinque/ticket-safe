import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Routes, Route, Navigate } from "react-router-dom";
import { CookieConsent } from "@/components/CookieConsent";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import ScrollToTop from "@/components/ScrollToTop";
import BackToHomeGuard from "@/components/BackToHomeGuard";
import ProtectedAdminRoute from "@/components/ProtectedAdminRoute";
import { StudioAccessGate } from "@/components/studio/StudioAccessGate";

// Eager: landing + 404 + auth (most likely first-paint targets)
import Organizers from "./pages/organizers/Organizers";
import NotFound from "./pages/NotFound";
import Auth from "./pages/Auth";

// Lazy: every other route. Each gets its own chunk loaded on demand.
const Tickets = lazy(() => import("./pages/Tickets"));
// The Studio dashboard with sample numbers, for local development only: not in production builds.
const StudioDemo = import.meta.env.DEV ? lazy(() => import("./pages/studio/StudioDemo")) : null;
const StudioDemoStart = import.meta.env.DEV ? lazy(() => import("./pages/studio/StudioDemoStart")) : null;
const EventTicketsMarketplace = lazy(() => import("./pages/EventTicketsMarketplace"));
const Sell = lazy(() => import("./pages/Sell"));
const MarketplaceBuy = lazy(() => import("./pages/marketplace/Buy"));
const MarketplaceSell = lazy(() => import("./pages/marketplace/Sell"));
const Checkout = lazy(() => import("./pages/Checkout"));
const About = lazy(() => import("./pages/About"));
const Referral = lazy(() => import("./pages/Referral"));
const Profile = lazy(() => import("./pages/Profile"));
const PurchaseHistory = lazy(() => import("./pages/settings/PurchaseHistory"));
const MyListings = lazy(() => import("./pages/settings/MyListings"));
const PrivacyData = lazy(() => import("./pages/settings/PrivacyData"));
const AuthConfirm = lazy(() => import("./pages/AuthConfirm"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const Contact = lazy(() => import("./pages/Contact"));
const Privacy = lazy(() => import("./pages/Privacy"));
const TermsConditions = lazy(() => import("./pages/TermsConditions"));
const CookiePolicy = lazy(() => import("./pages/CookiePolicy"));
const RefundPolicy = lazy(() => import("./pages/RefundPolicy"));
const MentionsLegales = lazy(() => import("./pages/MentionsLegales"));
const GuestTicket = lazy(() => import("./pages/GuestTicket"));
const HowItWorks = lazy(() => import("./pages/HowItWorks"));
const HowItWorksTickets = lazy(() => import("./pages/HowItWorksTickets"));
const OrganizerScan = lazy(() => import("./pages/OrganizerScan"));
const ScanStaff = lazy(() => import("./pages/ScanStaff"));
const ReviewTickets = lazy(() => import("./pages/admin/ReviewTickets"));
const CheckoutSuccess = lazy(() => import("./pages/CheckoutSuccess"));
const CheckoutCancel = lazy(() => import("./pages/CheckoutCancel"));
const GalaESCP = lazy(() => import("./pages/GalaESCP"));
const Chat = lazy(() => import("./pages/Chat"));
const Messages = lazy(() => import("./pages/Messages"));
const ChatRoom = lazy(() => import("./pages/ChatRoom"));
// The former front page (the buyers' carousel). The site now opens on the organizers page; this one stays at /home.
const Home = lazy(() => import("./pages/Home"));
const OrganizerApply = lazy(() => import("./pages/organizers/OrganizerApply"));
const PromoterInvite = lazy(() => import("./pages/PromoterInvite"));
const PromoterDashboard = lazy(() => import("./pages/PromoterDashboard"));
const StudioDashboard = lazy(() => import("./pages/studio/StudioDashboard"));
const StudioEventNew = lazy(() => import("./pages/studio/StudioEventNew"));
const StudioEventEdit = lazy(() => import("./pages/studio/StudioEventEdit"));
const StudioEventAttendees = lazy(() => import("./pages/studio/StudioEventAttendees"));
const StudioProfile = lazy(() => import("./pages/studio/StudioProfile"));
const StudioPayments = lazy(() => import("./pages/studio/StudioPayments"));
const StudioSales = lazy(() => import("./pages/studio/StudioSales"));
const StudioSaleDetail = lazy(() => import("./pages/studio/StudioSaleDetail"));
const StudioTeam = lazy(() => import("./pages/studio/StudioTeam"));
const StudioPayouts = lazy(() => import("./pages/studio/StudioPayouts"));
const StudioEvents = lazy(() => import("./pages/studio/StudioEvents"));
const EventPublic = lazy(() => import("./pages/EventPublic"));
const MyTickets = lazy(() => import("./pages/MyTickets"));
const MyTicketsHub = lazy(() => import("./pages/MyTicketsHub"));
const AdminOrganizers = lazy(() => import("./pages/admin/AdminOrganizers"));
const AdminEvents = lazy(() => import("./pages/admin/AdminEvents"));
// The admin events page with sample numbers, for local development only: not in production builds.
const AdminEventsDemo = import.meta.env.DEV ? lazy(() => import("./pages/admin/AdminEventsDemo")) : null;
const AdminPayouts = lazy(() => import("./pages/admin/AdminPayouts"));
const AdminStripeConnectPayouts = lazy(() => import("./pages/admin/AdminStripeConnectPayouts"));
const AdminDebug = lazy(() => import("./pages/admin/AdminDebug"));
const ChatBubble = lazy(() => import("./components/ChatBubble"));

// Minimal fallback — a quiet spinner, no header, no chrome. Replaces the
// flash of nothing while a lazy chunk loads. Designed so users on slow
// networks don't think the click failed.
const RouteFallback = () => (
  <div className="min-h-screen flex items-center justify-center">
    <div
      role="status"
      aria-label="Loading"
      className="w-8 h-8 rounded-[9999px] border-2 border-muted border-t-primary animate-spin"
    />
  </div>
);

const App = () => (
  <ErrorBoundary>
  <TooltipProvider>
    <Toaster />
    <Sonner />
    <CookieConsent />
    <ScrollToTop />
    <BackToHomeGuard />
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        {/* The front page is the organizers page; "Our events" in the header leads to /tickets. */}
        <Route path="/" element={<Organizers />} />
        <Route path="/home" element={<Home />} />
        <Route path="/tickets" element={<Tickets />} />
        <Route path="/resale" element={<Navigate to="/marketplace/buy" replace />} />
        <Route path="/marketplace" element={<Navigate to="/tickets" replace />} />
        <Route path="/catalog" element={<Navigate to="/tickets" replace />} />
        <Route path="/events" element={<Navigate to="/tickets" replace />} />
        <Route path="/events/:id" element={<Navigate to="/tickets" replace />} />
        <Route path="/event/:eventId" element={<Navigate to="/tickets" replace />} />
        <Route path="/event/:eventId/tickets" element={<EventTicketsMarketplace />} />
        <Route path="/buy-ticket/:listingId" element={<Navigate to="/marketplace/buy" replace />} />
        <Route path="/sell" element={<Sell />} />
        <Route path="/marketplace/buy" element={<MarketplaceBuy />} />
        <Route path="/marketplace/sell" element={<MarketplaceSell />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/about" element={<About />} />
        <Route path="/referral" element={<Referral />} />
        <Route path="/referall" element={<Navigate to="/referral" replace />} />
        <Route path="/referal" element={<Navigate to="/referral" replace />} />
        <Route path="/refer" element={<Navigate to="/referral" replace />} />
        <Route path="/profile" element={<Profile />} />
        {/* Settings and Personal information now live on the profile page. */}
        <Route path="/settings" element={<Navigate to="/profile" replace />} />
        <Route path="/settings/personal" element={<Navigate to="/profile" replace />} />
        <Route path="/settings/purchases" element={<PurchaseHistory />} />
        <Route path="/settings/listings" element={<MyListings />} />
        <Route path="/settings/privacy" element={<PrivacyData />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/auth/confirm" element={<AuthConfirm />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<TermsConditions />} />
        <Route path="/cookie-policy" element={<CookiePolicy />} />
        <Route path="/refund-policy" element={<RefundPolicy />} />
        <Route path="/mentions-legales" element={<MentionsLegales />} />
        <Route path="/legal" element={<MentionsLegales />} />
        <Route path="/how-it-works" element={<HowItWorks />} />
        <Route path="/how-it-works/tickets" element={<HowItWorksTickets />} />
        <Route path="/organizer/scan" element={<OrganizerScan />} />
        <Route path="/scan/:token" element={<ScanStaff />} />
        <Route path="/admin/review" element={<ProtectedAdminRoute><ReviewTickets /></ProtectedAdminRoute>} />
        <Route path="/t/:token" element={<GuestTicket />} />
        <Route path="/checkout/success" element={<CheckoutSuccess />} />
        <Route path="/checkout/cancel" element={<CheckoutCancel />} />
        <Route path="/gala-escp" element={<GalaESCP />} />
        <Route path="/chat" element={<Chat />} />
        <Route path="/messages" element={<Messages />} />
        <Route path="/messages/:conversationId" element={<ChatRoom />} />
        <Route path="/organizers" element={<Organizers />} />
        <Route path="/organizers/apply" element={<OrganizerApply />} />
        {StudioDemo && <Route path="/studio/demo/sample" element={<StudioDemo />} />}
        {StudioDemoStart && <Route path="/studio/demo" element={<StudioDemoStart />} />}
        <Route path="/studio" element={<StudioAccessGate><StudioDashboard /></StudioAccessGate>} />
        <Route path="/studio/sales" element={<StudioAccessGate><StudioSales /></StudioAccessGate>} />
        <Route path="/studio/sales/:id" element={<StudioAccessGate><StudioSaleDetail /></StudioAccessGate>} />
        <Route path="/studio/team" element={<StudioAccessGate><StudioTeam /></StudioAccessGate>} />
        <Route path="/studio/payouts" element={<StudioAccessGate><StudioPayouts /></StudioAccessGate>} />
        <Route path="/studio/profile" element={<StudioAccessGate><StudioProfile /></StudioAccessGate>} />
        <Route path="/studio/payments" element={<StudioAccessGate><StudioPayments /></StudioAccessGate>} />
        <Route path="/studio/events" element={<StudioAccessGate><StudioEvents /></StudioAccessGate>} />
        <Route path="/studio/events/new" element={<StudioAccessGate><StudioEventNew /></StudioAccessGate>} />
        <Route path="/studio/events/:id" element={<StudioAccessGate><StudioEventEdit /></StudioAccessGate>} />
        <Route path="/studio/events/:id/attendees" element={<StudioAccessGate><StudioEventAttendees /></StudioAccessGate>} />
        <Route path="/e/:slug" element={<EventPublic />} />
        <Route path="/p/:token" element={<PromoterInvite />} />
        <Route path="/promoter" element={<PromoterDashboard />} />
        <Route path="/my-tickets" element={<MyTicketsHub />} />
        <Route path="/my-tickets/:orderId" element={<MyTickets />} />
        <Route path="/admin/events" element={<ProtectedAdminRoute><AdminEvents /></ProtectedAdminRoute>} />
        {AdminEventsDemo && <Route path="/admin/events/demo" element={<AdminEventsDemo />} />}
        <Route path="/admin/organizers" element={<ProtectedAdminRoute><AdminOrganizers /></ProtectedAdminRoute>} />
        <Route path="/admin/payouts" element={<ProtectedAdminRoute><AdminPayouts /></ProtectedAdminRoute>} />
        <Route path="/admin/stripe-connect-payouts" element={<ProtectedAdminRoute><AdminStripeConnectPayouts /></ProtectedAdminRoute>} />
        <Route path="/admin/debug" element={<ProtectedAdminRoute><AdminDebug /></ProtectedAdminRoute>} />
        {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
    <Suspense fallback={null}>
      <ChatBubble />
    </Suspense>
  </TooltipProvider>
  </ErrorBoundary>
);

export default App;

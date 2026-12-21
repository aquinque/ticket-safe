/**
 * Route-level Studio guard — wraps every /studio/* route so none of them
 * can render for a user without an approved organizer_profiles row.
 *
 * Before this, the "pending / rejected / suspended" waiting screen only
 * existed inline in StudioDashboard.tsx (the /studio route) — every other
 * Studio page (StudioEvents, StudioPayouts, StudioTeam had no client-side
 * check at all) rendered its full UI for anyone with a session, relying
 * only on each page's own Supabase queries happening to come back empty
 * under RLS. This component makes the check uniform and impossible to
 * forget on a new page, the same way ProtectedAdminRoute does for /admin.
 *
 * Still defense-in-depth on top of RLS, not a replacement for it — see
 * the "organizer_id ownership" policies on events/event_tiers/event_orders
 * etc., which are what actually stop a pending organizer's API calls from
 * reading or writing anything once they're signed in, regardless of what
 * the UI shows them.
 *
 * An approved organiser must also have accepted the sales mandate (Ticket Safe
 * sells and collects payment in their name and on their behalf,
 * src/lib/salesMandate.ts) before Studio opens. The acceptance is written by
 * accept_sales_mandate (SQL). If the check itself fails (network, table not
 * there yet), Studio opens: an outage must not lock organisers out of their
 * sales, and they are asked again on the next visit.
 */
import { ReactNode, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Loader2, Clock, AlertCircle, Sparkles, FileSignature } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useOrganizer } from "@/hooks/useOrganizer";
import { useThemeMode } from "@/hooks/useThemeMode";
import { SEOHead } from "@/components/SEOHead";
import { supabase } from "@/integrations/supabase/client";
import { useEffect } from "react";
import { authPathHere } from "@/lib/returnTo";
import { SALES_MANDATE_TEXT, SALES_MANDATE_VERSION } from "@/lib/salesMandate";

const FullScreenSpinner = () => (
  <div className="min-h-screen flex items-center justify-center">
    <Loader2 className="w-8 h-8 animate-spin text-primary" />
  </div>
);

export const StudioAccessGate = ({ children }: { children: ReactNode }) => {
  useThemeMode("studio");
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { organizer, loading: orgLoading } = useOrganizer();

  useEffect(() => {
    if (!authLoading && !user) navigate(authPathHere(), { replace: true });
  }, [user, authLoading, navigate]);

  // Tell the admin team that an application is waiting. Signup itself has no session,
  // so the email goes out from the applicant's first signed-in visit after confirming.
  // Once per application and browser (localStorage), so the admins are not spammed.
  const organizerId = organizer?.id;
  const organizerStatus = organizer?.status;
  useEffect(() => {
    if (!user || !organizerId || organizerStatus !== "pending") return;
    const key = `studio-application-notified:${organizerId}`;
    try {
      if (localStorage.getItem(key)) return;
    } catch {
      /* storage unavailable: still send once */
    }
    supabase.functions
      .invoke("organizer-notify", { body: { kind: "new_application", organizer_id: organizerId } })
      .then(({ error }) => {
        if (error) return;
        try {
          localStorage.setItem(key, "1");
        } catch {
          /* ignore */
        }
      })
      .catch(() => {});
  }, [user, organizerId, organizerStatus]);

  // Sales mandate: "unknown" while we look, then accepted or needed.
  const [mandate, setMandate] = useState<"unknown" | "accepted" | "needed">("unknown");
  const [accepting, setAccepting] = useState(false);
  const [acceptError, setAcceptError] = useState<string | null>(null);
  useEffect(() => {
    if (!organizerId || organizerStatus !== "approved") return;
    let cancelled = false;
    setMandate("unknown");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (supabase as any)
      .from("organizer_mandate_acceptances")
      .select("id")
      .eq("organizer_id", organizerId)
      .eq("version", SALES_MANDATE_VERSION)
      .limit(1)
      .then(({ data, error }: { data: unknown[] | null; error: { message: string } | null }) => {
        if (cancelled) return;
        if (error) {
          console.error("[StudioAccessGate] mandate check failed:", error.message);
          setMandate("accepted");
          return;
        }
        setMandate(data && data.length > 0 ? "accepted" : "needed");
      });
    return () => {
      cancelled = true;
    };
  }, [organizerId, organizerStatus]);

  const acceptMandate = async () => {
    setAccepting(true);
    setAcceptError(null);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any).rpc("accept_sales_mandate", { p_version: SALES_MANDATE_VERSION });
    setAccepting(false);
    if (error) {
      console.error("[StudioAccessGate] accept_sales_mandate failed:", error.message);
      setAcceptError("We couldn't record your acceptance. Please try again.");
      return;
    }
    setMandate("accepted");
  };

  if (authLoading || orgLoading) return <FullScreenSpinner />;
  if (!user) return null;

  if (!organizer) {
    return (
      <div className="theme-studio min-h-screen bg-background flex flex-col">
        <SEOHead title="Studio — Ticket Safe" description="Ticket Safe Studio for student event organizers." />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full text-center bg-card border border-border rounded-lg p-8 shadow-card">
            <div className="w-14 h-14 rounded-lg mx-auto flex items-center justify-center mb-5" style={{ background: "var(--gradient-hero)" }}>
              <Sparkles className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-2xl font-bold mb-2">Apply for Studio</h1>
            <p className="text-sm text-muted-foreground mb-6">You need an approved organizer profile to access the Studio dashboard.</p>
            <Link
              to="/organizers/apply"
              className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] rounded-lg font-bold bg-primary text-primary-foreground hover:bg-primary-hover transition-colors"
            >
              Apply now
            </Link>
          </div>
        </main>
      </div>
    );
  }

  if (organizer.status !== "approved") {
    return (
      <div className="theme-studio min-h-screen bg-background flex flex-col">
        <SEOHead title="Studio — Ticket Safe" description="Application status" />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full text-center bg-card border border-border rounded-lg p-8 shadow-card">
            <div className="w-14 h-14 rounded-lg mx-auto flex items-center justify-center mb-5 bg-primary/10">
              {organizer.status === "pending" ? <Clock className="w-7 h-7 text-primary" /> : <AlertCircle className="w-7 h-7 text-destructive" />}
            </div>
            <h1 className="text-2xl font-bold mb-2">
              {organizer.status === "pending" && "Application under review"}
              {organizer.status === "rejected" && "Application not approved"}
              {organizer.status === "suspended" && "Account suspended"}
            </h1>
            <p className="text-sm text-muted-foreground mb-2">
              {organizer.status === "pending" && "We'll get back to you at " + organizer.contact_email + " within 24 hours."}
              {organizer.status === "rejected" && (organizer.rejection_reason || "Please contact support for more details.")}
              {organizer.status === "suspended" && "Please contact support to resolve this issue."}
            </p>
            <Link to="/contact" className="text-sm font-semibold text-primary hover:underline">
              Contact support
            </Link>
          </div>
        </main>
      </div>
    );
  }

  if (mandate === "unknown") return <FullScreenSpinner />;

  if (mandate === "needed") {
    return (
      <div className="theme-studio min-h-screen bg-background flex flex-col">
        <SEOHead title="Studio — Ticket Safe" description="Sales mandate" />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-card border border-border rounded-lg p-8 shadow-card">
            <div className="w-14 h-14 rounded-lg flex items-center justify-center mb-5 bg-primary/10">
              <FileSignature className="w-7 h-7 text-primary" />
            </div>
            <h1 className="text-2xl font-bold mb-2">Who sells your tickets</h1>
            <p className="text-sm text-muted-foreground mb-4">
              Before you go on, please confirm how sales work for {organizer.name}. Nothing changes in your payouts or fees.
            </p>
            <blockquote className="text-sm text-foreground bg-muted/50 border border-border rounded-lg p-4 mb-4">
              {SALES_MANDATE_TEXT}
            </blockquote>
            <p className="text-xs text-muted-foreground mb-6">
              This is section 5.5 of our{" "}
              <Link to="/terms#organisers" target="_blank" className="underline text-foreground">
                Terms
              </Link>
              . We record your acceptance with today's date, on behalf of {organizer.name}.
            </p>
            {acceptError && (
              <p role="alert" className="text-sm text-destructive mb-4">
                {acceptError}
              </p>
            )}
            <button
              type="button"
              onClick={acceptMandate}
              disabled={accepting}
              className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] w-full rounded-lg font-bold bg-primary text-primary-foreground hover:bg-primary-hover transition-colors disabled:opacity-60"
            >
              {accepting && <Loader2 className="w-4 h-4 animate-spin" />}
              I accept on behalf of {organizer.name}
            </button>
          </div>
        </main>
      </div>
    );
  }

  return <>{children}</>;
};

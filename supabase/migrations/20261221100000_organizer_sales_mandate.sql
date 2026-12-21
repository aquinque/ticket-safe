-- Organisers accept, in writing, that Ticket Safe sells their tickets and collects payment in their name and on
-- their behalf (the sales mandate, Terms section 5.5).
--
-- One row per acceptance, never updated or deleted: who accepted, for which organiser, which version, when,
-- and the text they accepted. Rows are written only by accept_sales_mandate(), so the date is the server's
-- and the text is the one stored here, not one sent by the browser.
-- The text must match SALES_MANDATE_TEXT in src/lib/salesMandate.ts (checked by salesMandate.test.ts).

CREATE TABLE IF NOT EXISTS public.organizer_mandate_acceptances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organizer_id uuid NOT NULL REFERENCES public.organizer_profiles(id) ON DELETE RESTRICT,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  version text NOT NULL,
  mandate_text text NOT NULL,
  accepted_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organizer_id, version)
);

COMMENT ON TABLE public.organizer_mandate_acceptances IS
  'Written acceptance by an organiser of the sales mandate (Ticket Safe sells and collects in the organiser''s name and on its behalf). Append-only, written by accept_sales_mandate().';

ALTER TABLE public.organizer_mandate_acceptances ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.organizer_mandate_acceptances FROM anon, authenticated;
GRANT SELECT ON public.organizer_mandate_acceptances TO authenticated;

DROP POLICY IF EXISTS organizer_mandate_acceptances_select_own ON public.organizer_mandate_acceptances;
CREATE POLICY organizer_mandate_acceptances_select_own ON public.organizer_mandate_acceptances
  FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.organizer_profiles o WHERE o.id = organizer_id AND o.user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = auth.uid() AND r.role = 'admin'::app_role)
  );

CREATE OR REPLACE FUNCTION public.accept_sales_mandate(p_version text)
RETURNS timestamptz
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  c_version CONSTANT text := '2026-12-21';
  c_text CONSTANT text := 'For the tickets my organisation sells through TicketSafe, my organisation is the seller. It appoints Ticket Safe SAS to sell these tickets and to collect payment from buyers in its name and on its behalf. Ticket Safe SAS charges buyers its service fee for its own account.';
  v_organizer uuid;
  v_at timestamptz;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not signed in' USING ERRCODE = '28000';
  END IF;
  -- The browser says which version it showed; refuse anything but the current one.
  IF p_version IS DISTINCT FROM c_version THEN
    RAISE EXCEPTION 'unknown mandate version' USING ERRCODE = '22023';
  END IF;
  SELECT id INTO v_organizer FROM public.organizer_profiles WHERE user_id = auth.uid() LIMIT 1;
  IF v_organizer IS NULL THEN
    RAISE EXCEPTION 'no organizer profile' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.organizer_mandate_acceptances (organizer_id, user_id, version, mandate_text)
  VALUES (v_organizer, auth.uid(), c_version, c_text)
  ON CONFLICT (organizer_id, version) DO NOTHING;

  SELECT accepted_at INTO v_at FROM public.organizer_mandate_acceptances
  WHERE organizer_id = v_organizer AND version = c_version;
  RETURN v_at;
END;
$$;

REVOKE ALL ON FUNCTION public.accept_sales_mandate(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_sales_mandate(text) TO authenticated;

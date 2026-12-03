-- NutraGen Agro Tech / NutraGen Agro — Supabase / PostgreSQL Row-Level Security (RLS) Migration
-- Ensures buyers can ONLY access their own records, while only service/admin roles manage operational tables.

ALTER TABLE public.buyer_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sample_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_blends ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plant_tours ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Buyers: Read & update only their own profile row
DROP POLICY IF EXISTS "buyer_self_select" ON public.buyer_users;
CREATE POLICY "buyer_self_select" ON public.buyer_users
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR lower(email) = lower(auth.jwt() ->> 'email'));

DROP POLICY IF EXISTS "buyer_self_update" ON public.buyer_users;
CREATE POLICY "buyer_self_update" ON public.buyer_users
  FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- BOLA / IDOR Protection on Quotes, Sample Kits, Blends, Enquiries & Plant Tours
DROP POLICY IF EXISTS "quotes_owner_select" ON public.quotes;
CREATE POLICY "quotes_owner_select" ON public.quotes
  FOR SELECT TO authenticated
  USING (lower(email) = lower(auth.jwt() ->> 'email'));

DROP POLICY IF EXISTS "samples_owner_select" ON public.sample_orders;
CREATE POLICY "samples_owner_select" ON public.sample_orders
  FOR SELECT TO authenticated
  USING (lower(email) = lower(auth.jwt() ->> 'email'));

DROP POLICY IF EXISTS "blends_owner_select" ON public.custom_blends;
CREATE POLICY "blends_owner_select" ON public.custom_blends
  FOR SELECT TO authenticated
  USING (lower(email) = lower(auth.jwt() ->> 'email'));

DROP POLICY IF EXISTS "enquiries_owner_select" ON public.enquiries;
CREATE POLICY "enquiries_owner_select" ON public.enquiries
  FOR SELECT TO authenticated
  USING (lower(email) = lower(auth.jwt() ->> 'email'));

DROP POLICY IF EXISTS "tours_owner_select" ON public.plant_tours;
CREATE POLICY "tours_owner_select" ON public.plant_tours
  FOR SELECT TO authenticated
  USING (lower(email) = lower(auth.jwt() ->> 'email'));

-- Admin & Audit tables: deny all anon/authenticated direct access (service_role backend only)
DROP POLICY IF EXISTS "admin_service_only" ON public.admin_users;
CREATE POLICY "admin_service_only" ON public.admin_users
  FOR ALL TO authenticated
  USING (false)
  WITH CHECK (false);

DROP POLICY IF EXISTS "audit_service_only" ON public.audit_logs;
CREATE POLICY "audit_service_only" ON public.audit_logs
  FOR ALL TO authenticated
  USING (false)
  WITH CHECK (false);

-- Phase 2 Full RLS & Storage Lockdown Migration
-- IMPORTANT: Run ONLY AFTER deploying BOTH:
--   1) Updated Web App + Vercel APIs (StatusPage uses /api/phonepe-status?mode=order)
--   2) Updated Shop Desktop App (uses authenticated session + signed URLs for print-files)

-- 1. Revoke unsafe anonymous read/write policies on print_jobs
DROP POLICY IF EXISTS "Public insert print jobs" ON public.print_jobs;
DROP POLICY IF EXISTS "Public read print jobs" ON public.print_jobs;
DROP POLICY IF EXISTS "Public update print jobs" ON public.print_jobs;
DROP POLICY IF EXISTS "Anyone can create print jobs" ON public.print_jobs;
DROP POLICY IF EXISTS "Customers can view their own jobs" ON public.print_jobs;

ALTER TABLE public.print_jobs ENABLE ROW LEVEL SECURITY;

-- Ensure shop owners retain full authenticated access to their own shops' jobs
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'print_jobs'
      AND policyname = 'Shop owners can manage jobs for their shops'
  ) THEN
    CREATE POLICY "Shop owners can manage jobs for their shops"
      ON public.print_jobs
      FOR ALL
      TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM public.shops
          WHERE shops.id = print_jobs.shop_id
            AND shops.owner_id = auth.uid()
        )
      )
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.shops
          WHERE shops.id = print_jobs.shop_id
            AND shops.owner_id = auth.uid()
        )
      );
  END IF;
END
$$;

-- 2. Revoke anonymous read and update on print_checkouts (API service_role promotes & locks drafts)
DROP POLICY IF EXISTS "Public read print checkouts" ON public.print_checkouts;
DROP POLICY IF EXISTS "Public update unpaid print checkouts" ON public.print_checkouts;
DROP POLICY IF EXISTS "Public insert unpaid print checkouts" ON public.print_checkouts;

ALTER TABLE public.print_checkouts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public insert pending print checkouts only"
  ON public.print_checkouts
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    payment_status = 'pending'
    AND coalesce(file_url, '') <> ''
  );

-- 3. Make print-files storage bucket private (signed URLs issued only to authenticated shopkeepers)
UPDATE storage.buckets
SET public = false
WHERE id = 'print-files';

DROP POLICY IF EXISTS "Public Access" ON storage.objects;
DROP POLICY IF EXISTS "Public read print-files" ON storage.objects;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Public upload print-files'
  ) THEN
    CREATE POLICY "Public upload print-files"
      ON storage.objects
      FOR INSERT
      TO anon, authenticated
      WITH CHECK (bucket_id = 'print-files');
  END IF;
END
$$;

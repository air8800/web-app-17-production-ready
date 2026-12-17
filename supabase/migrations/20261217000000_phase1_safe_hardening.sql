-- Phase 1 Safe Hardening Migration
-- Safe to run BEFORE deploying the updated Desktop app:
-- Does NOT break existing Desktop queries or public URL downloads.

-- 1. Lock distance_cache writes to backend service_role only (public still reads cache)
DROP POLICY IF EXISTS "Allow anonymous insert on distance_cache" ON public.distance_cache;
DROP POLICY IF EXISTS "Allow anonymous update on distance_cache" ON public.distance_cache;

-- 2. Fast lookup indexes for PhonePe webhook & status checks
CREATE INDEX IF NOT EXISTS idx_print_jobs_merchant_txn
  ON public.print_jobs (phonepe_merchant_txn_id);

CREATE INDEX IF NOT EXISTS idx_print_checkouts_merchant_txn
  ON public.print_checkouts (phonepe_merchant_txn_id);

-- 3. Allow authenticated shop owners to read/sign print-files storage objects cleanly
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Authenticated read print-files'
  ) THEN
    CREATE POLICY "Authenticated read print-files"
      ON storage.objects
      FOR SELECT
      TO authenticated
      USING (bucket_id = 'print-files');
  END IF;
END
$$;

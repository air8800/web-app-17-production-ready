/*
  Security & E-Commerce production hardening migration.
  Safe to run multiple times (IF NOT EXISTS / conditional checks).
*/

-- ── 0. Ensure required PhonePe & print columns exist on print_jobs ─────────────
ALTER TABLE print_jobs
  ADD COLUMN IF NOT EXISTS payment_method text DEFAULT 'PhonePe',
  ADD COLUMN IF NOT EXISTS phonepe_txn_id text,
  ADD COLUMN IF NOT EXISTS phonepe_merchant_txn_id text,
  ADD COLUMN IF NOT EXISTS pages_per_sheet integer DEFAULT 1,
  ADD COLUMN IF NOT EXISTS order_identification text DEFAULT 'ON_PAGE',
  ADD COLUMN IF NOT EXISTS shop_order_number text,
  ADD COLUMN IF NOT EXISTS shop_cost numeric(10, 2),
  ADD COLUMN IF NOT EXISTS platform_fee numeric(10, 2),
  ADD COLUMN IF NOT EXISTS pg_payment_mode text,
  ADD COLUMN IF NOT EXISTS pg_fee numeric(10, 2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS actual_received numeric(10, 2),
  ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_print_jobs_phonepe_merchant_txn_id
  ON print_jobs(phonepe_merchant_txn_id);

-- ── 1. Lock down shop_order_counters from direct anon manipulation ───────────
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'shop_order_counters'
  ) THEN
    ALTER TABLE shop_order_counters ENABLE ROW LEVEL SECURITY;
    REVOKE ALL ON TABLE shop_order_counters FROM anon, authenticated;
  END IF;
END $$;

-- ── 2. Prevent public execution of admin/coordinate migration RPC ────────────
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'apply_shop_coordinates'
  ) THEN
    REVOKE EXECUTE ON FUNCTION public.apply_shop_coordinates() FROM anon, authenticated;
  END IF;
END $$;

-- ── 3. Authoritative E-Commerce Stationery Orders Table ──────────────────────
CREATE TABLE IF NOT EXISTS ecom_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code text UNIQUE NOT NULL,
  print_job_id uuid REFERENCES print_jobs(id) ON DELETE SET NULL,
  customer_name text NOT NULL,
  customer_phone text NOT NULL,
  customer_email text,
  address text NOT NULL,
  city text NOT NULL,
  pincode text NOT NULL,
  items jsonb NOT NULL,
  subtotal numeric(10, 2) NOT NULL,
  shipping_cost numeric(10, 2) NOT NULL DEFAULT 0,
  combo_savings numeric(10, 2) NOT NULL DEFAULT 0,
  total_amount numeric(10, 2) NOT NULL,
  total_meesho_cost numeric(10, 2) NOT NULL DEFAULT 0,
  payment_method text NOT NULL DEFAULT 'UPI',
  payment_status text NOT NULL DEFAULT 'pending',
  order_status text NOT NULL DEFAULT 'awaiting_payment',
  phonepe_merchant_txn_id text,
  phonepe_txn_id text,
  tracking_number text,
  courier text,
  tracking_url text,
  pg_payment_mode text,
  pg_fee numeric(10, 2) DEFAULT 0,
  actual_received numeric(10, 2),
  shipped_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE ecom_orders ADD COLUMN IF NOT EXISTS tracking_url text;
ALTER TABLE ecom_orders ADD COLUMN IF NOT EXISTS pg_payment_mode text;
ALTER TABLE ecom_orders ADD COLUMN IF NOT EXISTS pg_fee numeric(10, 2) DEFAULT 0;
ALTER TABLE ecom_orders ADD COLUMN IF NOT EXISTS actual_received numeric(10, 2);
ALTER TABLE ecom_orders ADD COLUMN IF NOT EXISTS shipped_at timestamptz;
ALTER TABLE ecom_orders ADD COLUMN IF NOT EXISTS delivered_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_ecom_orders_created_at ON ecom_orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ecom_orders_phonepe_merchant_txn_id ON ecom_orders(phonepe_merchant_txn_id);
CREATE INDEX IF NOT EXISTS idx_ecom_orders_print_job_id ON ecom_orders(print_job_id);
CREATE INDEX IF NOT EXISTS idx_ecom_orders_tracking_number ON ecom_orders(tracking_number);

-- Strictly server-managed via service_role (no anon reads of PII or wholesale costs)
ALTER TABLE ecom_orders ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE ecom_orders FROM anon, authenticated;

-- ── 4. PhonePe Bank Settlement Reconciliation Log (For Supabase Tracker) ───
CREATE TABLE IF NOT EXISTS phonepe_settlements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  settlement_date date NOT NULL DEFAULT CURRENT_DATE,
  utr_number text,
  gross_amount numeric(10, 2) NOT NULL DEFAULT 0,
  pg_fee_deducted numeric(10, 2) NOT NULL DEFAULT 0,
  net_received_bank numeric(10, 2) NOT NULL DEFAULT 0,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE phonepe_settlements ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE phonepe_settlements FROM anon, authenticated;

-- ── 5. Pre-Payment Print Checkouts (Never sent to shop until PhonePe confirms paid) ──
CREATE TABLE IF NOT EXISTS print_checkouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id uuid NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  filename text NOT NULL,
  file_url text NOT NULL,
  copies integer NOT NULL DEFAULT 1,
  paper_size text NOT NULL,
  color_mode text NOT NULL,
  print_type text NOT NULL,
  pages_per_sheet integer NOT NULL DEFAULT 1,
  customer_name text,
  customer_email text,
  customer_phone text,
  total_cost numeric(10, 2) NOT NULL DEFAULT 0,
  shop_cost numeric(10, 2),
  platform_fee numeric(10, 2),
  selected_pages text,
  total_pages integer,
  order_identification text NOT NULL DEFAULT 'ON_PAGE',
  recipe text,
  has_edits boolean NOT NULL DEFAULT false,
  payment_method text NOT NULL DEFAULT 'PhonePe',
  payment_status text NOT NULL DEFAULT 'pending',
  phonepe_merchant_txn_id text,
  phonepe_txn_id text,
  pg_payment_mode text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_print_checkouts_shop_id ON print_checkouts(shop_id);
CREATE INDEX IF NOT EXISTS idx_print_checkouts_phonepe_merchant_txn_id ON print_checkouts(phonepe_merchant_txn_id);

ALTER TABLE print_checkouts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public insert unpaid print checkouts" ON print_checkouts;
CREATE POLICY "Public insert unpaid print checkouts" ON print_checkouts
  FOR INSERT TO anon, authenticated
  WITH CHECK (payment_status = 'pending');

DROP POLICY IF EXISTS "Public read print checkouts" ON print_checkouts;
CREATE POLICY "Public read print checkouts" ON print_checkouts
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Public update unpaid print checkouts" ON print_checkouts;
CREATE POLICY "Public update unpaid print checkouts" ON print_checkouts
  FOR UPDATE TO anon, authenticated
  USING (payment_status <> 'paid')
  WITH CHECK (payment_status <> 'paid');

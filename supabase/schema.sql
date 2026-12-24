-- ============================================================================
-- মেস ম্যানেজার (Mess Manager) - Complete Supabase Database Schema & RLS
-- ============================================================================
-- Hardened for Supabase Postgres 17+:
-- - Explicit RLS on all public tables with (select auth.uid()) initplan optimization
-- - Explicit search_path on all functions & revoked PUBLIC execute on SECURITY DEFINER RPCs
-- - Complete foreign key indexes & explicit authenticated role grants
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. TABLES
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.super_admins (
  email TEXT PRIMARY KEY CHECK (email = lower(email)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL DEFAULT '',
  avatar_url TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  blood_group TEXT DEFAULT '',
  home_district TEXT DEFAULT '',
  emergency_contact TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.messes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2),
  address TEXT NOT NULL DEFAULT '',
  contact_phone TEXT NOT NULL DEFAULT '',
  total_seats INTEGER NOT NULL DEFAULT 10 CHECK (total_seats > 0 AND total_seats <= 500),
  description TEXT NOT NULL DEFAULT '',
  join_code TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'rejected', 'suspended')),
  admin_note TEXT NOT NULL DEFAULT '',
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.mess_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mess_id UUID NOT NULL REFERENCES public.messes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'left')),
  room_no TEXT NOT NULL DEFAULT '',
  seat_rent NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (seat_rent >= 0),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (mess_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.monthly_managers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mess_id UUID NOT NULL REFERENCES public.messes(id) ON DELETE CASCADE,
  month_key TEXT NOT NULL CHECK (month_key ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  manager_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  note TEXT NOT NULL DEFAULT '',
  UNIQUE (mess_id, month_key)
);

CREATE TABLE IF NOT EXISTS public.meals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mess_id UUID NOT NULL REFERENCES public.messes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  meal_date DATE NOT NULL,
  month_key TEXT NOT NULL CHECK (month_key ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  breakfast NUMERIC(4, 2) NOT NULL DEFAULT 0 CHECK (breakfast >= 0 AND breakfast <= 20),
  lunch NUMERIC(4, 2) NOT NULL DEFAULT 0 CHECK (lunch >= 0 AND lunch <= 20),
  dinner NUMERIC(4, 2) NOT NULL DEFAULT 0 CHECK (dinner >= 0 AND dinner <= 20),
  guest_meal NUMERIC(4, 2) NOT NULL DEFAULT 0 CHECK (guest_meal >= 0 AND guest_meal <= 50),
  note TEXT NOT NULL DEFAULT '',
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (mess_id, user_id, meal_date)
);

CREATE TABLE IF NOT EXISTS public.bazar_expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mess_id UUID NOT NULL REFERENCES public.messes(id) ON DELETE CASCADE,
  month_key TEXT NOT NULL CHECK (month_key ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  expense_date DATE NOT NULL,
  shopper_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  shopper_name TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'দৈনিক বাজার' CHECK (category IN ('দৈনিক বাজার', 'চাল ও তেল', 'মসলা ও মুদি', 'স্পেশাল ফিস্ট', 'অন্যান্য খাবার')),
  items_description TEXT NOT NULL CHECK (char_length(trim(items_description)) >= 1),
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.deposits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mess_id UUID NOT NULL REFERENCES public.messes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  month_key TEXT NOT NULL CHECK (month_key ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  deposit_date DATE NOT NULL,
  deposit_type TEXT NOT NULL DEFAULT 'meal' CHECK (deposit_type IN ('meal', 'fixed')),
  payment_method TEXT NOT NULL DEFAULT 'নগদ' CHECK (payment_method IN ('নগদ', 'বিকাশ', 'নগদ (MFS)', 'রকেট', 'ব্যাংক')),
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  note TEXT NOT NULL DEFAULT '',
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.fixed_expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mess_id UUID NOT NULL REFERENCES public.messes(id) ON DELETE CASCADE,
  month_key TEXT NOT NULL CHECK (month_key ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  category TEXT NOT NULL CHECK (category IN (
    'বাসা ভাড়া', 'বিদ্যুৎ বিল', 'গ্যাস বিল', 'পানির বিল',
    'ওয়াইফাই বিল', 'বুয়া / খালা বিল', 'ময়লা ও সার্ভিস', 'অন্যান্য বিল'
  )),
  title TEXT NOT NULL CHECK (char_length(trim(title)) >= 1),
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  split_type TEXT NOT NULL DEFAULT 'equal' CHECK (split_type IN ('equal', 'individual')),
  target_user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  note TEXT NOT NULL DEFAULT '',
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_target_user CHECK (
    (split_type = 'equal' AND target_user_id IS NULL) OR
    (split_type = 'individual' AND target_user_id IS NOT NULL)
  )
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mess_id UUID NOT NULL REFERENCES public.messes(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(trim(title)) >= 1),
  message TEXT NOT NULL CHECK (char_length(trim(message)) >= 1),
  priority TEXT NOT NULL DEFAULT 'important' CHECK (priority IN ('urgent', 'important', 'normal')),
  is_pinned BOOLEAN NOT NULL DEFAULT false,
  is_system BOOLEAN NOT NULL DEFAULT false,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.notification_reads (
  notification_id UUID NOT NULL REFERENCES public.notifications(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  read_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (notification_id, user_id)
);

-- Indexes (Query patterns + all FK columns)
CREATE INDEX IF NOT EXISTS idx_messes_created_by ON public.messes(created_by);
CREATE INDEX IF NOT EXISTS idx_messes_approved_by ON public.messes(approved_by);
CREATE INDEX IF NOT EXISTS idx_mess_members_user ON public.mess_members(user_id, status);
CREATE INDEX IF NOT EXISTS idx_mess_members_mess ON public.mess_members(mess_id, status);
CREATE INDEX IF NOT EXISTS idx_monthly_managers_lookup ON public.monthly_managers(mess_id, month_key DESC);
CREATE INDEX IF NOT EXISTS idx_monthly_managers_user ON public.monthly_managers(manager_user_id);
CREATE INDEX IF NOT EXISTS idx_monthly_managers_assigned_by ON public.monthly_managers(assigned_by);
CREATE INDEX IF NOT EXISTS idx_meals_mess_month ON public.meals(mess_id, month_key, meal_date);
CREATE INDEX IF NOT EXISTS idx_meals_user ON public.meals(user_id);
CREATE INDEX IF NOT EXISTS idx_meals_updated_by ON public.meals(updated_by);
CREATE INDEX IF NOT EXISTS idx_bazar_mess_month ON public.bazar_expenses(mess_id, month_key, expense_date DESC);
CREATE INDEX IF NOT EXISTS idx_bazar_shopper ON public.bazar_expenses(shopper_id);
CREATE INDEX IF NOT EXISTS idx_bazar_created_by ON public.bazar_expenses(created_by);
CREATE INDEX IF NOT EXISTS idx_deposits_mess_month ON public.deposits(mess_id, month_key, deposit_date DESC);
CREATE INDEX IF NOT EXISTS idx_deposits_user ON public.deposits(user_id);
CREATE INDEX IF NOT EXISTS idx_deposits_created_by ON public.deposits(created_by);
CREATE INDEX IF NOT EXISTS idx_fixed_mess_month ON public.fixed_expenses(mess_id, month_key);
CREATE INDEX IF NOT EXISTS idx_fixed_target_user ON public.fixed_expenses(target_user_id);
CREATE INDEX IF NOT EXISTS idx_fixed_created_by ON public.fixed_expenses(created_by);
CREATE INDEX IF NOT EXISTS idx_notifications_mess ON public.notifications(mess_id, is_pinned DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_created_by ON public.notifications(created_by);
CREATE INDEX IF NOT EXISTS idx_notification_reads_user ON public.notification_reads(user_id);

-- ----------------------------------------------------------------------------
-- 2. AUTH TRIGGER: Auto-create Profile on Google Login
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    lower(COALESCE(NEW.email, '')),
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', split_part(COALESCE(NEW.email, 'User'), '@', 1)),
    COALESCE(NEW.raw_user_meta_data ->> 'avatar_url', NEW.raw_user_meta_data ->> 'picture', '')
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = CASE WHEN public.profiles.full_name = '' THEN EXCLUDED.full_name ELSE public.profiles.full_name END,
    avatar_url = CASE WHEN EXCLUDED.avatar_url <> '' THEN EXCLUDED.avatar_url ELSE public.profiles.avatar_url END,
    updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 3. HELPER FUNCTIONS (Pinned search_path, authenticated-only execute)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.current_dhaka_month()
RETURNS TEXT
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  SELECT to_char(now() AT TIME ZONE 'Asia/Dhaka', 'YYYY-MM');
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.super_admins sa
    WHERE sa.email = lower(COALESCE(auth.jwt() ->> 'email', ''))
  );
$$;

CREATE OR REPLACE FUNCTION public.is_mess_active(p_mess_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.messes m
    WHERE m.id = p_mess_id AND m.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_mess_member(p_mess_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.mess_members mm
    WHERE mm.mess_id = p_mess_id
      AND mm.user_id = auth.uid()
      AND mm.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.shares_mess_with(p_other_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.mess_members m1
    JOIN public.mess_members m2 ON m1.mess_id = m2.mess_id
    WHERE m1.user_id = auth.uid()
      AND m1.status = 'active'
      AND m2.user_id = p_other_user_id
  );
$$;

CREATE OR REPLACE FUNCTION public.get_effective_manager(p_mess_id UUID, p_month_key TEXT DEFAULT NULL)
RETURNS UUID
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_month TEXT := COALESCE(p_month_key, public.current_dhaka_month());
  v_manager UUID;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT mm.manager_user_id INTO v_manager
  FROM public.monthly_managers mm
  WHERE mm.mess_id = p_mess_id
    AND mm.month_key <= v_month
  ORDER BY mm.month_key DESC
  LIMIT 1;

  IF v_manager IS NULL THEN
    SELECT m.created_by INTO v_manager
    FROM public.messes m
    WHERE m.id = p_mess_id;
  END IF;

  RETURN v_manager;
END;
$$;

CREATE OR REPLACE FUNCTION public.is_current_manager(p_mess_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL
    AND public.is_mess_active(p_mess_id)
    AND public.get_effective_manager(p_mess_id, public.current_dhaka_month()) = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.generate_join_code()
RETURNS TEXT
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  chars TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code TEXT;
  i INT;
BEGIN
  LOOP
    code := 'MS-';
    FOR i IN 1..6 LOOP
      code := code || substr(chars, floor(random() * length(chars) + 1)::int, 1);
    END LOOP;
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.messes WHERE join_code = code);
  END LOOP;
  RETURN code;
END;
$$;

-- ----------------------------------------------------------------------------
-- 4. RPC WORKFLOW FUNCTIONS (Atomic, Secure Business Logic)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.register_mess(
  p_name TEXT,
  p_address TEXT,
  p_contact_phone TEXT,
  p_total_seats INTEGER DEFAULT 10,
  p_description TEXT DEFAULT ''
)
RETURNS public.messes
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_mess public.messes;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'লগইন করা প্রয়োজন।';
  END IF;

  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    v_uid,
    lower(COALESCE(auth.jwt() ->> 'email', '')),
    COALESCE(auth.jwt() -> 'user_metadata' ->> 'full_name', auth.jwt() -> 'user_metadata' ->> 'name', 'Member')
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.messes (name, address, contact_phone, total_seats, description, join_code, status, created_by)
  VALUES (
    trim(p_name),
    trim(COALESCE(p_address, '')),
    trim(COALESCE(p_contact_phone, '')),
    GREATEST(1, LEAST(500, COALESCE(p_total_seats, 10))),
    trim(COALESCE(p_description, '')),
    public.generate_join_code(),
    'pending',
    v_uid
  )
  RETURNING * INTO v_mess;

  INSERT INTO public.mess_members (mess_id, user_id, status, room_no)
  VALUES (v_mess.id, v_uid, 'active', 'ম্যানেজার');

  RETURN v_mess;
END;
$$;

CREATE OR REPLACE FUNCTION public.request_join_mess(
  p_join_code TEXT,
  p_room_no TEXT DEFAULT '',
  p_phone TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_mess public.messes;
  v_existing public.mess_members;
  v_profile public.profiles;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'লগইন করা প্রয়োজন।';
  END IF;

  IF trim(COALESCE(p_phone, '')) <> '' THEN
    UPDATE public.profiles SET phone = trim(p_phone), updated_at = now() WHERE id = v_uid;
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid;

  SELECT * INTO v_mess
  FROM public.messes
  WHERE upper(join_code) = upper(trim(p_join_code));

  IF v_mess.id IS NULL THEN
    RAISE EXCEPTION 'এই ইনভাইট কোডে কোনো মেস পাওয়া যায়নি। কোডটি আবার যাচাই করুন।';
  END IF;

  IF v_mess.status <> 'active' THEN
    RAISE EXCEPTION 'এই মেসটি এখনো অ্যাডমিন দ্বারা অ্যাক্টিভ করা হয়নি।';
  END IF;

  SELECT * INTO v_existing
  FROM public.mess_members
  WHERE mess_id = v_mess.id AND user_id = v_uid;

  IF v_existing.id IS NOT NULL THEN
    IF v_existing.status = 'active' THEN
      RAISE EXCEPTION 'আপনি ইতোমধ্যেই এই মেসের সদস্য।';
    ELSIF v_existing.status = 'pending' THEN
      RAISE EXCEPTION 'আপনার যোগদানের অনুরোধ ইতোমধ্যেই পাঠানো হয়েছে। ম্যানেজারের অ্যাপ্রুভালের অপেক্ষায় আছে।';
    ELSE
      UPDATE public.mess_members
      SET status = 'pending', room_no = trim(COALESCE(p_room_no, '')), joined_at = now()
      WHERE id = v_existing.id;
    END IF;
  ELSE
    INSERT INTO public.mess_members (mess_id, user_id, status, room_no)
    VALUES (v_mess.id, v_uid, 'pending', trim(COALESCE(p_room_no, '')));
  END IF;

  INSERT INTO public.notifications (mess_id, title, message, priority, is_pinned, is_system, created_by)
  VALUES (
    v_mess.id,
    'নতুন সদস্যের যোগদানের অনুরোধ',
    COALESCE(v_profile.full_name, 'একজন ব্যবহারকারী') || ' (' || COALESCE(v_profile.email, '') || ') মেসে যোগ দিতে চান। সদস্য ট্যাব থেকে অ্যাপ্রুভ করুন।',
    'important',
    false,
    true,
    v_uid
  );

  RETURN jsonb_build_object('mess_id', v_mess.id, 'mess_name', v_mess.name, 'status', 'pending');
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_review_mess(
  p_mess_id UUID,
  p_decision TEXT,
  p_note TEXT DEFAULT ''
)
RETURNS public.messes
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_mess public.messes;
  v_cur_month TEXT := public.current_dhaka_month();
BEGIN
  IF NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'শুধুমাত্র সুপার অ্যাডমিন এই কাজটি করতে পারবেন।';
  END IF;

  IF p_decision NOT IN ('active', 'rejected', 'suspended', 'pending') THEN
    RAISE EXCEPTION 'অবৈধ স্ট্যাটাস।';
  END IF;

  UPDATE public.messes
  SET
    status = p_decision,
    admin_note = trim(COALESCE(p_note, '')),
    approved_by = CASE WHEN p_decision = 'active' THEN auth.uid() ELSE approved_by END,
    approved_at = CASE WHEN p_decision = 'active' THEN now() ELSE approved_at END,
    updated_at = now()
  WHERE id = p_mess_id
  RETURNING * INTO v_mess;

  IF v_mess.id IS NULL THEN
    RAISE EXCEPTION 'মেস পাওয়া যায়নি।';
  END IF;

  IF p_decision = 'active' THEN
    INSERT INTO public.monthly_managers (mess_id, month_key, manager_user_id, assigned_by, note)
    VALUES (v_mess.id, v_cur_month, v_mess.created_by, auth.uid(), 'মেস অ্যাক্টিভেশনের সাথে প্রাথমিক ম্যানেজার')
    ON CONFLICT (mess_id, month_key) DO NOTHING;

    INSERT INTO public.notifications (mess_id, title, message, priority, is_pinned, is_system, created_by)
    VALUES (
      v_mess.id,
      'অভিনন্দন! আপনার মেস অ্যাক্টিভ হয়েছে',
      v_mess.name || ' সফলভাবে অ্যাডমিন দ্বারা অ্যাপ্রুভ হয়েছে। এখন থেকে মিল, বাজার, জমা, বিল ও পরবর্তী মাসের ম্যানেজার সবকিছু পরিচালনা করা যাবে।',
      'important',
      true,
      true,
      auth.uid()
    );
  END IF;

  RETURN v_mess;
END;
$$;

CREATE OR REPLACE FUNCTION public.assign_monthly_manager(
  p_mess_id UUID,
  p_target_month TEXT,
  p_new_manager_id UUID,
  p_note TEXT DEFAULT ''
)
RETURNS public.monthly_managers
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_cur_month TEXT := public.current_dhaka_month();
  v_row public.monthly_managers;
  v_new_name TEXT;
  v_assigner_name TEXT;
BEGIN
  IF NOT (public.is_current_manager(p_mess_id) OR public.is_super_admin()) THEN
    RAISE EXCEPTION 'শুধুমাত্র বর্তমান মাসের ম্যানেজার পরবর্তী মাসের ম্যানেজার নির্ধারণ করতে পারবেন।';
  END IF;

  IF p_target_month !~ '^\d{4}-(0[1-9]|1[0-2])$' THEN
    RAISE EXCEPTION 'সঠিক মাস (YYYY-MM) নির্বাচন করুন।';
  END IF;

  IF p_target_month < v_cur_month AND NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'অতীতের মাসের ম্যানেজার পরিবর্তন করা যাবে না।';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.mess_members
    WHERE mess_id = p_mess_id AND user_id = p_new_manager_id AND status = 'active'
  ) THEN
    RAISE EXCEPTION 'নির্বাচিত ব্যক্তি এই মেসের সক্রিয় সদস্য নন।';
  END IF;

  INSERT INTO public.monthly_managers (mess_id, month_key, manager_user_id, assigned_by, note, assigned_at)
  VALUES (p_mess_id, p_target_month, p_new_manager_id, auth.uid(), trim(COALESCE(p_note, '')), now())
  ON CONFLICT (mess_id, month_key) DO UPDATE SET
    manager_user_id = EXCLUDED.manager_user_id,
    assigned_by = EXCLUDED.assigned_by,
    note = EXCLUDED.note,
    assigned_at = now()
  RETURNING * INTO v_row;

  SELECT full_name INTO v_new_name FROM public.profiles WHERE id = p_new_manager_id;
  SELECT full_name INTO v_assigner_name FROM public.profiles WHERE id = auth.uid();

  INSERT INTO public.notifications (mess_id, title, message, priority, is_pinned, is_system, created_by)
  VALUES (
    p_mess_id,
    'ম্যানেজার নির্ধারণ (' || p_target_month || ')',
    COALESCE(v_new_name, 'সদস্য') || '-কে ' || p_target_month || ' মাসের ম্যানেজার হিসেবে নির্ধারণ করেছেন ' || COALESCE(v_assigner_name, 'বর্তমান ম্যানেজার') || '।',
    'important',
    true,
    true,
    auth.uid()
  );

  RETURN v_row;
END;
$$;

CREATE OR REPLACE FUNCTION public.review_join_request(
  p_member_row_id UUID,
  p_approve BOOLEAN
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_member public.mess_members;
  v_profile public.profiles;
BEGIN
  SELECT * INTO v_member FROM public.mess_members WHERE id = p_member_row_id;
  IF v_member.id IS NULL THEN
    RAISE EXCEPTION 'অনুরোধটি পাওয়া যায়নি।';
  END IF;

  IF NOT (public.is_current_manager(v_member.mess_id) OR public.is_super_admin()) THEN
    RAISE EXCEPTION 'শুধুমাত্র বর্তমান ম্যানেজার সদস্য অ্যাপ্রুভ করতে পারবেন।';
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_member.user_id;

  IF p_approve THEN
    UPDATE public.mess_members SET status = 'active' WHERE id = p_member_row_id;
    INSERT INTO public.notifications (mess_id, title, message, priority, is_pinned, is_system, created_by)
    VALUES (
      v_member.mess_id,
      'নতুন সদস্য যুক্ত হয়েছেন',
      COALESCE(v_profile.full_name, 'নতুন সদস্য') || ' মেসে যুক্ত হয়েছেন। সবাইকে স্বাগতম!',
      'normal',
      false,
      true,
      auth.uid()
    );
    RETURN jsonb_build_object('status', 'active');
  ELSE
    DELETE FROM public.mess_members WHERE id = p_member_row_id AND status = 'pending';
    RETURN jsonb_build_object('status', 'rejected');
  END IF;
END;
$$;

-- Restrict function execution to authenticated users only (revoke PUBLIC/anon)
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.current_dhaka_month() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_super_admin() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_mess_active(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_mess_member(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.shares_mess_with(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_effective_manager(UUID, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_current_manager(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.generate_join_code() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.register_mess(TEXT, TEXT, TEXT, INTEGER, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.request_join_mess(TEXT, TEXT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_review_mess(UUID, TEXT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.assign_monthly_manager(UUID, TEXT, UUID, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.review_join_request(UUID, BOOLEAN) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.current_dhaka_month() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_mess_active(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_mess_member(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.shares_mess_with(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_effective_manager(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_current_manager(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.register_mess(TEXT, TEXT, TEXT, INTEGER, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.request_join_mess(TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_review_mess(UUID, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.assign_monthly_manager(UUID, TEXT, UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.review_join_request(UUID, BOOLEAN) TO authenticated;

-- Explicit table grants (authenticated only; anon has zero table access)
GRANT USAGE ON SCHEMA public TO authenticated;
REVOKE ALL ON TABLE
  public.super_admins,
  public.profiles,
  public.messes,
  public.mess_members,
  public.monthly_managers,
  public.meals,
  public.bazar_expenses,
  public.deposits,
  public.fixed_expenses,
  public.notifications,
  public.notification_reads
FROM anon;

GRANT SELECT ON TABLE public.super_admins TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO authenticated;
GRANT SELECT, UPDATE ON TABLE public.messes TO authenticated;
GRANT SELECT, UPDATE, DELETE ON TABLE public.mess_members TO authenticated;
GRANT SELECT ON TABLE public.monthly_managers TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.meals TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.bazar_expenses TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.deposits TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.fixed_expenses TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.notifications TO authenticated;
GRANT SELECT, INSERT ON TABLE public.notification_reads TO authenticated;

-- ----------------------------------------------------------------------------
-- 5. ENABLE ROW LEVEL SECURITY (RLS) ON ALL TABLES
-- ----------------------------------------------------------------------------

ALTER TABLE public.super_admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mess_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monthly_managers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bazar_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deposits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fixed_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_reads ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- 6. RLS POLICIES (Using (select auth.uid()) initplan optimization)
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS "super_admins_select_own" ON public.super_admins;
CREATE POLICY "super_admins_select_own" ON public.super_admins
  FOR SELECT TO authenticated
  USING (email = lower(COALESCE((select auth.jwt()) ->> 'email', '')));

DROP POLICY IF EXISTS "profiles_select" ON public.profiles;
CREATE POLICY "profiles_select" ON public.profiles
  FOR SELECT TO authenticated
  USING (
    id = (select auth.uid())
    OR public.is_super_admin()
    OR public.shares_mess_with(id)
  );

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (id = (select auth.uid()));

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = (select auth.uid()))
  WITH CHECK (id = (select auth.uid()));

DROP POLICY IF EXISTS "messes_select" ON public.messes;
CREATE POLICY "messes_select" ON public.messes
  FOR SELECT TO authenticated
  USING (
    created_by = (select auth.uid())
    OR public.is_super_admin()
    OR EXISTS (
      SELECT 1 FROM public.mess_members mm
      WHERE mm.mess_id = public.messes.id AND mm.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS "messes_update_manager_or_admin" ON public.messes;
CREATE POLICY "messes_update_manager_or_admin" ON public.messes
  FOR UPDATE TO authenticated
  USING (public.is_current_manager(id) OR public.is_super_admin())
  WITH CHECK (public.is_current_manager(id) OR public.is_super_admin());

DROP POLICY IF EXISTS "mess_members_select" ON public.mess_members;
CREATE POLICY "mess_members_select" ON public.mess_members
  FOR SELECT TO authenticated
  USING (
    user_id = (select auth.uid())
    OR public.is_mess_member(mess_id)
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS "mess_members_update_manager" ON public.mess_members;
CREATE POLICY "mess_members_update_manager" ON public.mess_members
  FOR UPDATE TO authenticated
  USING (public.is_current_manager(mess_id) OR public.is_super_admin())
  WITH CHECK (public.is_current_manager(mess_id) OR public.is_super_admin());

DROP POLICY IF EXISTS "mess_members_delete_manager" ON public.mess_members;
CREATE POLICY "mess_members_delete_manager" ON public.mess_members
  FOR DELETE TO authenticated
  USING (public.is_current_manager(mess_id) OR public.is_super_admin());

DROP POLICY IF EXISTS "monthly_managers_select" ON public.monthly_managers;
CREATE POLICY "monthly_managers_select" ON public.monthly_managers
  FOR SELECT TO authenticated
  USING (public.is_mess_member(mess_id) OR public.is_super_admin());

DROP POLICY IF EXISTS "meals_select" ON public.meals;
CREATE POLICY "meals_select" ON public.meals
  FOR SELECT TO authenticated
  USING (public.is_mess_member(mess_id) OR public.is_super_admin());

DROP POLICY IF EXISTS "meals_insert" ON public.meals;
CREATE POLICY "meals_insert" ON public.meals
  FOR INSERT TO authenticated
  WITH CHECK (public.is_current_manager(mess_id));

DROP POLICY IF EXISTS "meals_update" ON public.meals;
CREATE POLICY "meals_update" ON public.meals
  FOR UPDATE TO authenticated
  USING (public.is_current_manager(mess_id))
  WITH CHECK (public.is_current_manager(mess_id));

DROP POLICY IF EXISTS "meals_delete" ON public.meals;
CREATE POLICY "meals_delete" ON public.meals
  FOR DELETE TO authenticated
  USING (public.is_current_manager(mess_id));

DROP POLICY IF EXISTS "bazar_select" ON public.bazar_expenses;
CREATE POLICY "bazar_select" ON public.bazar_expenses
  FOR SELECT TO authenticated
  USING (public.is_mess_member(mess_id) OR public.is_super_admin());

DROP POLICY IF EXISTS "bazar_insert" ON public.bazar_expenses;
CREATE POLICY "bazar_insert" ON public.bazar_expenses
  FOR INSERT TO authenticated
  WITH CHECK (public.is_current_manager(mess_id));

DROP POLICY IF EXISTS "bazar_update" ON public.bazar_expenses;
CREATE POLICY "bazar_update" ON public.bazar_expenses
  FOR UPDATE TO authenticated
  USING (public.is_current_manager(mess_id))
  WITH CHECK (public.is_current_manager(mess_id));

DROP POLICY IF EXISTS "bazar_delete" ON public.bazar_expenses;
CREATE POLICY "bazar_delete" ON public.bazar_expenses
  FOR DELETE TO authenticated
  USING (public.is_current_manager(mess_id));

DROP POLICY IF EXISTS "deposits_select" ON public.deposits;
CREATE POLICY "deposits_select" ON public.deposits
  FOR SELECT TO authenticated
  USING (public.is_mess_member(mess_id) OR public.is_super_admin());

DROP POLICY IF EXISTS "deposits_insert" ON public.deposits;
CREATE POLICY "deposits_insert" ON public.deposits
  FOR INSERT TO authenticated
  WITH CHECK (public.is_current_manager(mess_id));

DROP POLICY IF EXISTS "deposits_update" ON public.deposits;
CREATE POLICY "deposits_update" ON public.deposits
  FOR UPDATE TO authenticated
  USING (public.is_current_manager(mess_id))
  WITH CHECK (public.is_current_manager(mess_id));

DROP POLICY IF EXISTS "deposits_delete" ON public.deposits;
CREATE POLICY "deposits_delete" ON public.deposits
  FOR DELETE TO authenticated
  USING (public.is_current_manager(mess_id));

DROP POLICY IF EXISTS "fixed_select" ON public.fixed_expenses;
CREATE POLICY "fixed_select" ON public.fixed_expenses
  FOR SELECT TO authenticated
  USING (public.is_mess_member(mess_id) OR public.is_super_admin());

DROP POLICY IF EXISTS "fixed_insert" ON public.fixed_expenses;
CREATE POLICY "fixed_insert" ON public.fixed_expenses
  FOR INSERT TO authenticated
  WITH CHECK (public.is_current_manager(mess_id));

DROP POLICY IF EXISTS "fixed_update" ON public.fixed_expenses;
CREATE POLICY "fixed_update" ON public.fixed_expenses
  FOR UPDATE TO authenticated
  USING (public.is_current_manager(mess_id))
  WITH CHECK (public.is_current_manager(mess_id));

DROP POLICY IF EXISTS "fixed_delete" ON public.fixed_expenses;
CREATE POLICY "fixed_delete" ON public.fixed_expenses
  FOR DELETE TO authenticated
  USING (public.is_current_manager(mess_id));

DROP POLICY IF EXISTS "notifications_select" ON public.notifications;
CREATE POLICY "notifications_select" ON public.notifications
  FOR SELECT TO authenticated
  USING (public.is_mess_member(mess_id) OR public.is_super_admin());

DROP POLICY IF EXISTS "notifications_insert" ON public.notifications;
CREATE POLICY "notifications_insert" ON public.notifications
  FOR INSERT TO authenticated
  WITH CHECK (public.is_current_manager(mess_id) OR public.is_super_admin());

DROP POLICY IF EXISTS "notifications_update" ON public.notifications;
CREATE POLICY "notifications_update" ON public.notifications
  FOR UPDATE TO authenticated
  USING (public.is_current_manager(mess_id) OR public.is_super_admin())
  WITH CHECK (public.is_current_manager(mess_id) OR public.is_super_admin());

DROP POLICY IF EXISTS "notifications_delete" ON public.notifications;
CREATE POLICY "notifications_delete" ON public.notifications
  FOR DELETE TO authenticated
  USING (public.is_current_manager(mess_id) OR public.is_super_admin());

DROP POLICY IF EXISTS "notification_reads_select" ON public.notification_reads;
CREATE POLICY "notification_reads_select" ON public.notification_reads
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "notification_reads_insert" ON public.notification_reads;
CREATE POLICY "notification_reads_insert" ON public.notification_reads
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

-- ----------------------------------------------------------------------------
-- 7. SUPER ADMIN EMAIL
-- ----------------------------------------------------------------------------

INSERT INTO public.super_admins (email)
VALUES ('itramjanislam@gmail.com')
ON CONFLICT (email) DO NOTHING;

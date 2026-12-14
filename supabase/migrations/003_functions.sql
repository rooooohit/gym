-- ============================================================================
-- IRON FORCE FITNESS CLUB - RPC Functions for Safe Public Joining & Payments
-- ============================================================================

-- 1. Public Online Joining RPC (creates member + initial payment atomically)
create or replace function public.public_online_joining(
  p_full_name text,
  p_phone text,
  p_email text,
  p_age integer,
  p_gender text,
  p_address text,
  p_fitness_goal text,
  p_plan_id text,
  p_duration_months integer,
  p_joining_date date,
  p_payment_method text,
  p_payment_status text default 'completed'
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan public.membership_plans%rowtype;
  v_member_id text;
  v_member_code text;
  v_qr_token text;
  v_expiry_date date;
  v_amount integer;
  v_payment_id text;
  v_receipt_no text;
  v_seq integer;
begin
  if length(trim(coalesce(p_full_name, ''))) < 2 then
    raise exception 'Valid full name is required';
  end if;
  if p_age < 14 or p_age > 100 then
    raise exception 'Age must be between 14 and 100';
  end if;

  select * into v_plan from public.membership_plans where id = p_plan_id and is_active = true;
  if not found then
    raise exception 'Selected membership plan is invalid or inactive';
  end if;

  v_member_id := 'mem-' || replace(gen_random_uuid()::text, '-', '');
  select coalesce(count(*), 0) + 1 into v_seq from public.members;
  v_member_code := 'IFF-' || to_char(current_date, 'YYYY') || '-' || lpad(v_seq::text, 4, '0');
  v_qr_token := encode(extensions.gen_random_bytes(12), 'hex');

  v_expiry_date := (p_joining_date + make_interval(months => greatest(1, p_duration_months)))::date;
  v_amount := v_plan.price_monthly * greatest(1, p_duration_months);

  insert into public.members (
    id, member_code, qr_token, full_name, phone, email, age, gender, address,
    fitness_goal, plan_id, joining_date, expiry_date, status, payment_status, is_demo
  ) values (
    v_member_id, v_member_code, v_qr_token, trim(p_full_name), trim(p_phone), lower(trim(p_email)),
    p_age, p_gender, trim(p_address), coalesce(nullif(trim(p_fitness_goal), ''), 'General Fitness'),
    v_plan.id, p_joining_date, v_expiry_date,
    case when p_payment_status = 'completed' then 'active' else 'pending' end,
    case when p_payment_status = 'completed' then 'paid' else 'pending' end,
    false
  );

  v_payment_id := 'pay-' || replace(gen_random_uuid()::text, '-', '');
  v_receipt_no := 'RCP-' || to_char(current_date, 'YYYY') || '-' || lpad((floor(random() * 90000 + 10000))::int::text, 5, '0');

  insert into public.payments (
    id, receipt_number, member_id, plan_id, amount, payment_method, payment_date,
    duration_months, payment_type, payment_status, previous_expiry_date, new_expiry_date,
    recorded_by_name, notes, is_demo
  ) values (
    v_payment_id, v_receipt_no, v_member_id, v_plan.id, v_amount, p_payment_method,
    p_joining_date, greatest(1, p_duration_months), 'new_joining', p_payment_status,
    null, v_expiry_date, 'Online Portal', 'Online self-registration', false
  );

  return jsonb_build_object(
    'member_id', v_member_id,
    'member_code', v_member_code,
    'qr_token', v_qr_token,
    'full_name', trim(p_full_name),
    'plan_name', v_plan.name,
    'amount', v_amount,
    'joining_date', p_joining_date,
    'expiry_date', v_expiry_date,
    'payment_status', case when p_payment_status = 'completed' then 'paid' else 'pending' end,
    'receipt_number', v_receipt_no
  );
end;
$$;

revoke all on function public.public_online_joining(text, text, text, integer, text, text, text, text, integer, date, text, text) from public;
grant execute on function public.public_online_joining(text, text, text, integer, text, text, text, text, integer, date, text, text) to anon, authenticated;

-- 2. Record Payment & Extend Membership Atomically (Append-only payments!)
create or replace function public.record_member_payment(
  p_member_id text,
  p_plan_id text,
  p_amount integer,
  p_payment_method text,
  p_payment_date date,
  p_duration_months integer,
  p_payment_type text default 'renewal',
  p_payment_status text default 'completed',
  p_notes text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_role text;
  v_actor_name text;
  v_member public.members%rowtype;
  v_new_expiry date;
  v_base_date date;
  v_payment_id text;
  v_receipt_no text;
begin
  v_uid := (select auth.uid());
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  v_role := private.current_user_role();
  if v_role not in ('owner', 'receptionist') then
    raise exception 'Unauthorized: only owner or receptionist can record payments';
  end if;

  select full_name into v_actor_name from public.user_profiles where id = v_uid;
  select * into v_member from public.members where id = p_member_id;
  if not found then
    raise exception 'Member not found';
  end if;

  if v_member.expiry_date >= p_payment_date then
    v_base_date := v_member.expiry_date;
  else
    v_base_date := p_payment_date;
  end if;

  v_new_expiry := (v_base_date + make_interval(months => greatest(1, p_duration_months)))::date;
  v_payment_id := 'pay-' || replace(gen_random_uuid()::text, '-', '');
  v_receipt_no := 'RCP-' || to_char(current_date, 'YYYY') || '-' || lpad((floor(random() * 90000 + 10000))::int::text, 5, '0');

  -- Append immutable payment record
  insert into public.payments (
    id, receipt_number, member_id, plan_id, amount, payment_method, payment_date,
    duration_months, payment_type, payment_status, previous_expiry_date, new_expiry_date,
    recorded_by_user_id, recorded_by_name, notes, is_demo
  ) values (
    v_payment_id, v_receipt_no, p_member_id, p_plan_id, p_amount, p_payment_method,
    p_payment_date, greatest(1, p_duration_months), p_payment_type, p_payment_status,
    v_member.expiry_date, v_new_expiry, v_uid, coalesce(v_actor_name, 'Desk Staff'),
    p_notes, false
  );

  if p_payment_status = 'completed' then
    update public.members
    set plan_id = p_plan_id,
        expiry_date = v_new_expiry,
        status = 'active',
        payment_status = 'paid'
    where id = p_member_id;

    insert into public.renewal_records (member_id, renewal_status, updated_at)
    values (p_member_id, 'renewed', now())
    on conflict (member_id) do update set renewal_status = 'renewed', updated_at = now();
  end if;

  return jsonb_build_object(
    'payment_id', v_payment_id,
    'receipt_number', v_receipt_no,
    'new_expiry_date', v_new_expiry
  );
end;
$$;

revoke all on function public.record_member_payment(text, text, integer, text, date, integer, text, text, text) from public, anon;
grant execute on function public.record_member_payment(text, text, integer, text, date, integer, text, text, text) to authenticated;

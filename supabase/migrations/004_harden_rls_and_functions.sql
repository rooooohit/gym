-- Applied live to Supabase: switches record_member_payment to SECURITY INVOKER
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
security invoker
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

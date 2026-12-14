import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function addMonthsToDate(dateStr: string, months: number): string {
  const [y, m, d] = dateStr.slice(0, 10).split('-').map(Number);
  const idx = m - 1 + months;
  const ty = y + Math.floor(idx / 12);
  const nm = ((idx % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(ty, nm + 1, 0)).getUTCDate();
  return `${String(ty).padStart(4, '0')}-${String(nm + 1).padStart(2, '0')}-${String(Math.min(d, lastDay)).padStart(2, '0')}`;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const admin = createClient(supabaseUrl, serviceRoleKey);

    const b = await req.json();
    const fullName = String(b.full_name || '').trim();
    const phone = String(b.phone || '').trim();
    const email = String(b.email || '').trim().toLowerCase();
    const age = Number(b.age) || 25;
    const gender = String(b.gender || 'Male');
    const address = String(b.address || 'Kanpur, Uttar Pradesh').trim();
    const fitnessGoal = String(b.fitness_goal || 'General Fitness').trim();
    const planId = String(b.plan_id || '');
    const durationMonths = Math.max(1, Number(b.duration_months) || 1);
    const joiningDate = String(b.joining_date || new Date().toISOString().slice(0, 10)).slice(0, 10);
    const paymentMethod = String(b.payment_method || 'UPI');
    const paymentStatus = String(b.payment_status || 'completed') === 'completed' ? 'completed' : 'pending';
    const password = String(b.password || '');

    if (fullName.length < 2 || phone.length < 6 || !email.includes('@') || !planId) {
      return new Response(JSON.stringify({ error: 'Full name, phone, email, and plan are required.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: plan, error: planErr } = await admin
      .from('membership_plans')
      .select('*')
      .eq('id', planId)
      .eq('is_active', true)
      .single();

    if (planErr || !plan) {
      return new Response(JSON.stringify({ error: 'Selected membership plan is invalid or inactive.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { count } = await admin.from('members').select('*', { count: 'exact', head: true });
    let seq = (count || 0) + 1;
    let memberCode = `IFF-${new Date().getFullYear()}-${String(seq).padStart(4, '0')}`;
    while (true) {
      const { data: dup } = await admin.from('members').select('id').eq('member_code', memberCode).maybeSingle();
      if (!dup) break;
      seq++;
      memberCode = `IFF-${new Date().getFullYear()}-${String(seq).padStart(4, '0')}`;
    }

    const memberId = `mem-${crypto.randomUUID().slice(0, 8)}`;
    const qrToken = `QR-${memberCode}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const expiryDate = addMonthsToDate(joiningDate, durationMonths);
    const amount = plan.price_monthly * durationMonths;

    // Optionally provision member Auth login
    let userId: string | null = null;
    const { data: existingProf } = await admin.from('user_profiles').select('id').eq('email', email).maybeSingle();
    if (existingProf?.id) {
      userId = existingProf.id;
    } else {
      const chosenPass = password.length >= 6 ? password : 'IronForce@2026';
      const { data: createdAuth } = await admin.auth.admin.createUser({
        email,
        password: chosenPass,
        email_confirm: true,
        app_metadata: { role: 'member' },
        user_metadata: { full_name: fullName, phone },
      });
      if (createdAuth?.user?.id) {
        userId = createdAuth.user.id;
        await admin.from('user_profiles').insert({
          id: userId,
          email,
          phone,
          full_name: fullName,
          role: 'member',
          is_active: true,
        });
      }
    }

    const memberRow = {
      id: memberId,
      user_id: userId,
      member_code: memberCode,
      qr_token: qrToken,
      full_name: fullName,
      phone,
      email,
      age,
      gender,
      address,
      fitness_goal: fitnessGoal,
      plan_id: plan.id,
      joining_date: joiningDate,
      expiry_date: expiryDate,
      status: paymentStatus === 'completed' ? 'active' : 'pending',
      payment_status: paymentStatus === 'completed' ? 'paid' : 'pending',
      allow_attendance_override: false,
      is_demo: false,
    };

    const { error: memErr } = await admin.from('members').insert(memberRow);
    if (memErr) throw memErr;

    const paymentId = `pay-${crypto.randomUUID().slice(0, 8)}`;
    const receiptNumber = `RCP-${new Date().getFullYear()}-${String(Math.floor(10000 + Math.random() * 89999))}`;
    const paymentRow = {
      id: paymentId,
      receipt_number: receiptNumber,
      member_id: memberId,
      plan_id: plan.id,
      amount,
      payment_method: paymentMethod,
      payment_date: joiningDate,
      duration_months: durationMonths,
      payment_type: 'new_joining',
      payment_status: paymentStatus,
      previous_expiry_date: null,
      new_expiry_date: expiryDate,
      recorded_by_name: 'Online Joining Portal',
      notes: 'Online self-registration',
      is_demo: false,
    };

    const { error: payErr } = await admin.from('payments').insert(paymentRow);
    if (payErr) throw payErr;

    return new Response(
      JSON.stringify({
        member: { ...memberRow, plan_name: plan.name, plan_price: plan.price_monthly, created_at: new Date().toISOString() },
        payment: { ...paymentRow, member_code: memberCode, member_name: fullName, member_phone: phone, plan_name: plan.name, created_at: new Date().toISOString() },
        defaultPasswordNote: password.length >= 6 ? 'Use the password you chose' : 'IronForce@2026',
      }),
      { status: 201, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

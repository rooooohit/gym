import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Droplets, Plus, Save, Trash2, Utensils } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import { useGymData } from '../context/GymDataContext';
import { gymService } from '../services/gymService';
import type { DietMealSlot } from '../types/gym';

const DEFAULT_MEALS: DietMealSlot[] = [
  { slot: 'Breakfast', timing: '7:30 AM', items: [{ food_item: 'Paneer Bhurji + Multigrain Toast', quantity: '120g + 2 slices', calories: '380 kcal' }] },
  { slot: 'Morning Snacks', timing: '11:00 AM', items: [{ food_item: 'Sprouts Chaat & Almonds', quantity: '1 bowl + 6 almonds', calories: '190 kcal' }] },
  { slot: 'Lunch', timing: '1:30 PM', items: [{ food_item: 'Grilled Chicken / Soya Curry + Dal + Roti', quantity: '150g + 2 rotis', calories: '520 kcal' }] },
  { slot: 'Evening Snacks', timing: '5:30 PM', items: [{ food_item: 'Banana + Peanut Butter / Black Coffee', quantity: '1 banana + 1 tbsp', calories: '210 kcal' }] },
  { slot: 'Dinner', timing: '8:30 PM', items: [{ food_item: 'Tandoori Paneer / Fish + Sauteed Veggies', quantity: '150g + 1 bowl', calories: '360 kcal' }] },
];

export function Screen09DietPlanPage() {
  const { session } = useAuth();
  const { dashboardData, refreshDashboard } = useGymData();
  const [searchParams] = useSearchParams();

  const members = dashboardData?.members || [];
  const dietPlans = dashboardData?.dietPlans || [];

  const assignedMembers = useMemo(
    () =>
      members.filter(
        (m) =>
          session?.user.role === 'owner' ||
          !session?.trainerProfileId ||
          m.trainer_id === session.trainerProfileId,
      ),
    [members, session],
  );

  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  const [title, setTitle] = useState('');
  const [waterTarget, setWaterTarget] = useState(4.0);
  const [nutritionNotes, setNutritionNotes] = useState('');
  const [meals, setMeals] = useState<DietMealSlot[]>(DEFAULT_MEALS);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const qp = searchParams.get('member');
    if (qp && assignedMembers.some((m) => m.id === qp)) {
      setSelectedMemberId(qp);
    } else if (!selectedMemberId && assignedMembers.length > 0) {
      setSelectedMemberId(assignedMembers[0].id);
    }
  }, [searchParams, assignedMembers, selectedMemberId]);

  const activeMember = assignedMembers.find((m) => m.id === selectedMemberId);
  const existingDiet = dietPlans.find((d) => d.member_id === activeMember?.id);

  useEffect(() => {
    if (!activeMember) return;
    if (existingDiet) {
      setTitle(existingDiet.title);
      setWaterTarget(existingDiet.daily_water_liters);
      setNutritionNotes(existingDiet.nutrition_notes);
      setMeals(JSON.parse(JSON.stringify(existingDiet.meals)));
    } else {
      setTitle(`${activeMember.full_name.split(' ')[0]}'s Personalized Nutrition Plan`);
      setWaterTarget(4.0);
      setNutritionNotes('Stay hydrated, hit daily protein goals, and avoid refined sugar.');
      setMeals(JSON.parse(JSON.stringify(DEFAULT_MEALS)));
    }
  }, [activeMember?.id, existingDiet?.id]);

  async function handleSaveDiet(e: React.FormEvent) {
    e.preventDefault();
    if (!activeMember) return;
    setSaving(true);
    setFeedback(null);
    try {
      await gymService.saveDietPlan({
        id: existingDiet?.id,
        member_id: activeMember.id,
        trainer_id: session?.trainerProfileId || activeMember.trainer_id || 'trn-1',
        title,
        daily_water_liters: Number(waterTarget),
        nutrition_notes: nutritionNotes,
        meals,
      });
      setFeedback(`Diet plan saved for ${activeMember.full_name}. Member can now view it in Workout & Diet Plan.`);
      await refreshDashboard();
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell
      screenNumber={9}
      title="Personalized Diet Plan Builder"
      subtitle="Create & update Indian nutrition schedules for assigned members (instantly visible to members)"
    >
      <form onSubmit={handleSaveDiet} className="space-y-6">
        {feedback && (
          <div className="rounded-2xl bg-[#39FF14]/10 border border-[#39FF14]/45 px-5 py-3.5 flex items-center gap-2 text-sm text-[#39FF14]">
            <CheckCircle2 className="h-5 w-5" />
            <span>{feedback}</span>
          </div>
        )}

        {/* Member Selector & Summary */}
        <div className="rounded-3xl bg-[#11131a] border border-white/10 p-6 grid md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-4">
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
              Select Assigned Member
            </label>
            <select
              value={activeMember?.id || ''}
              onChange={(e) => setSelectedMemberId(e.target.value)}
              className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2.5 text-sm text-white focus:border-[#39FF14] focus:outline-none"
            >
              {assignedMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.full_name} ({m.member_code}) — {m.fitness_goal}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4">
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
              Diet Plan Title
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2.5 text-sm text-white focus:border-[#39FF14] focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5 flex items-center gap-1">
              <Droplets className="h-3.5 w-3.5 text-cyan-400" /> Water (L/day)
            </label>
            <input
              type="number"
              step="0.5"
              min={1}
              max={10}
              value={waterTarget}
              onChange={(e) => setWaterTarget(Number(e.target.value))}
              className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2.5 text-sm font-bold text-cyan-300 focus:border-[#39FF14] focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={saving || !activeMember}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#39FF14] py-3 px-4 text-xs font-black uppercase text-black cursor-pointer disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Diet Plan'}
            </button>
          </div>

          <div className="md:col-span-12">
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
              Nutrition Notes &amp; Macro Guidelines
            </label>
            <input
              value={nutritionNotes}
              onChange={(e) => setNutritionNotes(e.target.value)}
              className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-4 py-2.5 text-sm text-white focus:border-[#39FF14] focus:outline-none"
            />
          </div>
        </div>

        {/* 5 Meal Slots */}
        <div className="grid md:grid-cols-2 gap-5">
          {meals.map((meal, mIdx) => (
            <div key={meal.slot} className="rounded-3xl bg-[#11131a] border border-white/10 p-5 space-y-4">
              <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
                <h3 className="font-display font-bold text-[#39FF14] flex items-center gap-2">
                  <Utensils className="h-4 w-4" /> {meal.slot}
                </h3>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-zinc-400">Timing:</span>
                  <input
                    value={meal.timing}
                    onChange={(e) => {
                      const next = [...meals];
                      next[mIdx].timing = e.target.value;
                      setMeals(next);
                    }}
                    className="w-32 rounded-lg bg-[#090a0e] border border-white/15 px-2.5 py-1 text-xs text-white"
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                {meal.items.map((item, iIdx) => (
                  <div key={iIdx} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      value={item.food_item}
                      onChange={(e) => {
                        const next = [...meals];
                        next[mIdx].items[iIdx].food_item = e.target.value;
                        setMeals(next);
                      }}
                      placeholder="Food item"
                      className="col-span-5 rounded-lg bg-[#090a0e] border border-white/15 px-2.5 py-2 text-xs text-white"
                    />
                    <input
                      value={item.quantity}
                      onChange={(e) => {
                        const next = [...meals];
                        next[mIdx].items[iIdx].quantity = e.target.value;
                        setMeals(next);
                      }}
                      placeholder="Quantity"
                      className="col-span-4 rounded-lg bg-[#090a0e] border border-white/15 px-2.5 py-2 text-xs text-white"
                    />
                    <input
                      value={item.calories || ''}
                      onChange={(e) => {
                        const next = [...meals];
                        next[mIdx].items[iIdx].calories = e.target.value;
                        setMeals(next);
                      }}
                      placeholder="kcal"
                      className="col-span-2 rounded-lg bg-[#090a0e] border border-white/15 px-2 py-2 text-xs text-[#39FF14]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const next = [...meals];
                        next[mIdx].items = next[mIdx].items.filter((_, idx) => idx !== iIdx);
                        setMeals(next);
                      }}
                      className="col-span-1 text-red-400 hover:text-red-300 justify-self-center cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  const next = [...meals];
                  next[mIdx].items.push({ food_item: '', quantity: '', calories: '' });
                  setMeals(next);
                }}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#39FF14] hover:underline cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Add Food Item
              </button>
            </div>
          ))}
        </div>
      </form>
    </AppShell>
  );
}

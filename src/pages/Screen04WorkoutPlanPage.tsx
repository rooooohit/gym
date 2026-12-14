import { useEffect, useMemo, useState } from 'react';
import { Award, Droplets, Dumbbell, Lock, Target, Utensils } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { SmartImage } from '../components/SmartImage';
import { TiltCard } from '../components/Tilt';
import { useAuth } from '../context/AuthContext';
import { useGymData } from '../context/GymDataContext';
import { formatDateDisplay } from '../utils/gymLogic';

export function Screen04WorkoutPlanPage() {
  const { session } = useAuth();
  const { dashboardData } = useGymData();

  const members = dashboardData?.members || [];
  const trainers = dashboardData?.trainers || [];
  const workoutPlans = dashboardData?.workoutPlans || [];
  const dietPlans = dashboardData?.dietPlans || [];

  const isMemberRole = session?.user.role === 'member';
  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'workout' | 'diet'>('workout');
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);

  useEffect(() => {
    if (isMemberRole && session?.memberProfileId) {
      setSelectedMemberId(session.memberProfileId);
    } else if (!selectedMemberId && members.length > 0) {
      const firstWithPlan = members.find((m) => workoutPlans.some((w) => w.member_id === m.id));
      setSelectedMemberId(firstWithPlan?.id || members[0].id);
    }
  }, [isMemberRole, session, members, workoutPlans, selectedMemberId]);

  const activeMember = members.find((m) => m.id === selectedMemberId) || members[0];
  const workoutPlan = useMemo(
    () => workoutPlans.find((w) => w.member_id === activeMember?.id),
    [workoutPlans, activeMember],
  );
  const dietPlan = useMemo(
    () => dietPlans.find((d) => d.member_id === activeMember?.id),
    [dietPlans, activeMember],
  );

  const assignedTrainer = trainers.find(
    (t) => t.id === (workoutPlan?.trainer_id || activeMember?.trainer_id),
  );

  const scheduleDays = workoutPlan?.weekly_schedule || [];
  const activeDay = scheduleDays[selectedDayIdx] || scheduleDays[0];

  return (
    <AppShell
      screenNumber={4}
      title="Personalized Workout & Diet Plan"
      subtitle="Trainer-authored programming • View your daily split, exercises, and nutrition targets"
    >
      <div className="space-y-6">
        {/* Top Controls + Read-only Notice */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#11131a] border border-white/10 p-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('workout')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                activeTab === 'workout'
                  ? 'bg-[#39FF14] text-black'
                  : 'bg-white/5 text-zinc-300 hover:text-white'
              }`}
            >
              <Dumbbell className="h-4 w-4" />
              Workout Plan
            </button>
            <button
              onClick={() => setActiveTab('diet')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                activeTab === 'diet'
                  ? 'bg-[#39FF14] text-black'
                  : 'bg-white/5 text-zinc-300 hover:text-white'
              }`}
            >
              <Utensils className="h-4 w-4" />
              Assigned Diet Plan
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!isMemberRole && members.length > 0 && (
              <select
                value={activeMember?.id || ''}
                onChange={(e) => {
                  setSelectedMemberId(e.target.value);
                  setSelectedDayIdx(0);
                }}
                className="rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2 text-xs text-white focus:border-[#39FF14] focus:outline-none"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.full_name} ({m.member_code})
                  </option>
                ))}
              </select>
            )}
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 border border-white/10 px-3 py-1.5 text-[11px] text-zinc-400">
              <Lock className="h-3.5 w-3.5 text-[#39FF14]" />
              Trainer-Managed (Read-Only View)
            </span>
          </div>
        </div>

        {/* Assigned Trainer & Goal Overview */}
        <div className="grid lg:grid-cols-12 gap-5">
          <TiltCard
            maxTilt={7}
            scale={1.015}
            className="lg:col-span-5 rounded-3xl bg-[#11131a] border border-white/10 p-5 flex items-center gap-4"
          >
            {assignedTrainer ? (
              <>
                <SmartImage
                  src={assignedTrainer.photo_url}
                  alt={assignedTrainer.name}
                  className="h-20 w-20 rounded-2xl object-cover border border-[#39FF14]/40 shrink-0 tilt-pop-sm"
                />
                <div className="tilt-pop-sm">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#39FF14]">
                    Assigned Trainer
                  </span>
                  <h3 className="font-display text-lg font-extrabold text-white">{assignedTrainer.name}</h3>
                  <p className="text-xs text-zinc-300">{assignedTrainer.specialization}</p>
                  <p className="text-[11px] text-zinc-400 mt-1">{assignedTrainer.qualification}</p>
                </div>
              </>
            ) : (
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#39FF14]">
                  Assigned Trainer
                </span>
                <p className="mt-1 text-sm text-zinc-300">
                  General Floor Guidance — Ask Reception or Owner to assign a 1-on-1 coach.
                </p>
              </div>
            )}
          </TiltCard>

          <div className="lg:col-span-7 rounded-3xl bg-[#11131a] border border-white/10 p-5 grid sm:grid-cols-3 gap-4 items-center">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-zinc-400 flex items-center gap-1">
                <Target className="h-3.5 w-3.5 text-[#39FF14]" /> Fitness Goal
              </p>
              <p className="font-bold text-white text-sm mt-1">
                {workoutPlan?.fitness_goal || activeMember?.fitness_goal || 'General Fitness'}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-zinc-400 flex items-center gap-1">
                <Award className="h-3.5 w-3.5 text-[#39FF14]" /> Workout Category
              </p>
              <p className="font-bold text-white text-sm mt-1">
                {workoutPlan?.category || 'Strength & Conditioning'}
              </p>
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-zinc-400">Block Progress</span>
                <span className="font-bold text-[#39FF14]">{workoutPlan?.progress_percent ?? 0}%</span>
              </div>
              <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-[#39FF14] rounded-full transition-all"
                  style={{ width: `${workoutPlan?.progress_percent ?? 0}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {activeTab === 'workout' ? (
          workoutPlan ? (
            <div className="space-y-5">
              <div className="rounded-3xl bg-[#11131a] border border-white/10 p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-black text-white">{workoutPlan.title}</h2>
                    <p className="mt-1 text-xs text-zinc-400">
                      Last updated {formatDateDisplay(workoutPlan.updated_at)} • Coach Notes: {workoutPlan.progress_notes}
                    </p>
                  </div>
                </div>

                {/* Weekly Schedule Tabs */}
                <div className="flex flex-wrap gap-2">
                  {scheduleDays.map((day, idx) => (
                    <button
                      key={day.day + idx}
                      onClick={() => setSelectedDayIdx(idx)}
                      className={`rounded-xl px-4 py-2.5 text-xs font-bold transition cursor-pointer ${
                        selectedDayIdx === idx
                          ? 'bg-[#39FF14] text-black'
                          : 'bg-[#181b25] border border-white/10 text-zinc-300 hover:text-white'
                      }`}
                    >
                      <span className="block">{day.day}</span>
                      <span className="text-[10px] opacity-80 font-medium">{day.focus}</span>
                    </button>
                  ))}
                </div>

                {/* Daily Exercises */}
                {activeDay && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-[#39FF14]">
                      Daily Schedule: {activeDay.day} — {activeDay.focus}
                    </h3>
                    <div className="grid md:grid-cols-2 gap-4">
                      {activeDay.exercises.map((ex, idx) => (
                        <div
                          key={idx}
                          className="rounded-2xl bg-[#0a0b0f] border border-white/10 p-4 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="font-display font-bold text-white">{ex.name}</h4>
                            <span className="rounded-lg bg-[#39FF14]/15 px-2.5 py-1 text-[11px] font-bold text-[#39FF14]">
                              {ex.sets} × {ex.reps}
                            </span>
                          </div>
                          <p className="text-xs text-zinc-400">Rest: {ex.rest}</p>
                          <p className="text-xs text-zinc-300 leading-relaxed">{ex.instructions}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-3xl bg-[#11131a] border border-white/10 p-10 text-center space-y-2">
              <Dumbbell className="h-10 w-10 text-zinc-600 mx-auto" />
              <h3 className="font-display text-lg font-bold text-white">No Workout Plan Assigned Yet</h3>
              <p className="text-sm text-zinc-400">
                Your trainer can create and assign your personalized split from the Trainer Panel.
              </p>
            </div>
          )
        ) : dietPlan ? (
          <div className="rounded-3xl bg-[#11131a] border border-white/10 p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <h2 className="font-display text-2xl font-black text-white">{dietPlan.title}</h2>
                <p className="text-xs text-zinc-400 mt-1">{dietPlan.nutrition_notes}</p>
              </div>
              <div className="rounded-2xl bg-cyan-500/10 border border-cyan-500/30 px-4 py-2.5 flex items-center gap-2">
                <Droplets className="h-5 w-5 text-cyan-400" />
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-cyan-300 font-bold">
                    Daily Water Target
                  </p>
                  <p className="font-display text-lg font-black text-white">
                    {dietPlan.daily_water_liters} Liters / Day
                  </p>
                </div>
              </div>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {dietPlan.meals.map((meal) => (
                <div key={meal.slot} className="rounded-2xl bg-[#0a0b0f] border border-white/10 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-display font-bold text-[#39FF14]">{meal.slot}</h4>
                    <span className="text-[11px] font-semibold text-zinc-400">{meal.timing}</span>
                  </div>
                  <div className="space-y-2">
                    {meal.items.map((item, idx) => (
                      <div key={idx} className="rounded-xl bg-[#13151e] p-3 text-xs">
                        <p className="font-semibold text-white">{item.food_item}</p>
                        <div className="flex justify-between text-zinc-400 mt-1">
                          <span>{item.quantity}</span>
                          {item.calories && <span className="text-[#39FF14]">{item.calories}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-3xl bg-[#11131a] border border-white/10 p-10 text-center space-y-2">
            <Utensils className="h-10 w-10 text-zinc-600 mx-auto" />
            <h3 className="font-display text-lg font-bold text-white">No Diet Plan Assigned Yet</h3>
            <p className="text-sm text-zinc-400">
              Your trainer will build your customized meal plan in the Diet Plan Builder.
            </p>
          </div>
        )}
      </div>
    </AppShell>
  );
}

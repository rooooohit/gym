import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  Dumbbell,
  Mail,
  Phone,
  Plus,
  Search,
  Target,
  Trash2,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import { useGymData } from '../context/GymDataContext';
import { gymService } from '../services/gymService';
import type { MemberProfile, WorkoutDaySchedule, WorkoutPlan } from '../types/gym';
import { formatDateDisplay, formatTimeDisplay } from '../utils/gymLogic';

export function Screen08MyMembersPage() {
  const { session } = useAuth();
  const { dashboardData, refreshDashboard } = useGymData();

  const members = dashboardData?.members || [];
  const attendance = dashboardData?.attendance || [];
  const workoutPlans = dashboardData?.workoutPlans || [];
  const dietPlans = dashboardData?.dietPlans || [];

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  const [workoutModalOpen, setWorkoutModalOpen] = useState(false);
  const [savingWorkout, setSavingWorkout] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Workout editor state
  const [wpTitle, setWpTitle] = useState('');
  const [wpCategory, setWpCategory] = useState('Strength Training');
  const [wpGoal, setWpGoal] = useState('');
  const [wpProgress, setWpProgress] = useState(50);
  const [wpNotes, setWpNotes] = useState('');
  const [wpDays, setWpDays] = useState<WorkoutDaySchedule[]>([]);

  const assignedMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return members.filter((m) => {
      const roleMatch =
        session?.user.role === 'owner' ||
        !session?.trainerProfileId ||
        m.trainer_id === session.trainerProfileId;
      const queryMatch =
        !q ||
        m.full_name.toLowerCase().includes(q) ||
        m.member_code.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q);
      return roleMatch && queryMatch;
    });
  }, [members, session, searchQuery]);

  useEffect(() => {
    if (assignedMembers.length > 0 && !assignedMembers.some((m) => m.id === selectedMemberId)) {
      setSelectedMemberId(assignedMembers[0].id);
    }
  }, [assignedMembers, selectedMemberId]);

  const activeMember: MemberProfile | undefined = assignedMembers.find(
    (m) => m.id === selectedMemberId,
  );
  const activeWorkout: WorkoutPlan | undefined = workoutPlans.find(
    (w) => w.member_id === activeMember?.id,
  );
  const activeDiet = dietPlans.find((d) => d.member_id === activeMember?.id);
  const memberAttendance = attendance.filter((a) => a.member_id === activeMember?.id);

  function openWorkoutEditor() {
    if (!activeMember) return;
    setWpTitle(activeWorkout?.title || `${activeMember.full_name.split(' ')[0]}'s Strength Split`);
    setWpCategory(activeWorkout?.category || 'Strength Training');
    setWpGoal(activeWorkout?.fitness_goal || activeMember.fitness_goal);
    setWpProgress(activeWorkout?.progress_percent ?? 25);
    setWpNotes(activeWorkout?.progress_notes || 'Focus on controlled form and steady progressive overload.');
    setWpDays(
      activeWorkout?.weekly_schedule?.length
        ? JSON.parse(JSON.stringify(activeWorkout.weekly_schedule))
        : [
            {
              day: 'Monday & Thursday',
              focus: 'Upper Body Strength',
              exercises: [
                {
                  name: 'Barbell Bench Press',
                  sets: '4',
                  reps: '8-10',
                  rest: '90s',
                  instructions: 'Lower bar smoothly to mid-chest and press explosively.',
                },
              ],
            },
          ],
    );
    setWorkoutModalOpen(true);
  }

  async function handleSaveWorkout(e: React.FormEvent) {
    e.preventDefault();
    if (!activeMember) return;
    setSavingWorkout(true);
    setFeedback(null);
    try {
      await gymService.saveWorkoutPlan({
        id: activeWorkout?.id,
        member_id: activeMember.id,
        trainer_id: session?.trainerProfileId || activeMember.trainer_id || 'trn-1',
        title: wpTitle,
        category: wpCategory,
        fitness_goal: wpGoal,
        progress_percent: wpProgress,
        progress_notes: wpNotes,
        weekly_schedule: wpDays,
      });
      setWorkoutModalOpen(false);
      setFeedback(`Workout plan updated for ${activeMember.full_name}.`);
      await refreshDashboard();
    } finally {
      setSavingWorkout(false);
    }
  }

  return (
    <AppShell
      screenNumber={8}
      title="My Assigned Members"
      subtitle="Trainer-scoped roster • Inspect member goals, attendance, workout progress & assigned diet plans"
    >
      <div className="space-y-6">
        {feedback && (
          <div className="rounded-2xl bg-[#39FF14]/10 border border-[#39FF14]/45 px-5 py-3.5 flex items-center gap-2 text-sm text-[#39FF14]">
            <CheckCircle2 className="h-5 w-5" />
            <span>{feedback}</span>
          </div>
        )}

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Left: Assigned Member Roster */}
          <div className="lg:col-span-4 rounded-3xl bg-[#11131a] border border-white/10 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-white flex items-center gap-2">
                <Users className="h-4 w-4 text-[#39FF14]" />
                Assigned Roster ({assignedMembers.length})
              </h2>
            </div>

            <div className="relative">
              <Search className="h-4 w-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search assigned members..."
                className="w-full rounded-xl bg-[#090a0e] border border-white/15 pl-9 pr-3 py-2.5 text-sm text-white focus:border-[#39FF14] focus:outline-none"
              />
            </div>

            <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
              {assignedMembers.length === 0 ? (
                <p className="text-sm text-zinc-500 py-6 text-center">No members assigned to your profile yet.</p>
              ) : (
                assignedMembers.map((m) => {
                  const selected = m.id === activeMember?.id;
                  return (
                    <button
                      key={m.id}
                      onClick={() => setSelectedMemberId(m.id)}
                      className={`w-full text-left rounded-2xl p-3.5 border transition cursor-pointer ${
                        selected
                          ? 'bg-[#39FF14]/15 border-[#39FF14]'
                          : 'bg-[#0a0b0f] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-white">{m.full_name}</span>
                        <span className="font-mono text-[10px] text-[#39FF14]">{m.member_code}</span>
                      </div>
                      <p className="text-xs text-zinc-400 mt-1 truncate">{m.fitness_goal}</p>
                      <div className="flex items-center justify-between text-[11px] text-zinc-500 mt-1.5">
                        <span>{m.plan_name}</span>
                        <span className={m.status === 'active' ? 'text-[#39FF14]' : 'text-red-400'}>
                          {m.status.toUpperCase()}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: Member Detail View */}
          <div className="lg:col-span-8 space-y-6">
            {activeMember ? (
              <>
                {/* Profile & Membership Info */}
                <div className="rounded-3xl bg-[#11131a] border border-white/10 p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
                    <div>
                      <span className="font-mono text-xs text-[#39FF14]">{activeMember.member_code}</span>
                      <h2 className="font-display text-2xl font-black text-white">{activeMember.full_name}</h2>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        {activeMember.age} yrs • {activeMember.gender} • {activeMember.address}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={openWorkoutEditor}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#39FF14] px-4 py-2 text-xs font-black uppercase text-black cursor-pointer"
                      >
                        <Dumbbell className="h-3.5 w-3.5" />
                        {activeWorkout ? 'Edit Workout Plan' : 'Assign Workout Plan'}
                      </button>
                      <Link
                        to={`/app/diet-plan?member=${activeMember.id}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-white hover:border-[#39FF14]"
                      >
                        <Utensils className="h-3.5 w-3.5 text-[#39FF14]" />
                        {activeDiet ? 'Edit Diet Plan' : 'Build Diet Plan'}
                      </Link>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-4 text-xs">
                    <div className="rounded-2xl bg-[#0a0b0f] border border-white/10 p-4 space-y-1.5">
                      <p className="text-zinc-500 uppercase font-bold">Contact Details</p>
                      <p className="text-white flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 text-[#39FF14]" /> {activeMember.phone}
                      </p>
                      <p className="text-zinc-300 flex items-center gap-1.5 truncate">
                        <Mail className="h-3.5 w-3.5 text-[#39FF14]" /> {activeMember.email}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[#0a0b0f] border border-white/10 p-4 space-y-1.5">
                      <p className="text-zinc-500 uppercase font-bold">Fitness Goal</p>
                      <p className="text-white font-semibold flex items-start gap-1.5">
                        <Target className="h-3.5 w-3.5 text-[#39FF14] shrink-0 mt-0.5" />
                        <span>{activeMember.fitness_goal}</span>
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[#0a0b0f] border border-white/10 p-4 space-y-1.5">
                      <p className="text-zinc-500 uppercase font-bold">Membership Status</p>
                      <p className="text-white font-semibold">{activeMember.plan_name}</p>
                      <p className="text-zinc-400">
                        Exp: <span className="text-[#39FF14]">{formatDateDisplay(activeMember.expiry_date)}</span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Workout Progress & Assigned Diet Snapshot */}
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="rounded-3xl bg-[#11131a] border border-white/10 p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display font-bold text-white flex items-center gap-2">
                        <Dumbbell className="h-4 w-4 text-[#39FF14]" /> Workout Progress
                      </h3>
                      {activeWorkout && (
                        <span className="text-xs font-bold text-[#39FF14]">{activeWorkout.progress_percent}%</span>
                      )}
                    </div>
                    {activeWorkout ? (
                      <>
                        <p className="text-sm font-semibold text-white">{activeWorkout.title}</p>
                        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                          <div className="h-full bg-[#39FF14]" style={{ width: `${activeWorkout.progress_percent}%` }} />
                        </div>
                        <p className="text-xs text-zinc-400">{activeWorkout.progress_notes}</p>
                        <p className="text-xs text-zinc-500">
                          {activeWorkout.weekly_schedule.length} training day block(s) configured
                        </p>
                      </>
                    ) : (
                      <p className="text-xs text-zinc-400">No workout plan created yet for this member.</p>
                    )}
                  </div>

                  <div className="rounded-3xl bg-[#11131a] border border-white/10 p-5 space-y-3">
                    <h3 className="font-display font-bold text-white flex items-center gap-2">
                      <Utensils className="h-4 w-4 text-[#39FF14]" /> Assigned Diet Plan
                    </h3>
                    {activeDiet ? (
                      <>
                        <p className="text-sm font-semibold text-white">{activeDiet.title}</p>
                        <p className="text-xs text-cyan-300">
                          Water Target: {activeDiet.daily_water_liters} Liters/day
                        </p>
                        <p className="text-xs text-zinc-400 line-clamp-2">{activeDiet.nutrition_notes}</p>
                        <p className="text-xs text-zinc-500">{activeDiet.meals.length} daily meal slots configured</p>
                      </>
                    ) : (
                      <p className="text-xs text-zinc-400">No diet plan assigned yet. Click Build Diet Plan above.</p>
                    )}
                  </div>
                </div>

                {/* Member Attendance History */}
                <div className="rounded-3xl bg-[#11131a] border border-white/10 overflow-hidden">
                  <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
                    <h3 className="font-display text-sm font-bold text-white flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-[#39FF14]" />
                      Member Attendance History ({memberAttendance.length})
                    </h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-white/5 uppercase text-zinc-400">
                        <tr>
                          <th className="px-5 py-2.5">Date</th>
                          <th className="px-5 py-2.5">Time</th>
                          <th className="px-5 py-2.5">Method</th>
                          <th className="px-5 py-2.5">Notes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {memberAttendance.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="px-5 py-6 text-center text-zinc-500">
                              No check-ins recorded yet.
                            </td>
                          </tr>
                        ) : (
                          memberAttendance.slice(0, 12).map((a) => (
                            <tr key={a.id}>
                              <td className="px-5 py-2.5 text-white">{formatDateDisplay(a.check_in_date)}</td>
                              <td className="px-5 py-2.5 text-zinc-300">{formatTimeDisplay(a.check_in_at)}</td>
                              <td className="px-5 py-2.5 uppercase text-[#39FF14]">{a.method}</td>
                              <td className="px-5 py-2.5 text-zinc-400">{a.notes}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            ) : (
              <div className="rounded-3xl bg-[#11131a] border border-white/10 p-10 text-center text-zinc-400">
                Select an assigned member from the left to view profile, attendance &amp; plans.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Workout Plan Editor Modal */}
      {workoutModalOpen && activeMember && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-3xl w-full max-h-[90vh] overflow-y-auto rounded-3xl bg-[#12141c] border border-white/15 p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-display text-lg font-bold text-white">
                Assign / Update Workout Plan — {activeMember.full_name}
              </h3>
              <button onClick={() => setWorkoutModalOpen(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveWorkout} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Plan Title</label>
                  <input
                    required
                    value={wpTitle}
                    onChange={(e) => setWpTitle(e.target.value)}
                    className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Category</label>
                  <input
                    required
                    value={wpCategory}
                    onChange={(e) => setWpCategory(e.target.value)}
                    className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Fitness Goal</label>
                  <input
                    required
                    value={wpGoal}
                    onChange={(e) => setWpGoal(e.target.value)}
                    className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Progress ({wpProgress}%)</label>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={wpProgress}
                    onChange={(e) => setWpProgress(Number(e.target.value))}
                    className="w-full accent-[#39FF14]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1">Coach Progress Notes</label>
                <input
                  value={wpNotes}
                  onChange={(e) => setWpNotes(e.target.value)}
                  className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2 text-sm text-white"
                />
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#39FF14]">
                    Weekly Schedule Blocks
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setWpDays((prev) => [
                        ...prev,
                        {
                          day: 'Wednesday & Saturday',
                          focus: 'Legs & Core',
                          exercises: [{ name: 'Back Squat', sets: '4', reps: '8', rest: '90s', instructions: 'Hit parallel depth.' }],
                        },
                      ])
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-bold text-white cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Day
                  </button>
                </div>

                {wpDays.map((day, dIdx) => (
                  <div key={dIdx} className="rounded-2xl bg-[#090a0e] border border-white/10 p-4 space-y-3">
                    <div className="grid sm:grid-cols-2 gap-2">
                      <input
                        value={day.day}
                        onChange={(e) => {
                          const next = [...wpDays];
                          next[dIdx].day = e.target.value;
                          setWpDays(next);
                        }}
                        placeholder="Day(s)"
                        className="rounded-lg bg-[#13151e] border border-white/10 px-3 py-1.5 text-xs font-bold text-white"
                      />
                      <div className="flex gap-2">
                        <input
                          value={day.focus}
                          onChange={(e) => {
                            const next = [...wpDays];
                            next[dIdx].focus = e.target.value;
                            setWpDays(next);
                          }}
                          placeholder="Focus area"
                          className="flex-1 rounded-lg bg-[#13151e] border border-white/10 px-3 py-1.5 text-xs text-white"
                        />
                        {wpDays.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setWpDays(wpDays.filter((_, idx) => idx !== dIdx))}
                            className="text-red-400 hover:text-red-300 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {day.exercises.map((ex, eIdx) => (
                      <div key={eIdx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <input
                          value={ex.name}
                          onChange={(e) => {
                            const next = [...wpDays];
                            next[dIdx].exercises[eIdx].name = e.target.value;
                            setWpDays(next);
                          }}
                          placeholder="Exercise name"
                          className="sm:col-span-4 rounded-lg bg-[#13151e] border border-white/10 px-2.5 py-1.5 text-xs text-white"
                        />
                        <input
                          value={ex.sets}
                          onChange={(e) => {
                            const next = [...wpDays];
                            next[dIdx].exercises[eIdx].sets = e.target.value;
                            setWpDays(next);
                          }}
                          placeholder="Sets"
                          className="sm:col-span-1 rounded-lg bg-[#13151e] border border-white/10 px-2 py-1.5 text-xs text-white"
                        />
                        <input
                          value={ex.reps}
                          onChange={(e) => {
                            const next = [...wpDays];
                            next[dIdx].exercises[eIdx].reps = e.target.value;
                            setWpDays(next);
                          }}
                          placeholder="Reps"
                          className="sm:col-span-2 rounded-lg bg-[#13151e] border border-white/10 px-2 py-1.5 text-xs text-white"
                        />
                        <input
                          value={ex.instructions}
                          onChange={(e) => {
                            const next = [...wpDays];
                            next[dIdx].exercises[eIdx].instructions = e.target.value;
                            setWpDays(next);
                          }}
                          placeholder="Form instructions"
                          className="sm:col-span-4 rounded-lg bg-[#13151e] border border-white/10 px-2.5 py-1.5 text-xs text-white"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const next = [...wpDays];
                            next[dIdx].exercises = next[dIdx].exercises.filter((_, idx) => idx !== eIdx);
                            setWpDays(next);
                          }}
                          className="sm:col-span-1 text-red-400 hover:text-red-300 justify-self-end cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() => {
                        const next = [...wpDays];
                        next[dIdx].exercises.push({
                          name: '',
                          sets: '3',
                          reps: '10',
                          rest: '60s',
                          instructions: '',
                        });
                        setWpDays(next);
                      }}
                      className="text-[11px] font-bold text-[#39FF14] hover:underline cursor-pointer"
                    >
                      + Add Exercise
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={savingWorkout}
                  className="flex-1 rounded-full bg-[#39FF14] py-3 text-xs font-black uppercase text-black cursor-pointer"
                >
                  {savingWorkout ? 'Saving...' : 'Save Workout Plan'}
                </button>
                <button
                  type="button"
                  onClick={() => setWorkoutModalOpen(false)}
                  className="rounded-full border border-white/15 px-5 py-3 text-xs font-bold text-zinc-300 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}

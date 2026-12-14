import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Image as ImageIcon,
  Mail,
  MessageCircle,
  Plus,
  Save,
  Settings,
  ShieldAlert,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useGymData } from '../context/GymDataContext';
import { GYM_MEDIA } from '../data/fitnessMedia';
import { gymService } from '../services/gymService';
import type {
  GalleryItem,
  GymSettings,
  MemberProfile,
  MembershipPlan,
  TrainerProfile,
} from '../types/gym';
import { buildWhatsAppWebUrl, exportToCsv, formatDateDisplay, formatINR } from '../utils/gymLogic';
import { SmartImage } from './SmartImage';

export type SettingsTab = 'members_staff' | 'plans_gym' | 'website_media' | 'inquiries';

export function OwnerSettingsSection({ initialSubTab = 'members_staff' }: { initialSubTab?: SettingsTab }) {
  const { dashboardData, refreshAll } = useGymData();
  const [subTab, setSubTab] = useState<SettingsTab>(initialSubTab);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);
  const [toast, setToast] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const members = dashboardData?.members || [];
  const trainers = dashboardData?.trainers || [];
  const receptionists = dashboardData?.receptionists || [];
  const plans = dashboardData?.membershipPlans || [];
  const payments = dashboardData?.payments || [];
  const transformations = dashboardData?.transformationStories || [];
  const gallery = dashboardData?.galleryItems || [];
  const testimonials = dashboardData?.testimonials || [];
  const inquiries = dashboardData?.inquiries || [];

  const [settingsForm, setSettingsForm] = useState<GymSettings | null>(null);
  useEffect(() => {
    if (dashboardData?.gymSettings) {
      setSettingsForm(JSON.parse(JSON.stringify(dashboardData.gymSettings)));
    }
  }, [dashboardData?.gymSettings]);

  // Member edit state
  const [editingMember, setEditingMember] = useState<MemberProfile | null>(null);
  const [memberFilter, setMemberFilter] = useState('');

  // Trainer add/edit state
  const [editingTrainer, setEditingTrainer] = useState<TrainerProfile | null>(null);
  const [newTrainer, setNewTrainer] = useState({
    name: '',
    email: '',
    phone: '',
    photo_url: GYM_MEDIA.trainer1,
    qualification: '',
    experience_years: 3,
    specialization: '',
    bio: '',
    password: '',
  });

  // Receptionist add state
  const [newRec, setNewRec] = useState({
    name: '',
    email: '',
    phone: '',
    shift: 'Morning (5:00 AM – 1:30 PM)',
    password: '',
  });

  // Plan edit state
  const [editingPlan, setEditingPlan] = useState<MembershipPlan | null>(null);

  // Transformation add state
  const [newTrf, setNewTrf] = useState({
    member_name: '',
    achievement: '',
    duration: '12 Weeks',
    before_weight_kg: '',
    after_weight_kg: '',
    before_image_url: GYM_MEDIA.barbellDark,
    after_image_url: GYM_MEDIA.trainer1,
    story: '',
  });

  // Gallery add state
  const [newGal, setNewGal] = useState<{
    title: string;
    category: GalleryItem['category'];
    image_url: string;
    caption: string;
  }>({
    title: '',
    category: 'Gym Interior',
    image_url: GYM_MEDIA.aboutBg,
    caption: '',
  });

  // Testimonial add state
  const [newTestimonial, setNewTestimonial] = useState({
    member_name: '',
    photo_url: GYM_MEDIA.athletePortrait,
    rating: 5,
    review: '',
    transformation_summary: '',
  });

  function notify(msg: string) {
    setErrorMsg(null);
    setToast(msg);
  }

  function handleFileToDataUrl(file: File, onLoaded: (url: string) => void) {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') onLoaded(reader.result);
    };
    reader.readAsDataURL(file);
  }

  async function handleSaveMember(e: React.FormEvent) {
    e.preventDefault();
    if (!editingMember) return;
    try {
      await gymService.updateMember(editingMember.id, editingMember);
      setEditingMember(null);
      await refreshAll();
      notify(`Member ${editingMember.full_name} updated.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update member');
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!settingsForm) return;
    try {
      await gymService.updateGymSettings(settingsForm);
      await refreshAll();
      notify('Gym info, timings, WhatsApp templates & website content saved to database.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save settings');
    }
  }

  async function handleSavePlan(e: React.FormEvent) {
    e.preventDefault();
    if (!editingPlan) return;
    try {
      await gymService.updatePlan(editingPlan.id, editingPlan);
      setEditingPlan(null);
      await refreshAll();
      notify(`Updated ${editingPlan.name} pricing & features.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update plan');
    }
  }

  function exportMembersCsv() {
    exportToCsv(
      'iron-force-members.csv',
      members.map((m) => ({
        MemberID: m.member_code,
        Name: m.full_name,
        Phone: m.phone,
        Email: m.email,
        Plan: m.plan_name,
        Trainer: m.trainer_name || 'Unassigned',
        JoiningDate: m.joining_date,
        ExpiryDate: m.expiry_date,
        Status: m.status,
        PaymentStatus: m.payment_status,
      })),
    );
    notify('Exported member roster CSV.');
  }

  function exportPaymentsCsv() {
    exportToCsv(
      'iron-force-payments.csv',
      payments.map((p) => ({
        Receipt: p.receipt_number,
        MemberID: p.member_code,
        MemberName: p.member_name,
        Plan: p.plan_name,
        AmountINR: p.amount,
        Method: p.payment_method,
        Date: p.payment_date,
        DurationMonths: p.duration_months,
        Type: p.payment_type,
        Status: p.payment_status,
        NewExpiry: p.new_expiry_date,
      })),
    );
    notify('Exported payment reports CSV.');
  }

  const filteredMembers = members.filter((m) => {
    const q = memberFilter.trim().toLowerCase();
    return (
      !q ||
      m.full_name.toLowerCase().includes(q) ||
      m.member_code.toLowerCase().includes(q) ||
      m.phone.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {toast && (
        <div className="rounded-2xl bg-[#39FF14]/10 border border-[#39FF14]/45 px-5 py-3 flex items-center gap-2 text-sm text-[#39FF14]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-2xl bg-red-500/10 border border-red-500/40 px-5 py-3 text-sm text-red-300">
          {errorMsg}
        </div>
      )}

      {/* Settings Sub-Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#11131a] border border-white/10 p-3">
        <div className="flex flex-wrap gap-2">
          {[
            { key: 'members_staff', label: 'Members, Trainers & Staff', icon: Users },
            { key: 'plans_gym', label: 'Plans, Gym Info, Timings & WhatsApp', icon: Settings },
            { key: 'website_media', label: 'Website CMS, Transformations, Gallery & Reviews', icon: Sparkles },
            { key: 'inquiries', label: `Inquiries (${inquiries.length}) & CSV Exports`, icon: Mail },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                onClick={() => setSubTab(t.key as SettingsTab)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
                  subTab === t.key
                    ? 'bg-[#39FF14] text-black'
                    : 'bg-white/5 text-zinc-300 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex gap-2">
          <button
            onClick={exportMembersCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white hover:border-[#39FF14] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-[#39FF14]" /> Export Members CSV
          </button>
          <button
            onClick={exportPaymentsCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white hover:border-[#39FF14] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-[#39FF14]" /> Export Payments CSV
          </button>
        </div>
      </div>

      {/* TAB 1: MEMBERS, TRAINERS & RECEPTIONISTS */}
      {subTab === 'members_staff' && (
        <div className="space-y-6">
          {/* Manage Members */}
          <div className="rounded-3xl bg-[#11131a] border border-white/10 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-lg font-bold text-white">
                Manage Members ({members.length})
              </h3>
              <input
                type="text"
                value={memberFilter}
                onChange={(e) => setMemberFilter(e.target.value)}
                placeholder="Filter by name, ID, phone..."
                className="w-64 rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2 text-xs text-white"
              />
            </div>

            {editingMember && (
              <form
                onSubmit={handleSaveMember}
                className="rounded-2xl bg-[#0a0b0f] border border-[#39FF14]/45 p-4 space-y-3"
              >
                <p className="text-xs font-bold uppercase text-[#39FF14]">
                  Editing Member: {editingMember.full_name} ({editingMember.member_code})
                </p>
                <div className="grid sm:grid-cols-4 gap-3 text-xs">
                  <input
                    value={editingMember.full_name}
                    onChange={(e) => setEditingMember({ ...editingMember, full_name: e.target.value })}
                    placeholder="Full name"
                    className="rounded-lg bg-[#141720] border border-white/10 px-3 py-2 text-white"
                  />
                  <input
                    value={editingMember.phone}
                    onChange={(e) => setEditingMember({ ...editingMember, phone: e.target.value })}
                    placeholder="Phone"
                    className="rounded-lg bg-[#141720] border border-white/10 px-3 py-2 text-white"
                  />
                  <select
                    value={editingMember.trainer_id || ''}
                    onChange={(e) =>
                      setEditingMember({ ...editingMember, trainer_id: e.target.value || null })
                    }
                    className="rounded-lg bg-[#141720] border border-white/10 px-3 py-2 text-white"
                  >
                    <option value="">No Trainer Assigned</option>
                    {trainers.map((t) => (
                      <option key={t.id} value={t.id}>
                        Trainer: {t.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={editingMember.status}
                    onChange={(e) =>
                      setEditingMember({
                        ...editingMember,
                        status: e.target.value as MemberProfile['status'],
                      })
                    }
                    className="rounded-lg bg-[#141720] border border-white/10 px-3 py-2 text-white"
                  >
                    <option value="active">Active</option>
                    <option value="expired">Expired</option>
                    <option value="inactive">Inactive</option>
                    <option value="pending">Pending</option>
                  </select>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-xs text-amber-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingMember.allow_attendance_override}
                      onChange={(e) =>
                        setEditingMember({
                          ...editingMember,
                          allow_attendance_override: e.target.checked,
                        })
                      }
                    />
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Allow manual attendance override even if expired
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="rounded-full bg-[#39FF14] px-4 py-1.5 text-xs font-black text-black cursor-pointer"
                    >
                      Save Member
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingMember(null)}
                      className="rounded-full border border-white/15 px-4 py-1.5 text-xs text-zinc-300 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </form>
            )}

            <div className="overflow-x-auto max-h-80 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-white/5 uppercase text-zinc-400 sticky top-0">
                  <tr>
                    <th className="px-4 py-2.5">Member</th>
                    <th className="px-4 py-2.5">Plan</th>
                    <th className="px-4 py-2.5">Trainer</th>
                    <th className="px-4 py-2.5">Expiry</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredMembers.slice(0, 30).map((m) => (
                    <tr key={m.id}>
                      <td className="px-4 py-2.5">
                        <span className="font-semibold text-white">{m.full_name}</span>{' '}
                        <span className="font-mono text-[#39FF14]">{m.member_code}</span>
                      </td>
                      <td className="px-4 py-2.5 text-zinc-300">{m.plan_name}</td>
                      <td className="px-4 py-2.5 text-zinc-300">{m.trainer_name || '—'}</td>
                      <td className="px-4 py-2.5 text-zinc-300">{formatDateDisplay(m.expiry_date)}</td>
                      <td className="px-4 py-2.5 uppercase text-[#39FF14]">{m.status}</td>
                      <td className="px-4 py-2.5 text-right space-x-2">
                        <button
                          onClick={() => setEditingMember(m)}
                          className="text-cyan-300 hover:underline cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          onClick={async () => {
                            await gymService.deleteMember(m.id);
                            await refreshAll();
                            notify(`Removed ${m.full_name}`);
                          }}
                          className="text-red-400 hover:underline cursor-pointer"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Manage & Edit Trainers + Receptionists */}
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Trainers */}
            <div className="rounded-3xl bg-[#11131a] border border-white/10 p-6 space-y-4">
              <h3 className="font-display text-lg font-bold text-white">
                Manage Trainers ({trainers.length})
              </h3>
              <div className="space-y-2.5">
                {trainers.map((t) => (
                  <div
                    key={t.id}
                    className="rounded-2xl bg-[#0a0b0f] border border-white/10 p-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <SmartImage src={t.photo_url} alt={t.name} className="h-11 w-11 rounded-xl object-cover" />
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-white truncate">{t.name}</p>
                        <p className="text-[11px] text-[#39FF14] truncate">{t.specialization}</p>
                        <p className="text-[10px] text-zinc-400 truncate">{t.qualification}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setEditingTrainer(t)}
                      className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:border-[#39FF14] cursor-pointer"
                    >
                      Edit
                    </button>
                  </div>
                ))}
              </div>

              {editingTrainer && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await gymService.updateTrainer(editingTrainer.id, editingTrainer);
                    setEditingTrainer(null);
                    await refreshAll();
                    notify('Trainer profile updated.');
                  }}
                  className="rounded-2xl bg-[#090a0e] border border-[#39FF14]/40 p-4 space-y-2.5 text-xs"
                >
                  <p className="font-bold text-[#39FF14]">Edit Trainer: {editingTrainer.name}</p>
                  <input
                    value={editingTrainer.name}
                    onChange={(e) => setEditingTrainer({ ...editingTrainer, name: e.target.value })}
                    placeholder="Name"
                    className="w-full rounded-lg bg-[#141720] border border-white/10 px-3 py-2 text-white"
                  />
                  <input
                    value={editingTrainer.qualification}
                    onChange={(e) => setEditingTrainer({ ...editingTrainer, qualification: e.target.value })}
                    placeholder="Qualification"
                    className="w-full rounded-lg bg-[#141720] border border-white/10 px-3 py-2 text-white"
                  />
                  <input
                    value={editingTrainer.specialization}
                    onChange={(e) => setEditingTrainer({ ...editingTrainer, specialization: e.target.value })}
                    placeholder="Specialization"
                    className="w-full rounded-lg bg-[#141720] border border-white/10 px-3 py-2 text-white"
                  />
                  <input
                    value={editingTrainer.photo_url}
                    onChange={(e) => setEditingTrainer({ ...editingTrainer, photo_url: e.target.value })}
                    placeholder="Photo URL"
                    className="w-full rounded-lg bg-[#141720] border border-white/10 px-3 py-2 text-white"
                  />
                  <textarea
                    rows={2}
                    value={editingTrainer.bio}
                    onChange={(e) => setEditingTrainer({ ...editingTrainer, bio: e.target.value })}
                    className="w-full rounded-lg bg-[#141720] border border-white/10 px-3 py-2 text-white"
                  />
                  <div className="flex gap-2">
                    <button type="submit" className="rounded-full bg-[#39FF14] px-4 py-1.5 font-black text-black cursor-pointer">
                      Save Trainer
                    </button>
                    <button type="button" onClick={() => setEditingTrainer(null)} className="text-zinc-400 cursor-pointer">
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await gymService.createTrainer(newTrainer);
                  setNewTrainer({ ...newTrainer, name: '', email: '', phone: '', qualification: '', specialization: '', bio: '' });
                  await refreshAll();
                  notify('New trainer added and login provisioned.');
                }}
                className="rounded-2xl bg-[#090a0e] border border-white/10 p-4 space-y-2.5 text-xs"
              >
                <p className="font-bold text-white flex items-center gap-1.5">
                  <UserPlus className="h-3.5 w-3.5 text-[#39FF14]" /> Add New Trainer
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <input required value={newTrainer.name} onChange={(e) => setNewTrainer({ ...newTrainer, name: e.target.value })} placeholder="Trainer Name" className="rounded-lg bg-[#141720] border border-white/10 px-3 py-2 text-white" />
                  <input required value={newTrainer.email} onChange={(e) => setNewTrainer({ ...newTrainer, email: e.target.value })} placeholder="Email" className="rounded-lg bg-[#141720] border border-white/10 px-3 py-2 text-white" />
                  <input required value={newTrainer.phone} onChange={(e) => setNewTrainer({ ...newTrainer, phone: e.target.value })} placeholder="Phone" className="rounded-lg bg-[#141720] border border-white/10 px-3 py-2 text-white" />
                  <input required value={newTrainer.qualification} onChange={(e) => setNewTrainer({ ...newTrainer, qualification: e.target.value })} placeholder="Qualification (e.g. ACE)" className="rounded-lg bg-[#141720] border border-white/10 px-3 py-2 text-white" />
                  <input required value={newTrainer.specialization} onChange={(e) => setNewTrainer({ ...newTrainer, specialization: e.target.value })} placeholder="Specialization" className="rounded-lg bg-[#141720] border border-white/10 px-3 py-2 text-white" />
                  <input type="number" value={newTrainer.experience_years} onChange={(e) => setNewTrainer({ ...newTrainer, experience_years: Number(e.target.value) })} placeholder="Years exp" className="rounded-lg bg-[#141720] border border-white/10 px-3 py-2 text-white" />
                </div>
                <input required value={newTrainer.bio} onChange={(e) => setNewTrainer({ ...newTrainer, bio: e.target.value })} placeholder="Short coaching bio" className="w-full rounded-lg bg-[#141720] border border-white/10 px-3 py-2 text-white" />
                <button type="submit" className="rounded-full bg-[#39FF14] px-4 py-2 font-black text-black cursor-pointer">
                  + Create Trainer
                </button>
              </form>
            </div>

            {/* Receptionists */}
            <div className="rounded-3xl bg-[#11131a] border border-white/10 p-6 space-y-4">
              <h3 className="font-display text-lg font-bold text-white">
                Manage Receptionists ({receptionists.length})
              </h3>
              <div className="space-y-2.5">
                {receptionists.map((r) => (
                  <div key={r.id} className="rounded-2xl bg-[#0a0b0f] border border-white/10 p-3.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-sm text-white">{r.name}</p>
                      <p className="text-xs text-zinc-400">{r.email} • {r.phone}</p>
                      <p className="text-[11px] text-[#39FF14]">{r.shift}</p>
                    </div>
                    <button
                      onClick={async () => {
                        await gymService.deleteReceptionist(r.id);
                        await refreshAll();
                        notify('Receptionist removed.');
                      }}
                      className="text-red-400 hover:text-red-300 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await gymService.createReceptionist(newRec);
                  setNewRec({ ...newRec, name: '', email: '', phone: '' });
                  await refreshAll();
                  notify('Receptionist added.');
                }}
                className="rounded-2xl bg-[#090a0e] border border-white/10 p-4 space-y-2.5 text-xs"
              >
                <p className="font-bold text-white">+ Add Receptionist Staff</p>
                <input required value={newRec.name} onChange={(e) => setNewRec({ ...newRec, name: e.target.value })} placeholder="Full Name" className="w-full rounded-lg bg-[#141720] border border-white/10 px-3 py-2 text-white" />
                <div className="grid grid-cols-2 gap-2">
                  <input required value={newRec.email} onChange={(e) => setNewRec({ ...newRec, email: e.target.value })} placeholder="Email" className="rounded-lg bg-[#141720] border border-white/10 px-3 py-2 text-white" />
                  <input required value={newRec.phone} onChange={(e) => setNewRec({ ...newRec, phone: e.target.value })} placeholder="Phone" className="rounded-lg bg-[#141720] border border-white/10 px-3 py-2 text-white" />
                </div>
                <input required value={newRec.shift} onChange={(e) => setNewRec({ ...newRec, shift: e.target.value })} placeholder="Shift Hours" className="w-full rounded-lg bg-[#141720] border border-white/10 px-3 py-2 text-white" />
                <button type="submit" className="rounded-full bg-[#39FF14] px-4 py-2 font-black text-black cursor-pointer">
                  + Add Receptionist
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MEMBERSHIP PLANS, GYM INFO, TIMINGS & WHATSAPP */}
      {subTab === 'plans_gym' && settingsForm && (
        <div className="space-y-6">
          {/* Membership Plans */}
          <div className="rounded-3xl bg-[#11131a] border border-white/10 p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-white">Manage Membership Plans</h3>
            <div className="grid md:grid-cols-3 gap-4">
              {plans.map((p) => (
                <div key={p.id} className="rounded-2xl bg-[#0a0b0f] border border-white/10 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">{p.name}</span>
                    <button onClick={() => setEditingPlan({ ...p })} className="text-xs font-bold text-[#39FF14] hover:underline cursor-pointer">
                      Edit
                    </button>
                  </div>
                  <p className="font-display text-2xl font-black text-[#39FF14]">{formatINR(p.price_monthly)}/mo</p>
                  <p className="text-xs text-zinc-400">{p.features.join(' • ')}</p>
                </div>
              ))}
            </div>

            {editingPlan && (
              <form onSubmit={handleSavePlan} className="rounded-2xl bg-[#090a0e] border border-[#39FF14]/40 p-4 space-y-3 text-xs">
                <p className="font-bold text-[#39FF14]">Edit Plan: {editingPlan.name}</p>
                <div className="grid sm:grid-cols-3 gap-3">
                  <input value={editingPlan.name} onChange={(e) => setEditingPlan({ ...editingPlan, name: e.target.value })} placeholder="Plan Name" className="rounded-lg bg-[#141720] border border-white/10 px-3 py-2 text-white" />
                  <input type="number" value={editingPlan.price_monthly} onChange={(e) => setEditingPlan({ ...editingPlan, price_monthly: Number(e.target.value) })} placeholder="Price (₹)" className="rounded-lg bg-[#141720] border border-white/10 px-3 py-2 text-white" />
                  <input value={editingPlan.badge || ''} onChange={(e) => setEditingPlan({ ...editingPlan, badge: e.target.value })} placeholder="Badge" className="rounded-lg bg-[#141720] border border-white/10 px-3 py-2 text-white" />
                </div>
                <input
                  value={editingPlan.features.join(', ')}
                  onChange={(e) =>
                    setEditingPlan({
                      ...editingPlan,
                      features: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                    })
                  }
                  placeholder="Comma-separated features"
                  className="w-full rounded-lg bg-[#141720] border border-white/10 px-3 py-2 text-white"
                />
                <div className="flex gap-2">
                  <button type="submit" className="rounded-full bg-[#39FF14] px-4 py-2 font-black text-black cursor-pointer">
                    Save Plan
                  </button>
                  <button type="button" onClick={() => setEditingPlan(null)} className="text-zinc-400 cursor-pointer">
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Gym Information, Timings, Attendance Rules & WhatsApp */}
          <form onSubmit={handleSaveSettings} className="rounded-3xl bg-[#11131a] border border-white/10 p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-white">
                Gym Information, Timings, Attendance Policy &amp; WhatsApp Templates
              </h3>
              <button type="submit" className="inline-flex items-center gap-1.5 rounded-full bg-[#39FF14] px-5 py-2 text-xs font-black uppercase text-black cursor-pointer">
                <Save className="h-3.5 w-3.5" /> Save Settings
              </button>
            </div>

            <div className="grid sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block text-zinc-400 mb-1">Gym Name</label>
                <input value={settingsForm.gym_name} onChange={(e) => setSettingsForm({ ...settingsForm, gym_name: e.target.value })} className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2.5 text-white" />
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">Tagline</label>
                <input value={settingsForm.tagline} onChange={(e) => setSettingsForm({ ...settingsForm, tagline: e.target.value })} className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2.5 text-white" />
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">Phone</label>
                <input value={settingsForm.phone} onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })} className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2.5 text-white" />
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">Email</label>
                <input value={settingsForm.email} onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value })} className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2.5 text-white" />
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">Monday–Saturday Timings</label>
                <input value={settingsForm.mon_sat_hours} onChange={(e) => setSettingsForm({ ...settingsForm, mon_sat_hours: e.target.value })} className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2.5 text-white" />
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">Sunday Timings</label>
                <input value={settingsForm.sunday_hours} onChange={(e) => setSettingsForm({ ...settingsForm, sunday_hours: e.target.value })} className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2.5 text-white" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-zinc-400 mb-1">Full Address</label>
                <input value={settingsForm.full_address} onChange={(e) => setSettingsForm({ ...settingsForm, full_address: e.target.value })} className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2.5 text-white" />
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">Duplicate Check-in Cooldown (mins)</label>
                <input type="number" min={0} value={settingsForm.attendance_cooldown_minutes} onChange={(e) => setSettingsForm({ ...settingsForm, attendance_cooldown_minutes: Number(e.target.value) })} className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2.5 text-white" />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 text-xs border-t border-white/10 pt-4">
              <div>
                <label className="block text-zinc-400 mb-1 flex items-center gap-1">
                  <MessageCircle className="h-3.5 w-3.5 text-[#25D366]" /> WhatsApp Renewal Template
                </label>
                <textarea rows={3} value={settingsForm.whatsapp_renewal_template} onChange={(e) => setSettingsForm({ ...settingsForm, whatsapp_renewal_template: e.target.value })} className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2 text-white" />
              </div>
              <div>
                <label className="block text-zinc-400 mb-1 flex items-center gap-1">
                  <MessageCircle className="h-3.5 w-3.5 text-[#25D366]" /> WhatsApp Inactive Member Follow-Up Template
                </label>
                <textarea rows={3} value={settingsForm.whatsapp_missing_template} onChange={(e) => setSettingsForm({ ...settingsForm, whatsapp_missing_template: e.target.value })} className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2 text-white" />
              </div>
            </div>

            <div className="rounded-2xl bg-[#0a0b0f] border border-white/10 p-4 space-y-3 text-xs">
              <label className="inline-flex items-center gap-2 font-semibold text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={settingsForm.whatsapp_api_enabled}
                  onChange={(e) => setSettingsForm({ ...settingsForm, whatsapp_api_enabled: e.target.checked })}
                  className="accent-[#39FF14]"
                />
                Enable Automated WhatsApp Business Webhook / Cloud API Integration
              </label>
              {settingsForm.whatsapp_api_enabled && (
                <div className="grid sm:grid-cols-2 gap-3">
                  <input value={settingsForm.whatsapp_api_endpoint} onChange={(e) => setSettingsForm({ ...settingsForm, whatsapp_api_endpoint: e.target.value })} placeholder="Webhook / Edge Function URL" className="rounded-lg bg-[#141720] border border-white/10 px-3 py-2 text-white" />
                  <input value={settingsForm.whatsapp_phone_number_id} onChange={(e) => setSettingsForm({ ...settingsForm, whatsapp_phone_number_id: e.target.value })} placeholder="WhatsApp Phone Number ID" className="rounded-lg bg-[#141720] border border-white/10 px-3 py-2 text-white" />
                </div>
              )}
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: WEBSITE CONTENT, TRANSFORMATIONS, GALLERY & TESTIMONIALS */}
      {subTab === 'website_media' && settingsForm && (
        <div className="space-y-6">
          {/* Website Hero & About Content */}
          <form onSubmit={handleSaveSettings} className="rounded-3xl bg-[#11131a] border border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-white">Manage Public Website Content</h3>
              <button type="submit" className="rounded-full bg-[#39FF14] px-4 py-2 text-xs font-black text-black cursor-pointer">
                Save Website Copy
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-zinc-400 mb-1">Hero Headline</label>
                <input value={settingsForm.hero_headline} onChange={(e) => setSettingsForm({ ...settingsForm, hero_headline: e.target.value })} className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2 text-white" />
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">Owner Name</label>
                <input value={settingsForm.owner_name} onChange={(e) => setSettingsForm({ ...settingsForm, owner_name: e.target.value })} className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2 text-white" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-zinc-400 mb-1">Hero Subheadline</label>
                <textarea rows={2} value={settingsForm.hero_subheadline} onChange={(e) => setSettingsForm({ ...settingsForm, hero_subheadline: e.target.value })} className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2 text-white" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-zinc-400 mb-1">About Us Intro</label>
                <textarea rows={2} value={settingsForm.about_intro} onChange={(e) => setSettingsForm({ ...settingsForm, about_intro: e.target.value })} className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2 text-white" />
              </div>
              <div className="grid grid-cols-4 gap-2 sm:col-span-2">
                <input value={settingsForm.stats_happy_members} onChange={(e) => setSettingsForm({ ...settingsForm, stats_happy_members: e.target.value })} placeholder="500+" className="rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2 text-white" />
                <input value={settingsForm.stats_expert_trainers} onChange={(e) => setSettingsForm({ ...settingsForm, stats_expert_trainers: e.target.value })} placeholder="4+" className="rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2 text-white" />
                <input value={settingsForm.stats_equipment_categories} onChange={(e) => setSettingsForm({ ...settingsForm, stats_equipment_categories: e.target.value })} placeholder="20+" className="rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2 text-white" />
                <input value={settingsForm.stats_years_experience} onChange={(e) => setSettingsForm({ ...settingsForm, stats_years_experience: e.target.value })} placeholder="5+" className="rounded-xl bg-[#090a0e] border border-white/15 px-3 py-2 text-white" />
              </div>
            </div>
          </form>

          {/* Upload Transformation Photos */}
          <div className="rounded-3xl bg-[#11131a] border border-white/10 p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-white">
              Transformation Gallery ({transformations.length})
            </h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {transformations.map((trf) => (
                <div key={trf.id} className="rounded-2xl bg-[#0a0b0f] border border-white/10 p-3 space-y-2 text-xs">
                  <div className="grid grid-cols-2 gap-1 h-24 rounded-xl overflow-hidden">
                    <SmartImage src={trf.before_image_url} alt="Before" className="h-full w-full object-cover" />
                    <SmartImage src={trf.after_image_url} alt="After" className="h-full w-full object-cover" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white truncate">{trf.member_name}</span>
                    <button
                      onClick={async () => {
                        await gymService.deleteTransformation(trf.id);
                        await refreshAll();
                        notify('Transformation removed.');
                      }}
                      className="text-red-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="text-[#39FF14]">{trf.achievement}</p>
                </div>
              ))}
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await gymService.createTransformation(newTrf);
                setNewTrf({ ...newTrf, member_name: '', achievement: '', story: '' });
                await refreshAll();
                notify('Transformation story uploaded to Public Website.');
              }}
              className="rounded-2xl bg-[#090a0e] border border-white/10 p-4 space-y-3 text-xs"
            >
              <p className="font-bold text-white">+ Upload New Transformation Story</p>
              <div className="grid sm:grid-cols-3 gap-2">
                <input required value={newTrf.member_name} onChange={(e) => setNewTrf({ ...newTrf, member_name: e.target.value })} placeholder="Member Name" className="rounded-lg bg-[#141720] border border-white/10 px-3 py-2 text-white" />
                <input required value={newTrf.achievement} onChange={(e) => setNewTrf({ ...newTrf, achievement: e.target.value })} placeholder="e.g. -14 kg Fat Loss" className="rounded-lg bg-[#141720] border border-white/10 px-3 py-2 text-white" />
                <input required value={newTrf.duration} onChange={(e) => setNewTrf({ ...newTrf, duration: e.target.value })} placeholder="Duration" className="rounded-lg bg-[#141720] border border-white/10 px-3 py-2 text-white" />
              </div>
              <div className="grid sm:grid-cols-2 gap-2">
                <div className="flex items-center gap-2">
                  <input value={newTrf.before_image_url} onChange={(e) => setNewTrf({ ...newTrf, before_image_url: e.target.value })} placeholder="Before Image URL" className="flex-1 rounded-lg bg-[#141720] border border-white/10 px-3 py-2 text-white" />
                  <label className="rounded-lg bg-white/10 px-2.5 py-2 cursor-pointer">
                    Upload
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleFileToDataUrl(e.target.files[0], (url) => setNewTrf({ ...newTrf, before_image_url: url }))} />
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <input value={newTrf.after_image_url} onChange={(e) => setNewTrf({ ...newTrf, after_image_url: e.target.value })} placeholder="After Image URL" className="flex-1 rounded-lg bg-[#141720] border border-white/10 px-3 py-2 text-white" />
                  <label className="rounded-lg bg-white/10 px-2.5 py-2 cursor-pointer">
                    Upload
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleFileToDataUrl(e.target.files[0], (url) => setNewTrf({ ...newTrf, after_image_url: url }))} />
                  </label>
                </div>
              </div>
              <input required value={newTrf.story} onChange={(e) => setNewTrf({ ...newTrf, story: e.target.value })} placeholder="Transformation story" className="w-full rounded-lg bg-[#141720] border border-white/10 px-3 py-2 text-white" />
              <button type="submit" className="rounded-full bg-[#39FF14] px-4 py-2 font-black text-black cursor-pointer">
                + Publish Transformation
              </button>
            </form>
          </div>

          {/* Manage Gallery & Testimonials */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="rounded-3xl bg-[#11131a] border border-white/10 p-6 space-y-4">
              <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
                <ImageIcon className="h-4 w-4 text-[#39FF14]" /> Manage Gym Gallery ({gallery.length})
              </h3>
              <div className="grid grid-cols-2 gap-2.5 max-h-60 overflow-y-auto">
                {gallery.map((g) => (
                  <div key={g.id} className="relative rounded-xl overflow-hidden border border-white/10 h-28">
                    <SmartImage src={g.image_url} alt={g.title} className="h-full w-full object-cover" />
                    <button
                      onClick={async () => {
                        await gymService.deleteGalleryItem(g.id);
                        await refreshAll();
                        notify('Gallery image removed.');
                      }}
                      className="absolute top-1.5 right-1.5 rounded-full bg-black/75 p-1 text-red-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                    <p className="absolute bottom-1 left-2 text-[10px] font-bold text-white bg-black/70 px-1.5 py-0.5 rounded">{g.title}</p>
                  </div>
                ))}
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await gymService.createGalleryItem(newGal);
                  setNewGal({ ...newGal, title: '', caption: '' });
                  await refreshAll();
                  notify('Added photo to Gym Gallery.');
                }}
                className="space-y-2 text-xs"
              >
                <div className="grid grid-cols-2 gap-2">
                  <input required value={newGal.title} onChange={(e) => setNewGal({ ...newGal, title: e.target.value })} placeholder="Photo Title" className="rounded-lg bg-[#090a0e] border border-white/15 px-3 py-2 text-white" />
                  <select value={newGal.category} onChange={(e) => setNewGal({ ...newGal, category: e.target.value as GalleryItem['category'] })} className="rounded-lg bg-[#090a0e] border border-white/15 px-3 py-2 text-white">
                    <option value="Gym Interior">Gym Interior</option>
                    <option value="Weight Training">Weight Training</option>
                    <option value="Cardio Section">Cardio Section</option>
                    <option value="Equipment">Equipment</option>
                    <option value="Workout Sessions">Workout Sessions</option>
                    <option value="Trainers">Trainers</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <input value={newGal.image_url} onChange={(e) => setNewGal({ ...newGal, image_url: e.target.value })} placeholder="Image URL" className="flex-1 rounded-lg bg-[#090a0e] border border-white/15 px-3 py-2 text-white" />
                  <label className="rounded-lg bg-white/10 px-3 py-2 cursor-pointer">
                    Upload
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleFileToDataUrl(e.target.files[0], (url) => setNewGal({ ...newGal, image_url: url }))} />
                  </label>
                </div>
                <input value={newGal.caption} onChange={(e) => setNewGal({ ...newGal, caption: e.target.value })} placeholder="Caption" className="w-full rounded-lg bg-[#090a0e] border border-white/15 px-3 py-2 text-white" />
                <button type="submit" className="inline-flex items-center gap-1 rounded-full bg-[#39FF14] px-4 py-2 font-black text-black cursor-pointer">
                  <Plus className="h-3.5 w-3.5" /> Add Gallery Photo
                </button>
              </form>
            </div>

            <div className="rounded-3xl bg-[#11131a] border border-white/10 p-6 space-y-4">
              <h3 className="font-display text-lg font-bold text-white">
                Edit Testimonials ({testimonials.length})
              </h3>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {testimonials.map((t) => (
                  <div key={t.id} className="rounded-xl bg-[#0a0b0f] border border-white/10 p-3 flex items-start justify-between gap-2 text-xs">
                    <div>
                      <p className="font-bold text-white">{t.member_name} ({t.rating}★)</p>
                      <p className="text-zinc-400 line-clamp-2">{t.review}</p>
                    </div>
                    <button
                      onClick={async () => {
                        await gymService.deleteTestimonial(t.id);
                        await refreshAll();
                        notify('Testimonial deleted.');
                      }}
                      className="text-red-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await gymService.createTestimonial(newTestimonial);
                  setNewTestimonial({ ...newTestimonial, member_name: '', review: '', transformation_summary: '' });
                  await refreshAll();
                  notify('Published testimonial on Public Website.');
                }}
                className="space-y-2 text-xs"
              >
                <div className="grid grid-cols-2 gap-2">
                  <input required value={newTestimonial.member_name} onChange={(e) => setNewTestimonial({ ...newTestimonial, member_name: e.target.value })} placeholder="Member Name" className="rounded-lg bg-[#090a0e] border border-white/15 px-3 py-2 text-white" />
                  <input required value={newTestimonial.transformation_summary} onChange={(e) => setNewTestimonial({ ...newTestimonial, transformation_summary: e.target.value })} placeholder="e.g. Lost 10 kg • Pro Plan" className="rounded-lg bg-[#090a0e] border border-white/15 px-3 py-2 text-white" />
                </div>
                <textarea required rows={2} value={newTestimonial.review} onChange={(e) => setNewTestimonial({ ...newTestimonial, review: e.target.value })} placeholder="Member review quote" className="w-full rounded-lg bg-[#090a0e] border border-white/15 px-3 py-2 text-white" />
                <button type="submit" className="inline-flex items-center gap-1 rounded-full bg-[#39FF14] px-4 py-2 font-black text-black cursor-pointer">
                  <Plus className="h-3.5 w-3.5" /> Add Testimonial
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: CONTACT INQUIRIES & FREE TRIAL VISITS */}
      {subTab === 'inquiries' && (
        <div className="rounded-3xl bg-[#11131a] border border-white/10 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-bold text-white">
                Free Trial Visits &amp; Website Inquiries ({inquiries.length})
              </h3>
              <p className="text-xs text-zinc-400">
                Includes all Free Trial Visit, Gym Tour, and Plan inquiries submitted on the Public Website.
              </p>
            </div>
          </div>
          {inquiries.length === 0 ? (
            <p className="text-sm text-zinc-400">No new website contact or trial visit submissions yet.</p>
          ) : (
            <div className="space-y-3">
              {inquiries.map((inq) => (
                <div key={inq.id} className="rounded-2xl bg-[#0a0b0f] border border-white/10 p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-sm text-white">{inq.name} • {inq.phone}</p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          inq.status === 'new'
                            ? 'bg-[#39FF14]/20 text-[#39FF14]'
                            : inq.status === 'converted'
                              ? 'bg-cyan-500/20 text-cyan-300'
                              : 'bg-white/10 text-zinc-300'
                        }`}
                      >
                        {inq.status}
                      </span>
                    </div>
                    <p className="text-[#39FF14] font-semibold">
                      {inq.interest} {inq.email ? `• ${inq.email}` : ''} • {formatDateDisplay(inq.created_at)}
                    </p>
                    <p className="text-zinc-300">{inq.message}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={buildWhatsAppWebUrl(
                        inq.phone,
                        `Hello [Name], thank you for reaching out to Iron Force Fitness Club regarding [Interest]! When would you like to visit us at Civil Lines, Kanpur?`,
                        { Name: inq.name, Interest: inq.interest },
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-full bg-[#25D366]/15 border border-[#25D366]/40 px-3 py-1.5 font-bold text-[#25D366] hover:bg-[#25D366]/25"
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                    </a>
                    <select
                      value={inq.status}
                      onChange={async (e) => {
                        await gymService.updateInquiryStatus(inq.id, e.target.value as 'new' | 'contacted' | 'converted');
                        await refreshAll();
                        notify('Inquiry status updated.');
                      }}
                      className="rounded-xl bg-[#141720] border border-white/15 px-3 py-2 text-white"
                    >
                      <option value="new">New</option>
                      <option value="contacted">Contacted</option>
                      <option value="converted">Converted to Member</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

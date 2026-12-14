import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Dumbbell,
  Flame,
  Instagram,
  LogIn,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Users,
  X,
} from 'lucide-react';
import { useGymData } from '../context/GymDataContext';
import { useAuth, getDefaultRouteForRole } from '../context/AuthContext';
import { GYM_MEDIA } from '../data/fitnessMedia';
import { gymService } from '../services/gymService';
import type { FitnessProgram } from '../types/gym';
import { formatINR } from '../utils/gymLogic';
import { BrandLogo } from '../components/BrandLogo';
import { SmartImage } from '../components/SmartImage';
import { TiltCard, TiltText } from '../components/Tilt';
import { ScrollFrameBackground } from '../components/ScrollFrameBackground';

const contactSchema = z.object({
  name: z.string().min(2, 'Please enter your name'),
  phone: z.string().min(10, 'Enter a valid 10-digit mobile number'),
  email: z.string().email('Enter a valid email').or(z.literal('')),
  interest: z.string().min(2),
  message: z.string().min(5, 'Tell us briefly about your fitness goal'),
});

type ContactFormValues = z.infer<typeof contactSchema>;

export function PublicWebsitePage() {
  const { publicData, loadingPublic } = useGymData();
  const { session } = useAuth();
  const navigate = useNavigate();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [selectedProgram, setSelectedProgram] = useState<FitnessProgram | null>(null);
  const [galleryCategory, setGalleryCategory] = useState<string>('All');
  const [lightboxImage, setLightboxImage] = useState<{ url: string; title: string; caption: string } | null>(null);
  const [transformView, setTransformView] = useState<Record<string, 'split' | 'before' | 'after'>>({});
  const [contactSubmitted, setContactSubmitted] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: '',
      phone: '',
      email: '',
      interest: 'Pro Plan (₹1,499/mo)',
      message: '',
    },
  });

  const galleryCategories = useMemo(() => {
    const items = publicData?.galleryItems || [];
    return ['All', ...Array.from(new Set(items.map((g) => g.category)))];
  }, [publicData]);

  const filteredGallery = useMemo(() => {
    const items = publicData?.galleryItems || [];
    if (galleryCategory === 'All') return items;
    return items.filter((g) => g.category === galleryCategory);
  }, [publicData, galleryCategory]);

  if (loadingPublic && !publicData) {
    return (
      <>
        <ScrollFrameBackground />
        <div className="relative z-10 min-h-screen bg-transparent flex items-center justify-center">
          <div className="text-center space-y-4 rounded-2xl bg-black/45 backdrop-blur-md px-8 py-6 border border-white/10">
            <div className="h-12 w-12 rounded-full border-2 border-[#39FF14] border-t-transparent animate-spin mx-auto" />
            <p className="text-sm font-medium tracking-widest uppercase text-zinc-200">
              Loading Iron Force Fitness Club...
            </p>
          </div>
        </div>
      </>
    );
  }

  const settings = publicData?.gymSettings;
  const plans = (publicData?.membershipPlans || []).filter((p) => p.is_active);
  const trainers = publicData?.trainers || [];
  const programs = publicData?.fitnessPrograms || [];
  const transformations = publicData?.transformationStories || [];
  const testimonials = publicData?.testimonials || [];

  const navLinks = [
    { label: 'Home', href: '#home' },
    { label: 'About', href: '#about' },
    { label: 'Programs', href: '#programs' },
    { label: 'Membership Plans', href: '#plans' },
    { label: 'Trainers', href: '#trainers' },
    { label: 'Transformations', href: '#transformations' },
    { label: 'Gallery', href: '#gallery' },
    { label: 'Contact', href: '#contact' },
  ];

  async function onContactSubmit(values: ContactFormValues) {
    setContactError(null);
    try {
      await gymService.submitContactInquiry(values);
      setContactSubmitted(true);
      reset();
    } catch (err) {
      setContactError(err instanceof Error ? err.message : 'Unable to send inquiry');
    }
  }

  const whatsappDirectUrl = `https://wa.me/${settings?.whatsapp_number || '919876543210'}?text=${encodeURIComponent(
    'Hello Iron Force Fitness Club (Civil Lines, Kanpur)! I would like to know more about memberships and trial sessions.',
  )}`;

  return (
    <>
      <ScrollFrameBackground />
      <div className="relative z-10 min-h-screen bg-transparent text-white">
        {/* ================================================================= */}
        {/* MODERN NAVIGATION BAR                                             */}
        {/* ================================================================= */}
        <header className="fixed top-0 inset-x-0 z-40 bg-[#090b10]/80 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
          <a href="#home" aria-label="Iron Force Home">
            <BrandLogo gymName={settings?.gym_name} />
          </a>

          <nav className="hidden xl:flex items-center gap-6">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-xs font-semibold uppercase tracking-wider text-zinc-300 hover:text-[#39FF14] transition-colors"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            {session ? (
              <Link
                to={getDefaultRouteForRole(session.user.role)}
                className="hidden sm:inline-flex items-center gap-2 rounded-full border border-[#39FF14]/40 bg-[#39FF14]/10 px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#39FF14] hover:bg-[#39FF14]/20 transition"
              >
                <ShieldCheck className="h-4 w-4" />
                Dashboard ({session.user.role})
              </Link>
            ) : (
              <Link
                to="/login"
                className="hidden sm:inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white hover:border-[#39FF14]/60 hover:text-[#39FF14] transition"
              >
                <LogIn className="h-3.5 w-3.5" />
                Member Login
              </Link>
            )}

            <Link
              to="/join"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#39FF14] px-4 sm:px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-black neon-glow-hover transition-all"
            >
              Join Now
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>

            <button
              onClick={() => setMobileNavOpen(!mobileNavOpen)}
              className="xl:hidden rounded-xl border border-white/15 p-2 text-zinc-200 hover:text-[#39FF14]"
              aria-label="Toggle mobile menu"
            >
              {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileNavOpen && (
          <div className="xl:hidden bg-[#0e1016] border-b border-white/10 px-4 py-4 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileNavOpen(false)}
                  className="rounded-lg bg-white/5 px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-zinc-200 hover:text-[#39FF14]"
                >
                  {link.label}
                </a>
              ))}
            </div>
            <div className="pt-2 flex gap-2">
              <Link
                to="/login"
                onClick={() => setMobileNavOpen(false)}
                className="flex-1 text-center rounded-xl border border-white/15 py-2.5 text-xs font-bold uppercase tracking-wider text-white"
              >
                Member Login
              </Link>
              <Link
                to="/join"
                onClick={() => setMobileNavOpen(false)}
                className="flex-1 text-center rounded-xl bg-[#39FF14] py-2.5 text-xs font-extrabold uppercase tracking-wider text-black"
              >
                Join Now
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* ================================================================= */}
      {/* 2. HOME HERO SECTION                                              */}
      {/* ================================================================= */}
      <section
        id="home"
        className="relative min-h-screen flex items-center pt-20 overflow-hidden bg-transparent"
      >
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 w-full">
          <div className="max-w-3xl space-y-6 animate-fade-up">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-[#39FF14]/40 bg-black/50 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-[#39FF14]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{settings?.gym_name || 'IRON FORCE FITNESS CLUB'} • {settings?.location || 'Civil Lines, Kanpur'}</span>
            </div>

            <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight leading-[1.03] text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.85)]">
              {(settings?.hero_headline || 'TRANSFORM YOUR BODY. TRANSFORM YOUR LIFE.')
                .split('.')
                .filter(Boolean)
                .map((part, idx) => (
                  <span key={idx} className={idx === 1 ? 'block text-[#39FF14] neon-text-glow' : 'block'}>
                    <TiltText
                      text={`${part.trim()}.`}
                      maxTilt={15}
                      highlightColor={idx === 1 ? '#ffffff' : '#39FF14'}
                    />
                  </span>
                ))}
            </h1>

            <p className="text-base sm:text-lg text-zinc-100 max-w-2xl leading-relaxed drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
              {settings?.hero_subheadline}
            </p>

            <p className="text-xs font-bold uppercase tracking-[0.25em] text-zinc-200 drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]">
              <TiltText
                text={settings?.tagline || 'BUILD YOUR BODY. BUILD YOUR CONFIDENCE.'}
                maxTilt={12}
                highlightColor="#39FF14"
              />
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/join"
                className="inline-flex items-center gap-2.5 rounded-full bg-[#39FF14] px-8 py-4 text-sm font-black uppercase tracking-wider text-black neon-glow neon-glow-hover transition-all"
              >
                Join Now
                <ArrowRight className="h-4 w-4" />
              </Link>

              <a
                href="#plans"
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/5 px-7 py-4 text-sm font-bold uppercase tracking-wider text-white hover:border-[#39FF14] hover:text-[#39FF14] transition-all"
              >
                Explore Membership
              </a>

              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#12131a] px-6 py-4 text-sm font-semibold text-zinc-300 hover:text-white hover:border-white/30 transition"
              >
                <LogIn className="h-4 w-4 text-[#39FF14]" />
                Member / Staff Portal
              </Link>
            </div>

            {/* Live Hero Highlights Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-8 max-w-2xl">
              <TiltCard maxTilt={8} scale={1.03} className="glass-panel rounded-2xl px-4 py-3.5">
                <div className="tilt-pop-sm">
                  <div className="flex items-center gap-2 text-[#39FF14] text-xs font-bold uppercase tracking-wider">
                    <Clock className="h-4 w-4" /> Opening Hours
                  </div>
                  <p className="mt-1 text-sm font-semibold text-white">Mon–Sat: {settings?.mon_sat_hours}</p>
                  <p className="text-xs text-zinc-400">Sun: {settings?.sunday_hours}</p>
                </div>
              </TiltCard>
              <TiltCard maxTilt={8} scale={1.03} className="glass-panel rounded-2xl px-4 py-3.5">
                <div className="tilt-pop-sm">
                  <div className="flex items-center gap-2 text-[#39FF14] text-xs font-bold uppercase tracking-wider">
                    <MapPin className="h-4 w-4" /> Kanpur Flagship
                  </div>
                  <p className="mt-1 text-sm font-semibold text-white">Civil Lines, Kanpur</p>
                  <p className="text-xs text-zinc-400">12,000 sq. ft. Luxury Arena</p>
                </div>
              </TiltCard>
              <TiltCard maxTilt={8} scale={1.03} className="glass-panel rounded-2xl px-4 py-3.5">
                <div className="tilt-pop-sm">
                  <div className="flex items-center gap-2 text-[#39FF14] text-xs font-bold uppercase tracking-wider">
                    <Flame className="h-4 w-4" /> Starting At
                  </div>
                  <p className="mt-1 text-sm font-semibold text-white">
                    {formatINR(plans[0]?.price_monthly || 999)}/month
                  </p>
                  <p className="text-xs text-zinc-400">Instant QR Member Pass</p>
                </div>
              </TiltCard>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 3. ABOUT US SECTION                                               */}
      {/* ================================================================= */}
      <section id="about" className="py-20 sm:py-28 bg-transparent border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* 4 Key Gym Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-16">
            {[
              { value: settings?.stats_happy_members || '500+', label: 'Happy Members', icon: Users },
              { value: settings?.stats_expert_trainers || '4+', label: 'Expert Trainers', icon: Award },
              { value: settings?.stats_equipment_categories || '20+', label: 'Fitness Equipment Categories', icon: Dumbbell },
              { value: settings?.stats_years_experience || '5+', label: 'Years of Experience', icon: Flame },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <TiltCard
                  key={stat.label}
                  maxTilt={10}
                  scale={1.03}
                  className="rounded-2xl bg-[#12141c]/70 border border-white/15 p-6 hover:border-[#39FF14]/40 transition-colors"
                >
                  <div className="tilt-pop-sm">
                    <Icon className="h-6 w-6 text-[#39FF14] mb-3" />
                    <p className="font-display text-3xl sm:text-4xl font-black text-white tilt-pop-md">
                      {stat.value}
                    </p>
                    <p className="mt-1 text-xs sm:text-sm font-medium text-zinc-300">{stat.label}</p>
                  </div>
                </TiltCard>
              );
            })}
          </div>

          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-6 drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#39FF14]">
                  About Iron Force
                </p>
                <h2 className="mt-2 font-display text-3xl sm:text-4xl font-black text-white">
                  <TiltText text="A High-Performance Sanctuary Built For Real Transformations" />
                </h2>
              </div>

              <p className="text-zinc-100 leading-relaxed">{settings?.about_intro}</p>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-[#14161f]/75 border border-white/15 p-5">
                  <div className="flex items-center gap-2 text-[#39FF14] text-xs font-bold uppercase tracking-wider">
                    <Target className="h-4 w-4" /> Our Mission
                  </div>
                  <p className="mt-2 text-sm text-zinc-200 leading-relaxed">{settings?.mission}</p>
                </div>
                <div className="rounded-2xl bg-[#14161f]/75 border border-white/15 p-5">
                  <div className="flex items-center gap-2 text-[#39FF14] text-xs font-bold uppercase tracking-wider">
                    <Sparkles className="h-4 w-4" /> Our Vision
                  </div>
                  <p className="mt-2 text-sm text-zinc-200 leading-relaxed">{settings?.vision}</p>
                </div>
              </div>

              <div className="space-y-2.5 pt-1 rounded-2xl bg-black/45 border border-white/10 p-5">
                <h3 className="text-sm font-bold uppercase tracking-wider text-white">
                  Why Choose Iron Force Fitness Club?
                </h3>
                {(settings?.why_choose_us || []).map((reason, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-sm text-zinc-100">
                    <CheckCircle2 className="h-4 w-4 text-[#39FF14] shrink-0 mt-0.5" />
                    <span>{reason}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6 space-y-5">
              <TiltCard
                maxTilt={9}
                scale={1.02}
                className="relative rounded-3xl border border-white/15 shadow-2xl"
              >
                <div className="relative rounded-3xl overflow-hidden">
                  <SmartImage
                    src={GYM_MEDIA.aboutBg}
                    alt="Iron Force Training Environment"
                    className="w-full h-[360px] object-cover"
                    fallbackLabel="Iron Force Facility"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black via-black/80 to-transparent" />
                </div>
                <div className="pointer-events-none absolute inset-x-0 bottom-0 p-6 tilt-pop-md">
                  <p className="text-xs font-bold uppercase tracking-widest text-[#39FF14]">
                    Professional Fitness Environment
                  </p>
                  <p className="mt-1 text-sm text-zinc-200">
                    Dedicated Olympic lifting platforms, imported cardio deck, functional turf, and spotless locker amenities.
                  </p>
                </div>
              </TiltCard>

              {/* Gym Owner Profile Card */}
              <TiltCard
                maxTilt={7}
                scale={1.02}
                className="rounded-2xl bg-[#14161f]/78 border border-[#39FF14]/30 p-5 flex items-start gap-4"
              >
                <div className="h-12 w-12 rounded-xl bg-[#39FF14]/15 border border-[#39FF14]/40 flex items-center justify-center shrink-0 text-[#39FF14] font-display font-black text-lg tilt-pop-sm">
                  VS
                </div>
                <div className="tilt-pop-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-display font-bold text-white">{settings?.owner_name}</h4>
                    <span className="rounded-full bg-[#39FF14]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#39FF14]">
                      Founder &amp; Owner
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-zinc-400 leading-relaxed">{settings?.owner_bio}</p>
                </div>
              </TiltCard>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 4. FITNESS PROGRAMS (8 SEPARATE CARDS)                            */}
      {/* ================================================================= */}
      <section id="programs" className="py-20 sm:py-28 bg-transparent border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#39FF14]">
                Training Disciplines
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-black text-white">
                <TiltText text="8 Specialized Fitness Programs" />
              </h2>
            </div>
            <p className="text-sm text-zinc-200 max-w-md">
              Every goal demands a tailored stimulus. Click Details on any program to inspect training format and recommended membership tier.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {programs.map((prog) => (
              <TiltCard
                key={prog.id}
                maxTilt={9}
                scale={1.025}
                className="group rounded-2xl bg-[#111218]/72 border border-white/15 flex flex-col hover:border-[#39FF14]/50 transition-colors"
              >
                <div className="relative h-48 overflow-hidden rounded-t-2xl">
                  <SmartImage
                    src={prog.image_url}
                    alt={prog.title}
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                    fallbackLabel={prog.title}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#111218] via-black/25 to-transparent" />
                </div>
                <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-black/70 border border-white/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#39FF14] tilt-pop-md">
                  {prog.duration_per_session}
                </span>

                <div className="p-5 flex-1 flex flex-col">
                  <h3 className="font-display text-lg font-bold text-white tilt-pop-sm">{prog.title}</h3>
                  <p className="mt-2 text-xs text-zinc-400 leading-relaxed flex-1">
                    {prog.short_description}
                  </p>
                  <button
                    onClick={() => setSelectedProgram(prog)}
                    className="relative z-10 mt-4 w-full inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#39FF14] hover:text-black hover:border-[#39FF14] transition-all cursor-pointer"
                  >
                    Details
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </TiltCard>
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 5. MEMBERSHIP PLANS                                               */}
      {/* ================================================================= */}
      <section id="plans" className="py-20 sm:py-28 bg-transparent border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#39FF14]">
              Transparent Pricing
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-black text-white">
              <TiltText text="Choose Your Membership Plan" />
            </h2>
            <p className="mt-3 text-sm text-zinc-200">
              Instant QR pass generation upon joining. All plans connect directly to our Gym Management System.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {plans.map((plan) => (
              <TiltCard
                key={plan.id}
                maxTilt={7}
                scale={1.02}
                className={`relative rounded-3xl p-7 flex flex-col transition-colors ${
                  plan.is_popular
                    ? 'bg-gradient-to-b from-[#171c15]/85 to-[#111319]/80 border-2 border-[#39FF14] shadow-[0_0_40px_rgba(57,255,20,0.16)]'
                    : 'bg-[#12141c]/72 border border-white/15 hover:border-white/30'
                }`}
              >
                {plan.badge && (
                  <span
                    className={`inline-flex self-start rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-widest mb-4 tilt-pop-sm ${
                      plan.is_popular ? 'bg-[#39FF14] text-black' : 'bg-white/10 text-zinc-300'
                    }`}
                  >
                    {plan.badge}
                  </span>
                )}

                <h3 className="font-display text-2xl font-black text-white tilt-pop-sm">{plan.name}</h3>
                <p className="mt-1.5 text-xs text-zinc-400">{plan.description}</p>

                <div className="mt-6 flex items-baseline gap-1.5 tilt-pop-sm">
                  <span className="font-display text-4xl font-black text-white">
                    {formatINR(plan.price_monthly)}
                  </span>
                  <span className="text-sm text-zinc-400">
                    / {plan.duration_months === 1 ? 'month' : `${plan.duration_months} months`}
                  </span>
                </div>

                <ul className="mt-6 space-y-3 flex-1">
                  {plan.features.map((feat, idx) => (
                    <li key={idx} className="flex items-center gap-2.5 text-sm text-zinc-200">
                      <CheckCircle2 className="h-4 w-4 text-[#39FF14] shrink-0" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <button
                  onClick={() => navigate(`/join?plan=${encodeURIComponent(plan.id)}`)}
                  className={`relative z-10 mt-8 w-full inline-flex items-center justify-center gap-2 rounded-full py-3.5 text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                    plan.is_popular
                      ? 'bg-[#39FF14] text-black neon-glow-hover'
                      : 'bg-white text-black hover:bg-[#39FF14]'
                  }`}
                >
                  Join Now
                  <ArrowRight className="h-4 w-4" />
                </button>
              </TiltCard>
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 6. OUR TRAINERS / TEAM                                            */}
      {/* ================================================================= */}
      <section id="trainers" className="py-20 sm:py-28 bg-transparent border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#39FF14]">
                Certified Coaching Team
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-black text-white">
                <TiltText text="Meet Our Expert Trainers" />
              </h2>
            </div>
            <p className="text-sm text-zinc-200 max-w-md">
              Nationally and internationally certified Indian fitness coaches dedicated to form mastery, strength gains, and sustainable nutrition.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {trainers.map((trainer) => (
              <TiltCard
                key={trainer.id}
                maxTilt={9}
                scale={1.025}
                className="group rounded-2xl bg-[#111218]/72 border border-white/15 flex flex-col hover:border-[#39FF14]/45 transition-colors"
              >
                <div className="relative h-64">
                  <div className="h-full w-full overflow-hidden rounded-t-2xl">
                    <SmartImage
                      src={trainer.photo_url}
                      alt={trainer.name}
                      className="h-full w-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                      fallbackLabel={trainer.name}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#111218] via-transparent to-transparent" />
                  </div>
                  <span className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-[#39FF14] px-3 py-1 text-[10px] font-black uppercase tracking-wider text-black tilt-pop-md">
                    {trainer.experience_years}+ Yrs Experience
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <h3 className="font-display text-lg font-extrabold text-white tilt-pop-sm">{trainer.name}</h3>
                  <p className="text-xs font-semibold text-[#39FF14] mt-0.5">{trainer.specialization}</p>
                  <p className="text-[11px] font-medium text-zinc-400 mt-1">{trainer.qualification}</p>
                  <p className="mt-3 text-xs text-zinc-300 leading-relaxed flex-1">{trainer.bio}</p>
                </div>
              </TiltCard>
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 7. TRANSFORMATION SECTION                                         */}
      {/* ================================================================= */}
      <section id="transformations" className="py-20 sm:py-28 bg-transparent border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#39FF14]">
                Before &amp; After Gallery
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-black text-white">
                <TiltText text="Member Fitness Transformations" />
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-3 py-1 text-[11px] text-zinc-200">
              Sample Fictional Demo Profiles • Editable in Owner Dashboard
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {transformations.map((item) => {
              const mode = transformView[item.id] || 'split';
              return (
                <TiltCard
                  key={item.id}
                  maxTilt={8}
                  scale={1.02}
                  className="rounded-2xl bg-[#12141c]/72 border border-white/15 flex flex-col hover:border-[#39FF14]/40 transition-colors"
                >
                  <div className="relative h-52 bg-black overflow-hidden rounded-t-2xl">
                    {mode === 'split' ? (
                      <div className="grid grid-cols-2 h-full">
                        <div className="relative h-full border-r border-[#39FF14]/40">
                          <SmartImage
                            src={item.before_image_url}
                            alt={`${item.member_name} Before`}
                            className="h-full w-full object-cover grayscale contrast-125"
                          />
                          <span className="absolute bottom-2 left-2 rounded bg-black/80 px-2 py-0.5 text-[10px] font-bold uppercase text-zinc-200">
                            Before {item.before_weight_kg ? `• ${item.before_weight_kg}` : ''}
                          </span>
                        </div>
                        <div className="relative h-full">
                          <SmartImage
                            src={item.after_image_url}
                            alt={`${item.member_name} After`}
                            className="h-full w-full object-cover"
                          />
                          <span className="absolute bottom-2 right-2 rounded bg-[#39FF14] px-2 py-0.5 text-[10px] font-black uppercase text-black">
                            After {item.after_weight_kg ? `• ${item.after_weight_kg}` : ''}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <SmartImage
                        src={mode === 'before' ? item.before_image_url : item.after_image_url}
                        alt={item.member_name}
                        className={`h-full w-full object-cover ${mode === 'before' ? 'grayscale' : ''}`}
                      />
                    )}
                  </div>

                  <div className="p-4 flex-1 flex flex-col">
                    <div className="relative z-10 flex items-center gap-1 mb-3">
                      {(['split', 'before', 'after'] as const).map((m) => (
                        <button
                          key={m}
                          onClick={() => setTransformView((prev) => ({ ...prev, [item.id]: m }))}
                          className={`flex-1 rounded-lg py-1 text-[10px] font-bold uppercase tracking-wider transition cursor-pointer ${
                            mode === m
                              ? 'bg-[#39FF14] text-black'
                              : 'bg-white/5 text-zinc-400 hover:text-white'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center justify-between gap-2 tilt-pop-sm">
                      <span className="text-xs font-bold text-[#39FF14]">{item.achievement}</span>
                      <span className="text-[11px] font-semibold text-zinc-400">{item.duration}</span>
                    </div>
                    <h3 className="mt-1 font-display font-bold text-white tilt-pop-sm">{item.member_name}</h3>
                    <p className="mt-2 text-xs text-zinc-400 leading-relaxed flex-1">{item.story}</p>
                  </div>
                </TiltCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 8. GYM GALLERY                                                    */}
      {/* ================================================================= */}
      <section id="gallery" className="py-20 sm:py-28 bg-transparent border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#39FF14]">
                Inside Iron Force
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-black text-white">
                <TiltText text="Facility & Equipment Gallery" />
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {galleryCategories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setGalleryCategory(cat)}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold transition cursor-pointer ${
                    galleryCategory === cat
                      ? 'bg-[#39FF14] text-black'
                      : 'bg-black/50 border border-white/15 text-zinc-200 hover:border-white/35'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredGallery.map((img) => (
              <TiltCard
                key={img.id}
                maxTilt={10}
                scale={1.03}
                className="rounded-2xl border border-white/10 aspect-[4/3] hover:border-[#39FF14]/50 transition-colors"
              >
                <button
                  onClick={() =>
                    setLightboxImage({ url: img.image_url, title: img.title, caption: img.caption })
                  }
                  className="group relative h-full w-full rounded-2xl overflow-hidden text-left cursor-pointer"
                >
                  <SmartImage
                    src={img.image_url}
                    alt={img.title}
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                    fallbackLabel={img.title}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />
                </button>
                <div className="pointer-events-none absolute inset-x-0 bottom-0 p-4 flex flex-col justify-end tilt-pop-md">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#39FF14]">
                    {img.category}
                  </span>
                  <h3 className="text-sm font-bold text-white">{img.title}</h3>
                  <p className="text-[11px] text-zinc-300 line-clamp-1">{img.caption}</p>
                </div>
              </TiltCard>
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 9. TESTIMONIALS                                                   */}
      {/* ================================================================= */}
      <section id="testimonials" className="py-20 sm:py-28 bg-transparent border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#39FF14]">
              Member Reviews
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-black text-white">
              <TiltText text="What Kanpur Athletes Say" />
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {testimonials.map((t) => (
              <TiltCard
                key={t.id}
                maxTilt={7}
                scale={1.02}
                className="rounded-2xl bg-[#12141c]/72 border border-white/15 p-6 flex flex-col justify-between hover:border-[#39FF14]/35 transition-colors"
              >
                <div className="tilt-pop-sm">
                  <div className="flex items-center gap-1 text-[#39FF14] mb-4">
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-[#39FF14]" />
                    ))}
                  </div>
                  <p className="text-sm text-zinc-200 leading-relaxed">“{t.review}”</p>
                </div>

                <div className="mt-6 pt-4 border-t border-white/10 flex items-center gap-3 tilt-pop-sm">
                  <SmartImage
                    src={t.photo_url}
                    alt={t.member_name}
                    className="h-11 w-11 rounded-full object-cover border border-[#39FF14]/40"
                    fallbackLabel={t.member_name}
                  />
                  <div>
                    <p className="font-display text-sm font-bold text-white">{t.member_name}</p>
                    <p className="text-[11px] text-[#39FF14] font-medium">{t.transformation_summary}</p>
                  </div>
                </div>
              </TiltCard>
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 10. CONTACT US SECTION                                            */}
      {/* ================================================================= */}
      <section id="contact" className="py-20 sm:py-28 bg-transparent border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5 space-y-6">
              <div className="drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
                <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#39FF14]">
                  Visit Our Club
                </p>
                <h2 className="mt-2 font-display text-3xl sm:text-4xl font-black text-white">
                  <TiltText text="Start Your Fitness Journey In Civil Lines, Kanpur" />
                </h2>
              </div>

              <div className="space-y-4">
                <div className="flex items-start gap-3.5 rounded-2xl bg-[#111218]/75 border border-white/15 p-4">
                  <MapPin className="h-5 w-5 text-[#39FF14] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">Address</p>
                    <p className="text-sm text-white mt-0.5">{settings?.full_address}</p>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="flex items-start gap-3 rounded-2xl bg-[#111218]/75 border border-white/15 p-4">
                    <Phone className="h-5 w-5 text-[#39FF14] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">Phone</p>
                      <a href={`tel:${settings?.phone}`} className="text-sm font-semibold text-white hover:text-[#39FF14]">
                        {settings?.phone}
                      </a>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 rounded-2xl bg-[#111218]/75 border border-white/15 p-4">
                    <Mail className="h-5 w-5 text-[#39FF14] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">Email</p>
                      <a href={`mailto:${settings?.email}`} className="text-sm font-semibold text-white hover:text-[#39FF14] break-all">
                        {settings?.email}
                      </a>
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 rounded-2xl bg-[#111218]/75 border border-white/15 p-4">
                  <Clock className="h-5 w-5 text-[#39FF14] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">Opening Hours</p>
                    <p className="text-sm text-white mt-0.5">Monday to Saturday: {settings?.mon_sat_hours}</p>
                    <p className="text-sm text-zinc-300">Sunday: {settings?.sunday_hours}</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <a
                    href={whatsappDirectUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-5 py-3 text-xs font-black uppercase tracking-wider text-black hover:opacity-90 transition"
                  >
                    <MessageCircle className="h-4 w-4" />
                    WhatsApp Us
                  </a>
                  <a
                    href={`https://instagram.com/${(settings?.instagram_handle || '@ironforcefitness').replace('@', '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-3 text-xs font-bold uppercase tracking-wider text-white hover:border-[#39FF14] hover:text-[#39FF14] transition"
                  >
                    <Instagram className="h-4 w-4" />
                    {settings?.instagram_handle}
                  </a>
                </div>
              </div>

              {/* Google Maps Location */}
              <div className="rounded-2xl overflow-hidden border border-white/10 h-56 bg-[#111218]">
                <iframe
                  title="Iron Force Fitness Club Civil Lines Kanpur Map"
                  src={settings?.google_maps_embed_url}
                  className="w-full h-full border-0 grayscale contrast-125 invert-[0.92]"
                  loading="lazy"
                />
              </div>
            </div>

            {/* Contact Form */}
            <div className="lg:col-span-7">
              <div className="rounded-3xl bg-[#111218]/78 border border-white/15 p-6 sm:p-8">
                <h3 className="font-display text-2xl font-black text-white">
                  Book a Free Gym Tour or Trial Session
                </h3>
                <p className="mt-1.5 text-sm text-zinc-400">
                  Your inquiry lands directly inside our Reception &amp; Owner Dashboard for fast callback.
                </p>

                {contactSubmitted ? (
                  <div className="mt-8 rounded-2xl bg-[#39FF14]/10 border border-[#39FF14]/40 p-6 text-center space-y-3">
                    <CheckCircle2 className="h-10 w-10 text-[#39FF14] mx-auto" />
                    <h4 className="font-display text-lg font-bold text-white">Inquiry Received!</h4>
                    <p className="text-sm text-zinc-300">
                      Thank you for contacting Iron Force Fitness Club, Civil Lines, Kanpur. Our front desk team will reach out shortly.
                    </p>
                    <button
                      onClick={() => setContactSubmitted(false)}
                      className="mt-2 rounded-full bg-[#39FF14] px-6 py-2 text-xs font-bold uppercase tracking-wider text-black cursor-pointer"
                    >
                      Send Another Message
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit(onContactSubmit)} className="mt-6 space-y-4">
                    {contactError && (
                      <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-300">
                        {contactError}
                      </div>
                    )}

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                          Your Name *
                        </label>
                        <input
                          {...register('name')}
                          placeholder="e.g. Aarav Verma"
                          className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-4 py-3 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                        />
                        {errors.name && <p className="mt-1 text-xs text-red-400">{errors.name.message}</p>}
                      </div>
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                          Phone Number *
                        </label>
                        <input
                          {...register('phone')}
                          placeholder="+91 98765 43210"
                          className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-4 py-3 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                        />
                        {errors.phone && <p className="mt-1 text-xs text-red-400">{errors.phone.message}</p>}
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                          Email Address
                        </label>
                        <input
                          {...register('email')}
                          placeholder="you@example.com"
                          className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-4 py-3 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                        />
                        {errors.email && <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>}
                      </div>
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                          Interested In
                        </label>
                        <select
                          {...register('interest')}
                          className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-4 py-3 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                        >
                          <option value="Basic Plan (₹999/mo)">Basic Plan (₹999/mo)</option>
                          <option value="Pro Plan (₹1,499/mo)">Pro Plan (₹1,499/mo)</option>
                          <option value="Premium Plan (₹2,499/mo)">Premium Plan (₹2,499/mo)</option>
                          <option value="Personal Training">Personal Training</option>
                          <option value="Free Trial Visit">Free Trial Visit</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                        Fitness Goal / Message *
                      </label>
                      <textarea
                        {...register('message')}
                        rows={4}
                        placeholder="Tell us about your fitness goals or preferred workout timing..."
                        className="w-full rounded-xl bg-[#090a0e] border border-white/15 px-4 py-3 text-sm text-white focus:border-[#39FF14] focus:outline-none"
                      />
                      {errors.message && <p className="mt-1 text-xs text-red-400">{errors.message.message}</p>}
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#39FF14] py-4 text-xs font-black uppercase tracking-wider text-black neon-glow-hover transition-all disabled:opacity-60 cursor-pointer"
                    >
                      {isSubmitting ? 'Submitting...' : 'Send Inquiry'}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-black/55 border-t border-white/10 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <BrandLogo gymName={settings?.gym_name} />
          <p className="text-xs text-zinc-300 text-center">
            {settings?.gym_name} • {settings?.location} • {settings?.phone}
          </p>
          <div className="flex items-center gap-4 text-xs">
            <Link to="/join" className="text-[#39FF14] font-semibold hover:underline">
              Online Joining
            </Link>
            <Link to="/login" className="text-zinc-300 hover:text-white">
              Management Login
            </Link>
          </div>
        </div>
      </footer>

      {/* Program Details Modal */}
      {selectedProgram && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-xl w-full rounded-3xl bg-[#12141c] border border-white/15 overflow-hidden shadow-2xl">
            <div className="relative h-56">
              <SmartImage
                src={selectedProgram.image_url}
                alt={selectedProgram.title}
                className="h-full w-full object-cover"
              />
              <button
                onClick={() => setSelectedProgram(null)}
                className="absolute top-4 right-4 rounded-full bg-black/75 p-2 text-white hover:text-[#39FF14] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#39FF14]/15 border border-[#39FF14]/35 px-3 py-1 text-[11px] font-bold uppercase text-[#39FF14]">
                  {selectedProgram.intensity}
                </span>
                <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-zinc-300">
                  {selectedProgram.duration_per_session} / session
                </span>
              </div>
              <h3 className="font-display text-2xl font-black text-white">{selectedProgram.title}</h3>
              <p className="text-sm text-zinc-300 leading-relaxed">{selectedProgram.full_description}</p>
              <div className="space-y-2 pt-1">
                {selectedProgram.highlights.map((h, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs text-zinc-200">
                    <CheckCircle2 className="h-4 w-4 text-[#39FF14]" />
                    <span>{h}</span>
                  </div>
                ))}
              </div>
              <div className="pt-3 flex gap-3">
                <button
                  onClick={() => {
                    const matchedPlan = plans.find((p) => p.slug === selectedProgram.recommended_plan_slug);
                    setSelectedProgram(null);
                    navigate(matchedPlan ? `/join?plan=${matchedPlan.id}` : '/join');
                  }}
                  className="flex-1 rounded-full bg-[#39FF14] py-3 text-xs font-black uppercase tracking-wider text-black cursor-pointer"
                >
                  Join With Recommended Plan
                </button>
                <button
                  onClick={() => setSelectedProgram(null)}
                  className="rounded-full border border-white/15 px-5 py-3 text-xs font-bold text-zinc-300 hover:text-white cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Gallery Lightbox */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <div className="max-w-4xl w-full space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-white">{lightboxImage.title}</h3>
                <p className="text-xs text-zinc-400">{lightboxImage.caption}</p>
              </div>
              <button
                onClick={() => setLightboxImage(null)}
                className="rounded-full bg-white/10 p-2 text-white hover:text-[#39FF14] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <TiltCard maxTilt={6} scale={1.015} className="rounded-2xl">
              <SmartImage
                src={lightboxImage.url}
                alt={lightboxImage.title}
                className="w-full max-h-[75vh] object-contain rounded-2xl border border-white/10 bg-black"
              />
            </TiltCard>
          </div>
        </div>
      )}
      </div>
    </>
  );
}

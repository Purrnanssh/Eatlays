import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  LayoutDashboard,
  MapPin,
  Phone,
  ShieldCheck,
  Star,
  Store,
  UserRound,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { KitchensIcon, MinuteManIcon, TakeawayIcon } from '../../components/brand/ServiceIcons';
import {
  DEFAULT_ACTIVE_PARTNERS,
  DEFAULT_PARTNER_APPLICATIONS,
} from '../../data/demoAccounts';

const APPLE_SPRING = { type: 'spring', stiffness: 480, damping: 36, mass: 0.65 };
const STORAGE_APPLICATIONS_KEY = 'eatlays_demo_partner_applications_v1';
const STORAGE_ACTIVE_KEY = 'eatlays_demo_active_partners_v1';

const PARTNER_TRACKS = [
  {
    key: 'KITCHEN',
    label: 'Campus kitchen',
    shortLabel: 'Kitchen',
    caption: 'Full canteen pre-orders & live kitchen queue',
    Icon: KitchensIcon,
    tint: '#FFF3EE',
    defaultImage: '/images/kitchens/kitchen-ette-campus.webp',
  },
  {
    key: 'CAFE',
    label: 'Quick café counter',
    shortLabel: 'Café',
    caption: 'Skip-the-queue drinks, snacks & 4-digit PINs',
    Icon: TakeawayIcon,
    tint: '#FFF7E6',
    defaultImage: '/images/kitchens/nescafe-campus.webp',
  },
  {
    key: 'MINUTEMAN',
    label: 'Minute Man hub',
    shortLabel: 'Minute Man',
    caption: '10-minute hostel delivery for daily essentials',
    Icon: MinuteManIcon,
    tint: '#EDF6F0',
    defaultImage: '/images/kitchens/hangouts-campus.webp',
  },
];

const ONBOARDING_STEPS = [
  {
    num: '01',
    title: 'Share outlet details',
    desc: 'Submit your kitchen name, food court location, and core menu specialties.',
  },
  {
    num: '02',
    title: 'Menu & counter setup',
    desc: 'We digitize your dishes, prep times, and fast-counter pickup PIN display.',
  },
  {
    num: '03',
    title: 'Go live on campus',
    desc: 'Receive pre-orders ahead of class breaks and track payouts transparently.',
  },
];

const CAMPUS_ZONES = [
  'Campus Café',
  'Apartment Food Courts',
  'Engineering Quad',
  'Boys Hostel Hub',
  'Girls Hostel Hub',
  'Uni Mall Food Court',
];

const DAILY_ORDER_RANGES = ['Under 80', '80–150', '150–300', '300+'];

const TRACK_LABELS = {
  KITCHEN: 'Campus Kitchen',
  CAFE: 'Quick Café',
  MINUTEMAN: 'Minute Man Hub',
};

const loadStoredList = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Fall back to default fixtures
  }
  return fallback;
};

const INITIAL_FORM = {
  outletName: '',
  ownerName: '',
  email: '',
  phone: '',
  partnerType: 'KITCHEN',
  location: 'Campus Café',
  cuisine: '',
  dailyOrders: '80–150',
};

const AdminPartnerPortal = () => {
  const { user } = useAuth();
  const formSectionRef = useRef(null);
  const outletInputRef = useRef(null);

  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [lastSubmitted, setLastSubmitted] = useState(null);
  const [rosterTab, setRosterTab] = useState('pending'); // 'pending' | 'active'

  const [applications, setApplications] = useState(() =>
    loadStoredList(STORAGE_APPLICATIONS_KEY, DEFAULT_PARTNER_APPLICATIONS)
  );
  const [activePartners, setActivePartners] = useState(() =>
    loadStoredList(STORAGE_ACTIVE_KEY, DEFAULT_ACTIVE_PARTNERS)
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_APPLICATIONS_KEY, JSON.stringify(applications));
    } catch {
      // Ignore storage quota issues
    }
  }, [applications]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ACTIVE_KEY, JSON.stringify(activePartners));
    } catch {
      // Ignore storage quota issues
    }
  }, [activePartners]);

  const pendingApplications = useMemo(
    () => applications.filter((a) => a.status === 'PENDING'),
    [applications]
  );

  const scrollToApplication = (trackKey) => {
    if (trackKey) {
      setForm((prev) => ({ ...prev, partnerType: trackKey }));
    }
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => outletInputRef.current?.focus(), 350);
  };

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const outletName = form.outletName.trim();
    const ownerName = form.ownerName.trim();
    const email = form.email.trim();
    const phone = form.phone.trim();
    const cuisine = form.cuisine.trim();

    if (!outletName || !ownerName || !email || !phone || !cuisine) {
      toast.error('Please fill in all partner application fields');
      return;
    }

    setSubmitting(true);
    const trackMeta = PARTNER_TRACKS.find((t) => t.key === form.partnerType) || PARTNER_TRACKS[0];

    const newApplication = {
      id: `ptr-req-${Date.now()}`,
      outletName,
      ownerName,
      email,
      phone,
      partnerType: form.partnerType,
      location: form.location,
      cuisine,
      dailyOrders: form.dailyOrders,
      status: 'PENDING',
      submittedAt: 'Just now',
      image: trackMeta.defaultImage,
    };

    setTimeout(() => {
      setApplications((prev) => [newApplication, ...prev]);
      setLastSubmitted(newApplication);
      setRosterTab('pending');
      setForm({ ...INITIAL_FORM, partnerType: form.partnerType });
      setSubmitting(false);
      toast.success(`${outletName} submitted for EatLays Partner review`);
    }, 280);
  };

  const handleApprove = (app) => {
    setApplications((prev) =>
      prev.map((item) => (item.id === app.id ? { ...item, status: 'APPROVED' } : item))
    );
    setActivePartners((prev) => [
      {
        id: `partner-live-${Date.now()}`,
        outletName: app.outletName,
        partnerType: app.partnerType,
        location: app.location,
        cuisine: app.cuisine,
        prepTime: app.partnerType === 'MINUTEMAN' ? '~10 min' : '~9 min',
        rating: 'New',
        image: app.image || '/images/kitchens/kitchen-ette-campus.webp',
      },
      ...prev,
    ]);
    toast.success(`${app.outletName} is now an active EatLays partner`);
  };

  const handleDecline = (app) => {
    setApplications((prev) =>
      prev.map((item) => (item.id === app.id ? { ...item, status: 'DECLINED' } : item))
    );
    toast(`${app.outletName} application archived`);
  };

  const selectedTrackIndex = Math.max(
    PARTNER_TRACKS.findIndex((t) => t.key === form.partnerType),
    0
  );

  return (
    <div className="bg-[#FFFFFF] text-[#222222] pb-16 sm:pb-24">
      <div className="container-wide">
        {/* ─────────────────────── Hero Section ─────────────────────── */}
        <section className="pt-6 sm:pt-14 pb-8 sm:pb-14 border-b border-[#EBEBEB]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-5 sm:space-y-6">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFF1F2] border border-[#FFE1E4] text-[#E23744] text-[12.5px] font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  EatLays Partner Admin
                </span>
                {user?.email && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F7F7F7] border border-[#EBEBEB] text-[#6A6A6A] text-[12px] font-medium">
                    Signed in as <strong className="text-[#222222] font-semibold">{user.email}</strong>
                  </span>
                )}
              </div>

              <h1 className="font-display text-[32px] min-[390px]:text-[36px] sm:text-[48px] font-bold tracking-[-0.04em] leading-[1.05] text-[#222222] max-w-[620px] text-balance">
                Become an EatLays partner.
              </h1>

              <p className="text-[15.5px] sm:text-[17px] text-[#6A6A6A] leading-relaxed max-w-[560px]">
                Connect your campus kitchen, café counter, or hostel hub to thousands of students ordering ahead to skip the break-time rush.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => scrollToApplication()}
                  className="btn-primary-lg text-[15px]"
                >
                  Become an EatLays partner
                  <ArrowRight className="w-4 h-4" />
                </button>
                <Link to="/admin/console" className="btn-secondary text-[14px] px-5 py-3">
                  <LayoutDashboard className="w-4 h-4 text-[#6A6A6A]" />
                  Operations console
                </Link>
              </div>

              {/* Trust Strip */}
              <div className="grid grid-cols-3 gap-3 sm:gap-5 pt-4 max-w-[520px]">
                <div className="rounded-2xl bg-[#F7F7F7] border border-[#EBEBEB] px-3.5 py-3">
                  <p className="font-display text-[20px] sm:text-[24px] font-bold text-[#222222] tabular-nums leading-tight">
                    {activePartners.length + 14}+
                  </p>
                  <p className="text-[12px] text-[#6A6A6A] mt-0.5">Live campus kitchens</p>
                </div>
                <div className="rounded-2xl bg-[#F7F7F7] border border-[#EBEBEB] px-3.5 py-3">
                  <p className="font-display text-[20px] sm:text-[24px] font-bold text-[#222222] tabular-nums leading-tight">
                    ~8 min
                  </p>
                  <p className="text-[12px] text-[#6A6A6A] mt-0.5">Avg counter pickup</p>
                </div>
                <div className="rounded-2xl bg-[#F7F7F7] border border-[#EBEBEB] px-3.5 py-3">
                  <p className="font-display text-[20px] sm:text-[24px] font-bold text-[#E23744] tabular-nums leading-tight">
                    24 hr
                  </p>
                  <p className="text-[12px] text-[#6A6A6A] mt-0.5">Fast onboarding</p>
                </div>
              </div>
            </div>

            {/* Right Editorial Showcase Card */}
            <div className="lg:col-span-5">
              <div className="rounded-[28px] overflow-hidden border border-[#EBEBEB] bg-[#FFFFFF] shadow-[0_8px_28px_rgba(20,20,20,0.06)]">
                <div className="relative aspect-[16/10] sm:aspect-[16/9] lg:aspect-[16/11] bg-[#F2F2F2] overflow-hidden">
                  <img
                    src="/images/kitchens/kitchen-ette-campus.webp"
                    alt="EatLays partner campus kitchen"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#EBEBEB] text-[12px] font-semibold text-[#222222] shadow-[0_4px_12px_rgba(0,0,0,0.12)]">
                    <span className="w-2 h-2 rounded-full bg-[#16A34A]" />
                    Partner kitchen live
                  </div>
                </div>

                <div className="p-5 sm:p-6 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[12px] font-medium text-[#6A6A6A]">Featured campus partner</p>
                      <h2 className="font-display text-[19px] font-bold text-[#222222] mt-0.5">
                        Kitchen Ette · Campus Café
                      </h2>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F7F7F7] border border-[#EBEBEB] text-[12.5px] font-semibold text-[#222222] tabular-nums">
                      <Star className="w-3.5 h-3.5 text-[#E23744] fill-[#E23744]" />
                      4.8
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-[13px]">
                    <div className="rounded-2xl bg-[#F7F7F7] border border-[#EBEBEB] px-3.5 py-2.5">
                      <span className="text-[11.5px] text-[#6A6A6A] block">Pre-order token queue</span>
                      <span className="font-semibold text-[#222222]">Zero counter crowding</span>
                    </div>
                    <div className="rounded-2xl bg-[#FFF1F2] border border-[#FFE1E4] px-3.5 py-2.5">
                      <span className="text-[11.5px] text-[#6A6A6A] block">Pending requests</span>
                      <span className="font-semibold text-[#E23744] tabular-nums">
                        {pendingApplications.length} awaiting review
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ─────────────────────── Three Ways to Partner (Matching Home ServiceTrio) ─────────────────────── */}
        <section aria-labelledby="partner-tracks-title" className="py-8 sm:py-14 border-b border-[#EBEBEB]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5 sm:mb-8">
            <div>
              <h2
                id="partner-tracks-title"
                className="font-display text-[22px] sm:text-[26px] font-bold tracking-[-0.025em] text-[#222222]"
              >
                Three ways to partner
              </h2>
              <p className="text-[14.5px] text-[#6A6A6A] mt-1">
                Pick the EatLays format that fits your counter, kitchen, or campus store.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-5">
            {PARTNER_TRACKS.map((track, idx) => {
              const isSelected = form.partnerType === track.key;
              return (
                <button
                  key={track.key}
                  type="button"
                  onClick={() => scrollToApplication(track.key)}
                  style={{ backgroundColor: track.tint, animationDelay: `${idx * 60}ms` }}
                  className={`group text-left rounded-[24px] sm:rounded-[28px] focus-ring animate-rise-in transition-transform duration-300 ease-airy hover:-translate-y-0.5 active:scale-[0.99] flex items-center gap-3.5 sm:gap-0 p-4 sm:flex-col sm:items-stretch sm:justify-between sm:p-7 sm:min-h-[236px] ${
                    isSelected ? 'ring-2 ring-[#222222] ring-offset-2' : ''
                  }`}
                >
                  <span className="shrink-0 transition-transform duration-500 ease-airy group-hover:scale-[1.06] group-hover:-rotate-3 sm:self-start">
                    <track.Icon size={56} className="sm:hidden" />
                    <track.Icon size={88} className="hidden sm:block" />
                  </span>

                  <span className="flex-1 sm:flex-none flex items-center sm:items-end justify-between gap-3 min-w-0">
                    <span className="min-w-0">
                      <span className="block text-[17.5px] sm:text-[21px] font-bold tracking-[-0.02em] text-[#222222] leading-tight">
                        {track.label}
                      </span>
                      <span className="block mt-1 text-[13.5px] text-[#6A6A6A] leading-snug">
                        {track.caption}
                      </span>
                    </span>
                    <span className="shrink-0 w-10 h-10 rounded-full bg-white flex items-center justify-center text-[#222222] shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-colors duration-300 group-hover:bg-[#222222] group-hover:text-white">
                      <ArrowRight className="w-[18px] h-[18px] transition-transform duration-300 group-hover:translate-x-0.5" strokeWidth={2.2} />
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* ─────────────────────── How Onboarding Works ─────────────────────── */}
        <section className="py-8 sm:py-12 border-b border-[#EBEBEB]">
          <h2 className="font-display text-[20px] sm:text-[22px] font-semibold tracking-[-0.02em] text-[#222222] mb-5">
            How onboarding works
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {ONBOARDING_STEPS.map((step) => (
              <div
                key={step.num}
                className="rounded-[22px] bg-[#F7F7F7] border border-[#EBEBEB] p-5 sm:p-6 space-y-2.5"
              >
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-white border border-[#EBEBEB] text-[13px] font-bold text-[#E23744] tabular-nums">
                  {step.num}
                </span>
                <h3 className="font-display text-[16.5px] font-bold text-[#222222]">
                  {step.title}
                </h3>
                <p className="text-[13.5px] text-[#6A6A6A] leading-relaxed">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* ─────────────────────── Partner Application + Admin Queue ─────────────────────── */}
        <section
          id="partner-application"
          ref={formSectionRef}
          className="pt-8 sm:pt-14 scroll-mt-24"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Partner Application Form */}
            <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#EBEBEB] rounded-[28px] p-5 sm:p-9 shadow-[0_4px_24px_rgba(0,0,0,0.04)]">
              <div className="pb-6 border-b border-[#EBEBEB] space-y-1.5">
                <span className="text-[12px] font-semibold text-[#E23744]">
                  Partner registration
                </span>
                <h2 className="font-display text-[24px] sm:text-[28px] font-bold tracking-[-0.03em] text-[#222222]">
                  Apply to become an EatLays partner
                </h2>
                <p className="text-[14px] text-[#6A6A6A]">
                  Register a new campus kitchen, café counter, or Minute Man hub for instant demo review.
                </p>
              </div>

              {lastSubmitted && (
                <div className="mt-6 rounded-2xl bg-[#ECFDF3] border border-[#BBF7D0] p-4 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
                  <div className="text-[13.5px] text-[#14532D]">
                    <p className="font-semibold">
                      Application received for {lastSubmitted.outletName}
                    </p>
                    <p className="mt-0.5 text-[#166534]">
                      It is now listed in the Pending review queue — tap Approve partner to publish it live.
                    </p>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                {/* Track Sliding Switch */}
                <div>
                  <span className="block text-[13px] font-bold text-[#222222] mb-2">
                    Partnership type
                  </span>
                  <div
                    role="radiogroup"
                    aria-label="Partnership type"
                    className="relative grid grid-cols-3 p-[3px] rounded-full bg-[#F4F4F4] ring-1 ring-inset ring-black/[0.03]"
                  >
                    <motion.span
                      aria-hidden="true"
                      initial={false}
                      animate={{ x: `${selectedTrackIndex * 100}%` }}
                      transition={APPLE_SPRING}
                      className="absolute top-[3px] bottom-[3px] left-[3px] w-[calc(33.333%-2px)] rounded-full bg-white ring-1 ring-black/[0.045] shadow-[0_1px_3px_rgba(0,0,0,0.08)]"
                    />
                    {PARTNER_TRACKS.map((track) => {
                      const active = form.partnerType === track.key;
                      return (
                        <button
                          key={track.key}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => handleFieldChange('partnerType', track.key)}
                          className={`relative z-[1] h-10 px-2 rounded-full text-[13px] whitespace-nowrap transition-colors focus-ring ${
                            active
                              ? 'font-semibold text-[#222222]'
                              : 'font-medium text-[#6A6A6A] hover:text-[#222222]'
                          }`}
                        >
                          {track.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="partner-outlet" className="block text-[13px] font-bold text-[#222222] mb-1.5">
                      Kitchen or outlet name
                    </label>
                    <input
                      ref={outletInputRef}
                      id="partner-outlet"
                      type="text"
                      required
                      placeholder="e.g. Punjab Tandoor Counter"
                      className="input-field"
                      value={form.outletName}
                      onChange={(e) => handleFieldChange('outletName', e.target.value)}
                    />
                  </div>

                  <div>
                    <label htmlFor="partner-zone" className="block text-[13px] font-bold text-[#222222] mb-1.5">
                      Campus food court or zone
                    </label>
                    <select
                      id="partner-zone"
                      className="input-field"
                      value={form.location}
                      onChange={(e) => handleFieldChange('location', e.target.value)}
                    >
                      {CAMPUS_ZONES.map((zone) => (
                        <option key={zone} value={zone}>
                          {zone}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="partner-owner" className="block text-[13px] font-bold text-[#222222] mb-1.5">
                      Owner / manager name
                    </label>
                    <input
                      id="partner-owner"
                      type="text"
                      required
                      placeholder="Full name"
                      className="input-field"
                      value={form.ownerName}
                      onChange={(e) => handleFieldChange('ownerName', e.target.value)}
                    />
                  </div>

                  <div>
                    <label htmlFor="partner-phone" className="block text-[13px] font-bold text-[#222222] mb-1.5">
                      Phone or WhatsApp
                    </label>
                    <input
                      id="partner-phone"
                      type="tel"
                      required
                      placeholder="+91 98765 43210"
                      className="input-field"
                      value={form.phone}
                      onChange={(e) => handleFieldChange('phone', e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="partner-email" className="block text-[13px] font-bold text-[#222222] mb-1.5">
                      Partner email
                    </label>
                    <input
                      id="partner-email"
                      type="email"
                      required
                      placeholder="owner@kitchen.in"
                      className="input-field"
                      value={form.email}
                      onChange={(e) => handleFieldChange('email', e.target.value)}
                    />
                  </div>

                  <div>
                    <label htmlFor="partner-volume" className="block text-[13px] font-bold text-[#222222] mb-1.5">
                      Expected daily orders
                    </label>
                    <select
                      id="partner-volume"
                      className="input-field"
                      value={form.dailyOrders}
                      onChange={(e) => handleFieldChange('dailyOrders', e.target.value)}
                    >
                      {DAILY_ORDER_RANGES.map((range) => (
                        <option key={range} value={range}>
                          {range} orders / day
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="partner-cuisine" className="block text-[13px] font-bold text-[#222222] mb-1.5">
                    Signature cuisine or items
                  </label>
                  <input
                    id="partner-cuisine"
                    type="text"
                    required
                    placeholder="e.g. Grilled sandwiches, kulhad chai, North Indian thalis"
                    className="input-field"
                    value={form.cuisine}
                    onChange={(e) => handleFieldChange('cuisine', e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary w-full py-3.5 text-[15px]"
                >
                  {submitting ? 'Submitting application...' : 'Submit partner application'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>

            {/* Right: Admin Review Queue & Live Partners */}
            <div className="lg:col-span-5 bg-[#F7F7F7] border border-[#EBEBEB] rounded-[28px] p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-[19px] font-bold text-[#222222]">
                    Partner directory
                  </h3>
                  <p className="text-[13px] text-[#6A6A6A]">
                    Review applications or browse live kitchens
                  </p>
                </div>
                <span className="w-10 h-10 rounded-full bg-white border border-[#EBEBEB] flex items-center justify-center text-[#E23744] shrink-0">
                  <Store className="w-4 h-4" />
                </span>
              </div>

              {/* Sliding Tab Switch */}
              <div
                role="tablist"
                aria-label="Partner directory filter"
                className="relative grid grid-cols-2 p-[3px] rounded-full bg-white border border-[#EBEBEB]"
              >
                <motion.span
                  aria-hidden="true"
                  initial={false}
                  animate={{ x: rosterTab === 'pending' ? '0%' : '100%' }}
                  transition={APPLE_SPRING}
                  className="absolute top-[3px] bottom-[3px] left-[3px] w-[calc(50%-3px)] rounded-full bg-[#222222]"
                />
                <button
                  type="button"
                  role="tab"
                  aria-selected={rosterTab === 'pending'}
                  onClick={() => setRosterTab('pending')}
                  className={`relative z-[1] h-9 rounded-full text-[13px] font-semibold transition-colors tabular-nums ${
                    rosterTab === 'pending' ? 'text-white' : 'text-[#6A6A6A] hover:text-[#222222]'
                  }`}
                >
                  Pending ({pendingApplications.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={rosterTab === 'active'}
                  onClick={() => setRosterTab('active')}
                  className={`relative z-[1] h-9 rounded-full text-[13px] font-semibold transition-colors tabular-nums ${
                    rosterTab === 'active' ? 'text-white' : 'text-[#6A6A6A] hover:text-[#222222]'
                  }`}
                >
                  Active ({activePartners.length})
                </button>
              </div>

              {/* Tab Content */}
              {rosterTab === 'pending' ? (
                <div className="space-y-3">
                  {pendingApplications.length === 0 ? (
                    <div className="rounded-[20px] bg-white border border-[#EBEBEB] p-8 text-center space-y-2">
                      <CheckCircle2 className="w-7 h-7 text-[#16A34A] mx-auto" />
                      <p className="font-display font-semibold text-[15px] text-[#222222]">
                        All applications reviewed
                      </p>
                      <p className="text-[13px] text-[#6A6A6A]">
                        Submit a new partner on the left to test the onboarding queue.
                      </p>
                    </div>
                  ) : (
                    pendingApplications.map((app) => (
                      <article
                        key={app.id}
                        className="rounded-[20px] bg-white border border-[#EBEBEB] p-4 space-y-3.5"
                      >
                        <div className="flex items-start gap-3">
                          <img
                            src={app.image || '/images/kitchens/kitchen-ette-campus.webp'}
                            alt={app.outletName}
                            className="w-14 h-14 rounded-2xl object-cover bg-[#F2F2F2] shrink-0 ring-1 ring-inset ring-black/[0.05]"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex px-2.5 py-0.5 rounded-full bg-[#FFF1F2] border border-[#FFE1E4] text-[#E23744] text-[11px] font-semibold">
                                {TRACK_LABELS[app.partnerType] || 'Campus Kitchen'}
                              </span>
                              <span className="text-[11.5px] text-[#8C8C8C] shrink-0">
                                {app.submittedAt}
                              </span>
                            </div>
                            <h4 className="font-display font-bold text-[15.5px] text-[#222222] truncate mt-1">
                              {app.outletName}
                            </h4>
                            <p className="text-[12.5px] text-[#6A6A6A] truncate">
                              {app.cuisine}
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-1 text-[12px] text-[#6A6A6A] bg-[#F7F7F7] rounded-xl px-3 py-2.5">
                          <span className="inline-flex items-center gap-1.5 truncate">
                            <MapPin className="w-3.5 h-3.5 text-[#E23744] shrink-0" />
                            {app.location}
                          </span>
                          <span className="inline-flex items-center gap-1.5 truncate">
                            <UserRound className="w-3.5 h-3.5 text-[#6A6A6A] shrink-0" />
                            {app.ownerName} · {app.dailyOrders} orders/day
                          </span>
                          <span className="inline-flex items-center gap-1.5 truncate">
                            <Phone className="w-3.5 h-3.5 text-[#6A6A6A] shrink-0" />
                            {app.phone}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleApprove(app)}
                            className="flex-1 h-10 rounded-full bg-[#222222] hover:bg-black text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors focus-ring"
                          >
                            <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                            Approve partner
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDecline(app)}
                            aria-label={`Decline ${app.outletName}`}
                            className="h-10 px-3.5 rounded-full bg-white border border-[#DDDDDD] hover:border-[#222222] text-[#6A6A6A] hover:text-[#222222] text-[13px] font-semibold inline-flex items-center justify-center gap-1 transition-colors focus-ring"
                          >
                            <X className="w-3.5 h-3.5" />
                            Decline
                          </button>
                        </div>
                      </article>
                    ))
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {activePartners.map((partner) => (
                    <article
                      key={partner.id}
                      className="rounded-[20px] bg-white border border-[#EBEBEB] p-3.5 flex items-center gap-3.5"
                    >
                      <img
                        src={partner.image || '/images/kitchens/nescafe-campus.webp'}
                        alt={partner.outletName}
                        className="w-14 h-14 rounded-2xl object-cover bg-[#F2F2F2] shrink-0 ring-1 ring-inset ring-black/[0.05]"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="font-display font-bold text-[15px] text-[#222222] truncate">
                            {partner.outletName}
                          </h4>
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#15803D] bg-[#ECFDF3] px-2 py-0.5 rounded-full shrink-0">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" />
                            Live
                          </span>
                        </div>
                        <p className="text-[12.5px] text-[#6A6A6A] truncate mt-0.5">
                          {partner.location}
                        </p>
                        <div className="mt-1.5 flex items-center gap-3 text-[12px] text-[#6A6A6A] tabular-nums">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {partner.prepTime}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[#222222] font-semibold">
                            <Star className="w-3 h-3 text-[#E23744] fill-[#E23744]" />
                            {partner.rating}
                          </span>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default AdminPartnerPortal;

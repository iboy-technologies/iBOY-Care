import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Accessibility,
  Baby,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  CreditCard,
  HandHeart,
  HeartHandshake,
  Mail,
  MapPin,
  Printer,
  Send,
  Share2,
  Sparkles,
  Users,
  Utensils,
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { FALLBACK_UGANDA_DISTRICTS } from '../lib/ugandaDistricts';
import { FoodSecurityBadge } from '../components/StatusBadge';
import { ScrollytellingSection } from '../components/ScrollytellingSection';
import { UgandaReliefMap } from '../components/UgandaReliefMap';
import {
  DONATION_CAUSE_LABELS,
  SUPPORT_CATEGORY_LABELS,
  type ContactCategory,
  type DonationCause,
  type FinancialDonation,
  type ImpactStory,
  type SupportCategory,
  type UgandaDistrict,
} from '../types/database';

interface ImpactReceipt {
  id: string;
  donorName: string;
  donorEmail: string | null;
  amountUsd: number;
  cause: DonationCause;
  districtCode: string | null;
  reference: string;
  completedAt: string;
  emailSent?: boolean;
}

function StoryCard({ story, districtName }: { story: ImpactStory; districtName: string }) {
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [copied, setCopied] = useState(false);
  const photos = story.photo_urls || [];

  const shareUrl = `${window.location.origin}${window.location.pathname}#stories`;
  const shareText = `${story.title} (${districtName}) — Support iBOY Care Uganda: ${shareUrl}`;

  const copyShare = () => {
    navigator.clipboard?.writeText(shareUrl).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    });
  };

  useEffect(() => {
    if (photos.length <= 1 || paused) return;
    const timer = window.setInterval(() => {
      setSlide((s) => (s + 1) % photos.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [photos.length, paused]);

  return (
    <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden flex flex-col shadow-sm">
      {photos.length > 0 && (
        <div
          className="relative h-56 bg-slate-900 overflow-hidden"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onTouchStart={() => setPaused(true)}
          onTouchEnd={() => setPaused(false)}
        >
          {photos.map((url, idx) => (
            <img
              key={`${url}-${idx}`}
              src={url}
              alt={`${story.title} (${idx + 1})`}
              className={`absolute inset-0 w-full h-full object-cover transition-all duration-1000 ease-in-out ${
                idx === slide ? 'opacity-100 scale-100' : 'opacity-0 scale-105 pointer-events-none'
              }`}
            />
          ))}
          <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/50 to-transparent pointer-events-none" />
          {photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => setSlide((s) => (s - 1 + photos.length) % photos.length)}
                className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/50 text-white hover:bg-black/75 transition z-10"
                aria-label="Previous photo"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setSlide((s) => (s + 1) % photos.length)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/50 text-white hover:bg-black/75 transition z-10"
                aria-label="Next photo"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <div className="absolute bottom-2.5 inset-x-0 flex justify-center gap-1.5 z-10">
                {photos.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSlide(idx)}
                    aria-label={`Slide ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all duration-500 ${
                      idx === slide ? 'w-6 bg-white' : 'w-1.5 bg-white/55 hover:bg-white/80'
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}

      <div className="p-5 space-y-2.5 flex-1 flex flex-col">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="rounded-full bg-brand-50 text-brand-800 px-2.5 py-0.5 text-[11px] font-semibold">
            {story.category === 'community'
              ? 'Community Impact'
              : SUPPORT_CATEGORY_LABELS[story.category as SupportCategory]}
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
            <MapPin className="w-3 h-3" />
            {districtName}
          </span>
        </div>
        <h3 className="font-semibold text-slate-900">{story.title}</h3>
        <p className="text-xs text-slate-600 leading-relaxed flex-1">{story.story_text}</p>
        <p className="text-[11px] text-slate-500 pt-1">Featured: {story.beneficiary_display_name}</p>
        {story.video_url && (
          <video
            controls
            playsInline
            preload="metadata"
            src={story.video_url}
            className="w-full rounded-xl max-h-52 bg-black mt-2"
          />
        )}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1 text-slate-400">
            <Share2 className="w-3 h-3" /> Share
          </span>
          <div className="flex items-center gap-2">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
              target="_blank"
              rel="noreferrer"
              className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-medium hover:bg-emerald-100"
            >
              WhatsApp
            </a>
            <a
              href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`}
              target="_blank"
              rel="noreferrer"
              className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium hover:bg-slate-200"
            >
              X
            </a>
            <button
              type="button"
              onClick={copyShare}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium hover:bg-slate-200"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
              {copied ? 'Copied' : 'Link'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const PRESET_AMOUNTS = [10, 25, 50, 100, 250];

export function LandingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [districts, setDistricts] = useState<UgandaDistrict[]>(FALLBACK_UGANDA_DISTRICTS);
  const [stories, setStories] = useState<ImpactStory[]>([]);
  const [completedDonations, setCompletedDonations] = useState<FinancialDonation[]>([]);
  const [regionFilter, setRegionFilter] = useState<'All' | 'Northern' | 'Eastern' | 'Central' | 'Western'>('All');
  const [selectedDistrictCode, setSelectedDistrictCode] = useState<string | null>(null);
  const [storyFilter, setStoryFilter] = useState<'all' | SupportCategory | 'community'>('all');
  const [receipt, setReceipt] = useState<ImpactReceipt | null>(null);

  // PayPal Donation state
  const [amountUsd, setAmountUsd] = useState<number>(25);
  const [cause, setCause] = useState<DonationCause>('hunger_relief');
  const [donationDistrict, setDonationDistrict] = useState<string>('');
  const [donorName, setDonorName] = useState('');
  const [donorEmail, setDonorEmail] = useState('');
  const [donorMessage, setDonorMessage] = useState('');
  const [donating, setDonating] = useState(false);
  const [donationNotice, setDonationNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Contact Message state
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [contactCategory, setContactCategory] = useState<ContactCategory>('general');
  const [contactDistrict, setContactDistrict] = useState('');
  const [subject, setSubject] = useState('');
  const [contactBody, setContactBody] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [contactNotice, setContactNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeSection, setActiveSection] = useState<'hero' | 'pillars' | 'scrollytelling' | 'donate' | 'stories' | 'districts' | 'contact'>('hero');

  useEffect(() => {
    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (window.scrollY / docHeight) * 100)) : 0;
      setScrollProgress(pct);

      const ids: Array<'hero' | 'pillars' | 'scrollytelling' | 'donate' | 'stories' | 'districts' | 'contact'> = [
        'hero',
        'pillars',
        'scrollytelling',
        'donate',
        'stories',
        'districts',
        'contact',
      ];
      for (const id of [...ids].reverse()) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= 160) {
          setActiveSection(id);
          break;
        }
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    Promise.all([
      supabase.from('uganda_districts').select('*').eq('is_active', true).order('name'),
      supabase.from('impact_stories').select('*').eq('is_published', true).order('created_at', { ascending: false }),
      supabase
        .from('financial_donations')
        .select('*')
        .eq('status', 'completed')
        .order('completed_at', { ascending: false })
        .limit(50),
    ]).then(([dRes, sRes, donRes]) => {
      if (dRes.data && dRes.data.length > 0) setDistricts(dRes.data as UgandaDistrict[]);
      if (sRes.data) setStories(sRes.data as ImpactStory[]);
      if (donRes.data) setCompletedDonations(donRes.data as FinancialDonation[]);
    });
  }, []);

  // Handle PayPal redirect return
  useEffect(() => {
    const status = searchParams.get('paypal_status');
    const donationId = searchParams.get('donation_id');
    const orderId = searchParams.get('token');
    if (!status) return;

    if (status === 'cancelled') {
      setDonationNotice({ type: 'error', text: 'PayPal checkout was cancelled. No charge was made.' });
      setSearchParams({});
      return;
    }

    if (status === 'success' && donationId && orderId && isSupabaseConfigured) {
      supabase.functions
        .invoke('paypal-pay', {
          body: { action: 'donate-verify', orderId, donationId },
        })
        .then(({ data, error }) => {
          if (error || !data?.verified) {
            setDonationNotice({
              type: 'error',
              text: error?.message || 'Could not verify PayPal payment. Please contact iBOY Care support.',
            });
          } else {
            setDonationNotice({
              type: 'success',
              text: `Thank you! Your contribution was verified (Ref: ${data.reference}). Every shilling reaches communities in need.`,
            });
            if (data.receipt) {
              setReceipt({ ...data.receipt, emailSent: Boolean(data.emailSent) });
            }
          }
          setSearchParams({});
        });
    }
  }, [searchParams, setSearchParams]);

  const districtName = (code: string | null) =>
    districts.find((d) => d.code === code)?.name || 'Uganda';

  const handleDonate = async (e: React.FormEvent) => {
    e.preventDefault();
    setDonationNotice(null);
    if (!isSupabaseConfigured) {
      setDonationNotice({ type: 'error', text: 'Supabase is not configured yet.' });
      return;
    }
    if (amountUsd < 1) {
      setDonationNotice({ type: 'error', text: 'Minimum contribution is $1 USD.' });
      return;
    }

    setDonating(true);
    try {
      const redirectUrl = `${window.location.origin}${window.location.pathname}`;
      const { data, error } = await supabase.functions.invoke('paypal-pay', {
        body: {
          action: 'donate-initiate',
          amountUsd,
          cause,
          districtCode: donationDistrict || null,
          donorName,
          donorEmail,
          message: donorMessage,
          redirectUrl,
        },
      });
      if (error || !data?.link) {
        setDonationNotice({
          type: 'error',
          text: error?.message || data?.error || 'Unable to start PayPal checkout right now.',
        });
        return;
      }
      window.location.href = data.link;
    } finally {
      setDonating(false);
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactNotice(null);
    if (!isSupabaseConfigured) {
      setContactNotice({ type: 'error', text: 'Supabase is not configured yet.' });
      return;
    }

    setSendingMsg(true);
    try {
      const { error } = await supabase.from('contact_messages').insert({
        sender_name: senderName.trim(),
        sender_email: senderEmail.trim(),
        sender_phone: senderPhone.trim() || null,
        subject: subject.trim(),
        category: contactCategory,
        district_code: contactDistrict || null,
        message: contactBody.trim(),
      });
      if (error) {
        setContactNotice({ type: 'error', text: error.message });
      } else {
        setContactNotice({
          type: 'success',
          text: 'Thank you for reaching out. Our iBOY Care team has received your message.',
        });
        setSenderName('');
        setSenderEmail('');
        setSenderPhone('');
        setSubject('');
        setContactBody('');
        setContactDistrict('');
      }
    } finally {
      setSendingMsg(false);
    }
  };

  const handleSelectDonation = (selectedCause: DonationCause, selectedAmount: number, selectedDistrict: string) => {
    setCause(selectedCause);
    setAmountUsd(selectedAmount);
    setDonationDistrict(selectedDistrict);
    document.getElementById('donate')?.scrollIntoView({ behavior: 'smooth' });
  };

  const totalRaisedUsd = completedDonations.reduce((sum, d) => sum + Number(d.amount_usd || 0), 0);
  const foodPacksEquivalent = Math.floor(totalRaisedUsd / 25);

  const filteredDistricts =
    regionFilter === 'All' ? districts : districts.filter((d) => d.region === regionFilter);

  const filteredStories = stories.filter((s) => {
    const matchesCat = storyFilter === 'all' || s.category === storyFilter;
    const matchesDist = !selectedDistrictCode || s.district_code === selectedDistrictCode;
    return matchesCat && matchesDist;
  });

  return (
    <div className="space-y-12">
      {/* Scroll-Driven Navigation Strip */}
      <div className="sticky top-16 z-20 -mx-4 px-4 py-2 bg-white/85 backdrop-blur border-b border-slate-200/80 shadow-sm">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {(
              [
                { id: 'hero', label: 'Mission' },
                { id: 'pillars', label: 'Pillars' },
                { id: 'scrollytelling', label: 'Journey' },
                { id: 'donate', label: 'Donate' },
                { id: 'stories', label: 'Stories' },
                { id: 'districts', label: 'Districts' },
                { id: 'contact', label: 'Message' },
              ] as const
            ).map((sec) => (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap transition-all ${
                  activeSection === sec.id
                    ? 'bg-brand-700 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {sec.label}
              </a>
            ))}
          </div>
          <div className="hidden sm:flex items-center gap-2 shrink-0">
            <svg width="24" height="24" viewBox="0 0 24 24" className="text-brand-700">
              <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2.5" />
              <circle
                cx="12"
                cy="12"
                r="9"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeDasharray="56.5"
                strokeDashoffset={56.5 - (56.5 * scrollProgress) / 100}
                strokeLinecap="round"
                transform="rotate(-90 12 12)"
              />
            </svg>
            <span className="text-[11px] font-semibold text-slate-600 w-8 text-right">
              {Math.round(scrollProgress)}%
            </span>
          </div>
        </div>
      </div>

      {/* Hero */}
      <section
        id="hero"
        className="rounded-3xl bg-gradient-to-br from-brand-900 via-brand-800 to-accent-700 text-white p-6 md:p-12 shadow-lg animate-fade-up"
      >
        <div className="max-w-3xl space-y-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
            <Sparkles className="w-3.5 h-3.5" />
            iBOY Care • Uganda Humanitarian &amp; Community Hub
          </span>
          <h1 className="text-3xl md:text-4xl font-bold leading-tight">
            Nourishing Hunger-Stricken Families, Uplifting Vulnerable Children &amp; Supporting Persons with Disabilities
          </h1>
          <p className="text-sm md:text-base text-emerald-50 leading-relaxed">
            Across Uganda—from Karamoja’s drought-hit communities to flood-affected valleys in Kasese and rural
            villages in Acholi and Buganda—iBOY Care connects compassionate supporters with verified local relief.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <a
              href="#donate"
              className="inline-flex items-center gap-2 rounded-xl bg-white text-brand-800 px-5 py-2.5 text-sm font-semibold hover:bg-emerald-50 transition"
            >
              <HandHeart className="w-4 h-4" />
              Donate via PayPal
            </a>
            <a
              href="#stories"
              className="inline-flex items-center gap-2 rounded-xl bg-white/15 text-white px-5 py-2.5 text-sm font-semibold hover:bg-white/25 transition"
            >
              Read Impact Stories
            </a>
            <Link
              to="/team-partners"
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 text-white px-5 py-2.5 text-sm font-semibold hover:bg-white/10 transition"
            >
              <Users className="w-4 h-4" />
              Team &amp; Partners
            </Link>
          </div>
        </div>
      </section>

      {/* Live Impact & Transparency Counter */}
      <section className="grid gap-3 grid-cols-2 md:grid-cols-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
          <p className="text-[11px] font-medium text-slate-500">Verified Funds Raised</p>
          <p className="text-2xl font-extrabold text-brand-700 mt-0.5">\${totalRaisedUsd.toLocaleString()}</p>
          <p className="text-[11px] text-slate-400">{completedDonations.length} PayPal contributions</p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
          <p className="text-[11px] font-medium text-slate-500">Food Packs Equivalent</p>
          <p className="text-2xl font-extrabold text-accent-700 mt-0.5">{foodPacksEquivalent}+</p>
          <p className="text-[11px] text-slate-400">\$25 per household food pack</p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
          <p className="text-[11px] font-medium text-slate-500">Uganda Districts</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-0.5">{districts.length}</p>
          <p className="text-[11px] text-slate-400">Active relief corridors</p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
          <p className="text-[11px] font-medium text-slate-500">Published Field Stories</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-0.5">{stories.length}</p>
          <p className="text-[11px] text-slate-400">Verified community updates</p>
        </div>
      </section>

      {/* 3 Core Pillars */}
      <section id="pillars" className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-2.5 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
            <Utensils className="w-5 h-5" />
          </div>
          <h2 className="font-bold text-slate-900">Hunger &amp; Food Relief</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Emergency maize flour, beans, cooking oil, and fortified nutrition packs delivered by field contractors to
            food-insecure households.
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-2.5 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-brand-700 flex items-center justify-center">
            <Baby className="w-5 h-5" />
          </div>
          <h2 className="font-bold text-slate-900">Child Support &amp; Education</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            School fees, uniforms, learning materials, healthcare referrals, and safe community follow-ups for orphaned
            and vulnerable children.
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-2.5 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center">
            <Accessibility className="w-5 h-5" />
          </div>
          <h2 className="font-bold text-slate-900">Disabled Persons Relief</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Wheelchairs, crutches, hearing aids, inclusive learning kits, and household livelihood support for persons
            with disabilities.
          </p>
        </div>
      </section>

      {/* Donations Hub */}
      <ScrollytellingSection onSelectDonation={handleSelectDonation} />

      <section id="donate" className="rounded-3xl bg-white border border-slate-200 p-6 md:p-8 shadow-sm space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 max-w-xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 uppercase tracking-wide">
              <HeartHandshake className="w-4 h-4" />
              Direct Relief Contributions
            </span>
            <h2 className="text-2xl font-bold text-slate-900">Support iBOY Care via PayPal</h2>
            <p className="text-xs text-slate-600">
              Contributions go directly toward food rations, child welfare, and assistive mobility equipment in Uganda.
              Pay securely with PayPal, Visa, or Mastercard.
            </p>
          </div>
          <div className="rounded-xl bg-brand-50 border border-brand-100 px-4 py-2.5 text-xs text-brand-900">
            <p className="font-semibold">\$25 ≈ 1 family food pack</p>
            <p className="text-brand-700">\$100 ≈ Pediatric wheelchair / school term</p>
          </div>
        </div>

        {donationNotice && (
          <div
            className={`rounded-xl p-3.5 text-xs border flex items-center gap-2 ${
              donationNotice.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{donationNotice.text}</span>
          </div>
        )}

        {receipt && (
          <div className="rounded-2xl border-2 border-emerald-300 bg-emerald-50/70 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">
                  Official iBOY Care Impact Receipt
                </p>
                <p className="text-lg font-bold text-slate-900">
                  \${Number(receipt.amountUsd).toFixed(2)} USD — {DONATION_CAUSE_LABELS[receipt.cause]}
                </p>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-emerald-300 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
              >
                <Printer className="w-3.5 h-3.5" />
                Print / Save PDF
              </button>
            </div>
            <div className="grid gap-2 sm:grid-cols-3 text-xs text-slate-700">
              <div>
                <span className="text-slate-500 block">Supporter</span>
                <span className="font-semibold">{receipt.donorName}</span>
              </div>
              <div>
                <span className="text-slate-500 block">PayPal Reference</span>
                <span className="font-mono font-semibold">{receipt.reference}</span>
              </div>
              <div>
                <span className="text-slate-500 block">District</span>
                <span className="font-semibold">{districtName(receipt.districtCode)}</span>
              </div>
            </div>
            {receipt.emailSent && receipt.donorEmail && (
              <p className="text-[11px] text-emerald-700">
                A copy of this receipt has been emailed to {receipt.donorEmail}.
              </p>
            )}
          </div>
        )}

        <form onSubmit={handleDonate} className="grid gap-5 md:grid-cols-2">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">Choose Amount (USD)</label>
              <div className="flex flex-wrap gap-2 mb-2">
                {PRESET_AMOUNTS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setAmountUsd(amt)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
                      amountUsd === amt
                        ? 'bg-brand-700 text-white border-brand-700'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    \${amt}
                  </button>
                ))}
              </div>
              <input
                type="number"
                min={1}
                step={1}
                value={amountUsd}
                onChange={(e) => setAmountUsd(Math.max(1, Number(e.target.value)))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                placeholder="Custom USD amount"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Relief Cause</label>
                <select
                  value={cause}
                  onChange={(e) => setCause(e.target.value as DonationCause)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:border-brand-600 focus:outline-none"
                >
                  {(Object.keys(DONATION_CAUSE_LABELS) as DonationCause[]).map((k) => (
                    <option key={k} value={k}>
                      {DONATION_CAUSE_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Target District (Optional)</label>
                <select
                  value={donationDistrict}
                  onChange={(e) => setDonationDistrict(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:border-brand-600 focus:outline-none"
                >
                  <option value="">Any Priority District</option>
                  {districts.map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.name} ({d.food_security_status})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Your Name (Optional)</label>
                <input
                  type="text"
                  value={donorName}
                  onChange={(e) => setDonorName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                  placeholder="Anonymous Supporter"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email for Receipt (Optional)</label>
                <input
                  type="email"
                  value={donorEmail}
                  onChange={(e) => setDonorEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                  placeholder="you@example.com"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Note / Dedication (Optional)</label>
              <textarea
                rows={2}
                value={donorMessage}
                onChange={(e) => setDonorMessage(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                placeholder="Share a word of encouragement for the community..."
              />
            </div>
            <button
              type="submit"
              disabled={donating}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-brand-700 text-white py-2.5 px-5 text-sm font-semibold hover:bg-brand-800 disabled:opacity-50 transition"
            >
              <CreditCard className="w-4 h-4" />
              {donating ? 'Redirecting to PayPal...' : `Contribute $${amountUsd} via PayPal`}
            </button>
          </div>
        </form>

        {completedDonations.length > 0 && (
          <div className="pt-4 border-t border-slate-100 space-y-2.5">
            <p className="text-xs font-semibold text-slate-700">Recent Verified Supporters</p>
            <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
              {completedDonations.slice(0, 6).map((d) => (
                <div key={d.id} className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 text-xs space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900 truncate">{d.donor_name}</span>
                    <span className="font-bold text-brand-700">\${Number(d.amount_usd).toFixed(0)}</span>
                  </div>
                  <p className="text-[11px] text-slate-500">{DONATION_CAUSE_LABELS[d.cause]}</p>
                  {d.message && <p className="text-[11px] text-slate-600 italic truncate">“{d.message}”</p>}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Impact Stories */}
      <section id="stories" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Impact Stories from the Field</h2>
            <p className="text-xs text-slate-600">Real updates verified and published by the iBOY Care team.</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'hunger_relief', 'child_support', 'disability_aid', 'community'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setStoryFilter(cat)}
                className={`px-3 py-1 rounded-full text-xs font-medium border transition ${
                  storyFilter === cat
                    ? 'bg-brand-700 text-white border-brand-700'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {cat === 'all'
                  ? 'All Stories'
                  : cat === 'community'
                    ? 'Community'
                    : SUPPORT_CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>
        </div>

        {filteredStories.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-6 text-sm text-slate-600">
            Published impact stories from Uganda field operations will appear here.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {filteredStories.map((story) => (
              <StoryCard key={story.id} story={story} districtName={districtName(story.district_code)} />
            ))}
          </div>
        )}
      </section>

      {/* Uganda District Coverage */}
      <section id="districts" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900 inline-flex items-center gap-2">
              <MapPin className="w-5 h-5 text-brand-700" />
              Uganda District Coverage
            </h2>
            <p className="text-xs text-slate-600">
              Active relief corridors prioritized by food security and community vulnerability.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(['All', 'Northern', 'Eastern', 'Central', 'Western'] as const).map((reg) => (
              <button
                key={reg}
                type="button"
                onClick={() => setRegionFilter(reg)}
                className={`px-3 py-1 rounded-full text-xs font-medium border transition ${
                  regionFilter === reg
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {reg}
              </button>
            ))}
          </div>
        </div>

        <UgandaReliefMap
          districts={districts}
          selectedCode={selectedDistrictCode}
          onSelectDistrict={(d) =>
            setSelectedDistrictCode((prev) => (prev === d.code ? null : d.code))
          }
          onFundDistrict={(code) => {
            setDonationDistrict(code);
            document.getElementById('donate')?.scrollIntoView({ behavior: 'smooth' });
          }}
        />

        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
          {filteredDistricts.map((d) => (
            <div key={d.code} className="rounded-2xl bg-white border border-slate-200 p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold text-sm text-slate-900">{d.name}</h3>
                <FoodSecurityBadge status={d.food_security_status} />
              </div>
              <p className="text-[11px] font-medium text-brand-700">
                {d.region} • {d.sub_region}
              </p>
              {d.notes && <p className="text-xs text-slate-600 leading-relaxed">{d.notes}</p>}
            </div>
          ))}
        </div>
      </section>

      {/* Contact / Message Admin */}
      <section id="contact" className="rounded-3xl bg-white border border-slate-200 p-6 md:p-8 shadow-sm space-y-4">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-slate-900 inline-flex items-center gap-2">
            <Mail className="w-5 h-5 text-brand-700" />
            Message iBOY Care
          </h2>
          <p className="text-xs text-slate-600">
            Have a question, partnership proposal, or urgent community need in Uganda? Send a message directly to our
            admin team.
          </p>
        </div>

        {contactNotice && (
          <div
            className={`rounded-xl p-3 text-xs border ${
              contactNotice.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            {contactNotice.text}
          </div>
        )}

        <form onSubmit={handleContactSubmit} className="grid gap-3 md:grid-cols-2">
          <input
            type="text"
            required
            value={senderName}
            onChange={(e) => setSenderName(e.target.value)}
            placeholder="Your Full Name"
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
          />
          <input
            type="email"
            required
            value={senderEmail}
            onChange={(e) => setSenderEmail(e.target.value)}
            placeholder="Your Email"
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
          />
          <input
            type="tel"
            value={senderPhone}
            onChange={(e) => setSenderPhone(e.target.value)}
            placeholder="Phone / WhatsApp (Optional)"
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={contactCategory}
              onChange={(e) => setContactCategory(e.target.value as ContactCategory)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:border-brand-600 focus:outline-none"
            >
              <option value="general">General Inquiry</option>
              <option value="donation">Donation Support</option>
              <option value="volunteer">Volunteer / Field Work</option>
              <option value="partnership">Partnership</option>
              <option value="urgent_need">Urgent Community Need</option>
            </select>
            <select
              value={contactDistrict}
              onChange={(e) => setContactDistrict(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:border-brand-600 focus:outline-none"
            >
              <option value="">District (Optional)</option>
              {districts.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject"
            className="md:col-span-2 rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
          />
          <textarea
            rows={3}
            required
            value={contactBody}
            onChange={(e) => setContactBody(e.target.value)}
            placeholder="Write your message..."
            className="md:col-span-2 rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
          />
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={sendingMsg}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 text-white px-5 py-2.5 text-sm font-semibold hover:bg-slate-800 disabled:opacity-50 transition"
            >
              <Send className="w-4 h-4" />
              {sendingMsg ? 'Sending...' : 'Send Message'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import {
  Accessibility,
  ArrowRight,
  Baby,
  HandHeart,
  MapPin,
  Pause,
  Play,
  ShieldCheck,
  Utensils,
} from 'lucide-react';
import type { DonationCause } from '../types/database';

interface Chapter {
  id: string;
  step: string;
  badge: string;
  district: string;
  districtCode: string;
  title: string;
  narrative: string;
  statValue: string;
  statLabel: string;
  impactDetail: string;
  suggestedAmount: number;
  cause: DonationCause;
  gradient: string;
  icon: typeof Utensils;
}

const CHAPTERS: Chapter[] = [
  {
    id: 'karamoja-hunger',
    step: '01',
    badge: 'Hunger Emergency',
    district: 'Kaabong & Kotido, Karamoja',
    districtCode: 'UG-KTD',
    title: 'When the rains fail, a single food pack keeps a family alive.',
    narrative:
      'In northern Karamoja, prolonged dry spells have left thousands of pastoralist households eating once every two days. Our local field contractors reach remote manyattas directly—delivering maize flour, beans, cooking oil, and fortified porridge for infants.',
    statValue: '1,200+',
    statLabel: 'Family food packs dispatched',
    impactDetail: '$25 feeds a household of 5 for two weeks',
    suggestedAmount: 25,
    cause: 'hunger_relief',
    gradient: 'from-amber-950 via-amber-900 to-brand-900',
    icon: Utensils,
  },
  {
    id: 'child-education',
    step: '02',
    badge: 'Child Support',
    district: 'Gulu & Kitgum, Acholi',
    districtCode: 'UG-GUL',
    title: 'A warm school meal turns an empty desk into a future.',
    narrative:
      'Orphaned and vulnerable children often drop out of primary school simply to search for food or casual labor. iBOY Care pairs school feeding with uniforms, exercise books, and local guardian follow-ups so children stay in class and thrive.',
    statValue: '340+',
    statLabel: 'Children kept in school',
    impactDetail: '$35 covers a child’s school kit & meals for a term',
    suggestedAmount: 35,
    cause: 'child_support',
    gradient: 'from-brand-950 via-brand-800 to-emerald-800',
    icon: Baby,
  },
  {
    id: 'disability-mobility',
    step: '03',
    badge: 'Disabled Persons Relief',
    district: 'Wakiso & Kasese',
    districtCode: 'UG-WKS',
    title: 'Mobility means going to school, to market, and to church with dignity.',
    narrative:
      'Across rural Uganda, children and adults with physical disabilities are often confined indoors without a wheelchair or crutches. We partner with local workshops to custom-fit pediatric wheelchairs, crutches, and hearing aids.',
    statValue: '45+',
    statLabel: 'Wheelchairs & assistive kits delivered',
    impactDetail: '$100 funds a custom-fitted wheelchair & follow-up',
    suggestedAmount: 100,
    cause: 'disability_aid',
    gradient: 'from-sky-950 via-brand-900 to-brand-800',
    icon: Accessibility,
  },
  {
    id: 'verified-impact',
    step: '04',
    badge: '100% Field Verified',
    district: '15+ Districts Across Uganda',
    districtCode: 'UG-KSS',
    title: 'Every contribution is tracked from PayPal to the parish.',
    narrative:
      'Verified Ugandan field contractors register households on the ground, prioritize critical hunger and disability cases, and upload photo and video impact stories once aid is delivered—so you see the exact lives your generosity touches.',
    statValue: '15+',
    statLabel: 'Active Ugandan relief districts',
    impactDetail: '$50 supports rapid emergency dispatch & logistics',
    suggestedAmount: 50,
    cause: 'general_relief',
    gradient: 'from-slate-950 via-brand-900 to-amber-800',
    icon: ShieldCheck,
  },
];

interface ScrollytellingSectionProps {
  onSelectDonation: (cause: DonationCause, amountUsd: number, districtCode: string) => void;
}

export function ScrollytellingSection({ onSelectDonation }: ScrollytellingSectionProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [progress, setProgress] = useState(0); // 0 to 1 across entire journey
  const sectionRef = useRef<HTMLElement | null>(null);
  const stepRefs = useRef<Array<HTMLDivElement | null>>([]);
  const rafRef = useRef<number | null>(null);

  // IntersectionObserver for chapter highlight
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute('data-step-index'));
            if (!Number.isNaN(idx)) {
              setActiveIndex(idx);
            }
          }
        });
      },
      { rootMargin: '-35% 0px -45% 0px', threshold: 0.1 }
    );

    stepRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  // Scroll-scrub progress (0..1) or smooth autoplay loop
  useEffect(() => {
    if (isAutoPlaying) {
      const timer = window.setInterval(() => {
        setProgress((prev) => {
          const next = prev >= 1 ? 0 : prev + 0.004;
          const idx = Math.min(CHAPTERS.length - 1, Math.floor(next * CHAPTERS.length));
          setActiveIndex(idx);
          return next;
        });
      }, 40);
      return () => window.clearInterval(timer);
    }

    const handleScroll = () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        const container = sectionRef.current;
        if (!container) return;
        const rect = container.getBoundingClientRect();
        const totalTravel = Math.max(1, rect.height - window.innerHeight * 0.55);
        const traveled = Math.min(totalTravel, Math.max(0, window.innerHeight * 0.35 - rect.top));
        setProgress(traveled / totalTravel);
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isAutoPlaying]);

  const active = CHAPTERS[activeIndex] || CHAPTERS[0];
  const ActiveIcon = active.icon;

  // Derived animation parameters from scroll/autoplay progress (0..1)
  const sunX = 18 + progress * 64; // sunrise arc across Uganda hills
  const sunY = 58 - Math.sin(progress * Math.PI) * 38;
  const convoyX = 8 + progress * 76; // relief vehicle moving across the path
  const pathDashOffset = Math.max(0, 260 - progress * 260);
  const scrollPct = Math.round(progress * 100);

  return (
    <section ref={sectionRef} id="scrollytelling" className="space-y-6">
      <div className="space-y-1.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 uppercase tracking-wide">
          <HandHeart className="w-4 h-4" />
          Humanitarian Story in Motion
        </span>
        <h2 className="text-2xl md:text-3xl font-bold text-slate-900">
          Scroll to Follow the Journey of Relief Across Uganda
        </h2>
        <p className="text-xs md:text-sm text-slate-600 max-w-2xl">
          Watch the relief route unfold as you scroll through each chapter—or press Play Story to watch it animate
          automatically.
        </p>
      </div>

      <div className="grid gap-8 md:grid-cols-12 items-start">
        {/* Left: Scrolling narrative chapters */}
        <div className="md:col-span-6 space-y-6">
          {CHAPTERS.map((ch, idx) => {
            const isActive = idx === activeIndex;
            const Icon = ch.icon;
            return (
              <div
                key={ch.id}
                ref={(el) => {
                  stepRefs.current[idx] = el;
                }}
                data-step-index={idx}
                onClick={() => {
                  setActiveIndex(idx);
                  setProgress((idx + 0.15) / CHAPTERS.length);
                }}
                className={`cursor-pointer rounded-2xl border p-6 transition-all duration-500 ${
                  isActive
                    ? 'bg-white border-brand-500 shadow-lg scale-[1.01]'
                    : 'bg-white/70 border-slate-200 opacity-75 hover:opacity-100'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 text-brand-800 px-3 py-1 text-[11px] font-semibold">
                    <Icon className="w-3.5 h-3.5" />
                    Chapter {ch.step} • {ch.badge}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                    <MapPin className="w-3 h-3" />
                    {ch.district}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-slate-900 leading-snug">{ch.title}</h3>
                <p className="text-xs md:text-sm text-slate-600 leading-relaxed mt-2">{ch.narrative}</p>

                <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-accent-700">{ch.impactDetail}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectDonation(ch.cause, ch.suggestedAmount, ch.districtCode);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-800"
                  >
                    Fund \${ch.suggestedAmount} <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right: Sticky scroll-scrubbed animated SVG scene */}
        <div className="md:col-span-6 md:sticky md:top-32">
          <div
            className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${active.gradient} text-white shadow-2xl min-h-[430px] flex flex-col justify-between border border-white/10 transition-colors duration-700`}
          >
            {/* Scroll-scrubbed animated Uganda landscape & relief route SVG */}
            <svg
              viewBox="0 0 400 220"
              preserveAspectRatio="xMidYMid slice"
              className="absolute inset-0 w-full h-full opacity-55 pointer-events-none"
            >
              <defs>
                <radialGradient id="sunGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.9" />
                  <stop offset="60%" stopColor="#f59e0b" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Moving sun arc */}
              <circle cx={sunX * 4} cy={sunY * 2.2} r="44" fill="url(#sunGlow)" />
              <circle cx={sunX * 4} cy={sunY * 2.2} r="13" fill="#fde68a" opacity="0.9" />

              {/* Rolling Ugandan hills */}
              <path
                d="M0,165 Q90,120 190,152 T400,145 L400,220 L0,220 Z"
                fill="#064e3b"
                opacity="0.55"
              />
              <path
                d="M0,185 Q120,148 240,178 T400,168 L400,220 L0,220 Z"
                fill="#022c22"
                opacity="0.8"
              />

              {/* Animated relief route path */}
              <path
                d="M 28 192 Q 115 155 200 175 T 372 162"
                fill="none"
                stroke="#fcd34d"
                strokeWidth="2.5"
                strokeDasharray="260"
                strokeDashoffset={pathDashOffset}
                strokeLinecap="round"
              />

              {/* District milestone nodes */}
              {[28, 145, 260, 372].map((cx, i) => {
                const reached = i <= activeIndex;
                const cy = i === 0 ? 192 : i === 1 ? 166 : i === 2 ? 173 : 162;
                return (
                  <g key={cx}>
                    <circle
                      cx={cx}
                      cy={cy}
                      r={reached ? 6 : 4}
                      fill={reached ? '#fbbf24' : '#ffffff44'}
                    />
                    {reached && (
                      <circle cx={cx} cy={cy} r="11" fill="none" stroke="#fbbf24" strokeOpacity="0.45" />
                    )}
                  </g>
                );
              })}

              {/* Moving relief marker along horizon */}
              <circle
                cx={convoyX * 4}
                cy={172 - Math.sin(progress * Math.PI) * 8}
                r="5.5"
                fill="#ffffff"
              />
            </svg>

            <div className="relative z-10 p-6 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 rounded-full bg-black/40 backdrop-blur px-3 py-1 text-xs font-semibold border border-white/15">
                <ActiveIcon className="w-4 h-4 text-accent-400" />
                {active.badge}
              </span>

              <button
                type="button"
                onClick={() => setIsAutoPlaying((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur px-3 py-1 text-[11px] font-semibold transition border border-white/20"
              >
                {isAutoPlaying ? (
                  <>
                    <Pause className="w-3 h-3" />
                    Scroll-Sync
                  </>
                ) : (
                  <>
                    <Play className="w-3 h-3" />
                    Play Story
                  </>
                )}
              </button>
            </div>

            <div className="relative z-10 p-6 md:p-8 space-y-4">
              <div className="space-y-1 animate-fade-up" key={active.id}>
                <p className="text-4xl md:text-5xl font-extrabold tracking-tight text-white drop-shadow">
                  {active.statValue}
                </p>
                <p className="text-sm font-semibold text-emerald-200">{active.statLabel}</p>
                <p className="text-xs text-white/90 leading-relaxed max-w-md pt-1">{active.impactDetail}</p>
              </div>

              {/* Progress scrub bar */}
              <div className="space-y-1.5">
                <div className="h-1 w-full rounded-full bg-white/20 overflow-hidden">
                  <div
                    className="h-full bg-accent-400 transition-all duration-100"
                    style={{ width: `${scrollPct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] text-white/75">
                  <span>{isAutoPlaying ? 'Auto-playing relief journey' : 'Scroll to scrub relief journey'}</span>
                  <div className="flex items-center gap-1.5">
                    {CHAPTERS.map((c, idx) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setActiveIndex(idx);
                          setProgress((idx + 0.15) / CHAPTERS.length);
                        }}
                        aria-label={`Jump to chapter ${idx + 1}`}
                        className={`h-1.5 rounded-full transition-all ${
                          idx === activeIndex ? 'w-5 bg-white' : 'w-1.5 bg-white/45 hover:bg-white/75'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/15">
                <div className="text-xs text-white/90">
                  <span className="block font-semibold text-white">{active.district}</span>
                  <span>Verified local delivery</span>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectDonation(active.cause, active.suggestedAmount, active.districtCode)}
                  className="inline-flex items-center gap-2 rounded-xl bg-white text-brand-900 px-4 py-2.5 text-xs font-bold hover:bg-amber-50 transition shadow-lg"
                >
                  <HandHeart className="w-4 h-4" />
                  Give \${active.suggestedAmount} Now
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

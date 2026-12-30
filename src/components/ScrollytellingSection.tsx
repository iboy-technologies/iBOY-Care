import { useEffect, useRef, useState } from 'react';
import { Accessibility, ArrowRight, Baby, HandHeart, MapPin, ShieldCheck, Utensils } from 'lucide-react';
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
    gradient: 'from-amber-900 via-amber-800 to-brand-900',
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
    gradient: 'from-brand-900 via-brand-800 to-emerald-800',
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
    gradient: 'from-sky-900 via-brand-900 to-brand-800',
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
    gradient: 'from-slate-900 via-brand-900 to-accent-700',
    icon: ShieldCheck,
  },
];

interface ScrollytellingSectionProps {
  onSelectDonation: (cause: DonationCause, amountUsd: number, districtCode: string) => void;
}

export function ScrollytellingSection({ onSelectDonation }: ScrollytellingSectionProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const stepRefs = useRef<Array<HTMLDivElement | null>>([]);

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

  const active = CHAPTERS[activeIndex] || CHAPTERS[0];
  const ActiveIcon = active.icon;

  return (
    <section id="scrollytelling" className="space-y-6">
      <div className="space-y-1.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 uppercase tracking-wide">
          <HandHeart className="w-4 h-4" />
          The Journey of Your Gift
        </span>
        <h2 className="text-2xl md:text-3xl font-bold text-slate-900">
          Scroll to See How Your Support Transforms Lives in Uganda
        </h2>
        <p className="text-xs md:text-sm text-slate-600 max-w-2xl">
          Follow four real-world relief corridors from Karamoja to Kasese—and fund any chapter directly in one click.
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
                onClick={() => setActiveIndex(idx)}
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

        {/* Right: Sticky animated visual stage */}
        <div className="md:col-span-6 md:sticky md:top-32">
          <div
            className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${active.gradient} text-white p-7 md:p-9 shadow-xl transition-all duration-700 min-h-[380px] flex flex-col justify-between`}
          >
            {/* Subtle animated decorative rings */}
            <div className="absolute -right-12 -top-12 w-52 h-52 rounded-full bg-white/10 blur-2xl animate-float-slow pointer-events-none" />
            <div className="absolute -left-10 -bottom-10 w-44 h-44 rounded-full bg-accent-500/20 blur-2xl pointer-events-none" />

            <div className="relative z-10 flex items-center justify-between">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                <ActiveIcon className="w-4 h-4" />
                {active.badge}
              </span>
              <div className="flex items-center gap-1.5">
                {CHAPTERS.map((c, idx) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`Jump to chapter ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      idx === activeIndex ? 'w-6 bg-white' : 'w-2 bg-white/40 hover:bg-white/70'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="relative z-10 my-8 space-y-2 animate-fade-up" key={active.id}>
              <p className="text-4xl md:text-5xl font-extrabold tracking-tight">{active.statValue}</p>
              <p className="text-sm font-medium text-emerald-100">{active.statLabel}</p>
              <p className="text-xs text-white/80 pt-2 leading-relaxed max-w-md">{active.impactDetail}</p>
            </div>

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/15">
              <div className="text-xs text-white/80">
                <span className="block font-semibold text-white">{active.district}</span>
                <span>Verified local delivery</span>
              </div>
              <button
                type="button"
                onClick={() => onSelectDonation(active.cause, active.suggestedAmount, active.districtCode)}
                className="inline-flex items-center gap-2 rounded-xl bg-white text-brand-900 px-4 py-2.5 text-xs font-bold hover:bg-amber-50 transition shadow"
              >
                <HandHeart className="w-4 h-4" />
                Give \${active.suggestedAmount} Now
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

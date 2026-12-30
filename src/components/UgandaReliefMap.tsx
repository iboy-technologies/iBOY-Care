import { MapPin } from 'lucide-react';
import { FoodSecurityBadge } from './StatusBadge';
import type { FoodSecurityStatus, UgandaDistrict } from '../types/database';

const STATUS_PIN_COLORS: Record<FoodSecurityStatus, string> = {
  emergency: '#e11d48',
  crisis: '#ea580c',
  stressed: '#d97706',
  normal: '#059669',
};

// Approximate normalized coordinates (0..400 x 0..420) on the Uganda SVG map
const DISTRICT_COORDS: Record<string, { x: number; y: number }> = {
  'UG-KBG': { x: 318, y: 74 },
  'UG-KTD': { x: 302, y: 108 },
  'UG-MRT': { x: 330, y: 142 },
  'UG-NPK': { x: 298, y: 156 },
  'UG-AMD': { x: 336, y: 184 },
  'UG-GUL': { x: 185, y: 118 },
  'UG-KTM': { x: 232, y: 88 },
  'UG-ARU': { x: 95, y: 105 },
  'UG-MBL': { x: 294, y: 245 },
  'UG-SRT': { x: 262, y: 196 },
  'UG-JNJ': { x: 244, y: 282 },
  'UG-KMP': { x: 196, y: 292 },
  'UG-WKS': { x: 180, y: 308 },
  'UG-KSS': { x: 64, y: 276 },
  'UG-MBR': { x: 106, y: 338 },
};

function getDistrictPoint(d: UgandaDistrict, idx: number): { x: number; y: number } {
  if (DISTRICT_COORDS[d.code]) return DISTRICT_COORDS[d.code];
  const base =
    d.region === 'Northern'
      ? { x: 210, y: 120 }
      : d.region === 'Eastern'
        ? { x: 280, y: 230 }
        : d.region === 'Western'
          ? { x: 92, y: 295 }
          : { x: 190, y: 285 };
  return {
    x: base.x + ((idx % 3) - 1) * 24,
    y: base.y + (Math.floor(idx / 3) % 2) * 20,
  };
}

interface UgandaReliefMapProps {
  districts: UgandaDistrict[];
  selectedCode: string | null;
  onSelectDistrict: (district: UgandaDistrict) => void;
  onFundDistrict: (districtCode: string) => void;
}

export function UgandaReliefMap({
  districts,
  selectedCode,
  onSelectDistrict,
  onFundDistrict,
}: UgandaReliefMapProps) {
  const activeDistrict = districts.find((d) => d.code === selectedCode) || districts[0] || null;

  return (
    <div className="grid gap-6 md:grid-cols-12 items-center rounded-3xl bg-white border border-slate-200 p-5 md:p-7 shadow-sm">
      <div className="md:col-span-7 relative rounded-2xl bg-gradient-to-br from-emerald-50/70 via-amber-50/40 to-slate-50 border border-slate-200/80 p-4">
        <svg viewBox="0 0 400 420" className="w-full max-h-[360px] mx-auto">
          {/* Stylized Uganda border silhouette */}
          <path
            d="M 88 72 L 155 62 L 228 56 L 306 54 L 346 92 L 352 162 L 336 226 L 306 276 L 268 312 L 210 340 L 146 376 L 78 368 L 54 326 L 46 272 L 72 214 L 78 148 Z"
            fill="#ecfdf5"
            stroke="#047857"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Lake Victoria subtle contour */}
          <path
            d="M 192 316 Q 242 298 286 322 L 274 378 L 178 380 Z"
            fill="#bae6fd"
            opacity="0.55"
          />
          <text x="228" y="352" fontSize="9" fill="#0369a1" fontWeight="600" opacity="0.8">
            Lake Victoria
          </text>

          {/* Region watermarks */}
          <text x="172" y="95" fontSize="10" fill="#065f46" opacity="0.35" fontWeight="700">
            NORTHERN
          </text>
          <text x="255" y="220" fontSize="10" fill="#065f46" opacity="0.35" fontWeight="700">
            EASTERN
          </text>
          <text x="165" y="268" fontSize="10" fill="#065f46" opacity="0.35" fontWeight="700">
            CENTRAL
          </text>
          <text x="72" y="245" fontSize="10" fill="#065f46" opacity="0.35" fontWeight="700">
            WESTERN
          </text>

          {/* Interactive district pins */}
          {districts.map((d, idx) => {
            const pt = getDistrictPoint(d, idx);
            const color = STATUS_PIN_COLORS[d.food_security_status];
            const isSelected = activeDistrict?.code === d.code;
            return (
              <g
                key={d.code}
                className="cursor-pointer"
                onClick={() => onSelectDistrict(d)}
              >
                {isSelected && (
                  <circle cx={pt.x} cy={pt.y} r="15" fill={color} opacity="0.22" className="animate-ping" />
                )}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isSelected ? 9 : 6.5}
                  fill={color}
                  stroke="#ffffff"
                  strokeWidth="2"
                />
                <text
                  x={pt.x}
                  y={pt.y - 11}
                  textAnchor="middle"
                  fontSize={isSelected ? '10.5' : '9'}
                  fontWeight={isSelected ? '700' : '600'}
                  fill="#0f172a"
                >
                  {d.name}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Legend */}
        <div className="flex flex-wrap justify-center gap-3 pt-2 text-[11px] text-slate-600">
          {(['emergency', 'crisis', 'stressed', 'normal'] as FoodSecurityStatus[]).map((st) => (
            <span key={st} className="inline-flex items-center gap-1.5 capitalize">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: STATUS_PIN_COLORS[st] }}
              />
              {st}
            </span>
          ))}
        </div>
      </div>

      {/* Selected district detail panel */}
      <div className="md:col-span-5 space-y-4">
        {activeDistrict ? (
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700">
                <MapPin className="w-4 h-4" />
                {activeDistrict.region} • {activeDistrict.sub_region}
              </span>
              <FoodSecurityBadge status={activeDistrict.food_security_status} />
            </div>
            <h3 className="text-xl font-bold text-slate-900">{activeDistrict.name} District</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {activeDistrict.notes || 'Active iBOY Care community outreach and relief corridor.'}
            </p>
            <div className="pt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onFundDistrict(activeDistrict.code)}
                className="rounded-xl bg-brand-700 text-white px-4 py-2 text-xs font-semibold hover:bg-brand-800 transition"
              >
                Donate to {activeDistrict.name}
              </button>
              {selectedCode && (
                <button
                  type="button"
                  onClick={() => onSelectDistrict(activeDistrict)}
                  className="rounded-xl border border-slate-300 bg-white text-slate-700 px-3 py-2 text-xs font-medium hover:bg-slate-100 transition"
                >
                  Clear Filter
                </button>
              )}
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-500">Select any district pin on the map to view relief details.</p>
        )}
      </div>
    </div>
  );
}

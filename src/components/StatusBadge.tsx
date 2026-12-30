import type {
  BeneficiarySupportStatus,
  FoodSecurityStatus,
  UrgencyLevel,
  VerificationStatus,
} from '../types/database';

const VERIFICATION_STYLES: Record<VerificationStatus, string> = {
  pending: 'bg-amber-100 text-amber-800 border-amber-200',
  verified: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  rejected: 'bg-rose-100 text-rose-800 border-rose-200',
};

const URGENCY_STYLES: Record<UrgencyLevel, string> = {
  low: 'bg-slate-100 text-slate-700 border-slate-200',
  medium: 'bg-sky-100 text-sky-800 border-sky-200',
  high: 'bg-orange-100 text-orange-800 border-orange-200',
  critical: 'bg-rose-100 text-rose-800 border-rose-200 font-semibold',
};

const FOOD_SECURITY_STYLES: Record<FoodSecurityStatus, string> = {
  normal: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  stressed: 'bg-amber-100 text-amber-800 border-amber-200',
  crisis: 'bg-orange-100 text-orange-800 border-orange-200',
  emergency: 'bg-rose-100 text-rose-800 border-rose-200 font-semibold',
};

const SUPPORT_STATUS_STYLES: Record<BeneficiarySupportStatus, string> = {
  registered: 'bg-slate-100 text-slate-700 border-slate-200',
  verified: 'bg-sky-100 text-sky-800 border-sky-200',
  receiving_aid: 'bg-amber-100 text-amber-800 border-amber-200',
  supported: 'bg-emerald-100 text-emerald-800 border-emerald-200',
};

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${VERIFICATION_STYLES[status]}`}
    >
      {status}
    </span>
  );
}

export function UrgencyBadge({ level }: { level: UrgencyLevel }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${URGENCY_STYLES[level]}`}
    >
      {level}
    </span>
  );
}

export function FoodSecurityBadge({ status }: { status: FoodSecurityStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${FOOD_SECURITY_STYLES[status]}`}
    >
      {status}
    </span>
  );
}

export function SupportStatusBadge({ status }: { status: BeneficiarySupportStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${SUPPORT_STATUS_STYLES[status]}`}
    >
      {status.replace('_', ' ')}
    </span>
  );
}

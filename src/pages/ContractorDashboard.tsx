import React, { useCallback, useEffect, useState } from 'react';
import { ClipboardPlus, CloudOff, MapPin, RefreshCw, ShieldAlert, Wifi } from 'lucide-react';
import { useAuth } from '../features/auth/AuthContext';
import { supabase } from '../lib/supabase';
import { FALLBACK_UGANDA_DISTRICTS } from '../lib/ugandaDistricts';
import { SupportStatusBadge, UrgencyBadge, VerificationBadge } from '../components/StatusBadge';
import {
  SUPPORT_CATEGORY_LABELS,
  type Beneficiary,
  type BeneficiarySupportStatus,
  type SupportCategory,
  type UgandaDistrict,
  type UrgencyLevel,
} from '../types/database';

const OFFLINE_QUEUE_KEY = 'iboy_care_offline_beneficiaries';

interface QueuedBeneficiary {
  localId: string;
  queuedAt: string;
  payload: {
    registered_by: string;
    full_name: string;
    category: SupportCategory;
    district_code: string;
    sub_county_parish: string;
    household_size: number;
    children_count: number;
    disability_details: string | null;
    assistive_device_needed: string | null;
    urgency_level: UrgencyLevel;
    guardian_contact: string | null;
    notes: string | null;
  };
}

function loadOfflineQueue(): QueuedBeneficiary[] {
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    return raw ? (JSON.parse(raw) as QueuedBeneficiary[]) : [];
  } catch {
    return [];
  }
}

export function ContractorDashboard() {
  const { profile } = useAuth();
  const [districts, setDistricts] = useState<UgandaDistrict[]>(FALLBACK_UGANDA_DISTRICTS);
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [offlineQueue, setOfflineQueue] = useState<QueuedBeneficiary[]>(loadOfflineQueue);
  const [syncingQueue, setSyncingQueue] = useState(false);

  // Registration form
  const [fullName, setFullName] = useState('');
  const [category, setCategory] = useState<SupportCategory>('hunger_relief');
  const [districtCode, setDistrictCode] = useState(profile?.district_code || 'UG-KTD');
  const [subCountyParish, setSubCountyParish] = useState(profile?.sub_county || '');
  const [householdSize, setHouseholdSize] = useState(4);
  const [childrenCount, setChildrenCount] = useState(2);
  const [disabilityDetails, setDisabilityDetails] = useState('');
  const [assistiveDeviceNeeded, setAssistiveDeviceNeeded] = useState('');
  const [urgencyLevel, setUrgencyLevel] = useState<UrgencyLevel>('high');
  const [guardianContact, setGuardianContact] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [dRes, bRes] = await Promise.all([
      supabase.from('uganda_districts').select('*').eq('is_active', true).order('name'),
      supabase.from('beneficiaries').select('*').order('created_at', { ascending: false }),
    ]);
    if (dRes.data && dRes.data.length > 0) setDistricts(dRes.data as UgandaDistrict[]);
    if (bRes.data) setBeneficiaries(bRes.data as Beneficiary[]);
    setLoading(false);
  }, []);

  const saveOfflineQueue = (next: QueuedBeneficiary[]) => {
    setOfflineQueue(next);
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(next));
  };

  const syncOfflineQueue = useCallback(async () => {
    const current = loadOfflineQueue();
    if (current.length === 0 || !navigator.onLine) return;
    setSyncingQueue(true);
    const remaining: QueuedBeneficiary[] = [];
    let syncedCount = 0;

    for (const item of current) {
      const { error } = await supabase.from('beneficiaries').insert(item.payload);
      if (error) {
        remaining.push(item);
      } else {
        syncedCount += 1;
      }
    }

    saveOfflineQueue(remaining);
    setSyncingQueue(false);
    if (syncedCount > 0) {
      setFeedback(`Synced ${syncedCount} offline beneficiary record(s) to Supabase.`);
      await loadData();
    }
  }, [loadData]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      syncOfflineQueue();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    if (navigator.onLine && offlineQueue.length > 0) {
      syncOfflineQueue();
    }
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [syncOfflineQueue, offlineQueue.length]);

  if (!profile) return null;

  const isVerified = profile.verification_status === 'verified';

  const districtName = (code: string) => districts.find((d) => d.code === code)?.name || code;

  const handleRegisterBeneficiary = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!isVerified) {
      setFeedback('Your Field Contractor account must be verified by Admin before registering beneficiaries.');
      return;
    }

    const payload = {
      registered_by: profile.id,
      full_name: fullName.trim(),
      category,
      district_code: districtCode,
      sub_county_parish: subCountyParish.trim(),
      household_size: householdSize,
      children_count: childrenCount,
      disability_details: disabilityDetails.trim() || null,
      assistive_device_needed: assistiveDeviceNeeded.trim() || null,
      urgency_level: urgencyLevel,
      guardian_contact: guardianContact.trim() || null,
      notes: notes.trim() || null,
    };

    if (!navigator.onLine) {
      const next = [
        ...offlineQueue,
        { localId: `offline-${Date.now()}`, queuedAt: new Date().toISOString(), payload },
      ];
      saveOfflineQueue(next);
      setFeedback('Saved offline! Will auto-sync when internet connection returns.');
      setFullName('');
      setDisabilityDetails('');
      setAssistiveDeviceNeeded('');
      setGuardianContact('');
      setNotes('');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.from('beneficiaries').insert(payload);
      if (error) {
        if (error.message.toLowerCase().includes('fetch') || error.message.toLowerCase().includes('network')) {
          const next = [
            ...offlineQueue,
            { localId: `offline-${Date.now()}`, queuedAt: new Date().toISOString(), payload },
          ];
          saveOfflineQueue(next);
          setFeedback('Network unreachable — saved to offline queue for auto-sync.');
        } else {
          setFeedback(error.message);
        }
      } else {
        setFeedback('Beneficiary registered successfully.');
        setFullName('');
        setDisabilityDetails('');
        setAssistiveDeviceNeeded('');
        setGuardianContact('');
        setNotes('');
        await loadData();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const updateSupportStatus = async (id: string, support_status: BeneficiarySupportStatus) => {
    const { error } = await supabase
      .from('beneficiaries')
      .update({ support_status, updated_at: new Date().toISOString() })
      .eq('id', id);
    if (error) {
      setFeedback(error.message);
    } else {
      setBeneficiaries((prev) => prev.map((b) => (b.id === id ? { ...b, support_status } : b)));
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Field Contractor Portal</h1>
          <p className="text-xs text-slate-600 mt-0.5">
            {profile.full_name} • {districtName(profile.district_code || 'UG-KMP')}
            {profile.organization_name ? ` • ${profile.organization_name}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium border ${
              isOnline
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}
          >
            {isOnline ? <Wifi className="w-3 h-3" /> : <CloudOff className="w-3 h-3" />}
            {isOnline ? 'Online' : 'Offline Mode'}
          </span>
          <VerificationBadge status={profile.verification_status} />
        </div>
      </div>

      {offlineQueue.length > 0 && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900">
          <div>
            <p className="font-semibold">
              {offlineQueue.length} beneficiary record(s) queued offline
            </p>
            <p className="text-[11px] text-amber-800">
              Saved locally on this device and ready to sync when connected.
            </p>
          </div>
          <button
            type="button"
            disabled={!isOnline || syncingQueue}
            onClick={syncOfflineQueue}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 text-white px-3 py-1.5 font-semibold hover:bg-amber-800 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncingQueue ? 'animate-spin' : ''}`} />
            {syncingQueue ? 'Syncing...' : 'Sync Queue Now'}
          </button>
        </div>
      )}

      {!isVerified && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3 text-xs text-amber-900">
          <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Pending Admin Verification</p>
            <p className="mt-0.5">
              Once an iBOY Care Admin verifies your Field Contractor profile, you will be able to register children,
              hunger-stricken families, and persons with disabilities in your district.
            </p>
          </div>
        </div>
      )}

      {feedback && (
        <div className="rounded-xl bg-brand-50 border border-brand-200 p-3 text-xs text-brand-900">{feedback}</div>
      )}

      {isVerified && (
        <form
          onSubmit={handleRegisterBeneficiary}
          className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-sm"
        >
          <h2 className="font-bold text-slate-900 inline-flex items-center gap-2">
            <ClipboardPlus className="w-5 h-5 text-brand-700" />
            Register Beneficiary / Household
          </h2>

          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Beneficiary / Household Head Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                placeholder="e.g., Grace Akello"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Support Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as SupportCategory)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {(Object.keys(SUPPORT_CATEGORY_LABELS) as SupportCategory[]).map((k) => (
                  <option key={k} value={k}>
                    {SUPPORT_CATEGORY_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Urgency Level</label>
              <select
                value={urgencyLevel}
                onChange={(e) => setUrgencyLevel(e.target.value as UrgencyLevel)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">District</label>
              <select
                value={districtCode}
                onChange={(e) => setDistrictCode(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {districts.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.name} ({d.sub_region})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Sub-County / Parish / Village</label>
              <input
                type="text"
                required
                value={subCountyParish}
                onChange={(e) => setSubCountyParish(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                placeholder="e.g., Panyangara Sub-County"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Guardian / Local Contact</label>
              <input
                type="text"
                value={guardianContact}
                onChange={(e) => setGuardianContact(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                placeholder="+256 7XX XXX XXX"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Household Size</label>
              <input
                type="number"
                min={1}
                value={householdSize}
                onChange={(e) => setHouseholdSize(Math.max(1, Number(e.target.value)))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Children in Household</label>
              <input
                type="number"
                min={0}
                value={childrenCount}
                onChange={(e) => setChildrenCount(Math.max(0, Number(e.target.value)))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Assistive Device Needed (if any)</label>
              <input
                type="text"
                value={assistiveDeviceNeeded}
                onChange={(e) => setAssistiveDeviceNeeded(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                placeholder="Wheelchair, crutches, hearing aid..."
              />
            </div>
          </div>

          {category === 'disability_aid' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Disability Details</label>
              <input
                type="text"
                value={disabilityDetails}
                onChange={(e) => setDisabilityDetails(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                placeholder="Mobility, visual, hearing, or developmental support needs"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Field Assessment Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              placeholder="Immediate food, school, or medical needs..."
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-brand-700 text-white px-5 py-2.5 text-sm font-semibold hover:bg-brand-800 disabled:opacity-50 transition"
          >
            {submitting ? 'Saving...' : 'Register Beneficiary'}
          </button>
        </form>
      )}

      {/* Registered Beneficiaries */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
        <h2 className="font-bold text-slate-900">Registered Beneficiaries ({beneficiaries.length})</h2>
        {loading ? (
          <p className="text-xs text-slate-500">Loading beneficiaries...</p>
        ) : beneficiaries.length === 0 ? (
          <p className="text-xs text-slate-500">No beneficiaries registered yet.</p>
        ) : (
          <div className="space-y-3">
            {beneficiaries.map((b) => (
              <div
                key={b.id}
                className="rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm text-slate-900">{b.full_name}</span>
                    <span className="rounded-full bg-brand-50 text-brand-800 px-2 py-0.5 text-[11px] font-medium">
                      {SUPPORT_CATEGORY_LABELS[b.category]}
                    </span>
                    <UrgencyBadge level={b.urgency_level} />
                    <SupportStatusBadge status={b.support_status} />
                  </div>
                  <p className="text-xs text-slate-600 inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {districtName(b.district_code)} • {b.sub_county_parish} • Household: {b.household_size} (
                    {b.children_count} children)
                  </p>
                  {b.assistive_device_needed && (
                    <p className="text-xs text-sky-700">Device needed: {b.assistive_device_needed}</p>
                  )}
                  {b.notes && <p className="text-xs text-slate-500">{b.notes}</p>}
                </div>

                {b.registered_by === profile.id && (
                  <select
                    value={b.support_status}
                    onChange={(e) => updateSupportStatus(b.id, e.target.value as BeneficiarySupportStatus)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                  >
                    <option value="registered">Registered</option>
                    <option value="verified">Verified</option>
                    <option value="receiving_aid">Receiving Aid</option>
                    <option value="supported">Supported</option>
                  </select>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

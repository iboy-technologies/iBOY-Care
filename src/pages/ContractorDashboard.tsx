import React, { useCallback, useEffect, useState } from 'react';
import { ClipboardPlus, MapPin, ShieldAlert } from 'lucide-react';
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

export function ContractorDashboard() {
  const { profile } = useAuth();
  const [districts, setDistricts] = useState<UgandaDistrict[]>(FALLBACK_UGANDA_DISTRICTS);
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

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

  useEffect(() => {
    loadData();
  }, [loadData]);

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
    setSubmitting(true);
    try {
      const { error } = await supabase.from('beneficiaries').insert({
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
      });
      if (error) {
        setFeedback(error.message);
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
        <VerificationBadge status={profile.verification_status} />
      </div>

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

import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { FALLBACK_UGANDA_DISTRICTS } from '../lib/ugandaDistricts';
import type { UgandaDistrict } from '../types/database';

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'signup' ? 'signup' : 'signin';

  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [districtCode, setDistrictCode] = useState('UG-KMP');
  const [subCounty, setSubCounty] = useState('');
  const [organizationName, setOrganizationName] = useState('');

  const [districts, setDistricts] = useState<UgandaDistrict[]>(FALLBACK_UGANDA_DISTRICTS);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { user, signIn, signUp, completeProfile, profile, profileError, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (profile) {
      navigate(`/${profile.role}`, { replace: true });
    }
  }, [profile, navigate]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    supabase
      .from('uganda_districts')
      .select('*')
      .eq('is_active', true)
      .order('name')
      .then(({ data }) => {
        if (data && data.length > 0) {
          setDistricts(data as UgandaDistrict[]);
        }
      });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!isSupabaseConfigured) {
      setError('Please configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY first.');
      return;
    }

    setSubmitting(true);
    try {
      if (user && !profile) {
        const res = await completeProfile({
          fullName,
          phone,
          districtCode,
          subCounty,
          organizationName,
        });
        if (res.error) setError(res.error);
      } else if (mode === 'signin') {
        const res = await signIn(email, password);
        if (res.error) setError(res.error);
      } else {
        const res = await signUp({
          email,
          password,
          fullName,
          phone,
          districtCode,
          subCounty,
          organizationName,
        });
        if (res.error) {
          setError(res.error);
        } else if (res.needsEmailConfirm) {
          setNotice('Check your email to confirm your account, then sign in.');
          setMode('signin');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <p className="text-center text-sm text-slate-500 py-8">Loading account...</p>;
  }

  const needsProfileCompletion = Boolean(user && !profile);

  return (
    <div className="max-w-md mx-auto bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
      {needsProfileCompletion ? (
        <div className="space-y-1">
          <h1 className="text-lg font-bold text-slate-900">Complete Field Contractor Profile</h1>
          <p className="text-xs text-slate-600">
            Signed in as <span className="font-medium">{user?.email}</span>. Finish setting up your Uganda district
            assignment.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setMode('signin')}
              className={`flex-1 py-2 text-sm font-medium rounded-lg transition ${
                mode === 'signin' ? 'bg-white shadow text-slate-900' : 'text-slate-600'
              }`}
            >
              Staff Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode('signup')}
              className={`flex-1 py-2 text-sm font-medium rounded-lg transition ${
                mode === 'signup' ? 'bg-white shadow text-slate-900' : 'text-slate-600'
              }`}
            >
              Field Contractor Sign Up
            </button>
          </div>
          <p className="text-xs text-slate-500">
            Visitors do not need an account to browse stories or donate. Sign in below for Admin or Field Contractor
            access.
          </p>
        </div>
      )}

      {profileError && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">
          Profile load note: {profileError}
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">{error}</div>
      )}
      {notice && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-700">{notice}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {!needsProfileCompletion && (
          <>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                placeholder="name@iboycare.org"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                placeholder="Minimum 6 characters"
              />
            </div>
          </>
        )}

        {(mode === 'signup' || needsProfileCompletion) && (
          <>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                placeholder="e.g., Sarah Namukasa"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Phone (Uganda)</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                  placeholder="+256 7XX XXX XXX"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Assigned District</label>
                <select
                  value={districtCode}
                  onChange={(e) => setDistrictCode(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:border-brand-600 focus:outline-none"
                >
                  {districts.map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.name} ({d.sub_region})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Sub-County / Parish</label>
                <input
                  type="text"
                  required
                  value={subCounty}
                  onChange={(e) => setSubCounty(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                  placeholder="e.g., Kotido TC"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Organization / Team</label>
                <input
                  type="text"
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
                  placeholder="Optional CBO / NGO"
                />
              </div>
            </div>
          </>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-brand-700 text-white py-2.5 text-sm font-semibold hover:bg-brand-800 disabled:opacity-50 transition"
        >
          {submitting
            ? 'Please wait...'
            : needsProfileCompletion
              ? 'Save Contractor Profile'
              : mode === 'signin'
                ? 'Sign In'
                : 'Register as Field Contractor'}
        </button>
      </form>
    </div>
  );
}

import React, { createContext, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import type { Profile } from '../../types/database';

interface SignUpPayload {
  email: string;
  password: string;
  fullName: string;
  phone: string;
  districtCode: string;
  subCounty: string;
  organizationName?: string;
}

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  profileError: string | null;
  refreshProfile: () => Promise<void>;
  completeProfile: (payload: Omit<SignUpPayload, 'email' | 'password'>) => Promise<{ error: string | null }>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (payload: SignUpPayload) => Promise<{ error: string | null; needsEmailConfirm?: boolean }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function formatAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('user already registered') || lower.includes('already been registered')) {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (lower.includes('invalid login credentials')) {
    return 'Incorrect email or password. Please check your credentials and try again.';
  }
  if (lower.includes('email rate limit exceeded')) {
    return 'Too many confirmation emails sent recently. Please wait a few minutes or sign in if you already registered.';
  }
  return message;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);

  const loadProfileData = async (uid: string, authUser?: User | null) => {
    setProfileError(null);
    const { data: existingProfile, error: fetchError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', uid)
      .maybeSingle();

    if (fetchError) {
      setProfileError(fetchError.message);
      return;
    }

    let profileData = existingProfile;

    if (!profileData && authUser?.user_metadata?.full_name) {
      const meta = authUser.user_metadata;
      const { error: insertError } = await supabase
        .from('profiles')
        .upsert(
          {
            id: uid,
            role: 'contractor',
            full_name: meta.full_name || authUser.email || 'Field Contractor',
            email: authUser.email || '',
            phone: meta.phone || null,
            district_code: meta.district_code || 'UG-KMP',
            sub_county: meta.sub_county || null,
            organization_name: meta.organization_name || null,
            verification_status: 'pending',
          },
          { onConflict: 'id', ignoreDuplicates: true }
        );

      if (insertError) {
        setProfileError(formatAuthError(insertError.message));
      } else {
        const { data: fetchedAfterUpsert } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', uid)
          .maybeSingle();
        profileData = fetchedAfterUpsert;
      }
    }

    setProfile((profileData as Profile) ?? null);
  };

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      setUser(data.session?.user ?? null);
      if (data.session?.user) {
        await loadProfileData(data.session.user.id, data.session.user);
      }
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      if (nextSession?.user) {
        loadProfileData(nextSession.user.id, nextSession.user);
      } else {
        setProfile(null);
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  const refreshProfile = async () => {
    if (user) await loadProfileData(user.id, user);
  };

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: formatAuthError(error.message) };
    if (data.user) {
      await loadProfileData(data.user.id, data.user);
    }
    return { error: null };
  };

  const signUp = async (payload: SignUpPayload) => {
    const { data, error } = await supabase.auth.signUp({
      email: payload.email,
      password: payload.password,
      options: {
        data: {
          role: 'contractor',
          full_name: payload.fullName,
          phone: payload.phone,
          district_code: payload.districtCode,
          sub_county: payload.subCounty,
          organization_name: payload.organizationName,
        },
      },
    });

    if (error) return { error: formatAuthError(error.message) };
    const userId = data.user?.id;
    if (!userId) return { error: 'Could not create user account.' };

    if (!data.session) {
      return { error: null, needsEmailConfirm: true };
    }

    const { error: profileInsertError } = await supabase.from('profiles').upsert(
      {
        id: userId,
        role: 'contractor',
        full_name: payload.fullName,
        email: payload.email,
        phone: payload.phone || null,
        district_code: payload.districtCode,
        sub_county: payload.subCounty || null,
        organization_name: payload.organizationName || null,
        verification_status: 'pending',
      },
      { onConflict: 'id', ignoreDuplicates: true }
    );
    if (profileInsertError) return { error: formatAuthError(profileInsertError.message) };

    await loadProfileData(userId, data.user);
    return { error: null };
  };

  const completeProfile = async (payload: Omit<SignUpPayload, 'email' | 'password'>) => {
    if (!user) return { error: 'Not signed in.' };

    const { error: profileInsertError } = await supabase.from('profiles').upsert(
      {
        id: user.id,
        role: 'contractor',
        full_name: payload.fullName,
        email: user.email || '',
        phone: payload.phone || null,
        district_code: payload.districtCode,
        sub_county: payload.subCounty || null,
        organization_name: payload.organizationName || null,
        verification_status: 'pending',
      },
      { onConflict: 'id', ignoreDuplicates: true }
    );
    if (profileInsertError) return { error: formatAuthError(profileInsertError.message) };

    await loadProfileData(user.id, user);
    return { error: null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        loading,
        profileError,
        refreshProfile,
        completeProfile,
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

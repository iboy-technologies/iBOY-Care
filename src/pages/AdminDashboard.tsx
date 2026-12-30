import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, Mail, Megaphone, Trash2, Upload } from 'lucide-react';
import { useAuth } from '../features/auth/AuthContext';
import { supabase } from '../lib/supabase';
import { FALLBACK_UGANDA_DISTRICTS } from '../lib/ugandaDistricts';
import { FoodSecurityBadge, SupportStatusBadge, UrgencyBadge, VerificationBadge } from '../components/StatusBadge';
import {
  DONATION_CAUSE_LABELS,
  SUPPORT_CATEGORY_LABELS,
  type Beneficiary,
  type BeneficiarySupportStatus,
  type ContactMessage,
  type DonationCause,
  type FinancialDonation,
  type FoodSecurityStatus,
  type ImpactStory,
  type NotificationCategory,
  type Partner,
  type PartnerCategory,
  type Profile,
  type SupportCategory,
  type TeamMember,
  type UgandaDistrict,
  type UserRole,
  type VerificationStatus,
} from '../types/database';

const PIE_COLORS = ['#0f766e', '#0284c7', '#d97706', '#dc2626', '#7c3aed'];

export function AdminDashboard() {
  const { profile } = useAuth();
  const [tab, setTab] = useState<'contributions' | 'messages' | 'stories' | 'field'>('contributions');

  const [donations, setDonations] = useState<FinancialDonation[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [stories, setStories] = useState<ImpactStory[]>([]);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [districts, setDistricts] = useState<UgandaDistrict[]>(FALLBACK_UGANDA_DISTRICTS);
  const [contractors, setContractors] = useState<Profile[]>([]);
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Notification / Update broadcast form
  const [targetRole, setTargetRole] = useState<'all' | UserRole>('all');
  const [notifCategory, setNotifCategory] = useState<NotificationCategory>('relief_update');
  const [notifTitle, setNotifTitle] = useState('');
  const [notifBody, setNotifBody] = useState('');

  // Impact Story form
  const [storyTitle, setStoryTitle] = useState('');
  const [storyBeneficiary, setStoryBeneficiary] = useState('');
  const [storyCategory, setStoryCategory] = useState<SupportCategory | 'community'>('hunger_relief');
  const [storyDistrict, setStoryDistrict] = useState('UG-KTD');
  const [storyText, setStoryText] = useState('');
  const [storyPhotos, setStoryPhotos] = useState<string[]>([]);
  const [storyVideoUrl, setStoryVideoUrl] = useState('');
  const [storyConsent, setStoryConsent] = useState(false);

  // Team Member form
  const [teamName, setTeamName] = useState('');
  const [teamRole, setTeamRole] = useState('');
  const [teamBio, setTeamBio] = useState('');
  const [teamPhoto, setTeamPhoto] = useState('');

  // Partner form
  const [partnerName, setPartnerName] = useState('');
  const [partnerCat, setPartnerCat] = useState<PartnerCategory>('ngo');
  const [partnerDistrict, setPartnerDistrict] = useState('UG-KMP');
  const [partnerDesc, setPartnerDesc] = useState('');
  const [partnerLogo, setPartnerLogo] = useState('');
  const [partnerWeb, setPartnerWeb] = useState('');

  // District form
  const [distCode, setDistCode] = useState('');
  const [distName, setDistName] = useState('');
  const [distRegion, setDistRegion] = useState<'Central' | 'Eastern' | 'Northern' | 'Western'>('Northern');
  const [distSubRegion, setDistSubRegion] = useState('');
  const [distStatus, setDistStatus] = useState<FoodSecurityStatus>('stressed');
  const [distNotes, setDistNotes] = useState('');
  const [uploadingVideo, setUploadingVideo] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [donRes, msgRes, stRes, tmRes, ptRes, distRes, profRes, benRes] = await Promise.all([
      supabase.from('financial_donations').select('*').order('created_at', { ascending: false }),
      supabase.from('contact_messages').select('*').order('created_at', { ascending: false }),
      supabase.from('impact_stories').select('*').order('created_at', { ascending: false }),
      supabase.from('team_members').select('*').order('display_order'),
      supabase.from('partners').select('*').order('name'),
      supabase.from('uganda_districts').select('*').order('name'),
      supabase.from('profiles').select('*').eq('role', 'contractor').order('created_at', { ascending: false }),
      supabase.from('beneficiaries').select('*').order('created_at', { ascending: false }),
    ]);

    if (donRes.data) setDonations(donRes.data as FinancialDonation[]);
    if (msgRes.data) setMessages(msgRes.data as ContactMessage[]);
    if (stRes.data) setStories(stRes.data as ImpactStory[]);
    if (tmRes.data) setTeam(tmRes.data as TeamMember[]);
    if (ptRes.data) setPartners(ptRes.data as Partner[]);
    if (distRes.data && distRes.data.length > 0) setDistricts(distRes.data as UgandaDistrict[]);
    if (profRes.data) setContractors(profRes.data as Profile[]);
    if (benRes.data) setBeneficiaries(benRes.data as Beneficiary[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const completedDonations = useMemo(
    () => donations.filter((d) => d.status === 'completed'),
    [donations]
  );

  const totalRaisedUsd = useMemo(
    () => completedDonations.reduce((sum, d) => sum + Number(d.amount_usd || 0), 0),
    [completedDonations]
  );

  const donationsByCauseChart = useMemo(() => {
    const map: Record<string, number> = {};
    completedDonations.forEach((d) => {
      const label = DONATION_CAUSE_LABELS[d.cause as DonationCause] || d.cause;
      map[label] = (map[label] || 0) + Number(d.amount_usd || 0);
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [completedDonations]);

  const beneficiariesByCategoryChart = useMemo(() => {
    const map: Record<string, number> = {};
    beneficiaries.forEach((b) => {
      const label = SUPPORT_CATEGORY_LABELS[b.category] || b.category;
      map[label] = (map[label] || 0) + 1;
    });
    return Object.entries(map).map(([name, count]) => ({ name, count }));
  }, [beneficiaries]);

  const unreadMessagesCount = useMemo(
    () => messages.filter((m) => !m.is_read).length,
    [messages]
  );

  const districtName = (code: string | null) =>
    districts.find((d) => d.code === code)?.name || code || 'Uganda';

  const uploadMedia = async (file: File, folder: string): Promise<string | null> => {
    const ext = file.name.split('.').pop() || 'bin';
    const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage.from('public-media').upload(path, file);
    if (error) {
      setFeedback(`Upload failed: ${error.message}`);
      return null;
    }
    const { data } = supabase.storage.from('public-media').getPublicUrl(path);
    return data.publicUrl;
  };

  const handleSendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const { error } = await supabase.from('notifications').insert({
      target_role: targetRole,
      sender_id: profile?.id || null,
      category: notifCategory,
      title: notifTitle.trim(),
      body: notifBody.trim(),
    });
    if (error) {
      setFeedback(error.message);
    } else {
      setNotifTitle('');
      setNotifBody('');
      setFeedback('Update / notification published.');
    }
  };

  const handleCreateStory = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!storyConsent) {
      setFeedback('Please confirm beneficiary/community media consent before publishing.');
      return;
    }
    const { error } = await supabase.from('impact_stories').insert({
      title: storyTitle.trim(),
      beneficiary_display_name: storyBeneficiary.trim(),
      category: storyCategory,
      district_code: storyDistrict || null,
      story_text: storyText.trim(),
      photo_urls: storyPhotos,
      video_url: storyVideoUrl.trim() || null,
      consent_confirmed: storyConsent,
      is_published: true,
      created_by: profile?.id || null,
    });
    if (error) {
      setFeedback(error.message);
    } else {
      setStoryTitle('');
      setStoryBeneficiary('');
      setStoryText('');
      setStoryPhotos([]);
      setStoryVideoUrl('');
      setStoryConsent(false);
      setFeedback('Impact story published.');
      await loadData();
    }
  };

  const toggleStoryPublish = async (s: ImpactStory) => {
    await supabase.from('impact_stories').update({ is_published: !s.is_published }).eq('id', s.id);
    setStories((prev) => prev.map((x) => (x.id === s.id ? { ...x, is_published: !s.is_published } : x)));
  };

  const deleteStory = async (id: string) => {
    await supabase.from('impact_stories').delete().eq('id', id);
    setStories((prev) => prev.filter((x) => x.id !== id));
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from('team_members').insert({
      full_name: teamName.trim(),
      role_title: teamRole.trim(),
      bio: teamBio.trim(),
      photo_url: teamPhoto || null,
      display_order: team.length + 1,
    });
    if (error) {
      setFeedback(error.message);
    } else {
      setTeamName('');
      setTeamRole('');
      setTeamBio('');
      setTeamPhoto('');
      await loadData();
    }
  };

  const handleCreatePartner = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from('partners').insert({
      name: partnerName.trim(),
      category: partnerCat,
      district_code: partnerDistrict || null,
      description: partnerDesc.trim() || null,
      logo_url: partnerLogo || null,
      website_url: partnerWeb.trim() || null,
    });
    if (error) {
      setFeedback(error.message);
    } else {
      setPartnerName('');
      setPartnerDesc('');
      setPartnerLogo('');
      setPartnerWeb('');
      await loadData();
    }
  };

  const toggleMessageRead = async (m: ContactMessage) => {
    await supabase.from('contact_messages').update({ is_read: !m.is_read }).eq('id', m.id);
    setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, is_read: !m.is_read } : x)));
  };

  const deleteMessage = async (id: string) => {
    await supabase.from('contact_messages').delete().eq('id', id);
    setMessages((prev) => prev.filter((x) => x.id !== id));
  };

  const updateContractorStatus = async (id: string, verification_status: VerificationStatus) => {
    const { error } = await supabase.from('profiles').update({ verification_status }).eq('id', id);
    if (error) {
      setFeedback(error.message);
    } else {
      setContractors((prev) => prev.map((c) => (c.id === id ? { ...c, verification_status } : c)));
    }
  };

  const updateBeneficiaryStatus = async (id: string, support_status: BeneficiarySupportStatus) => {
    const { error } = await supabase
      .from('beneficiaries')
      .update({ support_status, updated_at: new Date().toISOString() })
      .eq('id', id);
    if (!error) {
      setBeneficiaries((prev) => prev.map((b) => (b.id === id ? { ...b, support_status } : b)));
    }
  };

  const updateDistrictSecurity = async (code: string, food_security_status: FoodSecurityStatus) => {
    const { error } = await supabase
      .from('uganda_districts')
      .update({ food_security_status })
      .eq('code', code);
    if (!error) {
      setDistricts((prev) => prev.map((d) => (d.code === code ? { ...d, food_security_status } : d)));
    }
  };

  const toggleDistrictActive = async (d: UgandaDistrict) => {
    const { error } = await supabase
      .from('uganda_districts')
      .update({ is_active: !d.is_active })
      .eq('code', d.code);
    if (!error) {
      setDistricts((prev) => prev.map((x) => (x.code === d.code ? { ...x, is_active: !d.is_active } : x)));
    }
  };

  const handleCreateDistrict = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const cleanCode = distCode.trim().toUpperCase().startsWith('UG-')
      ? distCode.trim().toUpperCase()
      : `UG-${distCode.trim().toUpperCase()}`;
    const { error } = await supabase.from('uganda_districts').insert({
      code: cleanCode,
      name: distName.trim(),
      region: distRegion,
      sub_region: distSubRegion.trim(),
      food_security_status: distStatus,
      is_active: true,
      notes: distNotes.trim() || null,
    });
    if (error) {
      setFeedback(error.message);
    } else {
      setDistCode('');
      setDistName('');
      setDistSubRegion('');
      setDistNotes('');
      setFeedback(`Added district ${distName.trim()}.`);
      await loadData();
    }
  };

  const toggleTeamActive = async (m: TeamMember) => {
    await supabase.from('team_members').update({ is_active: !m.is_active }).eq('id', m.id);
    setTeam((prev) => prev.map((x) => (x.id === m.id ? { ...x, is_active: !m.is_active } : x)));
  };

  const deleteTeamMember = async (id: string) => {
    await supabase.from('team_members').delete().eq('id', id);
    setTeam((prev) => prev.filter((x) => x.id !== id));
  };

  const togglePartnerActive = async (p: Partner) => {
    await supabase.from('partners').update({ is_active: !p.is_active }).eq('id', p.id);
    setPartners((prev) => prev.map((x) => (x.id === p.id ? { ...x, is_active: !p.is_active } : x)));
  };

  const deletePartner = async (id: string) => {
    await supabase.from('partners').delete().eq('id', id);
    setPartners((prev) => prev.filter((x) => x.id !== id));
  };

  return (
    <div className="space-y-6">
      {/* Header & KPIs */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">iBOY Care Admin Panel</h1>
          <p className="text-xs text-slate-600">
            Manage impact stories, PayPal contributions, visitor messages, notifications, and Uganda field operations.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'contributions', label: 'Contributions & Analytics' },
              { id: 'messages', label: `Messages (${unreadMessagesCount}) & Updates` },
              { id: 'stories', label: 'Stories, Team & Partners' },
              { id: 'field', label: 'Contractors, Beneficiaries & Districts' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                tab === t.id ? 'bg-brand-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl bg-brand-50 border border-brand-200 p-3 text-xs text-brand-900">{feedback}</div>
      )}

      {/* KPI Strip */}
      <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Completed PayPal Raised</p>
          <p className="text-2xl font-bold text-brand-700 mt-1">\${totalRaisedUsd.toLocaleString()}</p>
          <p className="text-[11px] text-slate-400">{completedDonations.length} verified contributions</p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Published Impact Stories</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {stories.filter((s) => s.is_published).length}
          </p>
          <p className="text-[11px] text-slate-400">{stories.length} total stories</p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Unread Visitor Messages</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{unreadMessagesCount}</p>
          <p className="text-[11px] text-slate-400">{messages.length} total messages</p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <p className="text-xs text-slate-500">Registered Beneficiaries</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{beneficiaries.length}</p>
          <p className="text-[11px] text-slate-400">{contractors.length} field contractors</p>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Loading admin data...</p>
      ) : (
        <>
          {/* TAB 1: CONTRIBUTIONS & ANALYTICS */}
          {tab === 'contributions' && (
            <div className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl bg-white border border-slate-200 p-5">
                  <h2 className="font-semibold text-sm text-slate-900 mb-3">Contributions by Cause (USD)</h2>
                  {donationsByCauseChart.length === 0 ? (
                    <p className="text-xs text-slate-500 py-10 text-center">No completed donations yet.</p>
                  ) : (
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={donationsByCauseChart} dataKey="value" nameKey="name" outerRadius={80} label>
                            {donationsByCauseChart.map((_, i) => (
                              <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                <div className="rounded-2xl bg-white border border-slate-200 p-5">
                  <h2 className="font-semibold text-sm text-slate-900 mb-3">Registered Beneficiaries by Category</h2>
                  {beneficiariesByCategoryChart.length === 0 ? (
                    <p className="text-xs text-slate-500 py-10 text-center">No beneficiaries registered yet.</p>
                  ) : (
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={beneficiariesByCategoryChart}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Bar dataKey="count" fill="#0f766e" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3 overflow-x-auto">
                <h2 className="font-bold text-slate-900">Financial Contributions ({donations.length})</h2>
                {donations.length === 0 ? (
                  <p className="text-xs text-slate-500">No donations recorded yet.</p>
                ) : (
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="py-2 pr-3">Date</th>
                        <th className="py-2 pr-3">Donor</th>
                        <th className="py-2 pr-3">Cause</th>
                        <th className="py-2 pr-3">District</th>
                        <th className="py-2 pr-3">Amount</th>
                        <th className="py-2 pr-3">Status</th>
                        <th className="py-2 pr-3">PayPal Ref</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {donations.map((d) => (
                        <tr key={d.id}>
                          <td className="py-2 pr-3 whitespace-nowrap">
                            {new Date(d.created_at).toLocaleDateString()}
                          </td>
                          <td className="py-2 pr-3">
                            <p className="font-medium text-slate-900">{d.donor_name}</p>
                            {d.donor_email && <p className="text-[11px] text-slate-500">{d.donor_email}</p>}
                          </td>
                          <td className="py-2 pr-3">{DONATION_CAUSE_LABELS[d.cause] || d.cause}</td>
                          <td className="py-2 pr-3">{d.district_code ? districtName(d.district_code) : 'Any'}</td>
                          <td className="py-2 pr-3 font-semibold">\${Number(d.amount_usd).toFixed(2)}</td>
                          <td className="py-2 pr-3 capitalize">{d.status}</td>
                          <td className="py-2 pr-3 font-mono text-[11px]">{d.payment_reference || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: MESSAGES & UPDATES */}
          {tab === 'messages' && (
            <div className="grid gap-6 md:grid-cols-2">
              <form
                onSubmit={handleSendNotification}
                className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3 h-fit"
              >
                <h2 className="font-bold text-slate-900 inline-flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-brand-700" />
                  Send Notification / Public Update
                </h2>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value as 'all' | UserRole)}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
                  >
                    <option value="all">Public Visitors &amp; All Staff</option>
                    <option value="contractor">Field Contractors Only</option>
                    <option value="admin">Admins Only</option>
                  </select>
                  <select
                    value={notifCategory}
                    onChange={(e) => setNotifCategory(e.target.value as NotificationCategory)}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
                  >
                    <option value="relief_update">Relief Update</option>
                    <option value="urgent">Urgent Alert</option>
                    <option value="story">New Story</option>
                    <option value="policy">Policy / Notice</option>
                    <option value="update">General Update</option>
                  </select>
                </div>
                <input
                  type="text"
                  required
                  value={notifTitle}
                  onChange={(e) => setNotifTitle(e.target.value)}
                  placeholder="Update Title"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <textarea
                  rows={3}
                  required
                  value={notifBody}
                  onChange={(e) => setNotifBody(e.target.value)}
                  placeholder="Write update message..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-brand-700 text-white px-4 py-2 text-xs font-semibold hover:bg-brand-800"
                >
                  Publish Notification
                </button>
              </form>

              <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
                <h2 className="font-bold text-slate-900 inline-flex items-center gap-2">
                  <Mail className="w-4 h-4 text-brand-700" />
                  Visitor Messages ({messages.length})
                </h2>
                {messages.length === 0 ? (
                  <p className="text-xs text-slate-500">No messages from visitors yet.</p>
                ) : (
                  <div className="space-y-3 max-h-[520px] overflow-y-auto">
                    {messages.map((m) => (
                      <div
                        key={m.id}
                        className={`rounded-xl border p-3.5 space-y-1.5 ${
                          m.is_read ? 'border-slate-200 bg-white' : 'border-brand-300 bg-brand-50/30'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-semibold text-xs text-slate-900">{m.subject}</p>
                            <p className="text-[11px] text-slate-600">
                              {m.sender_name} ({m.sender_email})
                              {m.sender_phone ? ` • ${m.sender_phone}` : ''}
                              {m.district_code ? ` • ${districtName(m.district_code)}` : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => toggleMessageRead(m)}
                              className="text-[11px] text-brand-700 hover:underline"
                            >
                              {m.is_read ? 'Mark unread' : 'Mark read'}
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteMessage(m.id)}
                              className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                              title="Delete message"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="text-xs text-slate-700 leading-relaxed">{m.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: STORIES, TEAM & PARTNERS */}
          {tab === 'stories' && (
            <div className="space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                <form
                  onSubmit={handleCreateStory}
                  className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3"
                >
                  <h2 className="font-bold text-slate-900">Post New Impact Story</h2>
                  <input
                    type="text"
                    required
                    value={storyTitle}
                    onChange={(e) => setStoryTitle(e.target.value)}
                    placeholder="Story Title"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      value={storyBeneficiary}
                      onChange={(e) => setStoryBeneficiary(e.target.value)}
                      placeholder="Community / Family Name"
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                    <select
                      value={storyCategory}
                      onChange={(e) => setStoryCategory(e.target.value as SupportCategory | 'community')}
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      <option value="hunger_relief">Hunger &amp; Food Relief</option>
                      <option value="child_support">Child Support</option>
                      <option value="disability_aid">Disabled Persons Relief</option>
                      <option value="community">Community Impact</option>
                    </select>
                  </div>
                  <select
                    value={storyDistrict}
                    onChange={(e) => setStoryDistrict(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    {districts.map((d) => (
                      <option key={d.code} value={d.code}>
                        {d.name} ({d.sub_region})
                      </option>
                    ))}
                  </select>
                  <textarea
                    rows={3}
                    required
                    value={storyText}
                    onChange={(e) => setStoryText(e.target.value)}
                    placeholder="Story details..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer rounded-lg border border-slate-300 px-3 py-1.5 hover:bg-slate-50">
                      <Upload className="w-3.5 h-3.5" />
                      Upload Photos
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={async (e) => {
                          const files = Array.from(e.target.files || []);
                          const urls = (await Promise.all(files.map((f) => uploadMedia(f, 'stories')))).filter(
                            Boolean
                          ) as string[];
                          setStoryPhotos((prev) => [...prev, ...urls]);
                        }}
                      />
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer rounded-lg border border-slate-300 px-3 py-1.5 hover:bg-slate-50">
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingVideo ? 'Uploading Video...' : 'Upload Video (<50MB)'}
                      <input
                        type="file"
                        accept="video/mp4,video/webm,video/quicktime"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          if (file.size > 50 * 1024 * 1024) {
                            setFeedback('Video file must be under 50 MB.');
                            return;
                          }
                          setUploadingVideo(true);
                          const url = await uploadMedia(file, 'stories/videos');
                          setUploadingVideo(false);
                          if (url) setStoryVideoUrl(url);
                        }}
                      />
                    </label>
                    <span className="text-slate-500">{storyPhotos.length} photo(s)</span>
                  </div>
                  {storyPhotos.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {storyPhotos.map((url, idx) => (
                        <div key={url} className="relative w-14 h-14 rounded-lg overflow-hidden border border-slate-200">
                          <img src={url} alt={`Upload ${idx + 1}`} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setStoryPhotos((prev) => prev.filter((_, i) => i !== idx))}
                            className="absolute top-0.5 right-0.5 bg-black/60 text-white rounded-full w-4 h-4 text-[10px] leading-none"
                            aria-label="Remove photo"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <input
                    type="url"
                    value={storyVideoUrl}
                    onChange={(e) => setStoryVideoUrl(e.target.value)}
                    placeholder="Optional Video URL (or upload <50MB above)"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                  <label className="flex items-center gap-2 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={storyConsent}
                      onChange={(e) => setStoryConsent(e.target.checked)}
                    />
                    Beneficiary / guardian media consent confirmed
                  </label>
                  <button
                    type="submit"
                    className="rounded-xl bg-brand-700 text-white px-4 py-2 text-xs font-semibold hover:bg-brand-800"
                  >
                    Publish Story
                  </button>
                </form>

                <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
                  <h2 className="font-bold text-slate-900">Manage Stories ({stories.length})</h2>
                  <div className="space-y-2.5 max-h-[460px] overflow-y-auto">
                    {stories.map((s) => (
                      <div key={s.id} className="rounded-xl border border-slate-200 p-3 flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-xs text-slate-900">{s.title}</p>
                          <p className="text-[11px] text-slate-500">
                            {s.beneficiary_display_name} • {districtName(s.district_code)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleStoryPublish(s)}
                            className={`px-2 py-1 rounded text-[11px] font-medium ${
                              s.is_published ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {s.is_published ? 'Published' : 'Hidden'}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteStory(s.id)}
                            className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
                  <form onSubmit={handleCreateTeam} className="space-y-3">
                    <h2 className="font-bold text-slate-900">Add Team Member ({team.length})</h2>
                    <input
                      type="text"
                      required
                      value={teamName}
                      onChange={(e) => setTeamName(e.target.value)}
                      placeholder="Full Name"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      required
                      value={teamRole}
                      onChange={(e) => setTeamRole(e.target.value)}
                      placeholder="Role Title"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                    <textarea
                      rows={2}
                      required
                      value={teamBio}
                      onChange={(e) => setTeamBio(e.target.value)}
                      placeholder="Short bio..."
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                    <label className="inline-flex items-center gap-1.5 cursor-pointer rounded-lg border border-slate-300 px-3 py-1.5 text-xs hover:bg-slate-50">
                      <Upload className="w-3.5 h-3.5" />
                      {teamPhoto ? 'Photo Uploaded' : 'Upload Photo'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            const url = await uploadMedia(f, 'team');
                            if (url) setTeamPhoto(url);
                          }
                        }}
                      />
                    </label>
                    <div>
                      <button
                        type="submit"
                        className="rounded-xl bg-slate-900 text-white px-4 py-2 text-xs font-semibold hover:bg-slate-800"
                      >
                        Save Team Member
                      </button>
                    </div>
                  </form>

                  {team.length > 0 && (
                    <div className="border-t border-slate-100 pt-3 space-y-2 max-h-56 overflow-y-auto">
                      {team.map((m) => (
                        <div key={m.id} className="flex items-center justify-between gap-2 text-xs border border-slate-100 rounded-lg p-2">
                          <div className="flex items-center gap-2 min-w-0">
                            {m.photo_url && (
                              <img src={m.photo_url} alt={m.full_name} className="w-8 h-8 rounded-full object-cover shrink-0" />
                            )}
                            <div className="truncate">
                              <p className="font-semibold text-slate-900 truncate">{m.full_name}</p>
                              <p className="text-[11px] text-slate-500 truncate">{m.role_title}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => toggleTeamActive(m)}
                              className={`px-2 py-0.5 rounded text-[11px] ${
                                m.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {m.is_active ? 'Active' : 'Hidden'}
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteTeamMember(m.id)}
                              className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
                  <form onSubmit={handleCreatePartner} className="space-y-3">
                    <h2 className="font-bold text-slate-900">Add Partner / Supporter ({partners.length})</h2>
                    <input
                      type="text"
                      required
                      value={partnerName}
                      onChange={(e) => setPartnerName(e.target.value)}
                      placeholder="Organization Name"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={partnerCat}
                        onChange={(e) => setPartnerCat(e.target.value as PartnerCategory)}
                        className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                      >
                        <option value="ngo">NGO / Humanitarian</option>
                        <option value="community">Community Org</option>
                        <option value="ministry">Ministry / District</option>
                        <option value="supporter">Supporter / Sponsor</option>
                      </select>
                      <select
                        value={partnerDistrict}
                        onChange={(e) => setPartnerDistrict(e.target.value)}
                        className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                      >
                        {districts.map((d) => (
                          <option key={d.code} value={d.code}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <input
                      type="url"
                      value={partnerWeb}
                      onChange={(e) => setPartnerWeb(e.target.value)}
                      placeholder="Website URL (Optional)"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                    <textarea
                      rows={2}
                      value={partnerDesc}
                      onChange={(e) => setPartnerDesc(e.target.value)}
                      placeholder="Description..."
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                    <label className="inline-flex items-center gap-1.5 cursor-pointer rounded-lg border border-slate-300 px-3 py-1.5 text-xs hover:bg-slate-50">
                      <Upload className="w-3.5 h-3.5" />
                      {partnerLogo ? 'Logo Uploaded' : 'Upload Logo'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            const url = await uploadMedia(f, 'partners');
                            if (url) setPartnerLogo(url);
                          }
                        }}
                      />
                    </label>
                    <div>
                      <button
                        type="submit"
                        className="rounded-xl bg-slate-900 text-white px-4 py-2 text-xs font-semibold hover:bg-slate-800"
                      >
                        Save Partner
                      </button>
                    </div>
                  </form>

                  {partners.length > 0 && (
                    <div className="border-t border-slate-100 pt-3 space-y-2 max-h-56 overflow-y-auto">
                      {partners.map((p) => (
                        <div key={p.id} className="flex items-center justify-between gap-2 text-xs border border-slate-100 rounded-lg p-2">
                          <div className="truncate">
                            <p className="font-semibold text-slate-900 truncate">{p.name}</p>
                            <p className="text-[11px] text-slate-500 capitalize">{p.category}</p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => togglePartnerActive(p)}
                              className={`px-2 py-0.5 rounded text-[11px] ${
                                p.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {p.is_active ? 'Active' : 'Hidden'}
                            </button>
                            <button
                              type="button"
                              onClick={() => deletePartner(p.id)}
                              className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: FIELD CONTRACTORS, BENEFICIARIES & DISTRICTS */}
          {tab === 'field' && (
            <div className="space-y-6">
              <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
                <h2 className="font-bold text-slate-900">Field Contractors ({contractors.length})</h2>
                {contractors.length === 0 ? (
                  <p className="text-xs text-slate-500">No field contractors registered yet.</p>
                ) : (
                  <div className="space-y-2">
                    {contractors.map((c) => (
                      <div
                        key={c.id}
                        className="rounded-xl border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm text-slate-900">{c.full_name}</span>
                            <VerificationBadge status={c.verification_status} />
                          </div>
                          <p className="text-xs text-slate-500">
                            {c.email} • {districtName(c.district_code)}
                            {c.sub_county ? ` (${c.sub_county})` : ''}
                            {c.organization_name ? ` • ${c.organization_name}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {c.verification_status !== 'verified' && (
                            <button
                              type="button"
                              onClick={() => updateContractorStatus(c.id, 'verified')}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 text-white px-3 py-1.5 text-xs font-medium hover:bg-emerald-700"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Verify
                            </button>
                          )}
                          {c.verification_status !== 'rejected' && (
                            <button
                              type="button"
                              onClick={() => updateContractorStatus(c.id, 'rejected')}
                              className="rounded-lg border border-rose-200 text-rose-700 px-3 py-1.5 text-xs font-medium hover:bg-rose-50"
                            >
                              Reject
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
                <h2 className="font-bold text-slate-900">Registered Beneficiaries ({beneficiaries.length})</h2>
                {beneficiaries.length === 0 ? (
                  <p className="text-xs text-slate-500">No beneficiaries registered yet.</p>
                ) : (
                  <div className="space-y-2">
                    {beneficiaries.map((b) => (
                      <div
                        key={b.id}
                        className="rounded-xl border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-sm text-slate-900">{b.full_name}</span>
                            <span className="rounded-full bg-brand-50 text-brand-800 px-2 py-0.5 text-[11px] font-medium">
                              {SUPPORT_CATEGORY_LABELS[b.category]}
                            </span>
                            <UrgencyBadge level={b.urgency_level} />
                            <SupportStatusBadge status={b.support_status} />
                          </div>
                          <p className="text-xs text-slate-500">
                            {districtName(b.district_code)} • {b.sub_county_parish} • Household {b.household_size}
                          </p>
                        </div>
                        <select
                          value={b.support_status}
                          onChange={(e) => updateBeneficiaryStatus(b.id, e.target.value as BeneficiarySupportStatus)}
                          className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                        >
                          <option value="registered">Registered</option>
                          <option value="verified">Verified</option>
                          <option value="receiving_aid">Receiving Aid</option>
                          <option value="supported">Supported</option>
                        </select>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
                <h2 className="font-bold text-slate-900">Uganda Districts ({districts.length})</h2>

                <form onSubmit={handleCreateDistrict} className="grid gap-2 sm:grid-cols-6 bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <input
                    type="text"
                    required
                    value={distCode}
                    onChange={(e) => setDistCode(e.target.value)}
                    placeholder="Code (e.g. LIR)"
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                  />
                  <input
                    type="text"
                    required
                    value={distName}
                    onChange={(e) => setDistName(e.target.value)}
                    placeholder="District Name"
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                  />
                  <select
                    value={distRegion}
                    onChange={(e) => setDistRegion(e.target.value as 'Central' | 'Eastern' | 'Northern' | 'Western')}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                  >
                    <option value="Northern">Northern</option>
                    <option value="Eastern">Eastern</option>
                    <option value="Central">Central</option>
                    <option value="Western">Western</option>
                  </select>
                  <input
                    type="text"
                    required
                    value={distSubRegion}
                    onChange={(e) => setDistSubRegion(e.target.value)}
                    placeholder="Sub-region (e.g. Lango)"
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                  />
                  <select
                    value={distStatus}
                    onChange={(e) => setDistStatus(e.target.value as FoodSecurityStatus)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                  >
                    <option value="normal">Normal</option>
                    <option value="stressed">Stressed</option>
                    <option value="crisis">Crisis</option>
                    <option value="emergency">Emergency</option>
                  </select>
                  <button
                    type="submit"
                    className="rounded-lg bg-brand-700 text-white px-3 py-1.5 text-xs font-semibold hover:bg-brand-800"
                  >
                    Add District
                  </button>
                  <input
                    type="text"
                    value={distNotes}
                    onChange={(e) => setDistNotes(e.target.value)}
                    placeholder="Priority relief notes (optional)"
                    className="sm:col-span-6 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                  />
                </form>

                <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
                  {districts.map((d) => (
                    <div
                      key={d.code}
                      className="rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-2"
                    >
                      <div>
                        <p className="font-semibold text-xs text-slate-900">{d.name}</p>
                        <p className="text-[11px] text-slate-500">{d.sub_region} ({d.code})</p>
                        <div className="mt-1 flex items-center gap-1.5">
                          <FoodSecurityBadge status={d.food_security_status} />
                          <button
                            type="button"
                            onClick={() => toggleDistrictActive(d)}
                            className={`text-[10px] px-1.5 py-0.5 rounded ${
                              d.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {d.is_active ? 'Active' : 'Hidden'}
                          </button>
                        </div>
                      </div>
                      <select
                        value={d.food_security_status}
                        onChange={(e) => updateDistrictSecurity(d.code, e.target.value as FoodSecurityStatus)}
                        className="rounded-lg border border-slate-300 px-2 py-1 text-xs bg-white"
                      >
                        <option value="normal">Normal</option>
                        <option value="stressed">Stressed</option>
                        <option value="crisis">Crisis</option>
                        <option value="emergency">Emergency</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

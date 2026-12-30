import { useEffect, useState } from 'react';
import { ExternalLink, Handshake, MapPin, Users } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { FALLBACK_UGANDA_DISTRICTS } from '../lib/ugandaDistricts';
import type { Partner, PartnerCategory, TeamMember, UgandaDistrict } from '../types/database';

const CATEGORY_LABELS: Record<PartnerCategory, string> = {
  ministry: 'Ministries & District Governments',
  ngo: 'NGOs & Humanitarian Partners',
  community: 'Community-Based Organizations',
  supporter: 'Sponsors & Supporters',
};

export function TeamPartnersPage() {
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [districts, setDistricts] = useState<UgandaDistrict[]>(FALLBACK_UGANDA_DISTRICTS);
  const [filter, setFilter] = useState<'all' | PartnerCategory>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    Promise.all([
      supabase.from('team_members').select('*').eq('is_active', true).order('display_order'),
      supabase.from('partners').select('*').eq('is_active', true).order('name'),
      supabase.from('uganda_districts').select('*').eq('is_active', true).order('name'),
    ]).then(([tRes, pRes, dRes]) => {
      if (tRes.data) setTeam(tRes.data as TeamMember[]);
      if (pRes.data) setPartners(pRes.data as Partner[]);
      if (dRes.data && dRes.data.length > 0) setDistricts(dRes.data as UgandaDistrict[]);
      setLoading(false);
    });
  }, []);

  const districtName = (code: string | null) =>
    districts.find((d) => d.code === code)?.name || code || 'Uganda';

  const filteredPartners = filter === 'all' ? partners : partners.filter((p) => p.category === filter);

  return (
    <div className="space-y-10">
      <section className="rounded-3xl bg-gradient-to-br from-slate-900 to-brand-900 text-white p-6 md:p-10 space-y-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium">
          <Users className="w-3.5 h-3.5" />
          People &amp; Collaborators
        </span>
        <h1 className="text-2xl md:text-3xl font-bold">iBOY Care Team &amp; Partners</h1>
        <p className="text-sm text-slate-200 max-w-2xl">
          Meet the coordinators, field workers, and community partners delivering child support, food rations, and
          assistive devices across Uganda.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Our Team</h2>
        {loading ? (
          <p className="text-sm text-slate-500">Loading team...</p>
        ) : team.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-6 text-sm text-slate-600">
            Team member profiles added by Admin will appear here.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
            {team.map((member) => (
              <div
                key={member.id}
                className="group rounded-2xl bg-white border border-slate-200 overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
              >
                {member.photo_url ? (
                  <div className="overflow-hidden h-48">
                    <img
                      src={member.photo_url}
                      alt={member.full_name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                ) : (
                  <div className="w-full h-48 bg-brand-50 flex items-center justify-center text-brand-700 font-bold text-2xl">
                    {member.full_name.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="p-4 space-y-1">
                  <h3 className="font-semibold text-slate-900">{member.full_name}</h3>
                  <p className="text-xs font-medium text-brand-700">{member.role_title}</p>
                  <p className="text-xs text-slate-600 pt-1 leading-relaxed">{member.bio}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-slate-900 inline-flex items-center gap-2">
            <Handshake className="w-5 h-5 text-brand-700" />
            Partners &amp; Supporters
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'ministry', 'ngo', 'community', 'supporter'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`px-3 py-1 rounded-full text-xs font-medium border transition ${
                  filter === cat
                    ? 'bg-brand-700 text-white border-brand-700'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {cat === 'all' ? 'All' : CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>
        </div>

        {filteredPartners.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-6 text-sm text-slate-600">
            No partners listed in this category yet.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
            {filteredPartners.map((partner) => (
              <div key={partner.id} className="rounded-2xl bg-white border border-slate-200 p-5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-brand-700">
                      {CATEGORY_LABELS[partner.category]}
                    </span>
                    <h3 className="font-semibold text-slate-900">{partner.name}</h3>
                  </div>
                  {partner.logo_url && (
                    <img
                      src={partner.logo_url}
                      alt={partner.name}
                      className="w-10 h-10 rounded-lg object-contain border border-slate-100"
                    />
                  )}
                </div>
                {partner.district_code && (
                  <p className="text-xs text-slate-500 inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {districtName(partner.district_code)}
                  </p>
                )}
                {partner.description && <p className="text-xs text-slate-600 leading-relaxed">{partner.description}</p>}
                {partner.website_url && (
                  <a
                    href={partner.website_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline pt-1"
                  >
                    Visit website <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

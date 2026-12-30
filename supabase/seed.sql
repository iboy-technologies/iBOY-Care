-- iBOY Care — Seed Data (Uganda Districts, Sample Stories, Team & Partners)

insert into public.uganda_districts (code, name, region, sub_region, food_security_status, is_active, notes)
values
  ('UG-KBG', 'Kaabong', 'Northern', 'Karamoja', 'emergency', true, 'Priority hunger-relief & child nutrition corridor'),
  ('UG-KTD', 'Kotido', 'Northern', 'Karamoja', 'emergency', true, 'Drought-affected pastoralist households & school feeding'),
  ('UG-MRT', 'Moroto', 'Northern', 'Karamoja', 'crisis', true, 'Food distribution hub & disability outreach'),
  ('UG-NPK', 'Napak', 'Northern', 'Karamoja', 'crisis', true, 'Community grain banks & maternal-child support'),
  ('UG-AMD', 'Amudat', 'Northern', 'Karamoja', 'crisis', true, 'Mobile food relief & assistive device clinic'),
  ('UG-GUL', 'Gulu', 'Northern', 'Acholi', 'stressed', true, 'Regional child support & inclusive education hub'),
  ('UG-KTM', 'Kitgum', 'Northern', 'Acholi', 'stressed', true, 'Rural household food packs & youth support'),
  ('UG-ARU', 'Arua', 'Northern', 'West Nile', 'stressed', true, 'Host-community child & disability relief'),
  ('UG-MBL', 'Mbale', 'Eastern', 'Bugisu', 'stressed', true, 'Flood-affected family relief & school kits'),
  ('UG-SRT', 'Soroti', 'Eastern', 'Teso', 'stressed', true, 'Food security & community resilience'),
  ('UG-JNJ', 'Jinja', 'Eastern', 'Busoga', 'normal', true, 'Disabled persons mobility & vocational aid'),
  ('UG-KMP', 'Kampala', 'Central', 'Buganda', 'normal', true, 'National coordination hub & urban vulnerable children'),
  ('UG-WKS', 'Wakiso', 'Central', 'Buganda', 'normal', true, 'Child welfare & assistive device workshop'),
  ('UG-KSS', 'Kasese', 'Western', 'Rwenzori', 'crisis', true, 'Flood-displaced families & disability relief'),
  ('UG-MBR', 'Mbarara', 'Western', 'Ankole', 'normal', true, 'Western regional distribution & child outreach')
on conflict (code) do nothing;

insert into public.notifications (target_role, category, title, body)
values
  (
    'all',
    'urgent',
    'Karamoja Emergency Food Dispatch',
    'iBOY Care field contractors are distributing 1,200 family food packs across Kaabong, Kotido, and Moroto this month.'
  ),
  (
    'all',
    'relief_update',
    'Assistive Mobility Drive — Wakiso & Kasese',
    '45 wheelchairs, crutches, and hearing aids are scheduled for delivery to registered persons with disabilities.'
  )
on conflict do nothing;

insert into public.impact_stories (title, beneficiary_display_name, category, district_code, story_text, consent_confirmed, is_published)
values
  (
    'School Meals & Nutrition Packs Reach 180 Children in Kotido',
    'Kotido Community Primary',
    'hunger_relief',
    'UG-KTD',
    'With support from iBOY Care donors, local field contractors delivered maize flour, beans, and fortified porridge to 180 primary pupils in Kotido District, keeping children in class during the dry season.',
    true,
    true
  ),
  (
    'New Pediatric Wheelchairs Restore Mobility in Wakiso',
    'Namukasa Family',
    'disability_aid',
    'UG-WKS',
    'Through community donations, three children living with mobility impairments in Wakiso received custom-fitted wheelchairs and physiotherapy follow-ups.',
    true,
    true
  ),
  (
    'Back-to-School Kits & Care for Vulnerable Children in Gulu',
    'Auma Household',
    'child_support',
    'UG-GUL',
    'iBOY Care partnered with local contractors in Gulu to provide uniforms, books, and monthly food stipends for orphaned and vulnerable children.',
    true,
    true
  )
on conflict do nothing;

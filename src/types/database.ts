export type UserRole = 'contractor' | 'admin';

export type VerificationStatus = 'pending' | 'verified' | 'rejected';

export type FoodSecurityStatus = 'normal' | 'stressed' | 'crisis' | 'emergency';

export type SupportCategory = 'child_support' | 'hunger_relief' | 'disability_aid';

export type UrgencyLevel = 'low' | 'medium' | 'high' | 'critical';

export type BeneficiarySupportStatus = 'registered' | 'verified' | 'receiving_aid' | 'supported';

export type DonationCause = 'general_relief' | 'child_support' | 'hunger_relief' | 'disability_aid';

export type ContactCategory = 'general' | 'donation' | 'volunteer' | 'partnership' | 'urgent_need';

export type NotificationCategory = 'urgent' | 'relief_update' | 'story' | 'policy' | 'update';

export type PartnerCategory = 'ministry' | 'ngo' | 'community' | 'supporter';

export const SUPPORT_CATEGORY_LABELS: Record<SupportCategory, string> = {
  child_support: 'Child Support',
  hunger_relief: 'Hunger & Food Relief',
  disability_aid: 'Disabled Persons Relief',
};

export const DONATION_CAUSE_LABELS: Record<DonationCause, string> = {
  general_relief: 'Where Most Needed',
  hunger_relief: 'Hunger & Food Distribution',
  child_support: 'Child Care & Education',
  disability_aid: 'Disabled Persons & Mobility Aid',
};

export interface UgandaDistrict {
  code: string;
  name: string;
  region: 'Central' | 'Eastern' | 'Northern' | 'Western';
  sub_region: string;
  food_security_status: FoodSecurityStatus;
  is_active: boolean;
  notes: string | null;
}

export interface Profile {
  id: string;
  role: UserRole;
  full_name: string;
  email: string;
  phone: string | null;
  district_code: string | null;
  sub_county: string | null;
  organization_name: string | null;
  verification_status: VerificationStatus;
  created_at: string;
}

export interface Beneficiary {
  id: string;
  registered_by: string | null;
  full_name: string;
  category: SupportCategory;
  district_code: string;
  sub_county_parish: string;
  household_size: number;
  children_count: number;
  disability_details: string | null;
  assistive_device_needed: string | null;
  urgency_level: UrgencyLevel;
  support_status: BeneficiarySupportStatus;
  guardian_contact: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ImpactStory {
  id: string;
  title: string;
  beneficiary_display_name: string;
  category: SupportCategory | 'community';
  district_code: string | null;
  story_text: string;
  photo_urls: string[];
  video_url: string | null;
  consent_confirmed: boolean;
  is_published: boolean;
  created_by: string | null;
  created_at: string;
}

export interface AppNotification {
  id: string;
  recipient_id: string | null;
  target_role: 'all' | UserRole;
  sender_id: string | null;
  category: NotificationCategory;
  title: string;
  body: string;
  read_by: string[];
  created_at: string;
}

export interface FinancialDonation {
  id: string;
  donor_name: string;
  donor_email: string | null;
  cause: DonationCause;
  district_code: string | null;
  amount_usd: number;
  message: string | null;
  payment_reference: string | null;
  status: 'pending' | 'completed' | 'cancelled';
  created_at: string;
  completed_at: string | null;
}

export interface ContactMessage {
  id: string;
  sender_name: string;
  sender_email: string;
  sender_phone: string | null;
  subject: string;
  category: ContactCategory;
  district_code: string | null;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface TeamMember {
  id: string;
  full_name: string;
  role_title: string;
  bio: string;
  photo_url: string | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
}

export interface Partner {
  id: string;
  name: string;
  category: PartnerCategory;
  district_code: string | null;
  description: string | null;
  logo_url: string | null;
  website_url: string | null;
  is_active: boolean;
  created_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  action: string;
  target_type: string;
  target_id: string;
  details: Record<string, unknown>;
  created_at: string;
}

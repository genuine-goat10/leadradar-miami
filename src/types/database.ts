export type UserRole = 'admin' | 'staff' | 'company_owner' | 'company_user';
export type LeadTier = 'A' | 'B' | 'C' | 'D';
export type LeadStatus =
  | 'new'
  | 'verified'
  | 'available'
  | 'assigned'
  | 'closed_won'
  | 'closed_lost'
  | 'archived'
  | 'rejected';
export type UrgencyLevel = 'emergency' | 'this_week' | 'this_month' | 'flexible';
export type PropertyType = 'single_family' | 'condo' | 'multi_family' | 'commercial' | 'other';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  preferred_language: 'es' | 'en';
}

export interface Service {
  id: string;
  slug: string;
  name_es: string;
  name_en: string;
  is_active: boolean;
}

export interface LeadContact {
  lead_id: string;
  full_name: string | null;
  phone: string | null;
  email: string | null;
  street_address: string | null;
  authorized_contact_method: 'phone' | 'sms' | 'email' | 'whatsapp' | 'any' | null;
}

export interface Lead {
  id: string;
  service_id: string;
  source_id: string;
  external_record_id: string | null;
  tier: LeadTier;
  status: LeadStatus;
  score: number;
  city: string;
  zip_code: string;
  property_type: PropertyType;
  project_description: string;
  urgency: UrgencyLevel;
  preferred_language: 'es' | 'en';
  budget_range: string | null;
  requested_at: string;
  target_project_date: string | null;
  has_valid_consent: boolean;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
  services?: { name_es: string; name_en: string; slug: string };
  lead_sources?: { name: string; type: string };
  lead_contacts?: LeadContact | null;
}

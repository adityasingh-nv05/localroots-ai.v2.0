export type Role = 'customer' | 'vendor' | 'admin';
export interface User { id: string; email: string; role: Role; fullName: string; emailVerified: boolean }
export type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'rejected';

export interface Category { id: string; slug: string; name: string }
export interface GeoItem { id: string; name: string }
export interface State extends GeoItem { code: string; type: 'state' | 'union_territory' }
export interface City extends GeoItem { type: string; latitude: number | null; longitude: number | null }

export interface BusinessCard {
  id: string; slug: string; name: string; short_description: string;
  category_slug: string; category_name: string; address_line: string | null; pincode: string | null;
  state: string; district: string; city: string; locality: string | null;
  latitude: number | null; longitude: number | null;
  verification_status: VerificationStatus; is_verified: boolean;
  rating_avg: number; rating_count: number; cover_image: string | null; distance_km: number | null;
  // Optional regional / editorial enrichments
  local_name?: string; local_category?: string; local_locality?: string;
  open_label?: string; open_label_kn?: string; is_open_now?: boolean;
  photo_brief?: string; placeholder_gradient?: string;
}

export interface MapStateSummary {
  id: string; name: string; code: string; type: 'state' | 'union_territory';
  business_count: number; verified_count: number;
  categories: { slug: string; name: string; count: number }[];
}
export interface MapPlaceRow {
  id: string; slug: string; name: string; category_slug: string; category_name: string;
  state_code: string; state_name: string; city: string; locality: string | null;
  latitude: number; longitude: number; is_verified: boolean; rating_avg: number; rating_count: number;
}
export interface SearchResponse { page: number; pageSize: number; total: number; totalPages: number; results: BusinessCard[] }

export interface Media { id: string; kind: 'image' | 'video'; url: string; caption: string | null; sort_order?: number }
export interface Listing { id: string; kind: 'product' | 'service'; name: string; description: string | null; price_inr: number | null; image_url?: string | null; is_available?: boolean }
export interface BusinessDetail extends BusinessCard {
  description: string | null; phone: string | null; email: string | null; website_url: string | null;
  social_links: Record<string, string>; opening_hours: Record<string, string>;
  verified_at: string | null; created_at: string; media: Media[]; listings: Listing[];
}
export interface Review { id: string; rating: number; title: string | null; body: string | null; created_at: string; author_first_name: string }

export interface VendorBusinessRow {
  id: string; slug: string; name: string; is_active: boolean; verification_status: VerificationStatus;
  rating_avg: number; rating_count: number; my_role: 'owner' | 'manager' | 'staff';
  plan: string | null; subscription_status: string | null; trial_ends_at: string | null;
}
export interface BusinessRow {
  id: string; slug: string; name: string; description: string | null; category_id: string; phone: string | null; email: string | null;
  website_url: string | null; social_links: Record<string, string>; address_line: string | null; pincode: string | null;
  state_id: string; district_id: string; city_id: string; locality_id: string | null; latitude: number | null; longitude: number | null;
  opening_hours: Record<string, string>; is_active: boolean; verification_status: VerificationStatus; verified_at: string | null;
  rating_avg: number; rating_count: number;
}
export interface Subscription { plan: string; status: string; trial_ends_at: string | null; current_period_end: string | null; cancel_at_period_end?: boolean; pending_plan?: string | null }
export interface VerificationRequestRow { id: string; status: 'pending' | 'approved' | 'rejected'; decision_note: string | null; created_at: string; reviewed_at: string | null }
export interface VendorBusinessDetail {
  business: BusinessRow; myRole: 'owner' | 'manager' | 'staff'; media: Media[]; listings: Listing[]; subscription: Subscription | null;
}
export interface Member { id: string; full_name: string; email: string; role: 'owner' | 'manager' | 'staff' }

export interface AdminBusinessDetail {
  business: BusinessRow & { category_name: string; state_name: string; district_name: string; city_name: string; locality_name: string | null };
  media: Media[]; listings: Listing[]; members: Member[]; subscription: Subscription | null; standards: string[];
  reviews: { id: string; rating: number; title: string | null; body: string | null; status: 'published' | 'hidden'; created_at: string; author_name: string }[];
  verificationRequests: { id: string; status: 'pending' | 'approved' | 'rejected'; evidence: Record<string, any>; checklist: Record<string, boolean>; decision_note: string | null; created_at: string; reviewed_at: string | null; submitted_by_name: string }[];
}
export interface AdminBusinessRow { id: string; name: string; slug: string; is_active: boolean; verification_status: VerificationStatus; created_at: string; city: string; state: string }
export interface AdminUser { id: string; email: string; full_name: string; role: Role; email_verified: boolean; is_disabled: boolean; created_at: string }
export interface AuditEntry { id: number; actor_id: string | null; action: string; target_type: string | null; target_id: string | null; details: any; created_at: string }
export interface QueueItem { id: string; status: string; evidence: Record<string, any>; created_at: string; business_id: string; business_name: string; slug: string; submitted_by_name: string }

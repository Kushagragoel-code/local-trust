export type Language = 'en' | 'hi';

export type PublicRole = 'customer' | 'professional';
export type StaffRole = 'verifier' | 'support' | 'finance_viewer' | 'super_admin';
export type AppRole = PublicRole | StaffRole;

export type AccountStatus = 'active' | 'restricted' | 'suspended';

export type VerificationStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'information_required'
  | 'resubmitted'
  | 'approved'
  | 'rejected';

export type ProfileStatus =
  | VerificationStatus
  | 'suspended'
  | 'expired'
  | 'reverification';

export type BookingKind = 'same_day' | 'scheduled';
export type PriceMode = 'fixed' | 'inspection';

export type BookingStatus =
  | 'requested'
  | 'accepted'
  | 'rejected'
  | 'expired'
  | 'cancelled'
  | 'on_the_way'
  | 'arrived'
  | 'awaiting_quote_approval'
  | 'in_progress'
  | 'completion_pending'
  | 'completed'
  | 'closed_incomplete';

export type QuoteStatus =
  | 'draft'
  | 'sent'
  | 'approved'
  | 'rejected'
  | 'superseded'
  | 'expired';

export type PaymentStatus =
  | 'not_due'
  | 'due'
  | 'customer_reported_paid'
  | 'professional_confirmed_received'
  | 'disputed'
  | 'refund_reported'
  | 'refund_confirmed';

export type CaseStatus =
  | 'open'
  | 'investigating'
  | 'resolution_proposed'
  | 'resolved'
  | 'appealed';

export type CasePriority = 'low' | 'normal' | 'high' | 'critical_safety';

export interface LatLng {
  lat: number;
  lng: number;
}

export interface User {
  id: string;
  phoneE164: string | null;
  email: string | null;
  displayName: string;
  accountStatus: AccountStatus;
  preferredLanguage: Language;
  roles: AppRole[];
  aal: 'aal1' | 'aal2';
  createdAt: string;
}

export interface Category {
  id: string;
  slug: 'electrician' | 'plumber' | 'carpentry' | 'painting' | 'masonry';
  nameEn: string;
  nameHi: string;
  isActive: boolean;
  defaultRadiusCapM: number;
  allowedTasks: string[];
  excludedTasks: string[];
}

export interface ServiceItem {
  id: string;
  categoryId: string;
  slug: string;
  nameEn: string;
  nameHi: string;
  priceMode: PriceMode;
  defaultDurationMin: number;
  isActive: boolean;
}

export interface Zone {
  id: string;
  city: string;
  name: string;
  isActive: boolean;
  pilotRadiusCapM: number;
  center: LatLng;
  supportHoursStart: string;
  supportHoursEnd: string;
}

export interface VerificationCheck {
  id: string;
  checkType: 'identity_age' | 'contact_locality' | 'skill_category' | 'experience' | 'credentials';
  categoryId?: string;
  outcome: 'pending' | 'passed' | 'failed' | 'info_needed';
  evidenceSummary: string;
  assessorId?: string;
  checkedAt?: string;
  expiresAt?: string;
}

export interface VerificationDocument {
  id: string;
  applicationId: string;
  professionalId: string;
  docKind: 'id_front' | 'id_back' | 'selfie_match' | 'skill_evidence' | 'credential';
  mimeType: 'image/jpeg' | 'image/png' | 'application/pdf';
  sizeBytes: number;
  scanStatus: 'quarantined' | 'clean' | 'rejected';
  objectKey: string;
  createdAt: string;
}

export interface VerificationApplication {
  id: string;
  professionalId: string;
  status: VerificationStatus;
  identityRoute: 'govt_id_manual' | 'aadhaar_offline_consented' | 'other_valid_id';
  consentNoticeVersion: string;
  requestedCategoryIds: string[];
  experienceYears: number;
  referenceNotes: string;
  assignedVerifierId?: string;
  assessorNotes?: string;
  rejectionReason?: string;
  nextReviewAt?: string;
  checks: VerificationCheck[];
  documents: VerificationDocument[];
  updatedAt: string;
}

export interface ProfessionalService {
  id: string;
  professionalId: string;
  categoryId: string;
  serviceId: string;
  priceMode: PriceMode;
  visitFeePaise: number;
  fixedPricePaise: number | null;
  visitFeeCredited: boolean;
  durationMin: number;
  taskScope: string;
  materialExclusions: string;
  cancellationRule: string;
  isApproved: boolean;
}

export interface ProfessionalProfile {
  userId: string;
  displayName: string;
  photoUrl: string;
  bio: string;
  languages: Language[];
  locality: string;
  zoneId: string;
  basePoint: LatLng;
  chosenRadiusM: number;
  profileStatus: ProfileStatus;
  isOnline: boolean;
  isPaused: boolean;
  dailyJobCap: number;
  completedJobsCount: number;
  ratingAvg: number;
  ratingCount: number;
  services: ProfessionalService[];
  checks: VerificationCheck[];
}

export interface CustomerAddress {
  id: string;
  customerId: string;
  zoneId: string;
  label: string;
  locality: string;
  exactAddress: string;
  pin: LatLng;
}

export interface BookingEvent {
  id: string;
  bookingId: string;
  actorId: string;
  actorRole: AppRole | 'system';
  fromStatus: BookingStatus | null;
  toStatus: BookingStatus;
  reason: string;
  createdAt: string;
}

export interface BookingOtpChallenge {
  id: string;
  bookingId: string;
  codeHash: string;
  attempts: number;
  maxAttempts: number;
  expiresAt: string;
  consumedAt: string | null;
}

export interface Booking {
  id: string;
  idempotencyKey?: string;
  customerId: string;
  professionalId: string;
  categoryId: string;
  serviceId: string;
  zoneId: string;
  bookingKind: BookingKind;
  priceMode: PriceMode;
  status: BookingStatus;
  jobDescription: string;
  localitySnapshot: string;
  exactAddressSnapshot: string;
  servicePoint: LatLng;
  disclosedVisitFeePaise: number;
  disclosedFixedPricePaise: number | null;
  visitFeeCredited: boolean;
  scheduledStart: string;
  scheduledEnd: string;
  travelBufferMin: number;
  requestExpiresAt: string;
  completionSummary?: string;
  problemVideoId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface QuoteLineItem {
  id: string;
  itemType: 'labour' | 'material' | 'travel' | 'tax' | 'credit';
  label: string;
  quantity: number;
  unitPricePaise: number;
  lineTotalPaise: number;
}

export interface Quote {
  id: string;
  bookingId: string;
  versionNumber: number;
  createdBy: string;
  status: QuoteStatus;
  scopeDescription: string;
  items: QuoteLineItem[];
  labourPaise: number;
  materialsPaise: number;
  travelPaise: number;
  taxPaise: number;
  visitFeeCreditPaise: number;
  totalPaise: number;
  differenceExplanation?: string;
  validUntil: string;
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  bookingId: string;
  status: PaymentStatus;
  expectedAmountPaise: number;
  reportedAmountPaise: number | null;
  confirmedAmountPaise: number | null;
  method: 'cash' | 'upi_direct' | null;
  transactionRef: string | null;
  reportedBy: string | null;
  confirmedBy: string | null;
  reportedAt: string | null;
  confirmedAt: string | null;
  updatedAt: string;
}

export interface Review {
  id: string;
  bookingId: string;
  customerId: string;
  professionalId: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface ComplaintCase {
  id: string;
  bookingId: string;
  openedBy: string;
  category:
    | 'quality_rework'
    | 'payment_mismatch'
    | 'late_no_show'
    | 'safety_impersonation'
    | 'quote_dispute'
    | 'other';
  priority: CasePriority;
  status: CaseStatus;
  ownerId: string | null;
  summary: string;
  remedyProposed: string | null;
  resolutionNotes: string | null;
  acknowledgeDueAt: string;
  resolveDueAt: string;
  acknowledgedAt: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OutboxEvent {
  id: string;
  eventType: string;
  idempotencyKey: string;
  payload: Record<string, unknown>;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  attemptCount: number;
  nextAttemptAt: string;
  lastError?: string;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorRole: AppRole;
  action: string;
  subjectType: string;
  subjectId: string;
  reason: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

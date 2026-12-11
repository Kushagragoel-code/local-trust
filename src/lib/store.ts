import { createHash, randomUUID } from 'node:crypto';
import type {
  AuditLogEntry,
  Booking,
  BookingEvent,
  BookingOtpChallenge,
  Category,
  ComplaintCase,
  CustomerAddress,
  OutboxEvent,
  PaymentRecord,
  ProfessionalProfile,
  Quote,
  Review,
  ServiceItem,
  User,
  VerificationApplication,
  Zone,
} from '@/modules/types';

export interface AppStore {
  users: Map<string, User>;
  zones: Map<string, Zone>;
  categories: Map<string, Category>;
  services: Map<string, ServiceItem>;
  professionals: Map<string, ProfessionalProfile>;
  verificationApplications: Map<string, VerificationApplication>;
  customerAddresses: Map<string, CustomerAddress>;
  bookings: Map<string, Booking>;
  bookingEvents: BookingEvent[];
  bookingOtpChallenges: Map<string, BookingOtpChallenge>;
  /** Tracks active slot locks per professional: Map<bookingId, { professionalId, startMs, endMs }> */
  activeAssignments: Map<string, { bookingId: string; professionalId: string; startMs: number; endMs: number }>;
  quotes: Map<string, Quote>;
  paymentRecords: Map<string, PaymentRecord>;
  reviews: Map<string, Review>;
  complaints: Map<string, ComplaintCase>;
  outboxEvents: Map<string, OutboxEvent>;
  auditLogs: AuditLogEntry[];
  /** Signed download tokens for private docs: token -> { docId, expiresAtMs } */
  signedDocTokens: Map<string, { docId: string; expiresAtMs: number; issuedTo: string }>;
  /** Active OTP login challenges: phone -> { codeHash, expiresAtMs, resendAfterMs, attempts } */
  loginOtpChallenges: Map<string, { codeHash: string; expiresAtMs: number; resendAfterMs: number; attempts: number }>;
  /** In-app chat messages keyed by threadId (e.g. `${customerId}:${proId}` or `booking:${bookingId}`) */
  chatMessages: Map<string, Array<{ id: string; senderId: string; senderName: string; text: string; createdAt: string }>>;
}

export function hashCode(code: string): string {
  return createHash('sha256').update(code).digest('hex');
}

export function createSeededStore(): AppStore {
  const now = new Date();
  const isoNow = now.toISOString();
  const plusHours = (h: number) => new Date(now.getTime() + h * 3600_000).toISOString();
  const minusDays = (d: number) => new Date(now.getTime() - d * 86400_000).toISOString();

  const users = new Map<string, User>([
    [
      'cust-1',
      {
        id: 'cust-1',
        phoneE164: '+919845000001',
        email: null,
        displayName: 'Ananya Rao',
        accountStatus: 'active',
        preferredLanguage: 'en',
        roles: ['customer'],
        aal: 'aal1',
        createdAt: minusDays(30),
      },
    ],
    [
      'cust-2',
      {
        id: 'cust-2',
        phoneE164: '+919845000002',
        email: null,
        displayName: 'Vikram Mehta',
        accountStatus: 'active',
        preferredLanguage: 'en',
        roles: ['customer'],
        aal: 'aal1',
        createdAt: minusDays(20),
      },
    ],
    [
      'pro-1',
      {
        id: 'pro-1',
        phoneE164: '+919845011111',
        email: null,
        displayName: 'Rajesh Kumar',
        accountStatus: 'active',
        preferredLanguage: 'hi',
        roles: ['professional'],
        aal: 'aal1',
        createdAt: minusDays(45),
      },
    ],
    [
      'pro-2',
      {
        id: 'pro-2',
        phoneE164: '+919845022222',
        email: null,
        displayName: 'Suresh Nair',
        accountStatus: 'active',
        preferredLanguage: 'en',
        roles: ['professional'],
        aal: 'aal1',
        createdAt: minusDays(40),
      },
    ],
    [
      'pro-3',
      {
        id: 'pro-3',
        phoneE164: '+919845033333',
        email: null,
        displayName: 'Imran Khan',
        accountStatus: 'active',
        preferredLanguage: 'hi',
        roles: ['professional'],
        aal: 'aal1',
        createdAt: minusDays(5),
      },
    ],
    [
      'pro-4',
      {
        id: 'pro-4',
        phoneE164: '+919845044444',
        email: null,
        displayName: 'Deepak Verma',
        accountStatus: 'suspended',
        preferredLanguage: 'hi',
        roles: ['professional'],
        aal: 'aal1',
        createdAt: minusDays(60),
      },
    ],
    [
      'staff-verifier',
      {
        id: 'staff-verifier',
        phoneE164: null,
        email: 'verifier@localtrust.in',
        displayName: 'Meera Iyer (Verifier)',
        accountStatus: 'active',
        preferredLanguage: 'en',
        roles: ['verifier'],
        aal: 'aal2',
        createdAt: minusDays(90),
      },
    ],
    [
      'staff-support',
      {
        id: 'staff-support',
        phoneE164: null,
        email: 'support@localtrust.in',
        displayName: 'Arjun Das (Support)',
        accountStatus: 'active',
        preferredLanguage: 'en',
        roles: ['support'],
        aal: 'aal2',
        createdAt: minusDays(90),
      },
    ],
    [
      'staff-finance',
      {
        id: 'staff-finance',
        phoneE164: null,
        email: 'finance@localtrust.in',
        displayName: 'Kavita Joshi (Finance)',
        accountStatus: 'active',
        preferredLanguage: 'en',
        roles: ['finance_viewer'],
        aal: 'aal2',
        createdAt: minusDays(90),
      },
    ],
    [
      'staff-admin',
      {
        id: 'staff-admin',
        phoneE164: null,
        email: 'admin@localtrust.in',
        displayName: 'Rohan Kulkarni (Super Admin)',
        accountStatus: 'active',
        preferredLanguage: 'en',
        roles: ['super_admin'],
        aal: 'aal2',
        createdAt: minusDays(90),
      },
    ],
  ]);

  const zones = new Map<string, Zone>([
    [
      'zone-blr-ind',
      {
        id: 'zone-blr-ind',
        city: 'Bengaluru',
        name: 'Indiranagar - Koramangala Cluster',
        isActive: true,
        pilotRadiusCapM: 5000,
        center: { lat: 12.9716, lng: 77.6412 },
        supportHoursStart: '08:00',
        supportHoursEnd: '20:00',
      },
    ],
  ]);

  const categories = new Map<string, Category>([
    [
      'cat-elec',
      {
        id: 'cat-elec',
        slug: 'electrician',
        nameEn: 'Electrician',
        nameHi: 'इलेक्ट्रीशियन',
        isActive: true,
        defaultRadiusCapM: 5000,
        allowedTasks: ['Switch/socket replacement', 'Ceiling fan installation', 'MCB & minor fault inspection'],
        excludedTasks: ['High-voltage HT panel work', 'Full building rewiring'],
      },
    ],
    [
      'cat-plumb',
      {
        id: 'cat-plumb',
        slug: 'plumber',
        nameEn: 'Plumber',
        nameHi: 'प्लंबर',
        isActive: true,
        defaultRadiusCapM: 5000,
        allowedTasks: ['Tap/mixer replacement', 'Minor leak inspection', 'Drain unblocking'],
        excludedTasks: ['Structural pipe excavation', 'Overhead tank construction'],
      },
    ],
    [
      'cat-carp',
      {
        id: 'cat-carp',
        slug: 'carpentry',
        nameEn: 'Carpentry',
        nameHi: 'बढ़ई',
        isActive: false,
        defaultRadiusCapM: 5000,
        allowedTasks: ['Door hinge & lock repair'],
        excludedTasks: ['Full modular kitchen fabrication'],
      },
    ],
  ]);

  const services = new Map<string, ServiceItem>([
    [
      'svc-switch',
      {
        id: 'svc-switch',
        categoryId: 'cat-elec',
        slug: 'switch-replacement',
        nameEn: 'Switch / Socket Replacement',
        nameHi: 'स्विच / सॉकेट बदलना',
        priceMode: 'fixed',
        defaultDurationMin: 45,
        isActive: true,
      },
    ],
    [
      'svc-fan',
      {
        id: 'svc-fan',
        categoryId: 'cat-elec',
        slug: 'fan-installation',
        nameEn: 'Ceiling Fan Installation',
        nameHi: 'सीलिंग फैन इंस्टॉलेशन',
        priceMode: 'fixed',
        defaultDurationMin: 60,
        isActive: true,
      },
    ],
    [
      'svc-elec-inspect',
      {
        id: 'svc-elec-inspect',
        categoryId: 'cat-elec',
        slug: 'mcb-fault-inspection',
        nameEn: 'MCB / Wiring Fault Inspection',
        nameHi: 'एमसीबी / वायरिंग जांच',
        priceMode: 'inspection',
        defaultDurationMin: 45,
        isActive: true,
      },
    ],
    [
      'svc-tap',
      {
        id: 'svc-tap',
        categoryId: 'cat-plumb',
        slug: 'tap-replacement',
        nameEn: 'Tap / Mixer Replacement',
        nameHi: 'नल / मिक्सर बदलना',
        priceMode: 'fixed',
        defaultDurationMin: 45,
        isActive: true,
      },
    ],
    [
      'svc-leak',
      {
        id: 'svc-leak',
        categoryId: 'cat-plumb',
        slug: 'minor-leak-inspection',
        nameEn: 'Minor Leak Inspection & Repair',
        nameHi: 'लीकेज जांच और मरम्मत',
        priceMode: 'inspection',
        defaultDurationMin: 45,
        isActive: true,
      },
    ],
  ]);

  const professionals = new Map<string, ProfessionalProfile>([
    [
      'pro-1',
      {
        userId: 'pro-1',
        displayName: 'Rajesh Kumar',
        photoUrl: '/avatars/rajesh.svg',
        bio: '9 years serving Indiranagar & Domlur apartments for electrical and plumbing repairs.',
        languages: ['en', 'hi'],
        locality: 'Indiranagar 100ft Road',
        zoneId: 'zone-blr-ind',
        basePoint: { lat: 12.9718, lng: 77.6412 },
        chosenRadiusM: 4000,
        profileStatus: 'approved',
        isOnline: true,
        isPaused: false,
        dailyJobCap: 5,
        completedJobsCount: 38,
        ratingAvg: 4.8,
        ratingCount: 29,
        checks: [
          {
            id: 'chk-1',
            checkType: 'identity_age',
            outcome: 'passed',
            evidenceSummary: 'Consent-based govt ID & live face match verified',
            assessorId: 'staff-verifier',
            checkedAt: minusDays(40),
          },
          {
            id: 'chk-2',
            checkType: 'skill_category',
            categoryId: 'cat-elec',
            outcome: 'passed',
            evidenceSummary: 'Electrical task rubric & safe-work assessment passed',
            assessorId: 'staff-verifier',
            checkedAt: minusDays(40),
          },
          {
            id: 'chk-3',
            checkType: 'skill_category',
            categoryId: 'cat-plumb',
            outcome: 'passed',
            evidenceSummary: 'Plumbing task rubric & leak-fix practical passed',
            assessorId: 'staff-verifier',
            checkedAt: minusDays(38),
          },
        ],
        services: [
          {
            id: 'ps-1',
            professionalId: 'pro-1',
            categoryId: 'cat-elec',
            serviceId: 'svc-switch',
            priceMode: 'fixed',
            visitFeePaise: 10000,
            fixedPricePaise: 35000,
            visitFeeCredited: true,
            durationMin: 45,
            taskScope: 'Replace up to 2 modular switches/sockets (parts extra if needed).',
            materialExclusions: 'Switches, sockets and wire charged at MRP with quote approval.',
            cancellationRule: 'Free cancellation before dispatch.',
            isApproved: true,
          },
          {
            id: 'ps-2',
            professionalId: 'pro-1',
            categoryId: 'cat-elec',
            serviceId: 'svc-elec-inspect',
            priceMode: 'inspection',
            visitFeePaise: 10000,
            fixedPricePaise: null,
            visitFeeCredited: true,
            durationMin: 45,
            taskScope: 'Diagnose MCB tripping or socket fault; itemised quote before repair.',
            materialExclusions: 'Replacement MCBs/cables billed separately after quote approval.',
            cancellationRule: 'Free cancellation before dispatch.',
            isApproved: true,
          },
          {
            id: 'ps-3',
            professionalId: 'pro-1',
            categoryId: 'cat-plumb',
            serviceId: 'svc-leak',
            priceMode: 'inspection',
            visitFeePaise: 10000,
            fixedPricePaise: null,
            visitFeeCredited: true,
            durationMin: 45,
            taskScope: 'Inspect sink, angle-valve or tap leak; itemised quote before repair.',
            materialExclusions: 'Washers, sealants and fittings billed separately.',
            cancellationRule: 'Free cancellation before dispatch.',
            isApproved: true,
          },
        ],
      },
    ],
    [
      'pro-2',
      {
        userId: 'pro-2',
        displayName: 'Suresh Nair',
        photoUrl: '/avatars/suresh.svg',
        bio: 'Licensed residential electrician covering Koramangala & Indiranagar.',
        languages: ['en'],
        locality: 'Koramangala 4th Block',
        zoneId: 'zone-blr-ind',
        basePoint: { lat: 12.9352, lng: 77.6245 },
        chosenRadiusM: 5000,
        profileStatus: 'approved',
        isOnline: true,
        isPaused: false,
        dailyJobCap: 4,
        completedJobsCount: 14,
        ratingAvg: 4.6,
        ratingCount: 11,
        checks: [
          {
            id: 'chk-4',
            checkType: 'identity_age',
            outcome: 'passed',
            evidenceSummary: 'Consent-based govt ID & face match verified',
            assessorId: 'staff-verifier',
            checkedAt: minusDays(30),
          },
          {
            id: 'chk-5',
            checkType: 'skill_category',
            categoryId: 'cat-elec',
            outcome: 'passed',
            evidenceSummary: 'Electrical task rubric & safe-work assessment passed',
            assessorId: 'staff-verifier',
            checkedAt: minusDays(30),
          },
        ],
        services: [
          {
            id: 'ps-4',
            professionalId: 'pro-2',
            categoryId: 'cat-elec',
            serviceId: 'svc-fan',
            priceMode: 'fixed',
            visitFeePaise: 12000,
            fixedPricePaise: 45000,
            visitFeeCredited: true,
            durationMin: 60,
            taskScope: 'Install standard ceiling fan with regulator check.',
            materialExclusions: 'Fan, downrod and fasteners provided by customer or billed at cost.',
            cancellationRule: 'Free cancellation before dispatch.',
            isApproved: true,
          },
          {
            id: 'ps-5',
            professionalId: 'pro-2',
            categoryId: 'cat-elec',
            serviceId: 'svc-switch',
            priceMode: 'fixed',
            visitFeePaise: 10000,
            fixedPricePaise: 32000,
            visitFeeCredited: true,
            durationMin: 45,
            taskScope: 'Switch/socket replacement up to 2 points.',
            materialExclusions: 'Modular plates/switches charged separately.',
            cancellationRule: 'Free cancellation before dispatch.',
            isApproved: true,
          },
        ],
      },
    ],
    [
      'pro-3',
      {
        userId: 'pro-3',
        displayName: 'Imran Khan',
        photoUrl: '/avatars/imran.svg',
        bio: 'Plumbing applicant awaiting skill check.',
        languages: ['hi', 'en'],
        locality: 'Indiranagar HAL 2nd Stage',
        zoneId: 'zone-blr-ind',
        basePoint: { lat: 12.9712, lng: 77.6401 },
        chosenRadiusM: 3000,
        profileStatus: 'under_review',
        isOnline: false,
        isPaused: false,
        dailyJobCap: 4,
        completedJobsCount: 0,
        ratingAvg: 0,
        ratingCount: 0,
        checks: [
          {
            id: 'chk-6',
            checkType: 'identity_age',
            outcome: 'pending',
            evidenceSummary: 'Awaiting verifier review',
          },
        ],
        services: [
          {
            id: 'ps-6',
            professionalId: 'pro-3',
            categoryId: 'cat-plumb',
            serviceId: 'svc-tap',
            priceMode: 'fixed',
            visitFeePaise: 10000,
            fixedPricePaise: 30000,
            visitFeeCredited: true,
            durationMin: 45,
            taskScope: 'Tap replacement',
            materialExclusions: 'Tap charged extra.',
            cancellationRule: 'Free cancellation before dispatch.',
            isApproved: false,
          },
        ],
      },
    ],
    [
      'pro-4',
      {
        userId: 'pro-4',
        displayName: 'Deepak Verma',
        photoUrl: '/avatars/deepak.svg',
        bio: 'Suspended account.',
        languages: ['hi'],
        locality: 'Indiranagar',
        zoneId: 'zone-blr-ind',
        basePoint: { lat: 12.972, lng: 77.641 },
        chosenRadiusM: 3000,
        profileStatus: 'suspended',
        isOnline: false,
        isPaused: true,
        dailyJobCap: 4,
        completedJobsCount: 5,
        ratingAvg: 3.1,
        ratingCount: 4,
        checks: [],
        services: [
          {
            id: 'ps-7',
            professionalId: 'pro-4',
            categoryId: 'cat-elec',
            serviceId: 'svc-switch',
            priceMode: 'fixed',
            visitFeePaise: 10000,
            fixedPricePaise: 30000,
            visitFeeCredited: true,
            durationMin: 45,
            taskScope: 'Switch replacement',
            materialExclusions: 'Parts extra.',
            cancellationRule: 'Free cancellation before dispatch.',
            isApproved: true,
          },
        ],
      },
    ],
  ]);

  const verificationApplications = new Map<string, VerificationApplication>([
    [
      'app-pro-3',
      {
        id: 'app-pro-3',
        professionalId: 'pro-3',
        status: 'under_review',
        identityRoute: 'govt_id_manual',
        consentNoticeVersion: 'dpdp-2026-v1',
        requestedCategoryIds: ['cat-plumb'],
        experienceYears: 4,
        referenceNotes: 'Worked with Sri Sai Hardware, Indiranagar',
        assignedVerifierId: 'staff-verifier',
        assessorNotes: 'Practical plumbing rubric scheduled',
        checks: professionals.get('pro-3')!.checks,
        documents: [
          {
            id: 'doc-pro-3-id',
            applicationId: 'app-pro-3',
            professionalId: 'pro-3',
            docKind: 'id_front',
            mimeType: 'image/jpeg',
            sizeBytes: 245000,
            scanStatus: 'clean',
            objectKey: 'verification-clean/pro-3/id-front.jpg',
            createdAt: minusDays(4),
          },
        ],
        updatedAt: minusDays(2),
      },
    ],
  ]);

  const customerAddresses = new Map<string, CustomerAddress>([
    [
      'addr-1',
      {
        id: 'addr-1',
        customerId: 'cust-1',
        zoneId: 'zone-blr-ind',
        label: 'Home',
        locality: 'Indiranagar 12th Main',
        exactAddress: 'Flat 302, Palm Grove Apartments, 12th Main, Indiranagar, Bengaluru 560038',
        pin: { lat: 12.9709, lng: 77.6408 },
      },
    ],
    [
      'addr-2',
      {
        id: 'addr-2',
        customerId: 'cust-2',
        zoneId: 'zone-blr-ind',
        label: 'Home',
        locality: 'Koramangala 4th Block',
        exactAddress: '14, 2nd Cross, Koramangala 4th Block, Bengaluru 560034',
        pin: { lat: 12.936, lng: 77.625 },
      },
    ],
  ]);

  const bookings = new Map<string, Booking>([
    [
      'bk-demo-1',
      {
        id: 'bk-demo-1',
        customerId: 'cust-1',
        professionalId: 'pro-1',
        categoryId: 'cat-plumb',
        serviceId: 'svc-leak',
        zoneId: 'zone-blr-ind',
        bookingKind: 'scheduled',
        priceMode: 'inspection',
        status: 'awaiting_quote_approval',
        jobDescription: 'Kitchen sink angle valve dripping steadily.',
        localitySnapshot: 'Indiranagar 12th Main',
        exactAddressSnapshot: 'Flat 302, Palm Grove Apartments, 12th Main, Indiranagar, Bengaluru 560038',
        servicePoint: { lat: 12.9709, lng: 77.6408 },
        disclosedVisitFeePaise: 10000,
        disclosedFixedPricePaise: null,
        visitFeeCredited: true,
        scheduledStart: plusHours(2),
        scheduledEnd: plusHours(3),
        travelBufferMin: 30,
        requestExpiresAt: plusHours(1),
        createdAt: minusDays(1),
        updatedAt: isoNow,
      },
    ],
    [
      'bk-demo-completed',
      {
        id: 'bk-demo-completed',
        customerId: 'cust-1',
        professionalId: 'pro-1',
        categoryId: 'cat-elec',
        serviceId: 'svc-switch',
        zoneId: 'zone-blr-ind',
        bookingKind: 'scheduled',
        priceMode: 'fixed',
        status: 'completed',
        jobDescription: 'Bedroom 6A socket burnt out, needs replacement.',
        localitySnapshot: 'Indiranagar 12th Main',
        exactAddressSnapshot: 'Flat 302, Palm Grove Apartments, 12th Main, Indiranagar, Bengaluru 560038',
        servicePoint: { lat: 12.9709, lng: 77.6408 },
        disclosedVisitFeePaise: 10000,
        disclosedFixedPricePaise: 35000,
        visitFeeCredited: true,
        scheduledStart: minusDays(3),
        scheduledEnd: minusDays(3),
        travelBufferMin: 30,
        requestExpiresAt: minusDays(4),
        completionSummary: 'Replaced 6A modular socket and tested earthing.',
        createdAt: minusDays(4),
        updatedAt: minusDays(3),
      },
    ],
  ]);

  const quotes = new Map<string, Quote>([
    [
      'qt-demo-1',
      {
        id: 'qt-demo-1',
        bookingId: 'bk-demo-1',
        versionNumber: 1,
        createdBy: 'pro-1',
        status: 'sent',
        scopeDescription: 'Replace leaking brass angle valve and Teflon seal.',
        items: [
          { id: 'qi-1', itemType: 'labour', label: 'Labour for valve replacement', quantity: 1, unitPricePaise: 45000, lineTotalPaise: 45000 },
          { id: 'qi-2', itemType: 'material', label: 'Heavy-duty brass angle valve', quantity: 1, unitPricePaise: 25000, lineTotalPaise: 25000 },
          { id: 'qi-3', itemType: 'credit', label: 'Inspection fee credit', quantity: 1, unitPricePaise: -10000, lineTotalPaise: -10000 },
        ],
        labourPaise: 45000,
        materialsPaise: 25000,
        travelPaise: 0,
        taxPaise: 0,
        visitFeeCreditPaise: 10000,
        totalPaise: 60000,
        validUntil: plusHours(12),
        createdAt: isoNow,
      },
    ],
  ]);

  const paymentRecords = new Map<string, PaymentRecord>([
    [
      'pay-demo-1',
      {
        id: 'pay-demo-1',
        bookingId: 'bk-demo-completed',
        status: 'professional_confirmed_received',
        expectedAmountPaise: 35000,
        reportedAmountPaise: 35000,
        confirmedAmountPaise: 35000,
        method: 'upi_direct',
        transactionRef: 'UPI-4345129988',
        reportedBy: 'cust-1',
        confirmedBy: 'pro-1',
        reportedAt: minusDays(3),
        confirmedAt: minusDays(3),
        updatedAt: minusDays(3),
      },
    ],
  ]);

  const reviews = new Map<string, Review>([
    [
      'rev-demo-1',
      {
        id: 'rev-demo-1',
        bookingId: 'bk-demo-completed',
        customerId: 'cust-1',
        professionalId: 'pro-1',
        rating: 5,
        comment: 'Arrived on time, shared quote clearly and cleaned up after work.',
        createdAt: minusDays(2),
      },
    ],
  ]);

  const complaints = new Map<string, ComplaintCase>();
  const bookingEvents: BookingEvent[] = [
    {
      id: randomUUID(),
      bookingId: 'bk-demo-1',
      actorId: 'cust-1',
      actorRole: 'customer',
      fromStatus: null,
      toStatus: 'requested',
      reason: 'Customer submitted inspection request',
      createdAt: minusDays(1),
    },
    {
      id: randomUUID(),
      bookingId: 'bk-demo-1',
      actorId: 'pro-1',
      actorRole: 'professional',
      fromStatus: 'requested',
      toStatus: 'accepted',
      reason: 'Professional accepted booking',
      createdAt: minusDays(1),
    },
  ];

  const activeAssignments = new Map<string, { bookingId: string; professionalId: string; startMs: number; endMs: number }>([
    [
      'bk-demo-1',
      {
        bookingId: 'bk-demo-1',
        professionalId: 'pro-1',
        startMs: new Date(bookings.get('bk-demo-1')!.scheduledStart).getTime(),
        endMs: new Date(bookings.get('bk-demo-1')!.scheduledEnd).getTime() + 30 * 60_000,
      },
    ],
  ]);

  return {
    users,
    zones,
    categories,
    services,
    professionals,
    verificationApplications,
    customerAddresses,
    bookings,
    bookingEvents,
    bookingOtpChallenges: new Map(),
    activeAssignments,
    quotes,
    paymentRecords,
    reviews,
    complaints,
    outboxEvents: new Map(),
    auditLogs: [
      {
        id: randomUUID(),
        actorId: 'staff-verifier',
        actorRole: 'verifier',
        action: 'verification.claim',
        subjectType: 'verification_application',
        subjectId: 'app-pro-3',
        reason: 'Claimed application for practical plumbing rubric',
        createdAt: minusDays(2),
      },
    ],
    signedDocTokens: new Map(),
    loginOtpChallenges: new Map(),
    chatMessages: new Map(),
  };
}

const globalForStore = globalThis as unknown as { __localTrustStore?: AppStore };

export function getStore(): AppStore {
  if (!globalForStore.__localTrustStore) {
    globalForStore.__localTrustStore = createSeededStore();
  }
  return globalForStore.__localTrustStore;
}

export function resetStoreForTests(): AppStore {
  globalForStore.__localTrustStore = createSeededStore();
  return globalForStore.__localTrustStore;
}

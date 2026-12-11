import type {
  AppRole,
  AuditLogEntry,
  Booking,
  ComplaintCase,
  PaymentRecord,
  Quote,
  Review,
  User,
} from '@/modules/types';
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
  isSupabaseConfigured,
} from '@/lib/supabase/server';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(value: string | null | undefined): value is string {
  return Boolean(value && UUID_RE.test(value));
}

async function getDbClient() {
  if (!isSupabaseConfigured()) return null;
  return createSupabaseAdminClient() ?? (await createSupabaseServerClient());
}

export async function fetchSupabaseUser(userId: string): Promise<User | null> {
  const db = await getDbClient();
  if (!db || !isUuid(userId)) return null;

  const { data: row, error } = await db
    .from('users')
    .select('id, phone_e164, email, account_status, preferred_language, created_at')
    .eq('id', userId)
    .maybeSingle();

  if (error || !row) return null;

  const { data: roleRows } = await db
    .from('user_roles')
    .select('role')
    .eq('user_id', userId);

  const roles = (roleRows?.map((r) => r.role as AppRole) ?? ['customer']) as AppRole[];

  let displayName = row.email?.split('@')[0] ?? row.phone_e164 ?? 'User';
  const admin = createSupabaseAdminClient();
  if (admin) {
    const { data: authData } = await admin.auth.admin.getUserById(userId).catch(() => ({ data: null }));
    const metaName = authData?.user?.user_metadata?.display_name;
    if (typeof metaName === 'string' && metaName.trim()) {
      displayName = metaName.trim();
    }
  }

  return {
    id: row.id,
    phoneE164: row.phone_e164,
    email: row.email,
    displayName,
    accountStatus: row.account_status,
    preferredLanguage: row.preferred_language === 'en' ? 'en' : 'hi',
    roles: roles.length > 0 ? roles : ['customer'],
    aal: roles.some((r) => ['verifier', 'support', 'finance_viewer', 'super_admin'].includes(r))
      ? 'aal2'
      : 'aal1',
    createdAt: row.created_at,
  };
}

export async function ensureSupabaseUser(params: {
  id: string;
  phoneE164?: string | null;
  email?: string | null;
  displayName: string;
  role?: AppRole;
  preferredLanguage?: 'en' | 'hi';
}): Promise<User | null> {
  const db = await getDbClient();
  if (!db || !isUuid(params.id)) return null;

  const existing = await fetchSupabaseUser(params.id);
  if (existing) return existing;

  const lang = params.preferredLanguage ?? 'hi';
  const { error: userErr } = await db.from('users').upsert(
    {
      id: params.id,
      phone_e164: params.phoneE164 ?? null,
      email: params.email ?? null,
      account_status: 'active',
      preferred_language: lang,
      is_adult: true,
    },
    { onConflict: 'id' }
  );

  if (userErr) return null;

  const role = params.role ?? 'customer';
  await db.from('user_roles').upsert({ user_id: params.id, role }, { onConflict: 'user_id,role' });

  const fetched = await fetchSupabaseUser(params.id);
  return fetched ? { ...fetched, displayName: params.displayName || fetched.displayName } : null;
}

export async function syncBookingToSupabase(booking: Booking): Promise<void> {
  const db = await getDbClient();
  if (!db) return;
  if (!isUuid(booking.customerId) || !isUuid(booking.professionalId)) return;

  try {
    await db.from('bookings').upsert(
      {
        id: isUuid(booking.id) ? booking.id : undefined,
        customer_id: booking.customerId,
        professional_id: booking.professionalId,
        category_id: isUuid(booking.categoryId) ? booking.categoryId : undefined,
        service_id: isUuid(booking.serviceId) ? booking.serviceId : undefined,
        zone_id: isUuid(booking.zoneId) ? booking.zoneId : undefined,
        booking_kind: booking.bookingKind,
        price_mode: booking.priceMode,
        status: booking.status,
        job_description: booking.jobDescription,
        locality_snapshot: booking.localitySnapshot,
        exact_address_snapshot: booking.exactAddressSnapshot,
        service_point: `SRID=4326;POINT(${booking.servicePoint.lng} ${booking.servicePoint.lat})`,
        disclosed_visit_fee_paise: booking.disclosedVisitFeePaise,
        disclosed_fixed_price_paise: booking.disclosedFixedPricePaise,
        visit_fee_credited: booking.visitFeeCredited,
        scheduled_start: booking.scheduledStart,
        scheduled_end: booking.scheduledEnd,
        travel_buffer_min: booking.travelBufferMin,
        request_expires_at: booking.requestExpiresAt,
        idempotency_key: booking.idempotencyKey ?? null,
        updated_at: booking.updatedAt,
      },
      { onConflict: 'idempotency_key' }
    );
  } catch {
    // Non-blocking sync when running with mixed demo/live IDs
  }
}

export async function syncQuoteToSupabase(quote: Quote): Promise<void> {
  const db = await getDbClient();
  if (!db || !isUuid(quote.id) || !isUuid(quote.bookingId) || !isUuid(quote.createdBy)) return;

  try {
    await db.from('quotes').upsert(
      {
        id: quote.id,
        booking_id: quote.bookingId,
        version_number: quote.versionNumber,
        created_by: quote.createdBy,
        status: quote.status,
        scope_description: quote.scopeDescription,
        labour_paise: quote.labourPaise,
        materials_paise: quote.materialsPaise,
        travel_paise: quote.travelPaise,
        tax_paise: quote.taxPaise,
        visit_fee_credit_paise: quote.visitFeeCreditPaise,
        total_paise: quote.totalPaise,
        difference_explanation: quote.differenceExplanation ?? null,
        valid_until: quote.validUntil,
        created_at: quote.createdAt,
      },
      { onConflict: 'id' }
    );
  } catch {
    // Non-blocking sync
  }
}

export async function syncPaymentToSupabase(payment: PaymentRecord): Promise<void> {
  const db = await getDbClient();
  if (!db || !isUuid(payment.id) || !isUuid(payment.bookingId)) return;

  try {
    await db.from('payment_records').upsert(
      {
        id: payment.id,
        booking_id: payment.bookingId,
        status: payment.status,
        expected_amount_paise: payment.expectedAmountPaise,
        reported_amount_paise: payment.reportedAmountPaise,
        confirmed_amount_paise: payment.confirmedAmountPaise,
        method: payment.method,
        transaction_ref: payment.transactionRef,
        reported_by: isUuid(payment.reportedBy) ? payment.reportedBy : null,
        confirmed_by: isUuid(payment.confirmedBy) ? payment.confirmedBy : null,
        reported_at: payment.reportedAt,
        confirmed_at: payment.confirmedAt,
        updated_at: payment.updatedAt,
      },
      { onConflict: 'id' }
    );
  } catch {
    // Non-blocking sync
  }
}

export async function syncReviewToSupabase(review: Review): Promise<void> {
  const db = await getDbClient();
  if (!db || !isUuid(review.id) || !isUuid(review.bookingId)) return;

  try {
    await db.from('reviews').upsert(
      {
        id: review.id,
        booking_id: review.bookingId,
        customer_id: review.customerId,
        professional_id: review.professionalId,
        rating: review.rating,
        comment: review.comment,
        created_at: review.createdAt,
      },
      { onConflict: 'id' }
    );
  } catch {
    // Non-blocking sync
  }
}

export async function syncCaseToSupabase(complaint: ComplaintCase): Promise<void> {
  const db = await getDbClient();
  if (!db || !isUuid(complaint.id) || !isUuid(complaint.bookingId)) return;

  try {
    await db.from('complaints').upsert(
      {
        id: complaint.id,
        booking_id: complaint.bookingId,
        opened_by: complaint.openedBy,
        category: complaint.category,
        priority: complaint.priority,
        status: complaint.status,
        summary: complaint.summary,
        acknowledge_due_at: complaint.acknowledgeDueAt,
        resolve_due_at: complaint.resolveDueAt,
        remedy_proposed: complaint.remedyProposed ?? null,
        resolution_notes: complaint.resolutionNotes ?? null,
        updated_at: complaint.updatedAt,
      },
      { onConflict: 'id' }
    );
  } catch {
    // Non-blocking sync
  }
}

export async function syncAuditLogToSupabase(log: AuditLogEntry): Promise<void> {
  const db = await getDbClient();
  if (!db || !isUuid(log.actorId)) return;

  try {
    await db.from('admin_audit_logs').insert({
      actor_id: log.actorId,
      actor_role: log.actorRole,
      action: log.action,
      subject_type: log.subjectType,
      subject_id: log.subjectId,
      reason: log.reason,
      metadata: log.metadata ?? null,
    });
  } catch {
    // Non-blocking sync
  }
}

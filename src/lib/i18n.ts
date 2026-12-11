import type {
  BookingStatus,
  CasePriority,
  CaseStatus,
  Language,
  PaymentStatus,
  ProfileStatus,
  QuoteStatus,
} from '@/modules/types';

export const DICTIONARY: Record<Language, Record<string, string>> = {
  en: {
    brand: 'LocalTrust',
    tagline: 'A trusted local professional. A clearly agreed job.',
    subtitle:
      'Pick a listed repair task. Scan nearby verified pros in 3–5 km, chat or call, and book with transparent pricing.',
    customerDashboard: 'Customer Dashboard',
    proDashboard: 'Professional Dashboard',
    adminDashboard: 'Internal Admin Console',
    roleCustomer: 'Customer',
    rolePro: 'Professional',
    roleAdmin: 'Admin',
    signedIn: 'Signed in',
    customerNavHome: 'Home',
    customerNavBookings: 'Bookings',
    customerNavAccount: 'Account',
    customerNavHelp: 'Help',
    proNavToday: 'Today',
    proNavAvailability: 'Availability',
    proNavEarnings: 'Earnings',
    proNavProfile: 'Profile',
    adminNavOverview: 'Overview',
    adminNavVerifications: 'Verifications',
    adminNavBookings: 'Bookings',
    adminNavCases: 'Cases',
    adminNavUsers: 'Users',
    adminNavSettings: 'Settings',
    adminNavAudit: 'Audit',
    listedWorksTitle: 'Listed Services',
    listedWorksHint: 'Tap any service to scan active verified professionals near you',
    searchPlaceholder: 'Search listed work (e.g. fan, switch, leak, tap)...',
    scanningRadar: 'Scanning nearby verified professionals...',
    scanningSub: 'Checking 3 km first, expanding up to 5 km pilot radius',
    scanComplete: 'Active professionals found nearby',
    noProsFound: 'No active professionals in range right now',
    tryScheduled: 'Switch to Scheduled Visit',
    visitFee: 'Visit fee',
    fixedPrice: 'Fixed price',
    etaMin: 'min away',
    callPro: 'Call',
    chatPro: 'Chat',
    selectPro: 'Send Request',
    viewProfile: 'Checks & Profile',
    identityChecked: 'Aadhaar verified',
    newPro: 'New',
    chatTitle: 'Chat with Professional',
    chatPlaceholder: 'Write a message (e.g. gate number, issue details)...',
    send: 'Send',
    close: 'Close',
    callModalTitle: 'Direct Call',
    callModalNote: 'Confirm arrival window and scope. Keep quote approval inside the app.',
    proOnlineBanner: 'You are ONLINE — receiving nearby requests',
    proOfflineBanner: 'You are OFFLINE — tap to receive same-day jobs',
    goOnline: 'Go Online',
    goOffline: 'Go Offline',
    nextActionTitle: 'Your Next Action',
    newRequests: 'Incoming Requests',
    activeSchedule: 'Active & Upcoming Jobs',
    acceptJob: 'Accept Job',
    declineJob: 'Decline',
    onTheWay: 'I am On the Way',
    verifyArrival: 'Verify Arrival Code',
    sendQuote: 'Send Itemised Quote',
    markComplete: 'Mark Work Complete',
    confirmReceipt: 'Confirm Cash/UPI Received',
    disputePayment: 'Not Received (Dispute)',
    footerPilot: 'Phase 0 Pilot • Indiranagar–Koramangala • 8:00 AM – 8:00 PM IST',
    footerPay: 'Direct Cash/UPI to worker • 7-day workmanship support',
    yourBookings: 'Your Bookings',
    noBookings: 'No bookings yet.',
    browseServices: 'Find a nearby professional',
    manageVisit: 'Manage visit',
    backToBookings: 'Back to bookings',
    bookingProgress: 'Booking Progress',
    quoteStatus: 'Quote Status',
    paymentStatus: 'Payment Status',
    timeline: 'Timeline',
    generateArrivalCode: 'Generate arrival code',
    confirmWorkDone: 'Confirm work completed',
    recordPayment: 'Record direct Cash / UPI payment',
    submitReview: 'Submit review',
    getHelp: 'Get help / Report issue',
    cancelBooking: 'Cancel booking (free before dispatch)',
    accountTitle: 'Account & Privacy',
    savedAddresses: 'Saved Addresses',
    helpTitle: 'Help, Policies & Grievance Redressal',
  },
  hi: {
    brand: 'लोकलट्रस्ट',
    tagline: 'भरोसेमंद स्थानीय कारीगर। स्पष्ट तय काम और दाम।',
    subtitle:
      'नीचे दी गई सेवाओं में से चुनें। 3–5 किमी में सक्रिय सत्यापित कारीगर खोजें, कॉल या चैट करें और पारदर्शी दाम पर बुक करें।',
    customerDashboard: 'ग्राहक डैशबोर्ड',
    proDashboard: 'कारीगर डैशबोर्ड',
    adminDashboard: 'एडमिन कंसोल',
    roleCustomer: 'ग्राहक',
    rolePro: 'कारीगर',
    roleAdmin: 'एडमिन',
    signedIn: 'लॉगिन',
    customerNavHome: 'होम',
    customerNavBookings: 'मेरी बुकिंग',
    customerNavAccount: 'खाता',
    customerNavHelp: 'मदद',
    proNavToday: 'आज का काम',
    proNavAvailability: 'उपलब्धता',
    proNavEarnings: 'कमाई',
    proNavProfile: 'प्रोफ़ाइल',
    adminNavOverview: 'सारांश',
    adminNavVerifications: 'सत्यापन',
    adminNavBookings: 'बुकिंग',
    adminNavCases: 'शिकायतें',
    adminNavUsers: 'उपयोगकर्ता',
    adminNavSettings: 'सेटिंग्स',
    adminNavAudit: 'ऑडिट',
    listedWorksTitle: 'उपलब्ध सेवाएं',
    listedWorksHint: 'आस-पास के सक्रिय सत्यापित कारीगर खोजने के लिए किसी भी काम पर टैप करें',
    searchPlaceholder: 'काम खोजें (जैसे: पंखा, स्विच, लीकेज, नल)...',
    scanningRadar: 'आस-पास के सत्यापित कारीगर खोजे जा रहे हैं...',
    scanningSub: 'पहले 3 किमी में खोज, ज़रूरत पड़ने पर 5 किमी तक विस्तार',
    scanComplete: 'आस-पास सक्रिय कारीगर मिल गए',
    noProsFound: 'अभी इस दायरे में कोई सक्रिय कारीगर उपलब्ध नहीं है',
    tryScheduled: 'शेड्यूल्ड विज़िट चुनें',
    visitFee: 'विज़िट शुल्क',
    fixedPrice: 'तय शुल्क',
    etaMin: 'मिनट दूरी',
    callPro: 'कॉल करें',
    chatPro: 'चैट करें',
    selectPro: 'अनुरोध भेजें',
    viewProfile: 'जांच व प्रोफ़ाइल',
    identityChecked: 'आधार सत्यापित',
    newPro: 'नया',
    chatTitle: 'कारीगर से चैट करें',
    chatPlaceholder: 'संदेश लिखें (जैसे घर का नंबर, समस्या की जानकारी)...',
    send: 'भेजें',
    close: 'बंद करें',
    callModalTitle: 'सीधा कॉल',
    callModalNote: 'आने का समय और काम की जानकारी पक्की करें। कोटेशन की मंजूरी ऐप में ही दें।',
    proOnlineBanner: 'आप ऑनलाइन हैं — आस-पास के नए काम मिल रहे हैं',
    proOfflineBanner: 'आप ऑफलाइन हैं — आज के काम पाने के लिए ऑनलाइन आएं',
    goOnline: 'ऑनलाइन हों',
    goOffline: 'ऑफलाइन हों',
    nextActionTitle: 'आपका अगला कदम',
    newRequests: 'नए काम के अनुरोध',
    activeSchedule: 'चालू और आने वाले काम',
    acceptJob: 'काम स्वीकार करें',
    declineJob: 'अस्वीकार करें',
    onTheWay: 'मैं रास्ते में हूँ',
    verifyArrival: 'आगमन कोड सत्यापित करें',
    sendQuote: 'विस्तृत कोटेशन भेजें',
    markComplete: 'काम पूरा हुआ दर्ज करें',
    confirmReceipt: 'नकद/UPI प्राप्त की पुष्टि करें',
    disputePayment: 'राशि नहीं मिली (विवाद दर्ज करें)',
    footerPilot: 'फेज़ 0 पायलट • इंदिरानगर–कोरमंगला • सुबह 8:00 – रात 8:00',
    footerPay: 'कारीगर को सीधा नकद/UPI भुगतान • 7-दिन कार्य सहायता',
    yourBookings: 'मेरी बुकिंग',
    noBookings: 'अभी कोई बुकिंग नहीं है।',
    browseServices: 'आस-पास कारीगर खोजें',
    manageVisit: 'विज़िट देखें',
    backToBookings: 'बुकिंग सूची पर जाएं',
    bookingProgress: 'बुकिंग की स्थिति',
    quoteStatus: 'कोटेशन की स्थिति',
    paymentStatus: 'भुगतान की स्थिति',
    timeline: 'समयरेखा (टाइमलाइन)',
    generateArrivalCode: 'आगमन कोड बनाएं',
    confirmWorkDone: 'काम पूरा होने की पुष्टि करें',
    recordPayment: 'सीधा नकद / UPI भुगतान दर्ज करें',
    submitReview: 'समीक्षा सबमिट करें',
    getHelp: 'मदद लें / समस्या दर्ज करें',
    cancelBooking: 'बुकिंग रद्द करें (निकलने से पहले मुफ़्त)',
    accountTitle: 'खाता और गोपनीयता',
    savedAddresses: 'सहेजे गए पते',
    helpTitle: 'मदद, नीतियां और शिकायत निवारण',
  },
};

const BOOKING_STATUS_LABELS: Record<Language, Record<BookingStatus, string>> = {
  en: {
    requested: 'Request sent',
    accepted: 'Accepted',
    rejected: 'Declined',
    expired: 'Expired',
    cancelled: 'Cancelled',
    on_the_way: 'On the way',
    arrived: 'Arrived',
    awaiting_quote_approval: 'Awaiting quote approval',
    in_progress: 'Work in progress',
    completion_pending: 'Completion pending',
    completed: 'Completed',
    closed_incomplete: 'Closed incomplete',
  },
  hi: {
    requested: 'अनुरोध भेजा गया',
    accepted: 'स्वीकृत',
    rejected: 'अस्वीकृत',
    expired: 'समय समाप्त',
    cancelled: 'रद्द',
    on_the_way: 'रास्ते में',
    arrived: 'पहुंच गए',
    awaiting_quote_approval: 'कोटेशन मंजूरी बाकी',
    in_progress: 'काम चालू है',
    completion_pending: 'पूर्णता पुष्टि बाकी',
    completed: 'पूरा हुआ',
    closed_incomplete: 'अधूरा बंद',
  },
};

const PAYMENT_STATUS_LABELS: Record<Language, Record<PaymentStatus, string>> = {
  en: {
    not_due: 'Not due',
    due: 'Payment due',
    customer_reported_paid: 'Customer reported paid',
    professional_confirmed_received: 'Payment confirmed received',
    disputed: 'Disputed',
    refund_reported: 'Refund reported',
    refund_confirmed: 'Refund confirmed',
  },
  hi: {
    not_due: 'अभी देय नहीं',
    due: 'भुगतान बाकी',
    customer_reported_paid: 'ग्राहक ने भुगतान दर्ज किया',
    professional_confirmed_received: 'भुगतान प्राप्त की पुष्टि हुई',
    disputed: 'विवादित',
    refund_reported: 'रिफंड दर्ज',
    refund_confirmed: 'रिफंड पुष्ट',
  },
};

export function t(lang: Language, key: string): string {
  return DICTIONARY[lang][key] ?? DICTIONARY.en[key] ?? key;
}

export function formatBookingStatus(lang: Language, status: BookingStatus): string {
  return BOOKING_STATUS_LABELS[lang][status] ?? status;
}

export function formatPaymentStatus(lang: Language, status: PaymentStatus): string {
  return PAYMENT_STATUS_LABELS[lang][status] ?? status;
}

const QUOTE_STATUS_LABELS: Record<Language, Record<QuoteStatus, string>> = {
  en: {
    draft: 'Draft',
    sent: 'Sent for approval',
    approved: 'Approved',
    rejected: 'Declined',
    superseded: 'Superseded',
    expired: 'Expired',
  },
  hi: {
    draft: 'ड्राफ्ट',
    sent: 'मंजूरी के लिए भेजा गया',
    approved: 'स्वीकृत',
    rejected: 'अस्वीकृत',
    superseded: 'नया संस्करण जारी',
    expired: 'समय समाप्त',
  },
};

const PROFILE_STATUS_LABELS: Record<Language, Record<ProfileStatus, string>> = {
  en: {
    draft: 'Draft',
    submitted: 'Submitted',
    under_review: 'Under review',
    information_required: 'Info required',
    resubmitted: 'Resubmitted',
    approved: 'Approved',
    rejected: 'Rejected',
    suspended: 'Suspended',
    expired: 'Expired',
    reverification: 'Re-verification',
  },
  hi: {
    draft: 'ड्राफ्ट',
    submitted: 'जमा किया गया',
    under_review: 'समीक्षाधीन',
    information_required: 'अतिरिक्त जानकारी आवश्यक',
    resubmitted: 'पुनः जमा',
    approved: 'स्वीकृत',
    rejected: 'अस्वीकृत',
    suspended: 'निलंबित',
    expired: 'समाप्त',
    reverification: 'पुनः सत्यापन',
  },
};

const CASE_STATUS_LABELS: Record<Language, Record<CaseStatus, string>> = {
  en: {
    open: 'Open',
    investigating: 'Investigating',
    resolution_proposed: 'Resolution proposed',
    resolved: 'Resolved',
    appealed: 'Appealed',
  },
  hi: {
    open: 'खुला',
    investigating: 'जांच जारी',
    resolution_proposed: 'समाधान प्रस्तावित',
    resolved: 'सुलझाया गया',
    appealed: 'अपील की गई',
  },
};

const CASE_PRIORITY_LABELS: Record<Language, Record<CasePriority, string>> = {
  en: {
    low: 'Low',
    normal: 'Normal',
    high: 'High',
    critical_safety: 'Critical safety',
  },
  hi: {
    low: 'कम',
    normal: 'सामान्य',
    high: 'उच्च',
    critical_safety: 'गंभीर सुरक्षा',
  },
};

const ERROR_MESSAGES: Record<Language, Record<string, string>> = {
  en: {
    UNAUTHENTICATED: 'Please sign in to continue.',
    FORBIDDEN: 'You do not have permission to perform this action.',
    ACCOUNT_SUSPENDED_OR_RESTRICTED: 'Your account is currently suspended or restricted.',
    INVALID_INPUT: 'Please check the entered details and try again.',
    BOOKING_NOT_FOUND: 'Booking not found.',
    PROFESSIONAL_NOT_ELIGIBLE: 'This professional is currently unavailable or not verified.',
    SERVICE_NOT_APPROVED: 'This service is not currently approved for this professional.',
    ZONE_NOT_ACTIVE: 'Service is not active in this zone.',
    OUTSIDE_SERVICE_RADIUS: 'Selected address is outside this professional’s travel radius.',
    INVALID_SCHEDULE_TIME: 'Please select a valid date and time.',
    SCHEDULE_IN_PAST: 'Please choose a scheduled time in the future.',
    SLOT_CONFLICT: 'This time slot conflicts with another accepted booking.',
    INVALID_STATE: 'This action is not valid for the current booking status.',
    INVALID_STATE_FOR_ARRIVAL: 'Arrival verification is only available once accepted or on the way.',
    CANCELLED_OR_CLOSED_JOB_CANNOT_START: 'Cancelled or closed bookings cannot be started.',
    ARRIVAL_CODE_NOT_ISSUED: 'Ask the customer to generate an arrival code first.',
    ARRIVAL_CODE_ALREADY_USED: 'This arrival code has already been used.',
    ARRIVAL_CODE_EXPIRED: 'This arrival code has expired. Ask the customer for a new code.',
    ARRIVAL_CODE_RATE_LIMITED: 'Too many incorrect attempts. Ask the customer for a new code.',
    INVALID_ARRIVAL_CODE: 'Incorrect arrival code. Please check and try again.',
    QUOTE_NOT_REQUIRED_FOR_FIXED_PRICE: 'Itemised quotes are not needed for fixed-price services.',
    INVALID_BOOKING_STATE_FOR_QUOTE: 'Quotes can only be submitted after arrival.',
    STALE_QUOTE_VERSION: 'A newer quote version is available. Refresh to review the latest quote.',
    QUOTE_EXPIRED: 'This quote has expired. Ask the professional to send a new quote.',
    QUOTE_NOT_ACTIONABLE: 'This quote can no longer be approved or declined.',
    DUPLICATE_REVIEW: 'You have already submitted a review for this booking.',
    REVIEW_REQUIRES_COMPLETED_BOOKING: 'Reviews can only be submitted after work is completed.',
    EXPLICIT_CONSENT_REQUIRED: 'Please accept the Aadhaar verification consent notice.',
    INVALID_TOTP_CODE: 'Invalid 6-digit authenticator code.',
    INVALID_CREDENTIALS: 'Invalid email or password.',
    STAFF_ACCOUNT_NOT_FOUND: 'Staff account not found.',
    INVALID_OTP: 'Invalid or expired OTP code.',
    OTP_COOLDOWN: 'Please wait before requesting another OTP.',
    NETWORK_ERROR: 'Network error. Please check your connection and try again.',
  },
  hi: {
    UNAUTHENTICATED: 'कृपया आगे बढ़ने के लिए लॉगिन करें।',
    FORBIDDEN: 'आपको यह कार्य करने की अनुमति नहीं है।',
    ACCOUNT_SUSPENDED_OR_RESTRICTED: 'आपका खाता अभी निलंबित या सीमित है।',
    INVALID_INPUT: 'कृपया दर्ज किए गए विवरण जांचें और पुनः प्रयास करें।',
    BOOKING_NOT_FOUND: 'बुकिंग नहीं मिली।',
    PROFESSIONAL_NOT_ELIGIBLE: 'यह कारीगर अभी उपलब्ध या सत्यापित नहीं है।',
    SERVICE_NOT_APPROVED: 'इस कारीगर के लिए यह सेवा अभी स्वीकृत नहीं है।',
    ZONE_NOT_ACTIVE: 'इस क्षेत्र में सेवा अभी सक्रिय नहीं है।',
    OUTSIDE_SERVICE_RADIUS: 'चुना गया पता कारीगर की दूरी सीमा से बाहर है।',
    INVALID_SCHEDULE_TIME: 'कृपया मान्य दिनांक और समय चुनें।',
    SCHEDULE_IN_PAST: 'कृपया भविष्य का समय चुनें।',
    SLOT_CONFLICT: 'यह समय किसी अन्य स्वीकृत बुकिंग से टकरा रहा है।',
    INVALID_STATE: 'वर्तमान बुकिंग स्थिति में यह क्रिया मान्य नहीं है।',
    INVALID_STATE_FOR_ARRIVAL: 'आगमन कोड केवल स्वीकृति या रास्ते में होने पर सत्यापित किया जा सकता है।',
    CANCELLED_OR_CLOSED_JOB_CANNOT_START: 'रद्द या बंद हो चुकी बुकिंग शुरू नहीं की जा सकती।',
    ARRIVAL_CODE_NOT_ISSUED: 'पहले ग्राहक से आगमन कोड बनाने के लिए कहें।',
    ARRIVAL_CODE_ALREADY_USED: 'यह आगमन कोड पहले ही उपयोग हो चुका है।',
    ARRIVAL_CODE_EXPIRED: 'यह आगमन कोड समाप्त हो गया है। ग्राहक से नया कोड मांगें।',
    ARRIVAL_CODE_RATE_LIMITED: 'बहुत अधिक गलत प्रयास। ग्राहक से नया कोड मांगें।',
    INVALID_ARRIVAL_CODE: 'गलत आगमन कोड। कृपया जांच कर पुनः प्रयास करें।',
    QUOTE_NOT_REQUIRED_FOR_FIXED_PRICE: 'निश्चित-दर वाली सेवाओं के लिए कोटेशन आवश्यक नहीं है।',
    INVALID_BOOKING_STATE_FOR_QUOTE: 'कोटेशन केवल आगमन के बाद ही भेजा जा सकता है।',
    STALE_QUOTE_VERSION: 'नया कोटेशन संस्करण उपलब्ध है। कृपया पेज रीफ्रेश करें।',
    QUOTE_EXPIRED: 'इस कोटेशन की समय-सीमा समाप्त हो गई है।',
    QUOTE_NOT_ACTIONABLE: 'इस कोटेशन पर अब कार्रवाई नहीं की जा सकती।',
    DUPLICATE_REVIEW: 'आप इस बुकिंग के लिए पहले ही समीक्षा दे चुके हैं।',
    REVIEW_REQUIRES_COMPLETED_BOOKING: 'समीक्षा केवल काम पूरा होने के बाद ही दी जा सकती है।',
    EXPLICIT_CONSENT_REQUIRED: 'कृपया आधार सत्यापन सहमति स्वीकार करें।',
    INVALID_TOTP_CODE: 'अमान्य 6-अंकीय ऑथेंटिकेटर कोड।',
    INVALID_CREDENTIALS: 'गलत ईमेल या पासवर्ड।',
    STAFF_ACCOUNT_NOT_FOUND: 'स्टाफ खाता नहीं मिला।',
    INVALID_OTP: 'अमान्य या समाप्त OTP कोड।',
    OTP_COOLDOWN: 'कृपया नया OTP मांगने से पहले थोड़ा प्रतीक्षा करें।',
    NETWORK_ERROR: 'नेटवर्क त्रुटि। कृपया अपना कनेक्शन जांचें और पुनः प्रयास करें।',
  },
};

export function formatQuoteStatus(lang: Language, status: QuoteStatus): string {
  return QUOTE_STATUS_LABELS[lang][status] ?? status;
}

export function formatProfileStatus(lang: Language, status: ProfileStatus): string {
  return PROFILE_STATUS_LABELS[lang][status] ?? status;
}

export function formatCaseStatus(lang: Language, status: CaseStatus): string {
  return CASE_STATUS_LABELS[lang][status] ?? status;
}

export function formatCasePriority(lang: Language, priority: CasePriority): string {
  return CASE_PRIORITY_LABELS[lang][priority] ?? priority;
}

export function formatErrorMessage(lang: Language, code?: string | null): string {
  if (!code) return ERROR_MESSAGES[lang].INVALID_INPUT ?? 'Invalid input';
  return ERROR_MESSAGES[lang][code] ?? code.replaceAll('_', ' ');
}

export function formatInrFromPaise(paise: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: paise % 100 === 0 ? 0 : 2,
  }).format(paise / 100);
}

export function formatIstDateTime(isoUtc: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(isoUtc));
}

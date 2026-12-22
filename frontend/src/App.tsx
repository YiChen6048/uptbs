import { FormEvent, useEffect, useMemo, useRef, useState } from "react";

type IconName =
  | "accessibility"
  | "arrow"
  | "bus"
  | "calendar"
  | "car"
  | "check"
  | "chevron"
  | "clock"
  | "globe"
  | "heart"
  | "location"
  | "menu"
  | "search"
  | "swap"
  | "ticket"
  | "train"
  | "user"
  | "x";

type Page =
  | "home"
  | "results"
  | "compare"
  | "journey-details"
  | "booking"
  | "payment"
  | "confirmation"
  | "ticket"
  | "bookings"
  | "amendment"
  | "amendment-confirmation"
  | "login"
  | "register"
  | "profile"
  | "operator"
  | "operator-services"
  | "operator-timetable"
  | "operator-reports"
  | "admin"
  | "admin-users"
  | "admin-providers"
  | "admin-records"
  | "admin-payments"
  | "admin-audit"
  | "support"
  | "support-lookup"
  | "support-cases"
  | "explore"
  | "help";

type UserRole = "passenger" | "operator" | "admin" | "support";

type UserSession = {
  accountId: string;
  role: UserRole;
  name: string;
  profilePhoto?: string;
};

type AccountStatus = "approved" | "pending" | "rejected" | "restricted";

type AccountRecord = {
  id: string;
  role: UserRole;
  name: string;
  email: string;
  contactNumber: string;
  passwordHash: string;
  status: AccountStatus;
  active: boolean;
  createdAt: string;
  organisation?: string;
  employeeId?: string;
  username?: string;
  profilePhoto?: string;
  permittedModes?: Journey["mode"][];
  authorisedProviderIds?: string[];
};

type PassengerProfile = {
  fullName: string;
  email: string;
  contactNumber: string;
};

type ServiceLeg = {
  mode: "Train" | "Bus" | "Taxi" | "Flight";
  operator: string;
  depart: string;
  arrive: string;
  detail: string;
};

type Journey = {
  id: number;
  from: string;
  to: string;
  mode: "Train" | "Bus" | "Taxi" | "Combined";
  icon: IconName;
  color: string;
  depart: string;
  arrive: string;
  duration: string;
  durationMinutes: number;
  changes: string;
  transfers: number;
  operator: string;
  price: number;
  accessible: boolean;
  accessibility: string;
  seats?: number;
  baseSeats?: number;
  services?: ServiceLeg[];
};

type FavouriteRoute = { id: number; from: string; to: string };

type Booking = {
  name: string;
  email: string;
  adult: number;
  student: number;
  elderly: number;
};

type BookingStatus = "Confirmed" | "Cancelled" | "Amended";
type PaymentStatus = "Successful" | "Refund pending" | "Refunded";
type MockPaymentOutcome = "success" | "failed" | "pending";
type SettlementStatus = "Not required" | "Pending" | "Successful" | "Refunded" | "Failed";

type ServiceStatus = "Active" | "Unavailable" | "Delayed" | "Disrupted";

type ManagedService = {
  id: string;
  providerId?: string;
  provider: string;
  mode: Journey["mode"];
  origin: string;
  destination: string;
  stops: string;
  depart: string;
  arrive: string;
  fare: number;
  capacity: number;
  status: ServiceStatus;
  accessible: boolean;
  updatedAt: string;
};

type ProviderRecord = {
  id: string;
  name: string;
  modes: Journey["mode"][];
};

type SupportCaseStatus = "Open" | "In Progress" | "Resolved";

type SupportCase = {
  id: string;
  subject: string;
  description: string;
  bookingReference: string;
  status: SupportCaseStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

type AuditEntry = {
  id: string;
  action: string;
  actor: string;
  detail: string;
  createdAt: string;
};

type PaymentAttempt = {
  id: string;
  checkoutId: string;
  status: "Successful" | "Failed" | "Pending";
  paymentMethod: string;
  journey: Journey;
  from: string;
  to: string;
  date: string;
  passenger: Booking;
  total: number;
  createdAt: string;
  resolvedAt?: string;
  resolveAt?: string;
  resolutionOutcome?: "success" | "failed";
};

export function resolvePendingPaymentAttempt(attempt: PaymentAttempt, outcome: "success" | "failed", resolvedAt = new Date().toISOString()): PaymentAttempt {
  if (attempt.status !== "Pending") return attempt;
  return { ...attempt, status: outcome === "success" ? "Successful" : "Failed", resolvedAt };
}

type EnquiryStatus = "Open" | "In Progress" | "Answered";

type EnquiryMessage = {
  id: string;
  author: "Passenger" | "Support Staff";
  message: string;
  createdAt: string;
};

type CustomerEnquiry = {
  id: string;
  subject: string;
  category: "Booking" | "Ticket" | "Payment" | "Journey Planning" | "Other" | "Journey planning" | "Fares" | "Bookings" | "Payments" | "Tickets" | "Cancellations" | "Refunds";
  bookingReference: string;
  status: EnquiryStatus;
  createdAt: string;
  messages: EnquiryMessage[];
  accountId?: string;
};

type BookingRecord = {
  reference: string;
  ticketId: string;
  checkoutId: string;
  journey: Journey;
  from: string;
  to: string;
  date: string;
  passenger: Booking;
  total: number;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: string;
  seat: string;
  createdAt: string;
  amendedAt?: string;
};

type AmendmentRecord = {
  id: string;
  bookingReference: string;
  originalJourney: Journey;
  originalFrom: string;
  originalTo: string;
  originalDate: string;
  originalTicketId: string;
  originalFare: number;
  proposedJourney: Journey;
  proposedFrom: string;
  proposedTo: string;
  proposedDate: string;
  updatedTicketId: string;
  newFare: number;
  amendmentFee: number;
  fareDifference: number;
  additionalAmount: number;
  refundAmount: number;
  paymentMethod?: string;
  paymentStatus: SettlementStatus;
  refundMethod?: string;
  refundStatus: SettlementStatus;
  status: "Awaiting Payment" | "Payment Failed" | "Completed";
  createdAt: string;
  updatedAt: string;
  resolveAt?: string;
  resolutionOutcome?: "success" | "failed";
};

const CHANGE_CUTOFF_HOURS = 2;
const BOOKING_STORAGE_KEY = "wayfare.confirmed-bookings.v1";
const PROFILE_STORAGE_KEY = "wayfare.passenger-profile.v1";
const ACCOUNT_STORAGE_KEY = "wayfare.accounts.v1";
const SERVICE_STORAGE_KEY = "wayfare.services.v1";
const PROVIDER_STORAGE_KEY = "wayfare.providers.v1";
const SUPPORT_CASE_STORAGE_KEY = "wayfare.support-cases.v1";
const AUDIT_STORAGE_KEY = "wayfare.audit.v1";
const PAYMENT_ATTEMPT_STORAGE_KEY = "wayfare.payment-attempts.v1";
const PAYMENT_OUTCOME_STORAGE_KEY = "wayfare.next-payment-outcome.v1";
const PAYMENT_PENDING_RESOLUTION_STORAGE_KEY = "wayfare.pending-payment-resolution.v1";
const ENQUIRY_STORAGE_KEY = "wayfare.customer-enquiries.v1";
const AMENDMENT_STORAGE_KEY = "wayfare.amendments.v1";
const SUPPORTED_PAYMENT_METHODS = ["Credit Card", "Debit Card", "Touch 'n Go eWallet", "DuitNow QR", "FPX Online Banking"] as const;
const LEGACY_TAXI_PROVIDER = ["Wayfare", "Taxi"].join(" ");
const DEFAULT_PROFILE: PassengerProfile = {
  fullName: "Aina Rahman",
  email: "aina@example.com",
  contactNumber: "+60 12-345 6789",
};

function passengerCount(passenger: Booking) {
  return passenger.adult + passenger.student + passenger.elderly;
}

function calculateFare(journey: Journey, passenger: Booking) {
  if (journey.mode === "Taxi") return journey.price;
  return journey.price * passenger.adult + journey.price * 0.75 * passenger.student + journey.price * 0.65 * passenger.elderly;
}

function hasAvailability(journey: Journey, passenger: Booking) {
  const capacity = journey.mode === "Taxi" ? Math.min(4, Math.max(0, journey.seats ?? journey.baseSeats ?? 4)) : journey.seats;
  return capacity === undefined || capacity >= passengerCount(passenger);
}

export function remainingSeats(journey: Journey, date: string, records: BookingRecord[]) {
  if (journey.seats === undefined && journey.baseSeats === undefined) return undefined;
  const capacity = Math.max(0, journey.baseSeats ?? journey.seats ?? 0);
  if (journey.mode === "Taxi") return Math.min(4, capacity);
  const reserved = records
    .filter((record) => record.date === date && record.journey.id === journey.id && record.status !== "Cancelled")
    .reduce((sum, record) => sum + passengerCount(record.passenger), 0);
  return Math.max(0, capacity - reserved);
}

export function journeyWithAvailability(journey: Journey, date: string, records: BookingRecord[]): Journey {
  const capacity = Math.max(0, journey.baseSeats ?? journey.seats ?? 0);
  const available = remainingSeats({ ...journey, baseSeats: capacity }, date, records);
  return journey.seats === undefined && journey.baseSeats === undefined ? journey : { ...journey, baseSeats: capacity, seats: available };
}

function changeCutoff(record: BookingRecord) {
  return new Date(`${record.date}T${record.journey.depart}:00`).getTime() - CHANGE_CUTOFF_HOURS * 60 * 60 * 1000;
}

function canChangeBooking(record: BookingRecord, now = Date.now()) {
  return record.status !== "Cancelled" && now < changeCutoff(record);
}

function uniqueCode(prefix: string) {
  return `${prefix}${Date.now().toString(36).slice(-5).toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function restoreBookingRecord(value: unknown): BookingRecord | null {
  if (!isObject(value) || !isObject(value.journey) || !isObject(value.passenger)) return null;
  const journey = value.journey as Partial<Journey>;
  const passenger = value.passenger as Partial<Booking>;
  const validPaymentStatuses = ["Successful", "Authorised", "Refund pending", "Refunded"];
  const validBookingStatuses = ["Confirmed", "Cancelled", "Amended"];
  if (
    typeof value.reference !== "string"
    || typeof value.ticketId !== "string"
    || typeof value.from !== "string"
    || typeof value.to !== "string"
    || typeof value.date !== "string"
    || typeof value.total !== "number"
    || !Number.isFinite(value.total)
    || typeof value.seat !== "string"
    || !validBookingStatuses.includes(String(value.status))
    || !validPaymentStatuses.includes(String(value.paymentStatus))
    || typeof journey.id !== "number"
    || typeof journey.depart !== "string"
    || typeof journey.arrive !== "string"
    || typeof journey.operator !== "string"
    || typeof journey.mode !== "string"
    || typeof passenger.name !== "string"
    || typeof passenger.email !== "string"
    || !["adult", "student", "elderly"].every((key) => typeof passenger[key as keyof Booking] === "number")
  ) return null;

  const restored = {
    ...(value as unknown as BookingRecord),
    checkoutId: typeof value.checkoutId === "string" ? value.checkoutId : `restored-${value.reference}`,
    paymentStatus: value.paymentStatus === "Authorised" ? "Successful" : value.paymentStatus as PaymentStatus,
    paymentMethod: typeof value.paymentMethod === "string" ? value.paymentMethod : "Legacy payment record",
    createdAt: typeof value.createdAt === "string" ? value.createdAt : new Date(0).toISOString(),
  };
  if (restored.journey.operator === LEGACY_TAXI_PROVIDER) restored.journey = { ...restored.journey, operator: "Local Taxi" };
  if (restored.journey.services) {
    restored.journey = {
      ...restored.journey,
      services: restored.journey.services.map((service) => service.operator === LEGACY_TAXI_PROVIDER ? { ...service, operator: "Local Taxi" } : service),
    };
  }
  return restored;
}

export function loadBookingRecords(storage: Pick<Storage, "getItem"> = window.localStorage) {
  try {
    const parsed: unknown = JSON.parse(storage.getItem(BOOKING_STORAGE_KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    const records = parsed.map(restoreBookingRecord).filter((record): record is BookingRecord => record !== null);
    const seenReferences = new Set<string>();
    const seenTickets = new Set<string>();
    const seenCheckouts = new Set<string>();
    return records.filter((record) => {
      if (seenReferences.has(record.reference) || seenTickets.has(record.ticketId) || seenCheckouts.has(record.checkoutId)) return false;
      seenReferences.add(record.reference);
      seenTickets.add(record.ticketId);
      seenCheckouts.add(record.checkoutId);
      return true;
    });
  } catch {
    return [];
  }
}

function saveBookingRecords(records: BookingRecord[], storage: Pick<Storage, "setItem"> = window.localStorage) {
  try {
    storage.setItem(BOOKING_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // The app remains usable if browser storage is unavailable or full.
  }
}

function loadPassengerProfile(storage: Pick<Storage, "getItem"> = window.localStorage): PassengerProfile {
  try {
    const value: unknown = JSON.parse(storage.getItem(PROFILE_STORAGE_KEY) ?? "null");
    if (
      isObject(value)
      && typeof value.fullName === "string"
      && typeof value.email === "string"
      && typeof value.contactNumber === "string"
    ) {
      return {
        fullName: value.fullName,
        email: value.email,
        contactNumber: value.contactNumber,
      };
    }
  } catch {
    // Fall back to the demo profile when browser storage is unavailable or invalid.
  }
  return DEFAULT_PROFILE;
}

function savePassengerProfile(profile: PassengerProfile, storage: Pick<Storage, "setItem"> = window.localStorage) {
  try {
    storage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Profile editing remains usable for the current session if storage is unavailable.
  }
}

export function passwordHash(password: string) {
  return `demo-${stableHash(`wayfare-coursework-${password}`).toString(36)}`;
}

function providerIdForName(name: string) {
  return `PRV-${stableHash(name.trim().toLowerCase()).toString(36).toUpperCase()}`;
}

function providerRecordsFromServices(services: ManagedService[]): ProviderRecord[] {
  const records = new Map<string, ProviderRecord>();
  services.forEach((service) => {
    const id = service.providerId ?? providerIdForName(service.provider);
    const existing = records.get(id);
    if (existing) {
      if (!existing.modes.includes(service.mode)) existing.modes.push(service.mode);
    } else {
      records.set(id, { id, name: service.provider, modes: [service.mode] });
    }
  });
  return [...records.values()];
}

export const demoAccounts: AccountRecord[] = [
  { id: "demo-passenger", role: "passenger", name: "Aina Rahman", email: "passenger@demo.wayfare.my", contactNumber: "+60 12-345 6789", passwordHash: passwordHash("Wayfare123!"), status: "approved", active: true, createdAt: "2026-01-01T08:00:00.000Z", username: "passenger.demo" },
  { id: "demo-operator", role: "operator", name: "Transit Operator", email: "operator@demo.wayfare.my", contactNumber: "+60 3-0000 1100", passwordHash: passwordHash("OperatorDemo123!"), status: "approved", active: true, createdAt: "2026-01-01T08:00:00.000Z", username: "operator.demo", organisation: "KTM ETS", permittedModes: ["Train"], authorisedProviderIds: [providerIdForName("KTM ETS")] },
  { id: "demo-admin", role: "admin", name: "System Administrator", email: "admin@demo.wayfare.my", contactNumber: "+60 3-0000 1200", passwordHash: passwordHash("AdminDemo123!"), status: "approved", active: true, createdAt: "2026-01-01T08:00:00.000Z", username: "admin.demo" },
  { id: "demo-support", role: "support", name: "Support Staff", email: "support@demo.wayfare.my", contactNumber: "+60 3-0000 1300", passwordHash: passwordHash("SupportDemo123!"), status: "approved", active: true, createdAt: "2026-01-01T08:00:00.000Z", username: "support.demo", employeeId: "WF-SUPPORT" },
];

const defaultServices: ManagedService[] = [
  { id: "SVC-ETS-9201", provider: "KTM ETS", mode: "Train", origin: "KL Sentral", destination: "Butterworth", stops: "Ipoh", depart: "08:05", arrive: "12:12", fare: 79, capacity: 38, status: "Active", accessible: true, updatedAt: "2026-01-01T08:00:00.000Z" },
  { id: "SVC-PL-184", provider: "Plusliner", mode: "Bus", origin: "TBS Kuala Lumpur", destination: "Ipoh", stops: "Tapah", depart: "09:30", arrive: "12:35", fare: 28.5, capacity: 21, status: "Active", accessible: true, updatedAt: "2026-01-01T08:00:00.000Z" },
  { id: "SVC-KTM-2114", provider: "KTM Komuter", mode: "Train", origin: "Klang", destination: "Kuala Lumpur", stops: "Shah Alam, Subang Jaya", depart: "10:20", arrive: "11:28", fare: 7.5, capacity: 12, status: "Delayed", accessible: true, updatedAt: "2026-01-01T08:00:00.000Z" },
  { id: "SVC-GRAB-101", provider: "Grab", mode: "Taxi", origin: "KL Sentral", destination: "KLIA", stops: "", depart: "10:15", arrive: "11:15", fare: 75, capacity: 3, status: "Active", accessible: true, updatedAt: "2026-01-01T08:00:00.000Z" },
];

const defaultEnquiries: CustomerEnquiry[] = [
  { id: "ENQ-1001", subject: "Best connection to KLIA", category: "Journey planning", bookingReference: "", status: "Open", createdAt: "2026-06-10T09:15:00.000Z", messages: [{ id: "MSG-1001", author: "Passenger", message: "Which option is usually simplest when travelling with luggage from KL Sentral?", createdAt: "2026-06-10T09:15:00.000Z" }] },
  { id: "ENQ-1002", subject: "Fare estimate changed", category: "Fares", bookingReference: "", status: "In Progress", createdAt: "2026-06-11T11:30:00.000Z", messages: [{ id: "MSG-1002", author: "Passenger", message: "Why can the estimated fare differ between departure times?", createdAt: "2026-06-11T11:30:00.000Z" }] },
  { id: "ENQ-1003", subject: "Booking confirmation", category: "Bookings", bookingReference: "WYF-EXAMPLE", status: "Open", createdAt: "2026-06-12T08:40:00.000Z", messages: [{ id: "MSG-1003", author: "Passenger", message: "I need help understanding my booking status.", createdAt: "2026-06-12T08:40:00.000Z" }] },
  { id: "ENQ-1004", subject: "Payment still processing", category: "Payments", bookingReference: "", status: "Open", createdAt: "2026-06-13T13:10:00.000Z", messages: [{ id: "MSG-1004", author: "Passenger", message: "My simulated payment is still processing. What should I do next?", createdAt: "2026-06-13T13:10:00.000Z" }] },
  { id: "ENQ-1005", subject: "Finding my ticket", category: "Tickets", bookingReference: "WYF-EXAMPLE", status: "Answered", createdAt: "2026-06-14T10:00:00.000Z", messages: [{ id: "MSG-1005", author: "Passenger", message: "Where can I open the ticket linked to my booking?", createdAt: "2026-06-14T10:00:00.000Z" }, { id: "MSG-1006", author: "Support Staff", message: "Open My Bookings and select View ticket for the relevant journey.", createdAt: "2026-06-14T10:20:00.000Z" }] },
  { id: "ENQ-1006", subject: "Cancellation cut-off", category: "Cancellations", bookingReference: "WYF-EXAMPLE", status: "Open", createdAt: "2026-06-15T15:20:00.000Z", messages: [{ id: "MSG-1007", author: "Passenger", message: "Can you explain when this booking can still be cancelled?", createdAt: "2026-06-15T15:20:00.000Z" }] },
  { id: "ENQ-1007", subject: "Refund status", category: "Refunds", bookingReference: "WYF-EXAMPLE", status: "Open", createdAt: "2026-06-16T09:25:00.000Z", messages: [{ id: "MSG-1008", author: "Passenger", message: "Where can I check the status of a simulated refund?", createdAt: "2026-06-16T09:25:00.000Z" }] },
];

function loadArray<T>(key: string, fallback: T[]): T[] {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(key) ?? "null");
    return Array.isArray(value) ? value as T[] : fallback;
  } catch {
    return fallback;
  }
}

function saveArray<T>(key: string, value: T[]) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The prototype remains usable in memory when storage is unavailable.
  }
}

export function loadAccounts() {
  const stored = loadArray<AccountRecord>(ACCOUNT_STORAGE_KEY, []);
  return [
    ...demoAccounts.map((account) => ({ ...account, ...stored.find((saved) => saved.id === account.id), role: account.role })),
    ...stored.filter((account) => !demoAccounts.some((demo) =>
      demo.id === account.id
      || demo.email.toLowerCase() === account.email?.toLowerCase()
      || (demo.username && demo.username.toLowerCase() === account.username?.toLowerCase()),
    )),
  ].map((account) => account.role === "operator" && !account.authorisedProviderIds?.length && account.organisation
    ? { ...account, authorisedProviderIds: [providerIdForName(account.organisation)] }
    : account);
}

export function saveAccounts(accounts: AccountRecord[]) {
  saveArray(ACCOUNT_STORAGE_KEY, accounts);
}

type AuthenticationResult = { account: AccountRecord; error: null } | { account: null; error: string };

const authRoleLabels: Record<UserRole, string> = {
  passenger: "Passenger",
  operator: "Transport Operator",
  admin: "System Administrator",
  support: "Support Staff",
};

export function authenticateAccount(accounts: AccountRecord[], loginId: string, password: string, selectedRole: UserRole): AuthenticationResult {
  const normalised = loginId.trim().toLowerCase();
  const account = accounts.find((candidate) => candidate.email.toLowerCase() === normalised || candidate.username?.toLowerCase() === normalised);
  if (!account || account.passwordHash !== passwordHash(password)) return { account: null, error: "Invalid email/username or password." };
  if (account.role !== selectedRole) return { account: null, error: `This account is registered as ${authRoleLabels[account.role]}, not ${authRoleLabels[selectedRole]}. Select the correct Account Type.` };
  if (account.status === "pending") return { account: null, error: "Your staff account is awaiting administrator approval." };
  if (account.status === "restricted") return { account: null, error: "Administrator setup requests cannot be activated through public registration." };
  if (account.status === "rejected") return { account: null, error: "This account request was rejected. Contact an authorised administrator." };
  if (!account.active) return { account: null, error: "This account is inactive. Contact an authorised administrator." };
  return { account, error: null };
}

export function updateStaffApproval(accounts: AccountRecord[], id: string, decision: "approve" | "reject") {
  const account = accounts.find((candidate) => candidate.id === id);
  if (!account || account.id.startsWith("demo-") || !["operator", "support"].includes(account.role) || account.status !== "pending") return accounts;
  return accounts.map((candidate) => candidate.id === id
    ? { ...candidate, status: decision === "approve" ? "approved" as const : "rejected" as const, active: decision === "approve" }
    : candidate);
}

function loadServices() {
  return loadArray<ManagedService>(SERVICE_STORAGE_KEY, defaultServices).map((service) => ({
    ...service,
    provider: service.provider === LEGACY_TAXI_PROVIDER ? "Local Taxi" : service.provider,
    providerId: service.providerId ?? providerIdForName(service.provider === LEGACY_TAXI_PROVIDER ? "Local Taxi" : service.provider),
    capacity: Math.max(0, Number(service.capacity) || 0),
  }));
}

function loadProviders() {
  const serviceProviders = providerRecordsFromServices(loadServices());
  const stored = loadArray<ProviderRecord>(PROVIDER_STORAGE_KEY, []);
  return [
    ...stored,
    ...serviceProviders.filter((provider) => !stored.some((saved) => saved.id === provider.id)),
  ];
}

function loadNextPaymentOutcome(): MockPaymentOutcome {
  const value = window.localStorage.getItem(PAYMENT_OUTCOME_STORAGE_KEY);
  return value === "failed" || value === "pending" ? value : "success";
}

function loadPendingResolutionOutcome(): "success" | "failed" {
  return window.localStorage.getItem(PAYMENT_PENDING_RESOLUTION_STORAGE_KEY) === "failed" ? "failed" : "success";
}

export function mockPayment(outcome: MockPaymentOutcome = "success", delay = 700): Promise<MockPaymentOutcome> {
  return new Promise((resolve) => window.setTimeout(() => resolve(outcome), delay));
}

function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  const paths: Record<IconName, React.ReactNode> = {
    accessibility: <><circle cx="12" cy="4.5" r="2" /><path d="M5 8h14M12 7v6M9 21l3-8 3 8M8 13h8" /></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    bus: <><rect x="5" y="3" width="14" height="16" rx="3" /><path d="M5 9h14M8 15h.01M16 15h.01M8 19v2M16 19v2" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    car: <><path d="m5 11 1.5-4h11l1.5 4M3 12a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5H3Z" /><path d="M6 17v2M18 17v2M7 14h.01M17 14h.01" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    chevron: <path d="m9 18 6-6-6-6" />,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9Z" /></>,
    heart: <path d="M20.8 5.7a5.5 5.5 0 0 0-7.8 0L12 6.8l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 22l8.8-8.5a5.5 5.5 0 0 0 0-7.8Z" />,
    location: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    swap: <><path d="M7 7h11l-3-3M17 17H6l3 3" /></>,
    ticket: <><path d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4Z" /><path d="M13 5v14" /></>,
    train: <><rect x="5" y="3" width="14" height="16" rx="4" /><path d="M5 10h14M8 14h.01M16 14h.01M8 19l-2 2M16 19l2 2" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    x: <path d="M6 6l12 12M18 6 6 18" />,
  };

  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

const modes = [
  { label: "All modes", icon: "globe" as IconName },
  { label: "Train", icon: "train" as IconName },
  { label: "Bus", icon: "bus" as IconName },
  { label: "Taxi", icon: "car" as IconName },
  { label: "Combined", icon: "globe" as IconName },
];

type LocationProfile = {
  name: string;
  city: string;
  latitude: number;
  longitude: number;
  railAccess: boolean;
  region: "Peninsular" | "Sabah" | "Sarawak" | "Labuan";
  aliases?: string[];
};

const locationProfiles: LocationProfile[] = [
  { name: "Kuala Lumpur", city: "Kuala Lumpur", latitude: 3.139, longitude: 101.687, railAccess: true, region: "Peninsular", aliases: ["KL", "Kuala Lumpor"] },
  { name: "KL Sentral", city: "Kuala Lumpur", latitude: 3.134, longitude: 101.687, railAccess: true, region: "Peninsular", aliases: ["Kuala Lumpur Sentral", "Kuala Lumpur Central", "Sentral KL"] },
  { name: "Terminal Bersepadu Selatan (TBS)", city: "Kuala Lumpur", latitude: 3.077, longitude: 101.712, railAccess: true, region: "Peninsular", aliases: ["TBS", "Bandar Tasik Selatan", "Terminal Bersepadu Selatan"] },
  { name: "KLIA", city: "Sepang", latitude: 2.745, longitude: 101.71, railAccess: true, region: "Peninsular", aliases: ["Kuala Lumpur International Airport", "KLIA 1", "KLIA Terminal 1"] },
  { name: "KLIA Terminal 2", city: "Sepang", latitude: 2.744, longitude: 101.686, railAccess: true, region: "Peninsular", aliases: ["KLIA2", "KLIA 2"] },
  { name: "Selangor", city: "Shah Alam", latitude: 3.073, longitude: 101.518, railAccess: true, region: "Peninsular" },
  { name: "Shah Alam", city: "Shah Alam", latitude: 3.073, longitude: 101.518, railAccess: true, region: "Peninsular" },
  { name: "Shah Alam Station", city: "Shah Alam", latitude: 3.056, longitude: 101.524, railAccess: true, region: "Peninsular", aliases: ["Stesen Shah Alam"] },
  { name: "Klang", city: "Klang", latitude: 3.044, longitude: 101.445, railAccess: true, region: "Peninsular", aliases: ["Kelang"] },
  { name: "Klang Station", city: "Klang", latitude: 3.043, longitude: 101.45, railAccess: true, region: "Peninsular", aliases: ["Stesen Klang"] },
  { name: "Petaling Jaya", city: "Petaling Jaya", latitude: 3.107, longitude: 101.606, railAccess: true, region: "Peninsular", aliases: ["PJ"] },
  { name: "Subang Jaya", city: "Subang Jaya", latitude: 3.056, longitude: 101.585, railAccess: true, region: "Peninsular", aliases: ["Subang"] },
  { name: "Sultan Abdul Aziz Shah Airport", city: "Subang Jaya", latitude: 3.131, longitude: 101.549, railAccess: false, region: "Peninsular", aliases: ["Subang Airport", "SZB"] },
  { name: "Kajang", city: "Kajang", latitude: 2.993, longitude: 101.788, railAccess: true, region: "Peninsular" },
  { name: "Sepang", city: "Sepang", latitude: 2.691, longitude: 101.75, railAccess: false, region: "Peninsular" },
  { name: "Putrajaya", city: "Putrajaya", latitude: 2.926, longitude: 101.697, railAccess: true, region: "Peninsular", aliases: ["Putra Jaya"] },
  { name: "Putrajaya Sentral", city: "Putrajaya", latitude: 2.931, longitude: 101.671, railAccess: true, region: "Peninsular", aliases: ["Putrajaya Station"] },
  { name: "Cyberjaya", city: "Cyberjaya", latitude: 2.922, longitude: 101.655, railAccess: true, region: "Peninsular", aliases: ["Cyber Jaya"] },
  { name: "Negeri Sembilan", city: "Seremban", latitude: 2.725, longitude: 101.942, railAccess: true, region: "Peninsular", aliases: ["N Sembilan", "NS"] },
  { name: "Seremban", city: "Seremban", latitude: 2.725, longitude: 101.942, railAccess: true, region: "Peninsular", aliases: ["Seremban Town"] },
  { name: "Seremban Station", city: "Seremban", latitude: 2.718, longitude: 101.941, railAccess: true, region: "Peninsular", aliases: ["Stesen Seremban", "Seremban Railway Station"] },
  { name: "Port Dickson", city: "Port Dickson", latitude: 2.522, longitude: 101.796, railAccess: false, region: "Peninsular", aliases: ["PD"] },
  { name: "Nilai", city: "Nilai", latitude: 2.816, longitude: 101.798, railAccess: true, region: "Peninsular" },
  { name: "Gemas", city: "Gemas", latitude: 2.583, longitude: 102.613, railAccess: true, region: "Peninsular", aliases: ["Gemas Station", "Gemas Railway Station"] },
  { name: "Perak", city: "Ipoh", latitude: 4.598, longitude: 101.09, railAccess: true, region: "Peninsular" },
  { name: "Ipoh", city: "Ipoh", latitude: 4.598, longitude: 101.09, railAccess: true, region: "Peninsular" },
  { name: "Ipoh Railway Station", city: "Ipoh", latitude: 4.598, longitude: 101.073, railAccess: true, region: "Peninsular", aliases: ["Ipoh Station", "Stesen Ipoh"] },
  { name: "Taiping", city: "Taiping", latitude: 4.85, longitude: 100.741, railAccess: true, region: "Peninsular" },
  { name: "Taiping Station", city: "Taiping", latitude: 4.85, longitude: 100.73, railAccess: true, region: "Peninsular", aliases: ["Taiping Railway Station"] },
  { name: "Kuala Kangsar", city: "Kuala Kangsar", latitude: 4.773, longitude: 100.942, railAccess: true, region: "Peninsular" },
  { name: "Lumut", city: "Lumut", latitude: 4.235, longitude: 100.63, railAccess: false, region: "Peninsular" },
  { name: "Cameron Highlands", city: "Tanah Rata", latitude: 4.472, longitude: 101.376, railAccess: false, region: "Peninsular", aliases: ["Cameron Highland", "Tanah Rata"] },
  { name: "Penang", city: "George Town", latitude: 5.414, longitude: 100.329, railAccess: false, region: "Peninsular", aliases: ["Pulau Pinang"] },
  { name: "George Town", city: "George Town", latitude: 5.414, longitude: 100.329, railAccess: false, region: "Peninsular", aliases: ["Georgetown", "GeorgeTown"] },
  { name: "Penang International Airport", city: "George Town", latitude: 5.297, longitude: 100.277, railAccess: false, region: "Peninsular", aliases: ["Penang Airport", "PEN", "Bayan Lepas Airport"] },
  { name: "Butterworth", city: "Butterworth", latitude: 5.399, longitude: 100.363, railAccess: true, region: "Peninsular" },
  { name: "Butterworth Station", city: "Butterworth", latitude: 5.394, longitude: 100.366, railAccess: true, region: "Peninsular", aliases: ["Butterworth Railway Station", "Penang Sentral"] },
  { name: "Bukit Mertajam", city: "Bukit Mertajam", latitude: 5.363, longitude: 100.466, railAccess: true, region: "Peninsular", aliases: ["BM"] },
  { name: "Kedah", city: "Alor Setar", latitude: 6.124, longitude: 100.368, railAccess: true, region: "Peninsular" },
  { name: "Alor Setar", city: "Alor Setar", latitude: 6.124, longitude: 100.368, railAccess: true, region: "Peninsular", aliases: ["Alor Star"] },
  { name: "Alor Setar Station", city: "Alor Setar", latitude: 6.118, longitude: 100.367, railAccess: true, region: "Peninsular", aliases: ["Alor Setar Railway Station"] },
  { name: "Sultan Abdul Halim Airport", city: "Alor Setar", latitude: 6.194, longitude: 100.403, railAccess: false, region: "Peninsular", aliases: ["Alor Setar Airport", "AOR"] },
  { name: "Sungai Petani", city: "Sungai Petani", latitude: 5.647, longitude: 100.488, railAccess: true, region: "Peninsular", aliases: ["SP Kedah"] },
  { name: "Langkawi", city: "Kuah", latitude: 6.35, longitude: 99.8, railAccess: false, region: "Peninsular", aliases: ["Pulau Langkawi", "Kuah"] },
  { name: "Langkawi International Airport", city: "Langkawi", latitude: 6.329, longitude: 99.729, railAccess: false, region: "Peninsular", aliases: ["Langkawi Airport", "LGK"] },
  { name: "Perlis", city: "Kangar", latitude: 6.441, longitude: 100.198, railAccess: false, region: "Peninsular" },
  { name: "Kangar", city: "Kangar", latitude: 6.441, longitude: 100.198, railAccess: false, region: "Peninsular" },
  { name: "Padang Besar", city: "Padang Besar", latitude: 6.662, longitude: 100.321, railAccess: true, region: "Peninsular", aliases: ["Padang Besar Station"] },
  { name: "Kelantan", city: "Kota Bharu", latitude: 6.125, longitude: 102.238, railAccess: false, region: "Peninsular" },
  { name: "Kota Bharu", city: "Kota Bharu", latitude: 6.125, longitude: 102.238, railAccess: false, region: "Peninsular", aliases: ["KB", "Kota Baru"] },
  { name: "Wakaf Bharu Station", city: "Kota Bharu", latitude: 6.119, longitude: 102.2, railAccess: true, region: "Peninsular", aliases: ["Wakaf Bharu"] },
  { name: "Sultan Ismail Petra Airport", city: "Kota Bharu", latitude: 6.166, longitude: 102.293, railAccess: false, region: "Peninsular", aliases: ["Kota Bharu Airport", "KBR"] },
  { name: "Terengganu", city: "Kuala Terengganu", latitude: 5.33, longitude: 103.14, railAccess: false, region: "Peninsular" },
  { name: "Kuala Terengganu", city: "Kuala Terengganu", latitude: 5.33, longitude: 103.14, railAccess: false, region: "Peninsular", aliases: ["KT", "K Terengganu"] },
  { name: "Sultan Mahmud Airport", city: "Kuala Terengganu", latitude: 5.382, longitude: 103.103, railAccess: false, region: "Peninsular", aliases: ["Kuala Terengganu Airport", "TGG"] },
  { name: "Dungun", city: "Dungun", latitude: 4.757, longitude: 103.415, railAccess: false, region: "Peninsular" },
  { name: "Pahang", city: "Kuantan", latitude: 3.807, longitude: 103.326, railAccess: false, region: "Peninsular" },
  { name: "Kuantan", city: "Kuantan", latitude: 3.807, longitude: 103.326, railAccess: false, region: "Peninsular" },
  { name: "Kuantan Sentral", city: "Kuantan", latitude: 3.832, longitude: 103.284, railAccess: false, region: "Peninsular", aliases: ["Kuantan Bus Terminal"] },
  { name: "Sultan Haji Ahmad Shah Airport", city: "Kuantan", latitude: 3.775, longitude: 103.209, railAccess: false, region: "Peninsular", aliases: ["Kuantan Airport", "KUA"] },
  { name: "Temerloh", city: "Temerloh", latitude: 3.449, longitude: 102.417, railAccess: false, region: "Peninsular" },
  { name: "Bentong", city: "Bentong", latitude: 3.522, longitude: 101.91, railAccess: false, region: "Peninsular" },
  { name: "Melaka", city: "Melaka", latitude: 2.189, longitude: 102.25, railAccess: false, region: "Peninsular", aliases: ["Malacca", "Melaka City"] },
  { name: "Melaka Sentral", city: "Melaka", latitude: 2.221, longitude: 102.249, railAccess: false, region: "Peninsular", aliases: ["Malacca Sentral"] },
  { name: "Johor", city: "Johor Bahru", latitude: 1.493, longitude: 103.741, railAccess: true, region: "Peninsular" },
  { name: "Johor Bahru", city: "Johor Bahru", latitude: 1.493, longitude: 103.741, railAccess: true, region: "Peninsular", aliases: ["JB", "Johor Baru"] },
  { name: "JB Sentral", city: "Johor Bahru", latitude: 1.463, longitude: 103.765, railAccess: true, region: "Peninsular", aliases: ["Johor Bahru Sentral"] },
  { name: "Larkin Sentral", city: "Johor Bahru", latitude: 1.495, longitude: 103.744, railAccess: false, region: "Peninsular", aliases: ["Larkin Bus Terminal"] },
  { name: "Senai International Airport", city: "Johor Bahru", latitude: 1.641, longitude: 103.67, railAccess: false, region: "Peninsular", aliases: ["Senai Airport", "JHB"] },
  { name: "Muar", city: "Muar", latitude: 2.044, longitude: 102.568, railAccess: false, region: "Peninsular" },
  { name: "Batu Pahat", city: "Batu Pahat", latitude: 1.854, longitude: 102.932, railAccess: false, region: "Peninsular" },
  { name: "Kluang", city: "Kluang", latitude: 2.025, longitude: 103.332, railAccess: true, region: "Peninsular" },
  { name: "Sarawak", city: "Kuching", latitude: 1.553, longitude: 110.359, railAccess: false, region: "Sarawak" },
  { name: "Kuching", city: "Kuching", latitude: 1.553, longitude: 110.359, railAccess: false, region: "Sarawak" },
  { name: "Kuching International Airport", city: "Kuching", latitude: 1.484, longitude: 110.347, railAccess: false, region: "Sarawak", aliases: ["Kuching Airport", "KCH"] },
  { name: "Sibu", city: "Sibu", latitude: 2.287, longitude: 111.831, railAccess: false, region: "Sarawak" },
  { name: "Bintulu", city: "Bintulu", latitude: 3.172, longitude: 113.041, railAccess: false, region: "Sarawak" },
  { name: "Miri", city: "Miri", latitude: 4.399, longitude: 113.991, railAccess: false, region: "Sarawak" },
  { name: "Miri Airport", city: "Miri", latitude: 4.322, longitude: 113.987, railAccess: false, region: "Sarawak", aliases: ["MYY"] },
  { name: "Sabah", city: "Kota Kinabalu", latitude: 5.98, longitude: 116.073, railAccess: false, region: "Sabah" },
  { name: "Kota Kinabalu", city: "Kota Kinabalu", latitude: 5.98, longitude: 116.073, railAccess: false, region: "Sabah", aliases: ["KK", "Kota Kinabalu City"] },
  { name: "Kota Kinabalu International Airport", city: "Kota Kinabalu", latitude: 5.937, longitude: 116.051, railAccess: false, region: "Sabah", aliases: ["Kota Kinabalu Airport", "KKIA", "BKI"] },
  { name: "Sandakan", city: "Sandakan", latitude: 5.84, longitude: 118.118, railAccess: false, region: "Sabah" },
  { name: "Tawau", city: "Tawau", latitude: 4.244, longitude: 117.892, railAccess: false, region: "Sabah" },
  { name: "Lahad Datu", city: "Lahad Datu", latitude: 5.027, longitude: 118.328, railAccess: false, region: "Sabah" },
  { name: "Labuan", city: "Labuan", latitude: 5.283, longitude: 115.23, railAccess: false, region: "Labuan", aliases: ["Federal Territory of Labuan", "Wilayah Persekutuan Labuan"] },
  { name: "Labuan Airport", city: "Labuan", latitude: 5.3, longitude: 115.25, railAccess: false, region: "Labuan", aliases: ["LBU"] },
];

const malaysiaLocationSuggestions = locationProfiles.flatMap((location) => [
  { value: location.name, label: location.city === location.name ? "" : location.city },
  ...(location.aliases ?? []).map((alias) => ({ value: alias, label: location.name })),
]);

const journeys: Journey[] = [
  { id: 1, from: "KL Sentral", to: "KLIA", mode: "Train", icon: "train", color: "bg-[#E8F6F4] text-[#087F8C]", depart: "09:20", arrive: "09:48", duration: "28m", durationMinutes: 28, changes: "Direct", transfers: 0, operator: "KLIA Ekspres", price: 55, accessible: true, accessibility: "Step-free boarding and wheelchair spaces", seats: 18 },
  { id: 2, from: "KL Sentral", to: "KLIA", mode: "Bus", icon: "bus", color: "bg-[#E8F6F4] text-[#087F8C]", depart: "09:45", arrive: "10:55", duration: "1h 10m", durationMinutes: 70, changes: "Direct", transfers: 0, operator: "Airport Coach", price: 15, accessible: true, accessibility: "Assistance available when boarding", seats: 12 },
  { id: 3, from: "KL Sentral", to: "KLIA", mode: "Taxi", icon: "car", color: "bg-[#E8F6F4] text-[#087F8C]", depart: "10:15", arrive: "11:15", duration: "1h", durationMinutes: 60, changes: "Direct", transfers: 0, operator: "Grab", price: 75, accessible: true, accessibility: "Wheelchair-accessible vehicle on request", seats: 4 },
  { id: 4, from: "KL Sentral", to: "KLIA", mode: "Combined", icon: "globe", color: "bg-[#E8F6F4] text-[#087F8C]", depart: "10:05", arrive: "11:25", duration: "1h 20m", durationMinutes: 80, changes: "1 transfer", transfers: 1, operator: "Rapid KL + Airport Coach", price: 18.5, accessible: true, accessibility: "Step-free interchange and boarding assistance", seats: 9, services: [
    { mode: "Train", operator: "Rapid KL", depart: "10:05", arrive: "10:28", detail: "Rail connection to the airport coach interchange" },
    { mode: "Bus", operator: "Airport Coach", depart: "10:40", arrive: "11:25", detail: "Coach to the KLIA transport hub" },
  ] },
  { id: 5, from: "Klang", to: "Kuala Lumpur", mode: "Train", icon: "train", color: "bg-[#E8F6F4] text-[#087F8C]", depart: "09:10", arrive: "10:18", duration: "1h 8m", durationMinutes: 68, changes: "Direct", transfers: 0, operator: "KTM Komuter", price: 7.2, accessible: true, accessibility: "Priority seating and step-free access at selected stations", seats: 24 },
  { id: 6, from: "Klang", to: "Kuala Lumpur", mode: "Bus", icon: "bus", color: "bg-[#E8F6F4] text-[#087F8C]", depart: "09:30", arrive: "10:50", duration: "1h 20m", durationMinutes: 80, changes: "Direct", transfers: 0, operator: "Rapid KL", price: 6, accessible: true, accessibility: "Low-floor bus with priority seating", seats: 15 },
  { id: 7, from: "Klang", to: "Kuala Lumpur", mode: "Taxi", icon: "car", color: "bg-[#E8F6F4] text-[#087F8C]", depart: "10:10", arrive: "11:00", duration: "50m", durationMinutes: 50, changes: "Direct", transfers: 0, operator: "AirAsia ride", price: 42, accessible: true, accessibility: "Wheelchair-accessible vehicle on request", seats: 4 },
  { id: 8, from: "KL Sentral", to: "Butterworth", mode: "Train", icon: "train", color: "bg-[#E8F6F4] text-[#087F8C]", depart: "09:50", arrive: "14:03", duration: "4h 13m", durationMinutes: 253, changes: "Direct", transfers: 0, operator: "KTM ETS", price: 79, accessible: true, accessibility: "Accessible toilet and wheelchair spaces", seats: 16 },
  { id: 9, from: "KL Sentral", to: "Butterworth", mode: "Bus", icon: "bus", color: "bg-[#E8F6F4] text-[#087F8C]", depart: "10:20", arrive: "15:45", duration: "5h 25m", durationMinutes: 325, changes: "Direct", transfers: 0, operator: "Plusliner", price: 48, accessible: false, accessibility: "Coach steps; contact staff for boarding assistance", seats: 8 },
  { id: 10, from: "KL Sentral", to: "Butterworth", mode: "Combined", icon: "globe", color: "bg-[#E8F6F4] text-[#087F8C]", depart: "11:00", arrive: "16:10", duration: "5h 10m", durationMinutes: 310, changes: "1 transfer", transfers: 1, operator: "Rapid KL + Aeroline", price: 55, accessible: true, accessibility: "Step-free rail leg and boarding assistance on request", seats: 6, services: [
    { mode: "Train", operator: "Rapid KL", depart: "11:00", arrive: "11:25", detail: "Rail connection to the intercity coach terminal" },
    { mode: "Bus", operator: "Aeroline", depart: "11:45", arrive: "16:10", detail: "Express coach to Butterworth" },
  ] },
  { id: 11, from: "Kuala Lumpur", to: "Shah Alam", mode: "Bus", icon: "bus", color: "bg-[#E8F6F4] text-[#087F8C]", depart: "09:15", arrive: "10:05", duration: "50m", durationMinutes: 50, changes: "Direct", transfers: 0, operator: "Rapid KL", price: 5, accessible: true, accessibility: "Low-floor bus with priority seating", seats: 14 },
  { id: 12, from: "Kuala Lumpur", to: "Shah Alam", mode: "Train", icon: "train", color: "bg-[#E8F6F4] text-[#087F8C]", depart: "09:30", arrive: "10:15", duration: "45m", durationMinutes: 45, changes: "Direct", transfers: 0, operator: "KTM Komuter", price: 4.2, accessible: true, accessibility: "Step-free access at selected stations", seats: 20 },
  { id: 13, from: "Shah Alam", to: "Klang", mode: "Bus", icon: "bus", color: "bg-[#E8F6F4] text-[#087F8C]", depart: "09:40", arrive: "10:25", duration: "45m", durationMinutes: 45, changes: "Direct", transfers: 0, operator: "Smart Selangor", price: 3, accessible: true, accessibility: "Low-floor bus with priority seating", seats: 17 },
  { id: 14, from: "Penang", to: "Butterworth", mode: "Bus", icon: "bus", color: "bg-[#E8F6F4] text-[#087F8C]", depart: "09:25", arrive: "10:20", duration: "55m", durationMinutes: 55, changes: "Direct", transfers: 0, operator: "Rapid Penang", price: 4, accessible: true, accessibility: "Low-floor bus with wheelchair space", seats: 13 },
  { id: 15, from: "Penang", to: "Butterworth", mode: "Taxi", icon: "car", color: "bg-[#E8F6F4] text-[#087F8C]", depart: "10:00", arrive: "10:35", duration: "35m", durationMinutes: 35, changes: "Direct", transfers: 0, operator: "Local Taxi", price: 32, accessible: true, accessibility: "Wheelchair-accessible vehicle on request", seats: 4 },
  { id: 16, from: "Kuala Lumpur", to: "Ipoh", mode: "Train", icon: "train", color: "bg-[#E8F6F4] text-[#087F8C]", depart: "09:20", arrive: "11:42", duration: "2h 22m", durationMinutes: 142, changes: "Direct", transfers: 0, operator: "KTM ETS", price: 36, accessible: true, accessibility: "Accessible toilet and wheelchair spaces", seats: 18 },
  { id: 17, from: "Kuala Lumpur", to: "Ipoh", mode: "Bus", icon: "bus", color: "bg-[#E8F6F4] text-[#087F8C]", depart: "09:45", arrive: "12:35", duration: "2h 50m", durationMinutes: 170, changes: "Direct", transfers: 0, operator: "Plusliner", price: 25, accessible: true, accessibility: "Boarding assistance available", seats: 7 },
  { id: 18, from: "Kuala Lumpur", to: "Melaka", mode: "Bus", icon: "bus", color: "bg-[#E8F6F4] text-[#087F8C]", depart: "09:30", arrive: "11:45", duration: "2h 15m", durationMinutes: 135, changes: "Direct", transfers: 0, operator: "KKKL Express", price: 18, accessible: false, accessibility: "Coach steps; contact staff for assistance", seats: 11 },
  { id: 19, from: "Kuala Lumpur", to: "Melaka", mode: "Taxi", icon: "car", color: "bg-[#E8F6F4] text-[#087F8C]", depart: "10:00", arrive: "12:10", duration: "2h 10m", durationMinutes: 130, changes: "Direct", transfers: 0, operator: "Grab", price: 160, accessible: true, accessibility: "Wheelchair-accessible vehicle on request", seats: 4 },
  { id: 20, from: "Kuala Lumpur", to: "Johor Bahru", mode: "Bus", icon: "bus", color: "bg-[#E8F6F4] text-[#087F8C]", depart: "09:15", arrive: "13:55", duration: "4h 40m", durationMinutes: 280, changes: "Direct", transfers: 0, operator: "Causeway Link", price: 38, accessible: true, accessibility: "Boarding assistance and priority seating", seats: 10 },
  { id: 21, from: "Kuala Lumpur", to: "Johor Bahru", mode: "Train", icon: "train", color: "bg-[#E8F6F4] text-[#087F8C]", depart: "10:05", arrive: "16:20", duration: "6h 15m", durationMinutes: 375, changes: "1 transfer", transfers: 1, operator: "KTM Intercity", price: 45, accessible: false, accessibility: "Stairs at the interchange; assistance can be requested", seats: 9 },
];

const fieldClass = "h-14 w-full rounded-xl border border-slate-300 bg-white px-4 font-bold outline-none transition focus:border-[#087F8C] focus:ring-2 focus:ring-[#087F8C]/15";
const primaryButton = "flex h-12 items-center justify-center gap-2 rounded-xl bg-[#087F8C] px-6 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#066E79] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F8C]";
const secondaryButton = "flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 text-sm font-extrabold text-[#123047] transition hover:border-[#087F8C] hover:bg-[#E8F6F4]";

function formatMoney(value: number) {
  return `RM ${value.toFixed(2)}`;
}

function canonicalPaymentMethod(value: string) {
  const normalised = value.toLowerCase();
  if (normalised.includes("credit")) return "Credit Card";
  if (normalised.includes("debit")) return "Debit Card";
  if (normalised.includes("touch")) return "Touch 'n Go eWallet";
  if (normalised.includes("duitnow")) return "DuitNow QR";
  if (normalised.includes("fpx")) return "FPX Online Banking";
  return undefined;
}

function normalizeLocation(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("en-MY")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function compactLocation(value: string) {
  return normalizeLocation(value).replace(/\s/g, "");
}

function editDistance(left: string, right: string) {
  const previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let leftIndex = 1; leftIndex <= left.length; leftIndex += 1) {
    const current = [leftIndex];
    for (let rightIndex = 1; rightIndex <= right.length; rightIndex += 1) {
      current[rightIndex] = Math.min(
        current[rightIndex - 1] + 1,
        previous[rightIndex] + 1,
        previous[rightIndex - 1] + (left[leftIndex - 1] === right[rightIndex - 1] ? 0 : 1),
      );
    }
    previous.splice(0, previous.length, ...current);
  }
  return previous[right.length];
}

export function resolveLocation(value: string) {
  const query = compactLocation(value);
  if (!query) return undefined;

  const exact = locationProfiles.find((location) =>
    [location.name, ...(location.aliases ?? [])].some((candidate) => compactLocation(candidate) === query),
  );
  if (exact) return exact;

  const scored = locationProfiles
    .map((location) => ({
      location,
      score: Math.min(...[location.name, ...(location.aliases ?? [])].map((candidate) => editDistance(query, compactLocation(candidate)))),
    }))
    .sort((left, right) => left.score - right.score);
  const tolerance = query.length <= 5 ? 1 : query.length <= 10 ? 2 : 3;
  return scored[0]?.score <= tolerance && (scored[1]?.score ?? Infinity) > scored[0].score
    ? scored[0].location
    : undefined;
}

function stableHash(value: string) {
  return [...value].reduce((hash, character) => ((hash * 31) + character.charCodeAt(0)) >>> 0, 2166136261);
}

function distanceBetween(from: LocationProfile, to: LocationProfile) {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const latitudeDistance = radians(to.latitude - from.latitude);
  const longitudeDistance = radians(to.longitude - from.longitude);
  const a = Math.sin(latitudeDistance / 2) ** 2
    + Math.cos(radians(from.latitude)) * Math.cos(radians(to.latitude)) * Math.sin(longitudeDistance / 2) ** 2;
  return Math.max(8, 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (!hours) return `${remainingMinutes}m`;
  return remainingMinutes ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
}

function clockToMinutes(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

function formatClock(minutes: number) {
  const normalised = ((minutes % 1440) + 1440) % 1440;
  return `${Math.floor(normalised / 60).toString().padStart(2, "0")}:${(normalised % 60).toString().padStart(2, "0")}`;
}

function roundedFare(value: number) {
  return Math.max(3, Math.round(value * 2) / 2);
}

function generatedTimes(preferredTime: string, preference: string, duration: number, offset: number) {
  const preferredMinutes = clockToMinutes(preferredTime);
  const departMinutes = preference === "Arrive by"
    ? preferredMinutes - offset - duration
    : preferredMinutes + offset;
  return {
    depart: formatClock(departMinutes),
    arrive: formatClock(departMinutes + duration),
    departMinutes,
  };
}

function busOperatorsFor(from: LocationProfile, to: LocationProfile, localJourney: boolean) {
  const places = `${from.city} ${to.city}`;
  if (!localJourney) return ["Plusliner", "KKKL Express", "Transnasional", "Causeway Link", "Aeroline"];
  if (/Kuala Lumpur|Shah Alam|Klang|Petaling Jaya|Subang Jaya|Putrajaya|Cyberjaya|Kajang/.test(places)) return ["Rapid KL", "Smart Selangor"];
  if (/George Town|Butterworth|Bukit Mertajam/.test(places)) return ["Rapid Penang"];
  if (/Johor Bahru|Muar|Batu Pahat|Kluang/.test(places)) return ["Causeway Link", "myBAS Johor Bahru"];
  if (/Kuching|Sibu|Bintulu|Miri/.test(places)) return ["City Public Link", "Biaramas"];
  if (/Kota Kinabalu|Sandakan|Tawau|Lahad Datu/.test(places)) return ["City Bus Sabah", "Tung Ma Express"];
  return ["myBAS", "Transnasional"];
}

function airportHub(location: LocationProfile) {
  if (location.region === "Sabah") return "Kota Kinabalu airport hub";
  if (location.region === "Sarawak") return location.city === "Miri" ? "Miri airport hub" : "Kuching airport hub";
  if (location.region === "Labuan") return "Labuan airport hub";
  return "Kuala Lumpur airport hub";
}

const taxiProviders = ["Grab", "AirAsia ride", "Local Taxi"] as const;

function taxiProvider(seed: number) {
  return taxiProviders[Math.abs(seed) % taxiProviders.length];
}

export function generateJourneys(fromName: string, toName: string, date: string, preferredTime: string, preference: string): Journey[] {
  const from = resolveLocation(fromName);
  const to = resolveLocation(toName);
  if (!from || !to || from.name === to.name) return [];

  const distance = distanceBetween(from, to);
  const localJourney = distance < 65;
  const seed = stableHash(`${from.name}|${to.name}|${date}`);
  const variation = (seed % 13) - 6;
  const routeKey = `${from.city}-${to.city}`;
  const colour = "bg-[#E8F6F4] text-[#087F8C]";
  const options: Journey[] = [];

  if (from.region !== to.region) {
    const firstTransfer = 45;
    const firstLegDuration = 30 + seed % 21;
    const flightDuration = Math.max(55, Math.round(distance / 620 * 60 + 35));
    const secondTransfer = 50;
    const lastLegDuration = 35;
    const combinedDuration = firstLegDuration + firstTransfer + flightDuration + secondTransfer + lastLegDuration;
    const combinedTimes = generatedTimes(preferredTime, preference, combinedDuration, preference === "Arrive by" ? 20 : 30);
    const firstArrival = combinedTimes.departMinutes + firstLegDuration;
    const flightDeparture = firstArrival + firstTransfer;
    const flightArrival = flightDeparture + flightDuration;
    const lastDeparture = flightArrival + secondTransfer;
    options.push({
      id: stableHash(`${routeKey}-${date}-air-combined`),
      from: from.name,
      to: to.name,
      mode: "Combined",
      icon: "globe",
      color: colour,
      depart: combinedTimes.depart,
      arrive: combinedTimes.arrive,
      duration: formatDuration(combinedDuration),
      durationMinutes: combinedDuration,
      changes: "2 transfers",
      transfers: 2,
      operator: "Ground transfer + air connection",
      price: roundedFare(145 + distance * 0.16 + seed % 35),
      accessible: true,
      accessibility: "Simulated step-free airport assistance and accessible ground transfers",
      seats: 6 + seed % 14,
      services: [
        {
          mode: "Taxi",
          operator: taxiProvider(seed),
          depart: combinedTimes.depart,
          arrive: formatClock(firstArrival),
          detail: `${from.name} to ${airportHub(from)}`,
        },
        {
          mode: "Flight",
          operator: "Domestic air connection",
          depart: formatClock(flightDeparture),
          arrive: formatClock(flightArrival),
          detail: `${airportHub(from)} to ${airportHub(to)}; simulated service only`,
        },
        {
          mode: "Taxi",
          operator: taxiProvider(seed + 1),
          depart: formatClock(lastDeparture),
          arrive: combinedTimes.arrive,
          detail: `${airportHub(to)} to ${to.name}`,
        },
      ],
    });
    const coachFirstLegDuration = 55;
    const coachTransfer = 60;
    const alternativeFlightDuration = flightDuration + 15;
    const alternativeLastTransfer = 55;
    const alternativeLastLegDuration = 45;
    const alternativeDuration = coachFirstLegDuration + coachTransfer + alternativeFlightDuration + alternativeLastTransfer + alternativeLastLegDuration;
    const alternativeTimes = generatedTimes(preferredTime, preference, alternativeDuration, preference === "Arrive by" ? 90 : 120);
    const coachArrival = alternativeTimes.departMinutes + coachFirstLegDuration;
    const alternativeFlightDeparture = coachArrival + coachTransfer;
    const alternativeFlightArrival = alternativeFlightDeparture + alternativeFlightDuration;
    const alternativeLastDeparture = alternativeFlightArrival + alternativeLastTransfer;
    options.push({
      id: stableHash(`${routeKey}-${date}-air-coach`),
      from: from.name,
      to: to.name,
      mode: "Combined",
      icon: "globe",
      color: colour,
      depart: alternativeTimes.depart,
      arrive: alternativeTimes.arrive,
      duration: formatDuration(alternativeDuration),
      durationMinutes: alternativeDuration,
      changes: "2 transfers",
      transfers: 2,
      operator: "Shared airport coach + air connection",
      price: roundedFare(125 + distance * 0.15 + seed % 28),
      accessible: true,
      accessibility: "Simulated accessible coach boarding and airport assistance",
      seats: 9 + seed % 18,
      services: [
        {
          mode: "Bus",
          operator: busOperatorsFor(from, to, false)[seed % 5],
          depart: alternativeTimes.depart,
          arrive: formatClock(coachArrival),
          detail: `${from.name} to ${airportHub(from)}`,
        },
        {
          mode: "Flight",
          operator: "Alternative domestic air connection",
          depart: formatClock(alternativeFlightDeparture),
          arrive: formatClock(alternativeFlightArrival),
          detail: `${airportHub(from)} to ${airportHub(to)}; simulated service only`,
        },
        {
          mode: "Taxi",
          operator: taxiProvider(seed + 2),
          depart: formatClock(alternativeLastDeparture),
          arrive: alternativeTimes.arrive,
          detail: `${airportHub(to)} to ${to.name}`,
        },
      ],
    });
    return options;
  }

  const busDuration = Math.max(35, Math.round(distance / (localJourney ? 42 : 72) * 60 + 20 + variation));
  const busTimes = generatedTimes(preferredTime, preference, busDuration, preference === "Arrive by" ? 10 : 15);
  const busOperators = busOperatorsFor(from, to, localJourney);
  options.push({
    id: stableHash(`${routeKey}-${date}-bus`),
    from: from.name,
    to: to.name,
    mode: "Bus",
    icon: "bus",
    color: colour,
    depart: busTimes.depart,
    arrive: busTimes.arrive,
    duration: formatDuration(busDuration),
    durationMinutes: busDuration,
    changes: "Direct",
    transfers: 0,
    operator: busOperators[seed % busOperators.length],
    price: roundedFare(localJourney ? 3 + distance * 0.11 : 10 + distance * 0.1),
    accessible: seed % 4 !== 0,
    accessibility: seed % 4 !== 0 ? "Low-floor boarding or boarding assistance in this simulation" : "Coach steps simulated; contact staff to request assistance",
    seats: 8 + seed % 21,
  });

  if (from.railAccess && to.railAccess) {
    const trainDuration = Math.max(25, Math.round(distance / (localJourney ? 58 : 108) * 60 + 14 - variation));
    const trainTimes = generatedTimes(preferredTime, preference, trainDuration, preference === "Arrive by" ? 25 : 30);
    const trainOperator = localJourney ? "KTM Komuter" : distance < 420 ? "KTM ETS" : "KTM Intercity";
    options.push({
      id: stableHash(`${routeKey}-${date}-train`),
      from: from.name,
      to: to.name,
      mode: "Train",
      icon: "train",
      color: colour,
      depart: trainTimes.depart,
      arrive: trainTimes.arrive,
      duration: formatDuration(trainDuration),
      durationMinutes: trainDuration,
      changes: distance > 430 ? "1 transfer" : "Direct",
      transfers: distance > 430 ? 1 : 0,
      operator: trainOperator,
      price: roundedFare(4 + distance * (localJourney ? 0.14 : 0.18)),
      accessible: true,
      accessibility: "Simulated step-free access, priority seating and wheelchair spaces",
      seats: 10 + (seed >> 2) % 24,
    });
  }

  const taxiDuration = Math.max(20, Math.round(distance / (localJourney ? 48 : 78) * 60 + 8 + variation));
  const taxiTimes = generatedTimes(preferredTime, preference, taxiDuration, preference === "Arrive by" ? 5 : 8);
  options.push({
    id: stableHash(`${routeKey}-${date}-taxi`),
    from: from.name,
    to: to.name,
    mode: "Taxi",
    icon: "car",
    color: colour,
    depart: taxiTimes.depart,
    arrive: taxiTimes.arrive,
    duration: formatDuration(taxiDuration),
    durationMinutes: taxiDuration,
    changes: "Direct",
    transfers: 0,
    operator: taxiProvider(seed),
    price: roundedFare(8 + distance * (localJourney ? 1.25 : 0.85)),
    accessible: true,
    accessibility: "Wheelchair-accessible vehicle available on request",
    seats: 4,
  });

  const connectionMinutes = 15;
  const combinedDuration = Math.max(55, Math.round(busDuration * 0.88 + connectionMinutes));
  const combinedTimes = generatedTimes(preferredTime, preference, combinedDuration, preference === "Arrive by" ? 40 : 22);
  const firstLegDuration = Math.max(18, Math.round((combinedDuration - connectionMinutes) * 0.28));
  const secondLegDuration = combinedDuration - connectionMinutes - firstLegDuration;
  const interchange = to.city === "George Town" || to.city === "Penang" || from.city === "George Town" || from.city === "Penang"
    ? "Butterworth transport hub"
    : distance > 250 ? "regional coach terminal" : "city interchange";
  const firstLegArrival = combinedTimes.departMinutes + firstLegDuration;
  const secondLegDeparture = firstLegArrival + connectionMinutes;
  options.push({
    id: stableHash(`${routeKey}-${date}-combined`),
    from: from.name,
    to: to.name,
    mode: "Combined",
    icon: "globe",
    color: colour,
    depart: combinedTimes.depart,
    arrive: combinedTimes.arrive,
    duration: formatDuration(combinedDuration),
    durationMinutes: combinedDuration,
    changes: "1 transfer",
    transfers: 1,
    operator: "Local connection + Intercity coach",
    price: roundedFare(7 + distance * 0.12),
    accessible: true,
    accessibility: "Simulated step-free connection and boarding assistance",
    seats: 6 + (seed >> 3) % 15,
    services: [
      {
        mode: localJourney ? "Bus" : "Taxi",
        operator: localJourney ? "Local feeder bus" : taxiProvider(seed + 1),
        depart: combinedTimes.depart,
        arrive: formatClock(firstLegArrival),
        detail: `${from.name} to ${interchange}`,
      },
      {
        mode: "Bus",
        operator: distance > 250 ? "Intercity coach" : "Regional bus",
        depart: formatClock(secondLegDeparture),
        arrive: combinedTimes.arrive,
        detail: `${interchange} to ${to.name} after a ${connectionMinutes}-minute connection`,
      },
    ],
  });

  return options;
}

export function validateSearchInput(from: string, to: string, date: string, time: string, today = new Date()) {
  const errors: Record<string, string> = {};
  const resolvedFrom = resolveLocation(from);
  const resolvedTo = resolveLocation(to);

  if (!from.trim()) errors.from = "Enter an origin.";
  else if (!resolvedFrom) errors.from = "Select a suggested Malaysian location or correct the spelling.";
  if (!to.trim()) errors.to = "Enter a destination.";
  else if (!resolvedTo) errors.to = "Select a suggested Malaysian location or correct the spelling.";
  if (resolvedFrom && resolvedTo && resolvedFrom.name === resolvedTo.name) errors.to = "Origin and destination must be different.";
  if (!date) errors.date = "Choose a travel date.";
  else if (new Date(`${date}T00:00:00`).getTime() < new Date(today).setHours(0, 0, 0, 0)) errors.date = "Choose today or a future travel date.";
  if (!time) errors.time = "Choose a preferred travel time.";

  return errors;
}

const roleLabels: Record<UserRole, string> = {
  passenger: "Passenger",
  operator: "Transport Operator",
  admin: "System Administrator",
  support: "Support Staff",
};

export function roleHome(role?: UserRole): Page {
  if (role === "operator") return "operator";
  if (role === "admin") return "admin";
  if (role === "support") return "support";
  return "home";
}

function AppHeader({ page, session, navigate, onLogout }: {
  page: Page; session: UserSession | null; navigate: (page: Page) => void; onLogout: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const links: { label: string; page: Page }[] = !session
    ? [
        { label: "Plan a journey", page: "home" },
        { label: "Explore", page: "explore" },
        { label: "Help", page: "help" },
      ]
    : session.role === "passenger"
      ? [
          { label: "Plan a journey", page: "home" },
          { label: "Explore", page: "explore" },
          { label: "My bookings", page: "bookings" },
          { label: "Profile", page: "profile" },
          { label: "Help", page: "help" },
        ]
      : session.role === "operator"
        ? [
            { label: "Operator Dashboard", page: "operator" },
            { label: "Service Management", page: "operator-services" },
            { label: "Timetables", page: "operator-timetable" },
            { label: "Reports", page: "operator-reports" },
            { label: "Profile", page: "profile" },
          ]
        : session.role === "admin"
          ? [
              { label: "Admin Dashboard", page: "admin" },
              { label: "Users & Roles", page: "admin-users" },
              { label: "Providers", page: "admin-providers" },
              { label: "Bookings & Payments", page: "admin-records" },
              { label: "Profile", page: "profile" },
            ]
          : [
              { label: "Support Dashboard", page: "support" },
              { label: "Booking & Ticket Lookup", page: "support-lookup" },
              { label: "Customer Support", page: "support-cases" },
              { label: "Profile", page: "profile" },
            ];
  const menuLinks = session?.role === "admin"
    ? [...links, { label: "Payment Testing", page: "admin-payments" as Page }, { label: "Audit Logs & Reports", page: "admin-audit" as Page }]
    : links;

  const go = (destination: Page) => {
    navigate(destination);
    setMenuOpen(false);
  };

  useEffect(() => {
    if (!menuOpen) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) setMenuOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [menuOpen]);

  return (
    <header ref={headerRef} className="relative z-30 border-b border-white/10 bg-[#123047] text-white shadow-sm">
      <div className="mx-auto grid h-20 max-w-7xl grid-cols-[auto_minmax(0,1fr)_auto] items-center px-5 lg:px-8">
        <button onClick={() => go(roleHome(session?.role))} className="flex items-center gap-3 text-left" aria-label="Wayfare home">
          <span className="grid size-10 place-items-center rounded-xl bg-[#087F8C] text-white">
            <Icon name="arrow" className="size-5 -rotate-45" />
          </span>
          <span className="text-xl font-extrabold tracking-[-0.04em]">wayfare</span>
        </button>
        <nav className="hidden min-w-0 items-center justify-center gap-4 overflow-x-auto px-4 text-xs font-semibold md:flex" aria-label="Primary navigation">
          {links.map((link) => (
            <button
              key={`${link.page}-${link.label}`}
              onClick={() => go(link.page)}
              className={`shrink-0 border-b-2 py-7 transition ${page === link.page ? "border-[#28B8B2] text-white" : "border-transparent text-white/65 hover:text-white"}`}
            >
              {link.label}
            </button>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          {session && <span className="hidden text-xs font-semibold text-white/65 lg:block">{session.name} · {roleLabels[session.role]}</span>}
          {!session && <button onClick={() => go("register")} className="hidden rounded-lg px-3 py-2 text-sm font-bold text-white/70 transition hover:bg-white/10 hover:text-white lg:flex">Register</button>}
          <button onClick={session ? () => { onLogout(); setMenuOpen(false); } : () => go("login")} className="hidden items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition hover:bg-white/10 sm:flex">
            {session?.profilePhoto ? <img src={session.profilePhoto} alt="" className="size-7 rounded-full object-cover" /> : <Icon name="user" className="size-4" />}
            {session ? "Log out" : "Sign in"}
          </button>
          <button onClick={() => setMenuOpen(!menuOpen)} className="grid size-10 place-items-center rounded-lg border border-white/25 transition hover:bg-white/10" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} aria-controls="wayfare-menu">
            <Icon name={menuOpen ? "x" : "menu"} />
          </button>
        </div>
      </div>
      {menuOpen && (
        <div id="wayfare-menu" className="absolute right-5 top-20 w-[min(22rem,calc(100vw-2.5rem))] rounded-b-2xl border border-t-0 border-slate-200 bg-white p-4 text-[#123047] shadow-xl lg:right-8">
          <div className="flex flex-col">
            {[...menuLinks, ...(!session ? [{ label: "Sign in", page: "login" as Page }, { label: "Register", page: "register" as Page }] : [])].map((link) => (
              <button key={`${link.page}-${link.label}`} onClick={() => go(link.page)} className="border-b border-[#123047]/10 py-4 text-left text-sm font-bold last:border-0">{link.label}</button>
            ))}
            {session && <button onClick={() => { onLogout(); setMenuOpen(false); }} className="py-4 text-left text-sm font-bold text-red-700">Log out</button>}
          </div>
        </div>
      )}
    </header>
  );
}

function StepHeader({ eyebrow, title, description }: { eyebrow: string; title: string; description?: string }) {
  return (
    <div className="bg-[#123047] text-white">
      <div className="mx-auto max-w-7xl px-5 py-12 lg:px-8 lg:py-16">
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#A7E4DF]">{eyebrow}</p>
        <h1 className="mt-3 text-4xl font-extrabold tracking-[-0.05em] sm:text-5xl">{title}</h1>
        {description && <p className="mt-4 max-w-2xl leading-7 text-white/60">{description}</p>}
      </div>
    </div>
  );
}

function JourneyCard({ journey, from, to, onSelect, onDetails, cta = "Select journey", fareMultiplier = 1, fareLabel = "from", compareSelected, compareDisabled, onToggleCompare }: {
  journey: Journey; from: string; to: string; onSelect: () => void; onDetails?: () => void; cta?: string; fareMultiplier?: number; fareLabel?: string;
  compareSelected?: boolean; compareDisabled?: boolean; onToggleCompare?: () => void;
}) {
  const displayedFare = journey.mode === "Taxi" ? journey.price : journey.price * fareMultiplier;
  const displayedFareLabel = journey.mode === "Taxi" ? "per taxi journey" : fareLabel;
  return (
    <article className="grid gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-[#087F8C]/35 hover:shadow-md md:grid-cols-[0.7fr_1.45fr_0.5fr_auto] md:items-center md:p-6">
      <div className="flex items-center gap-4">
        <span className={`grid size-12 place-items-center rounded-xl ${journey.color}`}><Icon name={journey.icon} /></span>
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#087F8C]">{journey.mode}</p>
          <p className="mt-1 text-sm font-bold">{journey.operator}</p>
        </div>
      </div>
      <div className="flex items-center">
        <div>
          <p className="text-2xl font-extrabold tracking-tight">{journey.depart}</p>
          <p className="max-w-24 truncate text-xs font-semibold text-[#123047]/50">{from}</p>
        </div>
        <div className="mx-4 flex min-w-24 flex-1 items-center">
          <span className="size-2 rounded-full bg-[#123047]" />
          <span className="h-px flex-1 border-t border-dashed border-[#123047]/25" />
          <span className="rounded-full bg-[#F4F7FA] px-2 py-1 text-[10px] font-bold text-[#123047]/55">{journey.duration}</span>
          <span className="h-px flex-1 border-t border-dashed border-[#123047]/25" />
          <span className="size-2 rounded-full bg-[#123047]" />
        </div>
        <div className="text-right">
          <p className="text-2xl font-extrabold tracking-tight">{journey.arrive}</p>
          <p className="max-w-24 truncate text-xs font-semibold text-[#123047]/50">{to}</p>
        </div>
      </div>
      <div className="flex items-center gap-2 text-sm font-bold md:justify-center">
        <Icon name="clock" className="size-4 text-[#123047]/45" />
        {journey.changes}
      </div>
      <div className="flex items-center justify-between gap-5 md:justify-end">
        <div className="text-right">
          <p className="text-xs font-semibold text-[#123047]/45">{displayedFareLabel}</p>
          <p className="text-xl font-extrabold">{formatMoney(displayedFare)}</p>
        </div>
        <div className="flex flex-col gap-2">
          {onDetails && <button onClick={onDetails} className={`${secondaryButton} h-10 px-4`}>View details</button>}
          <button onClick={onSelect} className={`${primaryButton} h-10 px-4`}>{cta}</button>
          {onToggleCompare && (
            <button
              onClick={onToggleCompare}
              disabled={compareDisabled}
              className={`${compareSelected ? primaryButton : secondaryButton} h-10 px-4 disabled:cursor-not-allowed disabled:opacity-45`}
              aria-pressed={compareSelected}
              title={compareDisabled ? "You can compare up to three journeys." : undefined}
            >
              {compareSelected ? <><Icon name="check" className="size-4" />Selected</> : "Add to compare"}
            </button>
          )}
        </div>
      </div>
      {onDetails && (
        <>
          <div className="grid gap-3 border-t border-slate-200 pt-4 text-sm md:col-span-4 sm:grid-cols-3">
            <span className="flex items-center gap-2 text-slate-600"><Icon name="swap" className="size-4 text-[#087F8C]" /><strong className="text-[#123047]">{journey.transfers}</strong> {journey.transfers === 1 ? "transfer" : "transfers"}</span>
            <span className="flex items-center gap-2 text-slate-600"><Icon name="accessibility" className="size-4 text-[#087F8C]" />{journey.accessibility}</span>
            {journey.seats !== undefined && <span className={`flex items-center gap-2 font-bold ${journey.seats <= 5 ? "text-amber-700" : "text-slate-600"}`}><Icon name="user" className="size-4" />{journey.mode === "Taxi" ? `${Math.min(4, journey.seats)} passenger capacity` : `${journey.seats} seats remaining`}</span>}
          </div>
          {journey.services && <p className="rounded-xl bg-[#E8F6F4] px-4 py-3 text-sm text-[#123047] md:col-span-4"><strong>Connection:</strong> {journey.services.map((service) => `${service.mode} with ${service.operator} (${service.depart}–${service.arrive})`).join(" · ")}</p>}
        </>
      )}
    </article>
  );
}

function managedServiceJourney(service: ManagedService): Journey {
  const rawDuration = clockToMinutes(service.arrive) - clockToMinutes(service.depart);
  const durationMinutes = rawDuration > 0 ? rawDuration : rawDuration + 1440;
  const transfers = service.stops.trim() ? service.stops.split(",").filter(Boolean).length : 0;
  return {
    id: stableHash(service.id),
    from: service.origin,
    to: service.destination,
    mode: service.mode,
    icon: service.mode === "Train" ? "train" : service.mode === "Bus" ? "bus" : service.mode === "Taxi" ? "car" : "globe",
    color: "bg-[#E8F6F4] text-[#087F8C]",
    depart: service.depart,
    arrive: service.arrive,
    duration: formatDuration(durationMinutes),
    durationMinutes,
    changes: transfers ? `${transfers} ${transfers === 1 ? "transfer" : "transfers"}` : "Direct",
    transfers,
    operator: service.provider,
    price: service.fare,
    accessible: service.accessible,
    accessibility: service.accessible ? "Accessible boarding is available for this service" : "Contact the provider to request assistance",
    seats: service.capacity,
    baseSeats: service.capacity,
  };
}

function HomePage({
  from, setFrom, to, setTo, date, setDate, time, setTime, timePreference, setTimePreference, passengers, setPassengers,
  activeMode, setActiveMode, accessibilityRequired, setAccessibilityRequired, favourites, favouriteMessage,
  onSaveFavourite, onUseFavourite, onRemoveFavourite, onSearch, onSelect, errors,
}: {
  from: string; setFrom: (value: string) => void; to: string; setTo: (value: string) => void;
  date: string; setDate: (value: string) => void; time: string; setTime: (value: string) => void;
  timePreference: string; setTimePreference: (value: string) => void; passengers: number; setPassengers: (value: number) => void;
  activeMode: string; setActiveMode: (value: string) => void; accessibilityRequired: boolean; setAccessibilityRequired: (value: boolean) => void;
  favourites: FavouriteRoute[]; favouriteMessage: string; onSaveFavourite: () => void; onUseFavourite: (route: FavouriteRoute) => void;
  onRemoveFavourite: (id: number) => void; onSearch: () => void; onSelect: (journey: Journey) => void;
  errors: Record<string, string>;
}) {
  const swapLocations = () => {
    const currentFrom = from;
    setFrom(to);
    setTo(currentFrom);
  };

  return (
    <>
      <section className="bg-[#123047] text-white">
        <div className="mx-auto grid max-w-7xl lg:grid-cols-[1.15fr_0.85fr]">
          <div className="flex flex-col justify-center px-5 py-14 lg:px-8 lg:py-20">
            <p className="mb-6 flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.18em] text-[#A7E4DF]">
              <span className="h-px w-8 bg-[#A7E4DF]" />One journey. Every connection.
            </p>
            <h1 className="max-w-3xl text-5xl font-extrabold leading-[0.96] tracking-[-0.055em] sm:text-6xl lg:text-7xl">
              Going somewhere?<span className="block font-serif font-normal italic text-[#A7E4DF]">We’ll get you there.</span>
            </h1>
            <p className="mt-7 max-w-xl text-base leading-7 text-white/65">Compare, book and manage trains, buses and taxis in one simple place. No switching apps, no hidden surprises.</p>
          </div>
          <div className="relative min-h-72 overflow-hidden lg:min-h-full">
            <img src="/malaysia-public-transport.jpg" alt="Malaysian public transport travelling through central Kuala Lumpur" className="absolute inset-0 h-full w-full object-cover object-center" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#123047] via-[#123047]/25 to-transparent" />
            <div className="absolute bottom-6 right-6 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-[#123047] shadow-lg">1 app · 100+ operators</div>
          </div>
        </div>
      </section>

      <section className="relative z-10 mx-auto -mt-px max-w-7xl px-5 lg:px-8">
        <div className="rounded-b-[2rem] bg-white p-4 shadow-[0_20px_60px_rgba(11,31,42,0.12)] sm:p-6">
          <div className="mb-5 flex gap-1 overflow-x-auto border-b border-[#123047]/10">
            {modes.map((mode) => (
              <button key={mode.label} onClick={() => setActiveMode(mode.label)} className={`flex shrink-0 items-center gap-2 border-b-2 px-4 pb-4 pt-1 text-sm font-bold transition ${activeMode === mode.label ? "border-[#087F8C] text-[#087F8C]" : "border-transparent text-slate-500 hover:text-[#123047]"}`}>
                <Icon name={mode.icon} className="size-4" />{mode.label}
              </button>
            ))}
          </div>
          <div className="grid gap-3 lg:grid-cols-[1fr_auto_1fr] lg:items-end">
            <label className="block">
              <span className="mb-2 block text-xs font-extrabold uppercase tracking-[0.12em] text-[#123047]/50">Origin</span>
              <span className={`flex h-14 items-center gap-3 rounded-xl border bg-white px-4 transition focus-within:ring-2 focus-within:ring-[#087F8C]/15 ${errors.from ? "border-red-500" : "border-slate-300 focus-within:border-[#087F8C]"}`}>
                <Icon name="location" className="size-5 text-[#123047]/50" /><input list="malaysian-locations" value={from} onChange={(event) => setFrom(event.target.value)} className="min-w-0 flex-1 bg-transparent font-bold outline-none" placeholder="Search Malaysian locations" aria-describedby={errors.from ? "from-error" : undefined} />
              </span>
              {errors.from && <p id="from-error" className="mt-1 text-xs font-semibold text-red-600">{errors.from}</p>}
            </label>
            <button onClick={swapLocations} className="mb-1 grid size-11 place-items-center rounded-xl border border-slate-300 transition hover:border-[#087F8C] hover:bg-[#E8F6F4] hover:text-[#087F8C]" aria-label="Swap origin and destination"><Icon name="swap" className="size-4" /></button>
            <label className="block">
              <span className="mb-2 block text-xs font-extrabold uppercase tracking-[0.12em] text-[#123047]/50">Destination</span>
              <span className={`flex h-14 items-center gap-3 rounded-xl border bg-white px-4 transition focus-within:ring-2 focus-within:ring-[#087F8C]/15 ${errors.to ? "border-red-500" : "border-slate-300 focus-within:border-[#087F8C]"}`}>
                <Icon name="location" className="size-5 text-[#123047]/50" /><input list="malaysian-locations" value={to} onChange={(event) => setTo(event.target.value)} className="min-w-0 flex-1 bg-transparent font-bold outline-none" placeholder="Search Malaysian locations" aria-describedby={errors.to ? "to-error" : undefined} />
              </span>
              {errors.to && <p id="to-error" className="mt-1 text-xs font-semibold text-red-600">{errors.to}</p>}
            </label>
            <datalist id="malaysian-locations">
              {malaysiaLocationSuggestions.map((suggestion) => <option key={`${suggestion.value}-${suggestion.label}`} value={suggestion.value} label={suggestion.label} />)}
            </datalist>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[0.8fr_0.65fr_0.9fr_0.65fr_auto] lg:items-end">
            <label>
              <span className="mb-2 block text-xs font-extrabold uppercase tracking-[0.12em] text-[#123047]/50">Time preference</span>
              <select value={timePreference} onChange={(event) => setTimePreference(event.target.value)} className={fieldClass}>
                <option value="Depart after">Depart after</option>
                <option value="Arrive by">Arrive by</option>
              </select>
            </label>
            <label>
              <span className="mb-2 block text-xs font-extrabold uppercase tracking-[0.12em] text-[#123047]/50">Preferred time</span>
              <span className={`flex h-14 items-center gap-3 rounded-xl border bg-white px-4 transition ${errors.time ? "border-red-500" : "border-slate-300 focus-within:border-[#087F8C] focus-within:ring-2 focus-within:ring-[#087F8C]/15"}`}>
                <Icon name="clock" className="size-5 text-slate-500" /><input type="time" value={time} onChange={(event) => setTime(event.target.value)} className="min-w-0 flex-1 bg-transparent text-sm font-bold outline-none" />
              </span>
              {errors.time && <p className="mt-1 text-xs font-semibold text-red-600">{errors.time}</p>}
            </label>
            <label>
              <span className="mb-2 block text-xs font-extrabold uppercase tracking-[0.12em] text-[#123047]/50">Travel date</span>
              <span className={`flex h-14 items-center gap-3 rounded-xl border bg-white px-4 transition focus-within:ring-2 focus-within:ring-[#087F8C]/15 ${errors.date ? "border-red-500" : "border-slate-300 focus-within:border-[#087F8C]"}`}>
                <Icon name="calendar" className="size-5 text-slate-500" /><input type="date" value={date} onChange={(event) => setDate(event.target.value)} className="min-w-0 flex-1 bg-transparent text-sm font-bold outline-none" />
              </span>
              {errors.date && <p className="mt-1 text-xs font-semibold text-red-600">{errors.date}</p>}
            </label>
            <label>
              <span className="mb-2 block text-xs font-extrabold uppercase tracking-[0.12em] text-[#123047]/50">Passengers</span>
              <select value={passengers} onChange={(event) => setPassengers(Number(event.target.value))} className={fieldClass} aria-label="Passenger count">
                {[1, 2, 3, 4, 5, 6].map((count) => <option key={count} value={count}>{count} {count === 1 ? "passenger" : "passengers"}</option>)}
              </select>
            </label>
            <button onClick={onSearch} className="flex h-14 items-center justify-center gap-2 rounded-xl bg-[#087F8C] px-7 font-extrabold text-white shadow-sm transition hover:bg-[#066E79] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087F8C]">
              <Icon name="search" className="size-5" />Search journey
            </button>
          </div>
          <div className="mt-5 flex flex-col gap-4 border-t border-slate-200 pt-5 lg:flex-row lg:items-center lg:justify-between">
            <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-[#E8F6F4] px-4 py-3 text-sm font-bold">
              <input type="checkbox" checked={accessibilityRequired} onChange={(event) => setAccessibilityRequired(event.target.checked)} className="size-4 accent-[#087F8C]" />
              <Icon name="accessibility" className="size-5 text-[#087F8C]" />Only show journeys with accessible travel options
            </label>
            <button onClick={onSaveFavourite} className={`${secondaryButton} shrink-0`}><Icon name="heart" className="size-4 text-[#087F8C]" />Save this route</button>
          </div>
          {(favourites.length > 0 || favouriteMessage) && (
            <div className="mt-4 rounded-xl border border-slate-200 bg-[#F4F7FA] p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-2 text-xs font-extrabold uppercase tracking-[0.12em] text-slate-500">Favourite routes</span>
                {favourites.map((route) => (
                  <span key={route.id} className="inline-flex items-center overflow-hidden rounded-full border border-slate-200 bg-white">
                    <button onClick={() => onUseFavourite(route)} className="px-3 py-2 text-sm font-bold hover:bg-[#E8F6F4]">{route.from} to {route.to}</button>
                    <button onClick={() => onRemoveFavourite(route.id)} className="border-l border-slate-200 p-2 text-slate-500 hover:bg-red-50 hover:text-red-700" aria-label={`Remove ${route.from} to ${route.to} from favourites`}><Icon name="x" className="size-4" /></button>
                  </span>
                ))}
              </div>
              {favouriteMessage && <p className="mt-2 text-xs font-semibold text-[#087F8C]" role="status">{favouriteMessage}</p>}
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-14 lg:px-8 lg:py-20">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div><p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#123047]/45">Recommended journeys</p><h2 className="mt-2 text-3xl font-extrabold tracking-[-0.04em]">Travel smarter, not harder</h2></div>
          <button onClick={onSearch} className="hidden items-center gap-2 text-sm font-extrabold sm:flex">View all options <Icon name="arrow" className="size-4" /></button>
        </div>
        <div className="grid gap-4">
          {journeys.slice(0, 3).map((journey) => <JourneyCard key={journey.id} journey={journey} from={journey.from} to={journey.to} onSelect={() => onSelect(journey)} cta="Book now" />)}
        </div>
      </section>
      <Stats />
    </>
  );
}

function ResultsPage({ from, to, date, time, timePreference, passengers, accessibilityRequired, activeMode, setActiveMode, managedServices, records, comparedJourneys, onToggleCompare, onCompare, onSelect, onDetails, onEdit }: {
  from: string; to: string; date: string; time: string; timePreference: string; passengers: number; accessibilityRequired: boolean;
  activeMode: string; setActiveMode: (value: string) => void; managedServices: ManagedService[]; records: BookingRecord[]; comparedJourneys: Journey[]; onToggleCompare: (journey: Journey) => void;
  onCompare: () => void; onSelect: (journey: Journey) => void; onDetails: (journey: Journey) => void; onEdit: () => void;
}) {
  const [sort, setSort] = useState("recommended");
  const generatedJourneys = useMemo(
    () => [
      ...generateJourneys(from, to, date, time, timePreference),
      ...managedServices
        .filter((service) => service.origin === from && service.destination === to && (service.status === "Active" || service.status === "Delayed"))
        .map(managedServiceJourney),
    ].map((journey) => journeyWithAvailability(journey, date, records)),
    [date, from, managedServices, records, time, timePreference, to],
  );
  const visibleJourneys = useMemo(() => {
    const filtered = generatedJourneys.filter((journey) => {
      const matchesMode = activeMode === "All modes" || journey.mode === activeMode;
      const matchesAccessibility = !accessibilityRequired || journey.accessible;
      return matchesMode && matchesAccessibility;
    });
    return [...filtered].sort((a, b) => sort === "price" ? a.price - b.price : sort === "duration" ? a.durationMinutes - b.durationMinutes : a.id - b.id);
  }, [accessibilityRequired, activeMode, generatedJourneys, sort]);

  return (
    <>
      <StepHeader eyebrow={`${visibleJourneys.length} journeys found`} title={`${from} to ${to}`} description={`${new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })} · ${timePreference} ${time} · ${passengers} ${passengers === 1 ? "passenger" : "passengers"}${accessibilityRequired ? " · Accessible options only" : ""}`} />
      <section className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
        <p className="mb-5 rounded-xl bg-[#E8F6F4] px-4 py-3 text-sm font-semibold text-[#123047]">Schedules, fares, seats and accessibility details are illustrative estimates and are not live or guaranteed.</p>
        <div className="mb-5 flex flex-col justify-between gap-4 rounded-2xl border border-[#087F8C]/20 bg-[#E8F6F4] p-4 sm:flex-row sm:items-center">
          <div>
            <p className="font-extrabold">{comparedJourneys.length} of 3 journeys selected</p>
            <p className="mt-1 text-sm text-slate-600">{comparedJourneys.length < 2 ? "Select at least two options to compare them side by side." : "Your selected options are ready to compare."}</p>
          </div>
          <button onClick={onCompare} disabled={comparedJourneys.length < 2} className={`${primaryButton} shrink-0 disabled:cursor-not-allowed disabled:opacity-45`}>Compare Journeys <Icon name="arrow" className="size-4" /></button>
        </div>
        <div className="mb-7 flex flex-col justify-between gap-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
          <div className="flex flex-wrap gap-2">
            {modes.map((mode) => <button key={mode.label} onClick={() => setActiveMode(mode.label)} className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition ${activeMode === mode.label ? "bg-[#087F8C] text-white" : "bg-[#F4F7FA] hover:bg-[#E8F6F4]"}`}><Icon name={mode.icon} className="size-4" />{mode.label}</button>)}
          </div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-sm font-bold">Sort by
              <select value={sort} onChange={(event) => setSort(event.target.value)} className="rounded-full border border-[#123047]/15 bg-white px-4 py-2 outline-none">
                <option value="recommended">Recommended</option><option value="price">Lowest price</option><option value="duration">Shortest duration</option>
              </select>
            </label>
            <button onClick={onEdit} className="text-sm font-extrabold underline underline-offset-4">Edit search</button>
          </div>
        </div>
        {visibleJourneys.length ? (
          <div className="grid gap-4">{visibleJourneys.map((journey) => {
            const compareSelected = comparedJourneys.some((selected) => selected.id === journey.id);
            return <JourneyCard key={journey.id} journey={journey} from={from} to={to} onSelect={() => onSelect(journey)} onDetails={() => onDetails(journey)} fareMultiplier={passengers} fareLabel={passengers === 1 ? "per passenger" : `for ${passengers} passengers`} compareSelected={compareSelected} compareDisabled={!compareSelected && comparedJourneys.length >= 3} onToggleCompare={() => onToggleCompare(journey)} />;
          })}</div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm"><span className="mx-auto grid size-12 place-items-center rounded-full bg-[#E8F6F4] text-[#087F8C]"><Icon name="search" /></span><p className="mt-4 text-xl font-extrabold">No generated journeys match these filters.</p><p className="mt-2 text-sm text-slate-600">{activeMode === "Train" ? "A plausible train-only option cannot be simulated for these locations. Try a combined journey or another mode." : "Try showing all transport modes or modify your accessibility preference and search again."}</p><div className="mt-5 flex flex-wrap justify-center gap-3"><button onClick={() => setActiveMode("All modes")} className={secondaryButton}>Show all modes</button><button onClick={onEdit} className={primaryButton}>Modify search</button></div></div>
        )}
      </section>
    </>
  );
}

function ComparisonPage({ journeys, from, to, date, passengers, onRemove, onBack, onBook }: {
  journeys: Journey[]; from: string; to: string; date: string; passengers: number;
  onRemove: (journey: Journey) => void; onBack: () => void; onBook: (journey: Journey) => void;
}) {
  return (
    <>
      <StepHeader eyebrow={`${journeys.length} journeys selected`} title="Compare journeys" description={`${from} to ${to} · ${new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}`} />
      <section className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div><p className="font-extrabold">Side-by-side comparison</p><p className="mt-1 text-sm text-slate-600">Fares shown are estimated totals for {passengers} {passengers === 1 ? "passenger" : "passengers"}.</p></div>
          <button onClick={onBack} className={secondaryButton}><Icon name="arrow" className="size-4 rotate-180" />Back to results</button>
        </div>
        {journeys.length >= 2 ? (
          <div className={`grid gap-5 ${journeys.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3"}`}>
            {journeys.map((journey) => (
              <article key={journey.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-start justify-between gap-4">
                  <span className={`grid size-12 place-items-center rounded-xl ${journey.color}`}><Icon name={journey.icon} /></span>
                  <button onClick={() => onRemove(journey)} className="grid size-9 place-items-center rounded-lg border border-slate-200 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700" aria-label={`Remove ${journey.operator} from comparison`}><Icon name="x" className="size-4" /></button>
                </div>
                <p className="mt-5 text-xs font-extrabold uppercase tracking-[0.12em] text-[#087F8C]">{journey.mode}</p>
                <h2 className="mt-2 text-xl font-extrabold">{journey.operator}</h2>
                <div className="mt-6 grid grid-cols-2 gap-3 rounded-xl bg-[#F4F7FA] p-4">
                  <div><p className="text-xs font-bold text-slate-500">Departs</p><p className="mt-1 text-xl font-extrabold">{journey.depart}</p></div>
                  <div className="text-right"><p className="text-xs font-bold text-slate-500">Arrives</p><p className="mt-1 text-xl font-extrabold">{journey.arrive}</p></div>
                </div>
                <dl className="mt-5 grid gap-3 text-sm">
                  <div className="flex justify-between gap-3"><dt className="text-slate-600">Duration</dt><dd className="font-extrabold">{journey.duration}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-slate-600">Transfers</dt><dd className="font-extrabold">{journey.transfers}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-slate-600">Total fare</dt><dd className="font-extrabold">{formatMoney(journey.mode === "Taxi" ? journey.price : journey.price * passengers)}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-slate-600">Availability</dt><dd className={`text-right font-extrabold ${(journey.seats ?? 99) <= 5 ? "text-amber-700" : ""}`}>{journey.seats === undefined ? "Available" : `${journey.seats} seats`}</dd></div>
                </dl>
                <div className={`mt-5 rounded-xl p-4 text-sm ${journey.accessible ? "bg-[#E8F6F4]" : "bg-amber-50"}`}><p className="font-extrabold">Accessibility</p><p className="mt-1 leading-6 text-slate-600">{journey.accessibility}</p></div>
                <button onClick={() => onBook(journey)} className={`${primaryButton} mt-6 w-full`}>Book Now <Icon name="arrow" className="size-4" /></button>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm"><p className="text-xl font-extrabold">Choose another journey to continue comparing.</p><p className="mt-2 text-sm text-slate-600">A comparison needs at least two options.</p><button onClick={onBack} className={`${primaryButton} mx-auto mt-6`}>Return to results</button></div>
        )}
      </section>
    </>
  );
}

function JourneyDetailsPage({ journey, from, to, date, time, timePreference, passengers, accessibilityRequired, onBack, onSelect }: {
  journey: Journey; from: string; to: string; date: string; time: string; timePreference: string; passengers: number;
  accessibilityRequired: boolean; onBack: () => void; onSelect: () => void;
}) {
  return (
    <>
      <StepHeader eyebrow="Journey details" title={`${from} to ${to}`} description={`${new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })} · ${timePreference} ${time} · ${passengers} ${passengers === 1 ? "passenger" : "passengers"}`} />
      <section className="mx-auto grid max-w-7xl gap-8 px-5 py-10 lg:grid-cols-[1fr_0.55fr] lg:px-8">
        <div className="space-y-5">
          <JourneySummary journey={journey} from={from} to={to} date={date} />
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#087F8C]">Itinerary</p>
                <h2 className="mt-2 text-2xl font-extrabold">{journey.operator}</h2>
              </div>
              <span className="rounded-full bg-[#E8F6F4] px-3 py-1 text-xs font-bold text-[#087F8C]">{journey.mode} · {journey.changes}</span>
            </div>
            {journey.services ? (
              <div className="mt-6 grid gap-4">
                {journey.services.map((service, index) => (
                  <div key={`${service.operator}-${service.depart}`} className="grid gap-4 rounded-xl border border-slate-200 p-4 sm:grid-cols-[auto_1fr_auto] sm:items-center">
                    <span className="grid size-10 place-items-center rounded-lg bg-[#E8F6F4] text-[#087F8C]"><Icon name={service.mode === "Train" ? "train" : service.mode === "Bus" ? "bus" : service.mode === "Taxi" ? "car" : "globe"} /></span>
                    <div><p className="font-extrabold">{index + 1}. {service.mode} · {service.operator}</p><p className="mt-1 text-sm text-slate-600">{service.detail}</p></div>
                    <p className="font-extrabold">{service.depart}–{service.arrive}</p>
                  </div>
                ))}
                <p className="rounded-xl bg-[#E8F6F4] p-4 text-sm font-bold text-[#123047]">Transfer details are included in the estimated duration. Follow signs at each simulated interchange and allow time to reach the next departure point.</p>
              </div>
            ) : (
              <div className="mt-6 rounded-xl bg-[#F4F7FA] p-4"><p className="font-extrabold">Direct or single-service itinerary</p><p className="mt-1 text-sm text-slate-600">Travel with {journey.operator} from {from} to {to}. {journey.changes === "Direct" ? "No transfers are required." : `${journey.transfers} transfer is included.`}</p></div>
            )}
          </div>
        </div>
        <aside className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-slate-500">Journey summary</p>
            <dl className="mt-5 grid gap-4 text-sm">
              <div className="flex justify-between gap-4"><dt className="text-slate-600">Estimated duration</dt><dd className="font-extrabold">{journey.duration}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-slate-600">Transfers</dt><dd className="font-extrabold">{journey.transfers}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-slate-600">Estimated fare for {passengers}</dt><dd className="font-extrabold">{formatMoney(journey.mode === "Taxi" ? journey.price : journey.price * passengers)}</dd></div>
              {journey.seats !== undefined && <div className="flex justify-between gap-4"><dt className="text-slate-600">Seat availability</dt><dd className={journey.seats <= 5 ? "font-extrabold text-amber-700" : "font-extrabold"}>{journey.seats} remaining</dd></div>}
            </dl>
          </div>
          <div className={`rounded-2xl border p-6 ${journey.accessible ? "border-[#087F8C]/25 bg-[#E8F6F4]" : "border-amber-300 bg-amber-50"}`}>
            <div className="flex gap-3"><Icon name="accessibility" className={`mt-0.5 size-5 shrink-0 ${journey.accessible ? "text-[#087F8C]" : "text-amber-700"}`} /><div><p className="font-extrabold">Accessibility information</p><p className="mt-1 text-sm leading-6 text-slate-700">{journey.accessibility}</p>{accessibilityRequired && <p className="mt-2 text-xs font-bold">Matches your accessibility preference.</p>}</div></div>
          </div>
          <button onClick={onSelect} className={`${primaryButton} w-full`}>Select journey <Icon name="arrow" className="size-4" /></button>
          <button onClick={onBack} className={`${secondaryButton} w-full`}>Back to results</button>
        </aside>
      </section>
    </>
  );
}

function JourneySummary({ journey, from, to, date }: { journey: Journey; from: string; to: string; date: string }) {
  return (
    <div className="rounded-2xl bg-[#123047] p-6 text-white">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-sm font-bold"><Icon name={journey.icon} />{journey.operator}</span>
        <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold">{journey.mode}</span>
      </div>
      <div className="my-7 flex items-center">
        <div><p className="text-3xl font-extrabold">{journey.depart}</p><p className="mt-1 text-sm text-white/55">{from}</p></div>
        <div className="mx-4 flex flex-1 items-center"><span className="size-2 rounded-full bg-[#A7E4DF]" /><span className="h-px flex-1 bg-white/20" /><span className="px-2 text-xs font-bold text-white/65">{journey.duration}</span><span className="h-px flex-1 bg-white/20" /><span className="size-2 rounded-full bg-[#A7E4DF]" /></div>
        <div className="text-right"><p className="text-3xl font-extrabold">{journey.arrive}</p><p className="mt-1 text-sm text-white/55">{to}</p></div>
      </div>
      <div className="flex justify-between border-t border-white/10 pt-4 text-sm"><span className="text-white/55">{new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</span><span className="font-bold">{journey.changes}</span></div>
    </div>
  );
}

function BookingPage({ journey, from, to, date, initialPassengers, booking, setBooking, total, alternatives, onAlternative, onBack, onContinue }: {
  journey: Journey; from: string; to: string; date: string; initialPassengers: number; booking: Booking; setBooking: (booking: Booking) => void; total: number;
  alternatives: Journey[]; onAlternative: (journey: Journey) => void; onBack: () => void; onContinue: () => void;
}) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const count = booking.adult + booking.student + booking.elderly;
  const taxiCapacity = journey.mode === "Taxi" ? Math.min(4, Math.max(0, journey.seats ?? journey.baseSeats ?? 4)) : undefined;
  const available = hasAvailability(journey, booking);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!booking.name.trim()) nextErrors.name = "Enter the lead passenger’s full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(booking.email)) nextErrors.email = "Enter a valid email address.";
    if (count < 1) nextErrors.count = "Add at least one passenger.";
    if (journey.mode === "Taxi" && count > (taxiCapacity ?? 4)) nextErrors.count = `A taxi booking can include up to ${taxiCapacity ?? 4} passengers.`;
    if (!hasAvailability(journey, booking)) nextErrors.availability = `Only ${journey.seats ?? 0} seats remain for this service. Choose another journey or reduce the passenger count.`;
    setErrors(nextErrors);
    if (!Object.keys(nextErrors).length) onContinue();
  };
  const updateCount = (key: "adult" | "student" | "elderly", value: number) => setBooking({ ...booking, [key]: Math.max(0, value) });
  const updateTaxiCount = (value: number) => setBooking({ ...booking, adult: Math.min(taxiCapacity ?? 4, Math.max(1, value)), student: 0, elderly: 0 });

  return (
    <>
      <StepHeader eyebrow="Step 1 of 2" title="Passenger details" description={`Your search was for ${initialPassengers} ${initialPassengers === 1 ? "passenger" : "passengers"}. Confirm the fare categories below.`} />
      <section className="mx-auto grid max-w-7xl gap-8 px-5 py-10 lg:grid-cols-[1fr_0.7fr] lg:px-8">
        <form onSubmit={submit} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8" noValidate>
          <h2 className="text-2xl font-extrabold tracking-[-0.03em]">Who is travelling?</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <label><span className="mb-2 block text-sm font-bold">Lead passenger name</span><input value={booking.name} onChange={(event) => setBooking({ ...booking, name: event.target.value })} className={`${fieldClass} ${errors.name ? "border-red-500" : ""}`} placeholder="e.g. Alex Morgan" />{errors.name && <p className="mt-1 text-xs font-semibold text-red-600">{errors.name}</p>}</label>
            <label><span className="mb-2 block text-sm font-bold">Email address</span><input type="email" value={booking.email} onChange={(event) => setBooking({ ...booking, email: event.target.value })} className={`${fieldClass} ${errors.email ? "border-red-500" : ""}`} placeholder="alex@example.com" />{errors.email && <p className="mt-1 text-xs font-semibold text-red-600">{errors.email}</p>}</label>
          </div>
          <div className="mt-8 border-t border-[#123047]/10 pt-7">
            <p className="text-sm font-extrabold">{journey.mode === "Taxi" ? "Taxi passengers" : "Passenger fare categories"}</p>
            {journey.mode === "Taxi" ? <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-200 p-4"><div><p className="font-extrabold">Total passengers</p><p className="text-xs text-[#123047]/50">Includes the lead passenger · maximum {taxiCapacity ?? 4}</p></div><div className="flex items-center gap-3"><button type="button" onClick={() => updateTaxiCount(count - 1)} className="grid size-9 place-items-center rounded-lg border border-slate-300 font-bold">−</button><span className="w-5 text-center font-extrabold">{count}</span><button type="button" onClick={() => updateTaxiCount(count + 1)} disabled={count >= (taxiCapacity ?? 4)} className="grid size-9 place-items-center rounded-lg border border-slate-300 font-bold disabled:cursor-not-allowed disabled:opacity-40">+</button></div></div> : <div className="mt-4 grid gap-3">
              {[
                { key: "adult" as const, label: "Adult", note: "Standard fare", value: booking.adult, fare: journey.price },
                { key: "student" as const, label: "Student", note: "25% indicative concession", value: booking.student, fare: journey.price * 0.75 },
                { key: "elderly" as const, label: "Senior citizen", note: "35% indicative concession", value: booking.elderly, fare: journey.price * 0.65 },
              ].map((category) => (
                <div key={category.key} className="flex items-center justify-between rounded-xl border border-slate-200 p-4 transition hover:border-[#087F8C]/40">
                  <div><p className="font-extrabold">{category.label}</p><p className="text-xs text-[#123047]/50">{category.note} · {formatMoney(category.fare)} each</p></div>
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => updateCount(category.key, category.value - 1)} className="grid size-9 place-items-center rounded-lg border border-slate-300 font-bold transition hover:border-[#087F8C] hover:bg-[#E8F6F4] hover:text-[#087F8C]" aria-label={`Remove ${category.label}`}>−</button>
                    <span className="w-5 text-center font-extrabold">{category.value}</span>
                    <button type="button" onClick={() => updateCount(category.key, category.value + 1)} className="grid size-9 place-items-center rounded-lg border border-slate-300 font-bold transition hover:border-[#087F8C] hover:bg-[#E8F6F4] hover:text-[#087F8C]" aria-label={`Add ${category.label}`}>+</button>
                  </div>
                </div>
              ))}
            </div>}
            {errors.count && <p className="mt-2 text-xs font-semibold text-red-600">{errors.count}</p>}
          </div>
          <div className={`mt-6 rounded-xl border p-4 ${available ? "border-green-200 bg-green-50" : "border-amber-300 bg-amber-50"}`} role="status">
            <p className={`font-extrabold ${available ? "text-green-800" : "text-amber-900"}`}>{available ? "Service available" : "Not enough availability"}</p>
            <p className="mt-1 text-sm text-slate-700">{journey.mode === "Taxi" ? available ? `This taxi has capacity for ${taxiCapacity} passengers. The flat journey fare does not change with passenger count.` : `This taxi has capacity for ${taxiCapacity} passengers, but you selected ${count}.` : available ? `${journey.seats ?? "Enough"} seats are available for ${count} ${count === 1 ? "passenger" : "passengers"}. Availability is checked again before payment.` : `This service has ${journey.seats ?? 0} seats remaining, but you selected ${count} passengers.`}</p>
            {errors.availability && <p className="mt-2 text-sm font-semibold text-red-700">{errors.availability}</p>}
          </div>
          <div className="mt-8 flex items-center justify-between">
            <button type="button" onClick={onBack} className="text-sm font-extrabold underline underline-offset-4">Back to results</button>
            <button type="submit" className={primaryButton}>Continue to payment <Icon name="arrow" className="size-4" /></button>
          </div>
        </form>
        <aside>
          <JourneySummary journey={journey} from={from} to={to} date={date} />
          {journey.mode === "Taxi" ? <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><dl className="grid gap-3 text-sm"><div className="flex justify-between"><dt>Taxi journey fare</dt><dd className="font-extrabold">{formatMoney(journey.price)}</dd></div><div className="flex justify-between"><dt>Passengers</dt><dd className="font-extrabold">{count}</dd></div><div className="flex justify-between"><dt>Taxi capacity</dt><dd className="font-extrabold">{taxiCapacity}</dd></div><div className="flex justify-between border-t border-slate-200 pt-3"><dt className="font-bold">Total payable</dt><dd className="text-2xl font-extrabold">{formatMoney(total)}</dd></div><div className="flex justify-between text-slate-500"><dt>Equivalent per passenger</dt><dd>{formatMoney(total / count)}</dd></div></dl></div> : <div className="mt-4 flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><div><p className="text-sm font-bold text-slate-500">{count} {count === 1 ? "passenger" : "passengers"}</p><p className="mt-1 text-sm">Total fare</p></div><p className="text-3xl font-extrabold">{formatMoney(total)}</p></div>}
          {!available && alternatives.length > 0 && (
            <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="font-extrabold">Available alternatives</p>
              <p className="mt-1 text-sm text-slate-600">These services have enough capacity.</p>
              <div className="mt-4 grid gap-2">
                {alternatives.slice(0, 3).map((alternative) => (
                  <button key={alternative.id} onClick={() => onAlternative(alternative)} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-left transition hover:border-[#087F8C] hover:bg-[#E8F6F4]">
                    <span><strong className="block text-sm">{alternative.depart} · {alternative.mode}</strong><span className="text-xs text-slate-600">{alternative.operator} · {alternative.seats} seats</span></span>
                    <span className="text-sm font-extrabold">{formatMoney(alternative.price)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>
      </section>
    </>
  );
}

function PaymentPage({ journey, from, to, date, booking, total, checkoutId, currentAttempt, onBack, consumeOutcome, onPay }: {
  journey: Journey; from: string; to: string; date: string; booking: Booking; total: number; checkoutId: string; onBack: () => void;
  currentAttempt?: PaymentAttempt; consumeOutcome: () => { outcome: MockPaymentOutcome; resolution: "success" | "failed" };
  onPay: (checkoutId: string, paymentMethod: string, outcome: MockPaymentOutcome, resolution: "success" | "failed") => BookingRecord | null;
}) {
  const count = booking.adult + booking.student + booking.elderly;
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState("");
  const [method, setMethod] = useState("");
  const [methodDetail, setMethodDetail] = useState("");
  const [status, setStatus] = useState<"ready" | "successful" | "failed" | "pending" | "processing">("ready");
  const processingRef = useRef(false);
  const detailOptions: Record<string, string[]> = {
    "Credit card": ["Visa test card", "Mastercard test card"],
    "Debit card": ["Visa debit test card", "Mastercard debit test card"],
    "Touch 'n Go eWallet": ["Simulated eWallet authorisation completed"],
    "DuitNow QR": ["Simulated QR scan completed"],
    "FPX online banking": ["Maybank test connection", "CIMB test connection", "Public Bank test connection"],
  };
  useEffect(() => {
    if (currentAttempt?.status === "Failed" && status === "pending") {
      setStatus("failed");
      setError("The pending payment was resolved as failed. No booking or ticket was created. You can retry.");
    }
  }, [currentAttempt?.status, status]);
  const pay = async () => {
    if (!accepted) return setError("Confirm that you understand this is a simulated payment.");
    if (!method) return setError("Select a payment method to continue.");
    if (!methodDetail) return setError("Complete the required simulated payment selection.");
    if (processingRef.current) return;
    if (!hasAvailability(journey, booking)) return setError("This service no longer has enough availability. Return to passenger details and choose an alternative.");
    setError("");
    setStatus("processing");
    processingRef.current = true;
    const configuration = consumeOutcome();
    const outcome = await mockPayment(configuration.outcome);
    processingRef.current = false;
    if (outcome === "failed") {
      onPay(checkoutId, method, outcome, configuration.resolution);
      setStatus("failed");
      setError("Simulated payment failed. No confirmed booking or ticket was created. Please retry.");
      return;
    }
    if (outcome === "pending") {
      onPay(checkoutId, method, outcome, configuration.resolution);
      setStatus("pending");
      return;
    }
    setStatus("successful");
    onPay(checkoutId, method, outcome, configuration.resolution);
  };

  return (
    <>
      <StepHeader eyebrow="Step 2 of 2" title="Review and confirm" description="Check your journey before completing the simulated payment." />
      <section className="mx-auto grid max-w-7xl gap-8 px-5 py-10 lg:grid-cols-[1fr_0.7fr] lg:px-8">
        <div>
          <div className="rounded-2xl border border-amber-300 bg-white p-6 shadow-sm sm:p-8">
            <span className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold uppercase tracking-[0.12em] text-amber-800"><span className="size-2 rounded-full bg-amber-500" />Simulated payment</span>
            <h2 className="mt-5 text-2xl font-extrabold tracking-[-0.03em]">No real payment details needed</h2>
            <p className="mt-3 max-w-xl leading-7 text-[#123047]/60">No real card numbers, banking credentials, PINs or OTPs are collected. Select a payment method to continue with simulated processing.</p>
            <fieldset className="mt-6">
              <legend className="text-sm font-extrabold">Payment method</legend>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {["Credit card", "Debit card", "Touch 'n Go eWallet", "DuitNow QR", "FPX online banking"].map((value) => (
                  <label key={value} className={`cursor-pointer rounded-xl border p-3 text-sm font-bold transition ${method === value ? "border-[#087F8C] bg-[#E8F6F4]" : "border-slate-200"}`}>
                    <input type="radio" name="payment-method" value={value} checked={method === value} onChange={() => { setMethod(value); setMethodDetail(""); setError(""); }} className="mr-2 accent-[#087F8C]" />
                    {value}
                  </label>
                ))}
              </div>
              {method && <label className="mt-4 block"><span className="mb-2 block text-sm font-bold">Required simulation step</span><select value={methodDetail} onChange={(event) => setMethodDetail(event.target.value)} className={fieldClass}><option value="">Select an option</option>{detailOptions[method].map((option) => <option key={option}>{option}</option>)}</select></label>}
              <p className="mt-2 text-xs text-slate-500">Selections are illustrative and do not connect to a bank, card network, e-wallet or payment gateway.</p>
            </fieldset>
            <label className="mt-7 flex cursor-pointer items-start gap-3 rounded-xl bg-[#E8F6F4] p-4">
              <input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} className="mt-1 size-4 accent-[#087F8C]" />
              <span className="text-sm font-bold">I understand this payment is simulated and no money will be taken.</span>
            </label>
            {status === "processing" && <p className="mt-4 rounded-xl bg-[#E8F6F4] p-4 text-sm font-semibold text-[#123047]" role="status">Processing simulated payment. Please do not close this page.</p>}
            {status === "successful" && <p className="mt-4 rounded-xl bg-green-50 p-4 text-sm font-semibold text-green-800" role="status">Simulated payment successful. Creating your confirmed booking and ticket.</p>}
            {status === "pending" && <p className="mt-4 rounded-xl bg-amber-50 p-4 text-sm font-semibold text-amber-900" role="status">Payment processing is pending. It will be checked automatically within 10 seconds. No booking or ticket is issued until it succeeds.</p>}
            {error && <p className="mt-4 rounded-xl bg-red-50 p-4 text-sm font-semibold text-red-700" role="alert">{error}</p>}
            <div className="mt-8 flex items-center justify-between">
              <button onClick={onBack} className="text-sm font-extrabold underline underline-offset-4">Back</button>
              <button onClick={pay} disabled={status === "processing" || status === "pending"} className={`${primaryButton} disabled:cursor-not-allowed disabled:opacity-60`}>{status === "failed" ? "Retry payment" : status === "pending" ? "Awaiting resolution" : status === "processing" ? "Processing…" : `Pay Now · ${formatMoney(total)}`} <Icon name="arrow" className="size-4" /></button>
            </div>
          </div>
          <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#123047]/45">Passengers</p>
            <p className="mt-2 font-bold">{booking.name} · {count} total</p>
            {journey.mode === "Taxi" ? <div className="mt-4 grid gap-2 text-sm text-[#123047]/65"><p className="flex justify-between gap-4"><span>Flat taxi journey fare</span><strong className="text-[#123047]">{formatMoney(journey.price)}</strong></p><p className="flex justify-between gap-4"><span>Taxi capacity</span><strong className="text-[#123047]">{Math.min(4, journey.seats ?? journey.baseSeats ?? 4)}</strong></p><p className="flex justify-between gap-4"><span>Equivalent per passenger</span><strong className="text-[#123047]">{formatMoney(total / count)}</strong></p></div> : <div className="mt-4 grid gap-2 text-sm text-[#123047]/65">
              {booking.adult > 0 && <p className="flex justify-between gap-4"><span>{booking.adult} adult × {formatMoney(journey.price)}</span><strong className="text-[#123047]">{formatMoney(booking.adult * journey.price)}</strong></p>}
              {booking.student > 0 && <p className="flex justify-between gap-4"><span>{booking.student} student × {formatMoney(journey.price * 0.75)}</span><strong className="text-[#123047]">{formatMoney(booking.student * journey.price * 0.75)}</strong></p>}
              {booking.elderly > 0 && <p className="flex justify-between gap-4"><span>{booking.elderly} senior citizen × {formatMoney(journey.price * 0.65)}</span><strong className="text-[#123047]">{formatMoney(booking.elderly * journey.price * 0.65)}</strong></p>}
            </div>}
          </div>
        </div>
        <aside><JourneySummary journey={journey} from={from} to={to} date={date} /><div className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><div className="flex items-end justify-between"><span className="font-bold">Total fare</span><span className="text-3xl font-extrabold">{formatMoney(total)}</span></div><div className="mt-4 border-t border-slate-200 pt-4 text-sm"><span className="text-slate-500">Payment method</span><p className="mt-1 font-extrabold">{method || "Not selected"}</p>{methodDetail && <p className="mt-1 text-xs text-slate-500">{methodDetail}</p>}</div></div></aside>
      </section>
    </>
  );
}

function ConfirmationPage({ record, onTicket, onBookings }: {
  record: BookingRecord; onTicket: () => void; onBookings: () => void;
}) {
  const { reference, journey, from, to, date, total, passenger } = record;
  return (
    <section className="mx-auto max-w-3xl px-5 py-16 text-center lg:px-8 lg:py-24">
      <span className="mx-auto grid size-20 place-items-center rounded-full bg-green-100 text-green-700"><Icon name="check" className="size-10" /></span>
      <p className="mt-7 text-xs font-extrabold uppercase tracking-[0.18em] text-[#123047]/45">Booking confirmed</p>
      <h1 className="mt-3 text-5xl font-extrabold tracking-[-0.05em]">You’re good to go.</h1>
      <p className="mx-auto mt-4 max-w-xl leading-7 text-[#123047]/60">Your journey from {from} to {to} with {journey.operator} is confirmed for {new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}.</p>
      <div className="mx-auto mt-8 max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#123047]/45">Booking reference</p>
        <p className="mt-2 text-3xl font-extrabold tracking-[0.12em]">{reference}</p>
        <div className="mt-5 grid gap-3 border-t border-slate-200 pt-5 text-sm text-left">
          <div className="flex justify-between gap-4"><span className="font-bold text-slate-500">Lead passenger</span><span className="font-extrabold">{passenger.name}</span></div>
          <div className="flex justify-between gap-4"><span className="font-bold text-slate-500">Travellers</span><span className="font-extrabold">{passengerCount(passenger)}</span></div>
          <div className="flex justify-between gap-4"><span className="font-bold text-slate-500">Payment method</span><span className="font-extrabold">{record.paymentMethod}</span></div>
          <div className="flex justify-between gap-4"><span className="font-bold text-slate-500">Simulated payment</span><span className="font-extrabold text-green-700">{record.paymentStatus}</span></div>
          <div className="flex items-center justify-between border-t border-slate-200 pt-3"><span className="font-bold text-slate-500">Total paid</span><span className="text-xl font-extrabold">{formatMoney(total)}</span></div>
        </div>
      </div>
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <button onClick={onTicket} className={primaryButton}><Icon name="ticket" className="size-4" />View digital ticket</button>
        <button onClick={onBookings} className={secondaryButton}>Go to My Bookings</button>
      </div>
    </section>
  );
}

function TicketPage({ record, onHome, onBookings }: {
  record: BookingRecord; onHome: () => void; onBookings: () => void;
}) {
  const { reference, ticketId, journey, from, to, date, passenger, total, seat, status } = record;
  return (
    <>
      <StepHeader eyebrow="Digital ticket" title="Ready when you are" description="This ticket is generated for simulated bookings and is not valid for real-world travel." />
      <section className="mx-auto max-w-4xl px-5 py-10 lg:px-8">
        <div className="overflow-hidden rounded-[2rem] bg-white shadow-xl shadow-[#123047]/10">
          <div className={`flex flex-col justify-between gap-4 p-6 text-white sm:flex-row sm:items-center sm:p-8 ${status === "Cancelled" ? "bg-slate-600" : "bg-green-700"}`}>
            <div><p className="text-xs font-extrabold uppercase tracking-[0.14em]">Ticket status</p><p className="mt-1 text-2xl font-extrabold">{status === "Cancelled" ? "Cancelled" : "Valid for this simulated booking"}</p></div>
            <span className="grid size-14 place-items-center rounded-xl bg-white/15 text-white"><Icon name="ticket" className="size-7" /></span>
          </div>
          <div className="grid gap-8 p-6 sm:p-8 md:grid-cols-[1.4fr_0.6fr]">
            <div>
              <div className="flex items-center gap-3"><span className={`grid size-11 place-items-center rounded-xl ${journey.color}`}><Icon name={journey.icon} /></span><div><p className="font-extrabold">{journey.operator}</p><p className="text-sm text-[#123047]/50">{journey.mode} · {journey.changes}</p></div></div>
              <div className="mt-8 flex items-center"><div><p className="text-4xl font-extrabold">{journey.depart}</p><p className="mt-1 font-bold">{from}</p></div><div className="mx-5 h-px flex-1 border-t border-dashed border-[#123047]/25" /><div className="text-right"><p className="text-4xl font-extrabold">{journey.arrive}</p><p className="mt-1 font-bold">{to}</p></div></div>
              <div className="mt-8 grid grid-cols-2 gap-5 border-t border-dashed border-[#123047]/20 pt-6 sm:grid-cols-4">
                <div><p className="text-xs font-bold text-[#123047]/45">TRAVEL DATE</p><p className="mt-1 text-sm font-extrabold">{new Date(`${date}T12:00:00`).toLocaleDateString("en-GB")}</p></div>
                <div><p className="text-xs font-bold text-[#123047]/45">PASSENGER</p><p className="mt-1 text-sm font-extrabold">{passenger.name}</p></div>
                <div><p className="text-xs font-bold text-[#123047]/45">SEAT</p><p className="mt-1 text-sm font-extrabold">{seat}</p></div>
                <div><p className="text-xs font-bold text-[#123047]/45">TOTAL FARE</p><p className="mt-1 text-sm font-extrabold">{formatMoney(total)}</p></div>
              </div>
              <p className="mt-5 rounded-xl bg-[#F4F7FA] p-3 text-xs font-semibold text-slate-600">{passengerCount(passenger)} travellers · {passenger.adult} adult · {passenger.student} student · {passenger.elderly} senior citizen</p>
            </div>
            <div className="flex flex-col items-center justify-center rounded-2xl bg-[#E8F6F4] p-6 text-center">
              <div className="grid grid-cols-5 gap-1" aria-label="Ticket verification pattern">
                {Array.from({ length: 25 }).map((_, index) => <span key={index} className={`size-3 ${[0, 2, 3, 6, 8, 9, 10, 12, 14, 16, 17, 20, 22, 23, 24].includes(index) ? "bg-[#123047]" : "bg-transparent"}`} />)}
              </div>
              <p className="mt-5 text-xs font-bold text-[#123047]/45">NON-SCANNABLE TICKET CODE</p>
              <p className="mt-3 text-xs font-bold text-[#123047]/45">TICKET ID</p><p className="mt-1 text-sm font-extrabold">{ticketId}</p>
              <p className="mt-3 text-xs font-bold text-[#123047]/45">BOOKING REFERENCE</p><p className="mt-1 font-extrabold tracking-[0.12em]">{reference}</p>
            </div>
          </div>
        </div>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row"><button onClick={onBookings} className={primaryButton}>My bookings</button><button onClick={onHome} className={secondaryButton}>Back to home</button></div>
      </section>
    </>
  );
}

function AmendmentPage({ record, records, onCancel, onSubmit }: {
  record: BookingRecord;
  records: BookingRecord[];
  onCancel: () => void;
  onSubmit: (proposal: { from: string; to: string; date: string; journey: Journey; method?: string }) => Promise<AmendmentRecord | null>;
}) {
  const [from, setFrom] = useState(record.from);
  const [to, setTo] = useState(record.to);
  const [date, setDate] = useState(record.date);
  const [preferredTime, setPreferredTime] = useState(record.journey.depart);
  const [mode, setMode] = useState<Journey["mode"] | "All modes">(record.journey.mode);
  const [journeyId, setJourneyId] = useState(record.journey.id);
  const [method, setMethod] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [message, setMessage] = useState("");
  const [processing, setProcessing] = useState(false);
  const options = generateJourneys(from, to, date, preferredTime, "Depart after")
    .map((journey) => journeyWithAvailability(journey, date, records.filter((item) => item.reference !== record.reference)))
    .filter((journey) => mode === "All modes" || journey.mode === mode);
  const selectedJourney = options.find((journey) => journey.id === journeyId) ?? options[0];
  const newFare = selectedJourney ? calculateFare(selectedJourney, record.passenger) : 0;
  const amendmentFee = 0;
  const fareDifference = newFare - record.total + amendmentFee;
  const requiresMethod = Boolean(selectedJourney && fareDifference !== 0);
  const locations = [...new Set(locationProfiles.map((location) => location.name))].sort();
  const originalRefundMethod = canonicalPaymentMethod(record.paymentMethod);
  const settlementMethods = fareDifference < 0 && originalRefundMethod
    ? [originalRefundMethod, ...SUPPORTED_PAYMENT_METHODS.filter((value) => value !== originalRefundMethod)]
    : [...SUPPORTED_PAYMENT_METHODS];

  const submit = async () => {
    if (!selectedJourney) return setMessage("Choose an available replacement journey.");
    if (!hasAvailability(selectedJourney, record.passenger)) return setMessage("The selected journey no longer has enough seats.");
    if (requiresMethod && !method) return setMessage(fareDifference > 0 ? "Select a payment method for the additional fare." : "Select a refund method.");
    if (!accepted) return setMessage("Confirm the amendment summary before continuing.");
    if (processing) return;
    setProcessing(true);
    setMessage("");
    const result = await onSubmit({ from, to, date, journey: selectedJourney, method: requiresMethod ? method : undefined });
    setProcessing(false);
    if (result?.status === "Payment Failed") setMessage("Additional payment failed. Your original booking and ticket remain valid. You can retry.");
    if (result?.status === "Awaiting Payment") setMessage("Additional payment is pending. Your original booking and ticket remain valid until it succeeds.");
  };

  return (
    <>
      <StepHeader eyebrow="Amend booking" title="Review a new journey" description={`Booking ${record.reference} · Changes close ${CHANGE_CUTOFF_HOURS} hours before departure.`} />
      <section className="mx-auto grid max-w-7xl gap-8 px-5 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:px-8">
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-2xl font-extrabold">Choose journey details</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label><span className="mb-2 block text-sm font-bold">Origin</span><select value={from} onChange={(event) => { setFrom(event.target.value); setJourneyId(0); }} className={fieldClass}>{locations.map((location) => <option key={location}>{location}</option>)}</select></label>
              <label><span className="mb-2 block text-sm font-bold">Destination</span><select value={to} onChange={(event) => { setTo(event.target.value); setJourneyId(0); }} className={fieldClass}>{locations.map((location) => <option key={location}>{location}</option>)}</select></label>
              <label><span className="mb-2 block text-sm font-bold">Travel date</span><input type="date" min={new Date().toISOString().slice(0, 10)} value={date} onChange={(event) => { setDate(event.target.value); setJourneyId(0); }} className={fieldClass} /></label>
              <label><span className="mb-2 block text-sm font-bold">Depart after</span><input type="time" value={preferredTime} onChange={(event) => { setPreferredTime(event.target.value); setJourneyId(0); }} className={fieldClass} /></label>
              <label className="sm:col-span-2"><span className="mb-2 block text-sm font-bold">Transport mode</span><select value={mode} onChange={(event) => { setMode(event.target.value as Journey["mode"] | "All modes"); setJourneyId(0); }} className={fieldClass}>{["All modes", "Train", "Bus", "Taxi", "Combined"].map((value) => <option key={value}>{value}</option>)}</select></label>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-extrabold">Available journey options</h2>
            <p className="mt-2 text-sm text-slate-600">Availability excludes the seats held by your original journey, so changing services will not deduct seats twice.</p>
            <div className="mt-5 grid gap-3">{options.length ? options.map((journey) => {
              const available = hasAvailability(journey, record.passenger);
              return <button key={journey.id} disabled={!available} onClick={() => { setJourneyId(journey.id); setMethod(""); }} className={`rounded-xl border p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-50 ${selectedJourney?.id === journey.id ? "border-[#087F8C] bg-[#E8F6F4]" : "border-slate-200"}`}><span className="flex flex-wrap justify-between gap-3"><strong>{journey.depart}–{journey.arrive} · {journey.operator}</strong><strong>{formatMoney(calculateFare(journey, record.passenger))}</strong></span><span className="mt-1 block text-sm text-slate-600">{journey.mode} · {journey.duration} · {journey.changes} · {journey.seats ?? "Available"} seats</span></button>;
            }) : <p className="rounded-xl bg-amber-50 p-4 text-sm font-semibold text-amber-900">No available journeys match these details. Change the route, date, time or mode.</p>}</div>
          </div>
        </div>
        <aside className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-slate-500">Original journey</p>
            <h2 className="mt-2 text-xl font-extrabold">{record.from} → {record.to}</h2>
            <p className="mt-2 text-sm text-slate-600">{record.date} · {record.journey.depart}–{record.journey.arrive} · {record.journey.operator}</p>
            <p className="mt-4 font-extrabold">{formatMoney(record.total)}</p>
          </div>
          <div className="rounded-2xl bg-[#123047] p-6 text-white shadow-sm">
            <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-white/55">Proposed journey</p>
            {selectedJourney ? <><h2 className="mt-2 text-xl font-extrabold">{from} → {to}</h2><p className="mt-2 text-sm text-white/70">{date} · {selectedJourney.depart}–{selectedJourney.arrive} · {selectedJourney.operator}</p><dl className="mt-5 grid gap-3 border-t border-white/10 pt-5 text-sm"><div className="flex justify-between"><dt className="text-white/60">Original fare</dt><dd className="font-bold">{formatMoney(record.total)}</dd></div><div className="flex justify-between"><dt className="text-white/60">New fare</dt><dd className="font-bold">{formatMoney(newFare)}</dd></div><div className="flex justify-between"><dt className="text-white/60">Amendment fee</dt><dd className="font-bold">{formatMoney(amendmentFee)}</dd></div><div className="flex justify-between border-t border-white/10 pt-3"><dt className="font-bold">{fareDifference > 0 ? "Additional amount payable" : fareDifference < 0 ? "Eligible refund" : "Fare difference"}</dt><dd className="text-xl font-extrabold">{formatMoney(Math.abs(fareDifference))}</dd></div>{requiresMethod && <div className="flex justify-between gap-4"><dt className="text-white/60">{fareDifference > 0 ? "Payment method" : "Refund method"}</dt><dd className="text-right font-bold">{method || "Not selected"}</dd></div>}</dl></> : <p className="mt-3 text-sm text-white/70">Select an available journey to review the amended fare.</p>}
          </div>
          {requiresMethod && <div className="rounded-2xl border border-amber-300 bg-white p-6 shadow-sm"><h2 className="text-xl font-extrabold">{fareDifference > 0 ? "Additional payment method" : "Refund method"}</h2><p className="mt-2 text-sm leading-6 text-slate-600">{fareDifference > 0 ? `Only the additional ${formatMoney(fareDifference)} will be processed.` : `The eligible ${formatMoney(Math.abs(fareDifference))} refund is separate from amendment completion.`}</p><div className="mt-4 grid gap-2">{settlementMethods.map((value) => <label key={value} className={`rounded-xl border p-3 text-sm font-bold ${method === value ? "border-[#087F8C] bg-[#E8F6F4]" : "border-slate-200"}`}><input type="radio" name="amendment-method" checked={method === value} onChange={() => setMethod(value)} className="mr-2 accent-[#087F8C]" />{value}{fareDifference < 0 && value === originalRefundMethod && " · Original method"}</label>)}</div><p className="mt-3 text-xs text-slate-500">No real card details, banking credentials, PINs or OTPs are collected.</p></div>}
          <label className="flex items-start gap-3 rounded-xl bg-[#E8F6F4] p-4"><input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} className="mt-1 size-4 accent-[#087F8C]" /><span className="text-sm font-bold">I have reviewed the original and proposed journey, fare, availability and settlement summary.</span></label>
          {message && <p className={`rounded-xl p-4 text-sm font-semibold ${message.includes("failed") ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-900"}`} role="status">{message}</p>}
          <div className="flex flex-col gap-3 sm:flex-row"><button onClick={submit} disabled={!selectedJourney || processing} className={`${primaryButton} flex-1 disabled:cursor-not-allowed disabled:opacity-60`}>{processing ? "Processing…" : fareDifference > 0 ? `Pay additional ${formatMoney(fareDifference)}` : fareDifference < 0 ? "Confirm amendment and refund" : "Confirm amendment"}</button><button onClick={onCancel} disabled={processing} className={secondaryButton}>Keep original booking</button></div>
        </aside>
      </section>
    </>
  );
}

function AmendmentConfirmationPage({ amendment, record, onTicket, onBookings }: {
  amendment: AmendmentRecord;
  record: BookingRecord;
  onTicket: () => void;
  onBookings: () => void;
}) {
  return <section className="mx-auto max-w-4xl px-5 py-16 text-center lg:px-8 lg:py-24">
    <span className="mx-auto grid size-20 place-items-center rounded-full bg-green-100 text-green-700"><Icon name="check" className="size-10" /></span>
    <p className="mt-7 text-xs font-extrabold uppercase tracking-[0.18em] text-[#123047]/45">Booking updated</p>
    <h1 className="mt-3 text-5xl font-extrabold tracking-[-0.05em]">Amendment Successful</h1>
    <p className="mx-auto mt-4 max-w-xl leading-7 text-[#123047]/60">Your updated journey is confirmed. Only the updated ticket below is valid for this booking.</p>
    <div className="mt-8 grid gap-5 text-left md:grid-cols-2">
      <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><p className="text-xs font-extrabold uppercase tracking-wider text-[#087F8C]">Updated journey</p><h2 className="mt-2 text-xl font-extrabold">{record.from} → {record.to}</h2><p className="mt-2 text-sm text-slate-600">{record.date} · {record.journey.depart}–{record.journey.arrive} · {record.journey.operator}</p><dl className="mt-5 grid gap-3 border-t border-slate-200 pt-5 text-sm"><div className="flex justify-between gap-3"><dt>Booking reference</dt><dd className="font-extrabold">{record.reference}</dd></div><div className="flex justify-between gap-3"><dt>Updated ticket</dt><dd className="font-extrabold">{record.ticketId}</dd></div></dl></article>
      <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><p className="text-xs font-extrabold uppercase tracking-wider text-[#087F8C]">Fare and settlement</p><dl className="mt-4 grid gap-3 text-sm"><div className="flex justify-between"><dt>Original fare</dt><dd className="font-bold">{formatMoney(amendment.originalFare)}</dd></div><div className="flex justify-between"><dt>New fare</dt><dd className="font-bold">{formatMoney(amendment.newFare)}</dd></div><div className="flex justify-between"><dt>Amendment fee</dt><dd className="font-bold">{formatMoney(amendment.amendmentFee)}</dd></div><div className="flex justify-between border-t border-slate-200 pt-3"><dt>Fare difference</dt><dd className="font-extrabold">{amendment.fareDifference > 0 ? "+" : amendment.fareDifference < 0 ? "−" : ""}{formatMoney(Math.abs(amendment.fareDifference))}</dd></div>{amendment.additionalAmount > 0 && <><div className="flex justify-between"><dt>Payment method</dt><dd className="font-bold">{amendment.paymentMethod}</dd></div><div className="flex justify-between"><dt>Payment status</dt><dd className="font-bold text-green-700">{amendment.paymentStatus}</dd></div></>}{amendment.refundAmount > 0 && <><div className="flex justify-between"><dt>Refund amount</dt><dd className="font-bold">{formatMoney(amendment.refundAmount)}</dd></div><div className="flex justify-between"><dt>Refund method</dt><dd className="font-bold">{amendment.refundMethod}</dd></div><div className="flex justify-between"><dt>Refund status</dt><dd className={`font-bold ${amendment.refundStatus === "Refunded" ? "text-green-700" : amendment.refundStatus === "Failed" ? "text-red-700" : "text-amber-700"}`}>{amendment.refundStatus}</dd></div></>}</dl></article>
    </div>
    {amendment.refundStatus === "Pending" && <p className="mt-5 rounded-xl bg-amber-50 p-4 text-sm font-semibold text-amber-900">The amendment is successful. The refund remains Pending and will update separately.</p>}
    <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row"><button onClick={onTicket} className={primaryButton}><Icon name="ticket" className="size-4" />View Updated Ticket</button><button onClick={onBookings} className={secondaryButton}>Back to My Bookings</button></div>
  </section>;
}

function MyBookingsPage({ records, amendments, onViewTicket, onAmend, onViewAmendment, onCancel, onRefund, onHome }: {
  records: BookingRecord[];
  amendments: AmendmentRecord[];
  onViewTicket: (record: BookingRecord) => void;
  onAmend: (record: BookingRecord) => void;
  onViewAmendment: (amendment: AmendmentRecord) => void;
  onCancel: (reference: string) => void;
  onRefund: (reference: string) => void;
  onHome: () => void;
}) {
  const [message, setMessage] = useState("");
  const [expanded, setExpanded] = useState("");
  const now = Date.now();
  const upcoming = records.filter((record) => new Date(`${record.date}T${record.journey.depart}:00`).getTime() >= now);
  const past = records.filter((record) => new Date(`${record.date}T${record.journey.depart}:00`).getTime() < now);

  const startAmendment = (record: BookingRecord) => {
    if (!canChangeBooking(record)) {
      setMessage(`Changes close ${CHANGE_CUTOFF_HOURS} hours before departure. The cut-off for ${record.reference} has passed.`);
      return;
    }
    setMessage("");
    onAmend(record);
  };

  const bookingCard = (record: BookingRecord) => {
    const changeAllowed = canChangeBooking(record);
    const latestAmendment = amendments.find((amendment) => amendment.bookingReference === record.reference && amendment.status === "Completed");
    const cancelBooking = () => {
      if (!changeAllowed) return setMessage(`Cancellation closed ${CHANGE_CUTOFF_HOURS} hours before departure for ${record.reference}.`);
      if (!window.confirm(`Cancel booking ${record.reference}? A simulated refund will be marked as pending.`)) return;
      onCancel(record.reference);
      setMessage(`Booking ${record.reference} was cancelled. Its simulated refund is pending.`);
    };

    return (
      <article key={record.reference} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="flex items-start gap-4">
            <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${record.journey.color}`}><Icon name={record.journey.icon} /></span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-lg font-extrabold">{record.from} to {record.to}</p>
                <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${record.status === "Cancelled" ? "bg-slate-200 text-slate-700" : record.status === "Amended" ? "bg-amber-100 text-amber-800" : "bg-green-100 text-green-800"}`}>{record.status}</span>
              </div>
              <p className="mt-1 text-sm text-slate-600">{record.journey.operator} · {new Date(`${record.date}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })} · {record.journey.depart}–{record.journey.arrive}</p>
              <p className="mt-2 text-xs font-bold text-slate-500">Reference {record.reference} · Payment {record.paymentStatus} · {formatMoney(record.total)}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setExpanded(expanded === record.reference ? "" : record.reference)} className={secondaryButton}>{expanded === record.reference ? "Hide details" : "Booking details"}</button>
            <button onClick={() => onViewTicket(record)} className={secondaryButton}>View ticket</button>
            {record.status !== "Cancelled" && <button onClick={() => startAmendment(record)} className={secondaryButton}>Amend Booking</button>}
            {latestAmendment && <button onClick={() => onViewAmendment(latestAmendment)} className={secondaryButton}>View amendment</button>}
            {record.status !== "Cancelled" && <button onClick={cancelBooking} className="inline-flex h-11 items-center justify-center rounded-xl border border-red-200 px-5 text-sm font-extrabold text-red-700 transition hover:bg-red-50">Cancel</button>}
            {record.status === "Cancelled" && record.paymentStatus === "Refund pending" && <button onClick={() => onRefund(record.reference)} className={secondaryButton}>Complete simulated refund</button>}
          </div>
        </div>
        {!changeAllowed && record.status !== "Cancelled" && <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-900">Changes and cancellations close {CHANGE_CUTOFF_HOURS} hours before departure. This booking’s cut-off has passed.</p>}
        {expanded === record.reference && (
          <dl className="mt-5 grid gap-3 border-t border-slate-200 pt-5 text-sm sm:grid-cols-2 lg:grid-cols-5">
            <div><dt className="font-bold text-slate-500">Lead passenger</dt><dd className="mt-1 font-extrabold">{record.passenger.name}</dd></div>
            <div><dt className="font-bold text-slate-500">Travellers</dt><dd className="mt-1 font-extrabold">{passengerCount(record.passenger)} total</dd></div>
            <div><dt className="font-bold text-slate-500">Seat</dt><dd className="mt-1 font-extrabold">{record.seat}</dd></div>
            <div><dt className="font-bold text-slate-500">Ticket ID</dt><dd className="mt-1 font-extrabold">{record.ticketId}</dd></div>
            <div><dt className="font-bold text-slate-500">Payment method</dt><dd className="mt-1 font-extrabold">{record.paymentMethod}</dd></div>
          </dl>
        )}
      </article>
    );
  };

  return (
    <>
      <StepHeader eyebrow="Your travel" title="My bookings" description={`Manage bookings. Amendments and cancellations close ${CHANGE_CUTOFF_HOURS} hours before departure.`} />
      <section className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
        <p className="mb-6 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">Booking history is saved locally in this browser and may be removed if browser data is cleared.</p>
        {message && <p className="mb-5 rounded-xl bg-[#E8F6F4] p-4 text-sm font-bold" role="status">{message}</p>}
        {records.length === 0 ? (
          <div className="py-20 text-center"><p className="text-2xl font-extrabold">No bookings yet</p><p className="mt-2 text-slate-600">Confirmed journeys will appear here.</p><button onClick={onHome} className={`${primaryButton} mx-auto mt-6`}>Plan a journey</button></div>
        ) : (
          <div className="grid gap-10">
            <div><h2 className="mb-4 text-2xl font-extrabold">Upcoming bookings</h2>{upcoming.length ? <div className="grid gap-4">{upcoming.map(bookingCard)}</div> : <p className="rounded-xl bg-white p-5 text-slate-600">No upcoming bookings.</p>}</div>
            <div><h2 className="mb-4 text-2xl font-extrabold">Past bookings</h2>{past.length ? <div className="grid gap-4">{past.map(bookingCard)}</div> : <p className="rounded-xl bg-white p-5 text-slate-600">No past bookings.</p>}</div>
          </div>
        )}
      </section>
    </>
  );
}

function AuthPage({ mode, navigate, onLogin, onRegister }: {
  mode: "login" | "register";
  navigate: (page: Page) => void;
  onLogin: (loginId: string, password: string, role: UserRole) => string | null;
  onRegister: (role: UserRole, fields: Record<string, string>) => string;
}) {
  const isRegister = mode === "register";
  const [role, setRole] = useState<UserRole>("passenger");
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState("");

  const selectRole = (nextRole: UserRole) => {
    setRole(nextRole);
    setFields({});
    setErrors({});
  };
  const updateField = (name: string, value: string) => {
    setFields((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
  };
  const registrationFields: Record<UserRole, { name: string; label: string; type?: string; placeholder: string }[]> = {
    passenger: [
      { name: "fullName", label: "Full name", placeholder: "Enter your full name" },
      { name: "email", label: "Email address", type: "email", placeholder: "name@example.com" },
      { name: "contact", label: "Contact number", type: "tel", placeholder: "Enter your contact number" },
      { name: "password", label: "Password", type: "password", placeholder: "At least 8 characters" },
      { name: "confirmPassword", label: "Confirm password", type: "password", placeholder: "Re-enter your password" },
    ],
    operator: [
      { name: "organisation", label: "Organisation or provider name", placeholder: "Enter the organisation name" },
      { name: "fullName", label: "Contact person's name", placeholder: "Full name" },
      { name: "email", label: "Work email address", type: "email", placeholder: "name@organisation.example" },
      { name: "contact", label: "Contact number", type: "tel", placeholder: "Enter the contact number" },
      { name: "password", label: "Password", type: "password", placeholder: "At least 8 characters" },
      { name: "confirmPassword", label: "Confirm password", type: "password", placeholder: "Re-enter your password" },
    ],
    support: [
      { name: "employeeId", label: "Employee ID", placeholder: "Enter your employee ID" },
      { name: "fullName", label: "Full name", placeholder: "Staff member name" },
      { name: "email", label: "Work email address", type: "email", placeholder: "name@organisation.example" },
      { name: "contact", label: "Contact number", type: "tel", placeholder: "Enter the contact number" },
      { name: "password", label: "Password", type: "password", placeholder: "At least 8 characters" },
      { name: "confirmPassword", label: "Confirm password", type: "password", placeholder: "Re-enter your password" },
    ],
    admin: [
      { name: "fullName", label: "Full name", placeholder: "Full legal name" },
      { name: "email", label: "Work email address", type: "email", placeholder: "name@organisation.example" },
      { name: "contact", label: "Contact number", type: "tel", placeholder: "Enter the contact number" },
      { name: "password", label: "Password", type: "password", placeholder: "At least 8 characters" },
      { name: "confirmPassword", label: "Confirm password", type: "password", placeholder: "Re-enter your password" },
    ],
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!isRegister) {
      const nextErrors: Record<string, string> = {};
      if (!loginId.trim()) nextErrors.loginId = "Enter your email address or username.";
      if (!password) nextErrors.password = "Enter your password.";
      if (!Object.keys(nextErrors).length) {
        const loginError = onLogin(loginId, password, role);
        if (loginError) nextErrors.form = loginError;
      }
      setErrors(nextErrors);
      return;
    }

    const nextErrors: Record<string, string> = {};
    registrationFields[role].forEach((field) => {
      if (!fields[field.name]?.trim()) nextErrors[field.name] = `${field.label} is required.`;
    });
    if (fields.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) nextErrors.email = "Enter a valid email address.";
    if (fields.contact && fields.contact.replace(/\D/g, "").length < 8) nextErrors.contact = "Enter a valid contact number.";
    if ((fields.password?.length ?? 0) < 8) nextErrors.password = "Password must contain at least 8 characters.";
    if (fields.confirmPassword !== fields.password) nextErrors.confirmPassword = "Passwords do not match.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    const registrationResult = onRegister(role, fields);
    if (registrationResult.startsWith("ERROR:")) {
      setErrors({ form: registrationResult.slice(6) });
      return;
    }
    setSuccess(registrationResult);
  };

  return (
    <section className="mx-auto grid max-w-7xl gap-12 px-5 py-14 lg:grid-cols-2 lg:px-8 lg:py-20">
      <div className="flex flex-col justify-center">
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#123047]/45">Account identity and access</p>
        <h1 className="mt-3 text-5xl font-extrabold tracking-[-0.05em]">{isRegister ? "Request an account." : "Welcome back."}</h1>
        <p className="mt-5 max-w-md leading-7 text-[#123047]/60">Wayfare stores account access locally for coursework testing. Do not use real-world credentials.</p>
        {isRegister && <p className="mt-4 max-w-md rounded-xl bg-amber-50 p-4 text-sm font-semibold text-amber-900">Operator, administrator and support access is never granted by public registration. These roles require provisioning or approval by an authorised administrator.</p>}
      </div>
      <form onSubmit={submit} className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm sm:p-9" noValidate>
        <span className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-800"><span className="size-2 rounded-full bg-amber-500" />ACCOUNT ACCESS</span>
        {success ? (
          <div className="py-10 text-center">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-green-100 text-green-700"><Icon name="check" /></span>
            <h2 className="mt-5 text-2xl font-extrabold">{role === "passenger" ? "Registration complete" : "Request received"}</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">{success}</p>
            <button type="button" onClick={() => navigate("login")} className={`${primaryButton} mx-auto mt-7`}>Go to login</button>
          </div>
        ) : (
          <>
            <h2 className="mt-5 text-2xl font-extrabold">{isRegister ? "Registration type" : "Sign in"}</h2>
            {isRegister && (
              <fieldset className="mt-5">
                <legend className="text-sm font-bold">Select the account role</legend>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {(Object.keys(roleLabels) as UserRole[]).map((option) => (
                    <label key={option} className={`cursor-pointer rounded-xl border p-3 text-sm font-bold transition ${role === option ? "border-[#087F8C] bg-[#E8F6F4]" : "border-slate-200"}`}>
                      <input type="radio" name="account-role" checked={role === option} onChange={() => selectRole(option)} className="mr-2 accent-[#087F8C]" />
                      {roleLabels[option]}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            <div className="mt-6 grid gap-5">
              {isRegister ? registrationFields[role].map((field) => (
                <label key={field.name}>
                  <span className="mb-2 block text-sm font-bold">{field.label}</span>
                  <input type={field.type ?? "text"} value={fields[field.name] ?? ""} onChange={(event) => updateField(field.name, event.target.value)} className={`${fieldClass} ${errors[field.name] ? "border-red-500" : ""}`} placeholder={field.placeholder} />
                  {errors[field.name] && <span className="mt-1 block text-xs font-semibold text-red-600">{errors[field.name]}</span>}
                </label>
              )) : (
                <>
                  <label>
                    <span className="mb-2 block text-sm font-bold">Account Type</span>
                    <select value={role} onChange={(event) => { setRole(event.target.value as UserRole); setErrors({}); }} className={fieldClass}>
                      {(Object.keys(roleLabels) as UserRole[]).map((option) => <option key={option} value={option}>{roleLabels[option]}</option>)}
                    </select>
                  </label>
                  <label><span className="mb-2 block text-sm font-bold">Email or username</span><input value={loginId} onChange={(event) => setLoginId(event.target.value)} className={`${fieldClass} ${errors.loginId ? "border-red-500" : ""}`} />{errors.loginId && <span className="mt-1 block text-xs font-semibold text-red-600">{errors.loginId}</span>}</label>
                  <label><span className="mb-2 block text-sm font-bold">Password</span><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} className={`${fieldClass} ${errors.password ? "border-red-500" : ""}`} />{errors.password && <span className="mt-1 block text-xs font-semibold text-red-600">{errors.password}</span>}</label>
                </>
              )}
            </div>
            {errors.form && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700" role="alert">{errors.form}</p>}
            <button type="submit" className={`${primaryButton} mt-7 w-full`}>{isRegister ? (role === "passenger" ? "Create simulated passenger account" : "Submit access request") : "Login"}</button>
            <p className="mt-6 text-center text-sm text-[#123047]/55">{isRegister ? "Already registered?" : "Need a passenger account or staff access?"} <button type="button" onClick={() => navigate(isRegister ? "login" : "register")} className="font-extrabold text-[#123047] underline underline-offset-4">{isRegister ? "Sign in" : "Register"}</button></p>
          </>
        )}
      </form>
    </section>
  );
}

function ProfilePage({ account, onSave, onChangePassword, onBack }: {
  account: AccountRecord;
  onSave: (profile: { name: string; email: string; contactNumber: string; username: string; profilePhoto?: string }) => string | null;
  onChangePassword: (currentPassword: string, newPassword: string) => string | null;
  onBack: () => void;
}) {
  const savedProfile = { name: account.name, email: account.email, contactNumber: account.contactNumber, username: account.username ?? "", profilePhoto: account.profilePhoto };
  const [draft, setDraft] = useState(savedProfile);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState(false);
  const [photoDraft, setPhotoDraft] = useState<string | undefined>(account.profilePhoto);
  const [photoEditing, setPhotoEditing] = useState(false);
  const [photoMessage, setPhotoMessage] = useState("");
  const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });
  const [passwordMessage, setPasswordMessage] = useState("");
  const startEditing = () => {
    setDraft(savedProfile);
    setErrors({});
    setMessage("");
    setEditing(true);
  };
  const startEditingFromPointer = (event: React.PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    window.requestAnimationFrame(startEditing);
  };
  const startEditingFromClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (event.detail === 0) startEditing();
  };
  const save = (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!draft.name.trim()) nextErrors.name = "Enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email)) nextErrors.email = "Enter a valid email address.";
    if (draft.contactNumber.replace(/\D/g, "").length < 8) nextErrors.contactNumber = "Enter a valid contact number.";
    if (!/^[a-zA-Z0-9._-]{3,30}$/.test(draft.username)) nextErrors.username = "Use 3–30 letters, numbers, dots, hyphens or underscores.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    const savedDraft = { name: draft.name.trim(), email: draft.email.trim().toLowerCase(), contactNumber: draft.contactNumber.trim(), username: draft.username.trim(), profilePhoto: account.profilePhoto };
    const error = onSave(savedDraft);
    if (error) {
      setErrors({ form: error });
      return;
    }
    setDraft(savedDraft);
    setEditing(false);
    setMessage("Profile changes saved successfully.");
  };
  const cancel = () => {
    setDraft(savedProfile);
    setErrors({});
    setEditing(false);
    setMessage("Unsaved changes were discarded.");
  };
  const selectPhoto = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return setErrors({ ...errors, photo: "Choose a JPEG, PNG or WebP image." });
    if (file.size > 512 * 1024) return setErrors({ ...errors, photo: "Profile photos must be 512 KB or smaller." });
    const reader = new FileReader();
    reader.onerror = () => setErrors({ ...errors, photo: "The photo could not be read. Please choose another image." });
    reader.onload = () => {
      setPhotoDraft(String(reader.result));
      setErrors((current) => ({ ...current, photo: "" }));
      setPhotoMessage("");
    };
    reader.readAsDataURL(file);
  };
  const savePhoto = () => {
    const error = onSave({ name: account.name, email: account.email, contactNumber: account.contactNumber, username: account.username ?? "", profilePhoto: photoDraft });
    if (error) {
      setErrors((current) => ({ ...current, photo: error }));
      return;
    }
    setDraft((current) => ({ ...current, profilePhoto: photoDraft }));
    setPhotoEditing(false);
    setPhotoMessage(photoDraft ? "Profile photo saved successfully." : "Profile photo removed successfully.");
  };
  const cancelPhoto = () => {
    setPhotoDraft(account.profilePhoto);
    setPhotoEditing(false);
    setErrors((current) => ({ ...current, photo: "" }));
    setPhotoMessage("Unsaved photo changes were discarded.");
  };
  const changePassword = (event: FormEvent) => {
    event.preventDefault();
    setPasswordMessage("");
    if (passwords.next.length < 8) return setPasswordMessage("The new password must contain at least 8 characters.");
    if (passwords.next !== passwords.confirm) return setPasswordMessage("The new passwords do not match.");
    const error = onChangePassword(passwords.current, passwords.next);
    if (error) return setPasswordMessage(error);
    setPasswords({ current: "", next: "", confirm: "" });
    setPasswordMessage("Password changed successfully.");
  };
  return (
    <>
      <StepHeader eyebrow={`${roleLabels[account.role]} account`} title="Your profile" description="Review and update your own Wayfare account information." />
      <section className="mx-auto max-w-3xl px-5 py-10 lg:px-8">
        <form onSubmit={save} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8" noValidate>
          <div className="mb-5">
            <button type="button" onClick={onBack} className={secondaryButton}><Icon name="arrow" className="size-4 rotate-180" />Back to Dashboard</button>
          </div>
          <p className="rounded-xl bg-amber-50 p-4 text-sm font-semibold text-amber-900">Changes are saved locally in this browser and are not stored in a secure account database.</p>
          {message && <p className="mt-4 rounded-xl bg-[#E8F6F4] p-4 text-sm font-bold" role="status">{message}</p>}
          {errors.form && <p className="mt-4 rounded-xl bg-red-50 p-4 text-sm font-bold text-red-700" role="alert">{errors.form}</p>}
          <div className="mt-6 flex flex-wrap items-center gap-5 rounded-xl bg-[#F4F7FA] p-5">
            {photoDraft ? <img src={photoDraft} alt={photoEditing ? "Selected profile photo preview" : "Saved profile photo"} className="size-24 rounded-full object-cover" /> : <span className="grid size-24 place-items-center rounded-full bg-[#123047] text-white"><Icon name="user" className="size-10" /></span>}
            <div><p className="font-extrabold">Profile photo</p><p className="mt-1 text-xs text-slate-500">JPEG, PNG or WebP · maximum 512 KB</p>{photoMessage && <p className="mt-2 text-xs font-bold text-[#087F8C]" role="status">{photoMessage}</p>}{photoEditing ? <div className="mt-3 flex flex-wrap gap-2"><label className={`${secondaryButton} cursor-pointer`}>Choose Photo<input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={selectPhoto} className="sr-only" /></label>{photoDraft && <button type="button" onClick={() => setPhotoDraft(undefined)} className={secondaryButton}>Remove Photo</button>}<button type="button" onClick={savePhoto} className={primaryButton}>Save Photo</button><button type="button" onClick={cancelPhoto} className={secondaryButton}>Cancel</button></div> : <button type="button" onClick={() => { setPhotoEditing(true); setPhotoMessage(""); }} className={`${secondaryButton} mt-3`}>{account.profilePhoto ? "Change Photo" : "Upload Photo"}</button>}{errors.photo && <p className="mt-2 text-xs font-semibold text-red-600">{errors.photo}</p>}</div>
          </div>
          <div className="mt-6 grid gap-5">
            {([
              ["name", "Full name", "text"],
              ["email", "Email address", "email"],
              ["contactNumber", "Contact number", "tel"],
              ["username", "Username", "text"],
            ] as const).map(([key, label, type]) => (
              <label key={key}><span className="mb-2 block text-sm font-bold">{label}</span><input disabled={!editing} type={type} value={draft[key] ?? ""} onChange={(event) => { setDraft({ ...draft, [key]: event.target.value }); setMessage(""); }} className={`${fieldClass} disabled:bg-slate-100 ${errors[key] ? "border-red-500" : ""}`} />{errors[key] && <span className="mt-1 block text-xs font-semibold text-red-600">{errors[key]}</span>}</label>
            ))}
          </div>
          <dl className="mt-6 grid gap-3 rounded-xl border border-slate-200 p-4 text-sm"><div className="flex justify-between"><dt className="text-slate-500">Account role</dt><dd className="font-extrabold">{roleLabels[account.role]}</dd></div><div className="flex justify-between"><dt className="text-slate-500">Approval status</dt><dd className="font-extrabold capitalize">{account.status}</dd></div>{account.role === "operator" && <><div className="flex justify-between"><dt className="text-slate-500">Assigned provider</dt><dd className="font-extrabold">{account.organisation || "Not assigned"}</dd></div><div className="flex justify-between"><dt className="text-slate-500">Permitted modes</dt><dd className="font-extrabold">{account.permittedModes?.join(", ") || "None assigned"}</dd></div></>}</dl>
          <div className="mt-7 flex flex-wrap gap-3">{editing ? <><button type="submit" className={primaryButton}>Save Changes</button><button type="button" onClick={cancel} className={secondaryButton}>Cancel</button></> : <button type="button" onPointerUp={startEditingFromPointer} onClick={startEditingFromClick} className={primaryButton}>Edit Profile</button>}</div>
        </form>
        <form onSubmit={changePassword} className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"><h2 className="text-xl font-extrabold">Change password</h2><p className="mt-2 text-sm text-slate-600">Verify your current password before setting a new one.</p><div className="mt-5 grid gap-4"><label><span className="mb-1 block text-sm font-bold">Current password</span><input type="password" value={passwords.current} onChange={(event) => setPasswords({ ...passwords, current: event.target.value })} className={fieldClass} /></label><label><span className="mb-1 block text-sm font-bold">New password</span><input type="password" value={passwords.next} onChange={(event) => setPasswords({ ...passwords, next: event.target.value })} className={fieldClass} /></label><label><span className="mb-1 block text-sm font-bold">Confirm new password</span><input type="password" value={passwords.confirm} onChange={(event) => setPasswords({ ...passwords, confirm: event.target.value })} className={fieldClass} /></label></div>{passwordMessage && <p className={`mt-4 rounded-xl p-3 text-sm font-bold ${passwordMessage.includes("successfully") ? "bg-[#E8F6F4]" : "bg-red-50 text-red-700"}`} role="status">{passwordMessage}</p>}<button type="submit" className={`${primaryButton} mt-5`}>Change Password</button></form>
      </section>
    </>
  );
}

function statusClass(status: string) {
  return status === "Active" || status === "Approved" || status === "Resolved" || status === "Successful"
    ? "bg-green-100 text-green-800"
    : status === "Rejected" || status === "Failed" || status === "Unavailable" || status === "Disrupted"
      ? "bg-red-100 text-red-800"
      : "bg-amber-100 text-amber-900";
}

function OperatorPage({ page, account, providers, services, records, onSave }: {
  page: Page; account: AccountRecord; providers: ProviderRecord[]; services: ManagedService[]; records: BookingRecord[]; onSave: (service: ManagedService) => string | null;
}) {
  const permittedModes = account.permittedModes?.length ? account.permittedModes : [];
  const assignedProvider = providers[0];
  const initialModes = assignedProvider?.modes.filter((mode) => permittedModes.includes(mode)) ?? [];
  const emptyDraft = { id: "", providerId: assignedProvider?.id, provider: assignedProvider?.name ?? "", mode: initialModes[0] ?? "Bus" as Journey["mode"], origin: "", destination: "", stops: "", depart: "", arrive: "", fare: 0, capacity: 1, status: "Active" as ServiceStatus, accessible: true, updatedAt: "" };
  const [draft, setDraft] = useState<ManagedService>(emptyDraft);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const active = services.filter((service) => service.status === "Active").length;
  const disrupted = services.filter((service) => service.status === "Delayed" || service.status === "Disrupted").length;
  const selectedProvider = providers.find((provider) => provider.id === draft.providerId);
  const compatibleModes = selectedProvider?.modes.filter((mode) => permittedModes.includes(mode)) ?? [];
  const availableForService = (service: ManagedService) => service.mode === "Taxi" ? Math.min(4, Math.max(0, service.capacity)) : Math.max(0, service.capacity - records.filter((record) => record.journey.id === stableHash(service.id) && record.status !== "Cancelled").reduce((sum, record) => sum + passengerCount(record.passenger), 0));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!selectedProvider) nextErrors.provider = "Choose an assigned provider.";
    if (!permittedModes.includes(draft.mode) || !selectedProvider?.modes.includes(draft.mode)) nextErrors.mode = "This transport mode is not supported by the selected provider or assigned to your account.";
    if (!resolveLocation(draft.origin)) nextErrors.origin = "Choose a valid Malaysian origin.";
    if (!resolveLocation(draft.destination)) nextErrors.destination = "Choose a valid Malaysian destination.";
    if (draft.origin === draft.destination) nextErrors.destination = "Origin and destination must differ.";
    if (!draft.depart) nextErrors.depart = "Enter a departure time.";
    if (!draft.arrive) nextErrors.arrive = "Enter an arrival time.";
    if (draft.fare <= 0) nextErrors.fare = "Fare must be greater than RM 0.";
    if (!Number.isFinite(draft.capacity) || draft.capacity < 1) nextErrors.capacity = "Capacity must be at least one.";
    if (draft.mode === "Taxi" && draft.capacity > 4) nextErrors.capacity = "Taxi capacity cannot exceed four passengers.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    const saveError = onSave({ ...draft, providerId: selectedProvider?.id, provider: selectedProvider?.name ?? "", id: draft.id || uniqueCode("SVC-"), origin: resolveLocation(draft.origin)?.name ?? draft.origin, destination: resolveLocation(draft.destination)?.name ?? draft.destination, updatedAt: new Date().toISOString() });
    if (saveError) {
      setErrors({ form: saveError });
      return;
    }
    setDraft(emptyDraft);
    setMessage("Service saved to the timetable and passenger results.");
  };

  const title = page === "operator" ? "Operator dashboard" : page === "operator-services" ? "Transport service management" : page === "operator-timetable" ? "Timetables and availability" : "Operational reports";
  return (
    <>
      <StepHeader eyebrow="Transport operator" title={title} description="Manage locally stored service records. Changes are not published to a live transport network." />
      <section className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
        {page === "operator" && (
          <>
            <div className="grid gap-4 md:grid-cols-4">
              {[["Active services", active], ["Routes managed", new Set(services.map((service) => `${service.origin}-${service.destination}`)).size], ["Upcoming departures", services.filter((service) => service.status !== "Unavailable").length], ["Disruptions", disrupted]].map(([label, value]) => <article key={label} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><p className="text-sm font-bold text-slate-500">{label}</p><p className="mt-3 text-4xl font-extrabold">{value}</p></article>)}
            </div>
            <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><h2 className="text-xl font-extrabold">Available capacity</h2><p className="mt-3 text-4xl font-extrabold">{services.reduce((sum, service) => sum + availableForService(service), 0)} seats</p><p className="mt-2 text-sm text-slate-600">Remaining recorded capacity after confirmed bookings.</p></div>
          </>
        )}
        {page === "operator-services" && (
          <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
            <form onSubmit={submit} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm" noValidate>
              <h2 className="text-xl font-extrabold">{draft.id ? "Edit service" : "Add service"}</h2>
              <datalist id="operator-malaysian-locations">{malaysiaLocationSuggestions.map((suggestion) => <option key={`operator-${suggestion.value}-${suggestion.label}`} value={suggestion.value} label={suggestion.label} />)}</datalist>
              {message && <p className="mt-4 rounded-xl bg-[#E8F6F4] p-3 text-sm font-bold">{message}</p>}
              {errors.form && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-700">{errors.form}</p>}
              <div className="mt-5 grid gap-4">
                <label><span className="mb-1 block text-sm font-bold">Assigned Provider</span><select disabled={providers.length <= 1} value={draft.providerId ?? ""} onChange={(event) => { const provider = providers.find((item) => item.id === event.target.value); const modes = provider?.modes.filter((mode) => permittedModes.includes(mode)) ?? []; setDraft({ ...draft, providerId: provider?.id, provider: provider?.name ?? "", mode: modes.includes(draft.mode) ? draft.mode : modes[0] ?? draft.mode }); setErrors((current) => ({ ...current, provider: "", mode: "" })); }} className={`${fieldClass} disabled:bg-slate-100`}>{providers.map((provider) => <option key={provider.id} value={provider.id}>{provider.name}</option>)}</select>{errors.provider && <span className="text-xs text-red-600">{errors.provider}</span>}<span className="mt-1 block text-xs text-slate-500">{providers.length <= 1 ? "Your account is assigned to one provider." : "Choose from providers assigned by an administrator."}</span></label>
                <label><span className="mb-1 block text-sm font-bold">Permitted transport mode</span><select disabled={compatibleModes.length <= 1} value={draft.mode} onChange={(event) => setDraft({ ...draft, mode: event.target.value as Journey["mode"] })} className={`${fieldClass} disabled:bg-slate-100`}>{compatibleModes.map((mode) => <option key={mode}>{mode}</option>)}</select>{errors.mode && <span className="text-xs text-red-600">{errors.mode}</span>}<span className="mt-1 block text-xs text-slate-500">Supported by {selectedProvider?.name ?? "selected provider"}: {compatibleModes.join(", ") || "None"}</span></label>
                <div className="grid gap-4 sm:grid-cols-2"><label><span className="mb-1 block text-sm font-bold">Origin</span><input list="operator-malaysian-locations" value={draft.origin} onChange={(event) => setDraft({ ...draft, origin: event.target.value })} className={fieldClass} />{errors.origin && <span className="text-xs text-red-600">{errors.origin}</span>}</label><label><span className="mb-1 block text-sm font-bold">Destination</span><input list="operator-malaysian-locations" value={draft.destination} onChange={(event) => setDraft({ ...draft, destination: event.target.value })} className={fieldClass} />{errors.destination && <span className="text-xs text-red-600">{errors.destination}</span>}</label></div>
                <label><span className="mb-1 block text-sm font-bold">Intermediate stops</span><input value={draft.stops} onChange={(event) => setDraft({ ...draft, stops: event.target.value })} className={fieldClass} placeholder="Comma-separated, if applicable" /></label>
                <div className="grid gap-4 sm:grid-cols-2"><label><span className="mb-1 block text-sm font-bold">Departure</span><input type="time" value={draft.depart} onChange={(event) => setDraft({ ...draft, depart: event.target.value })} className={fieldClass} />{errors.depart && <span className="text-xs text-red-600">{errors.depart}</span>}</label><label><span className="mb-1 block text-sm font-bold">Arrival</span><input type="time" value={draft.arrive} onChange={(event) => setDraft({ ...draft, arrive: event.target.value })} className={fieldClass} />{errors.arrive && <span className="text-xs text-red-600">{errors.arrive}</span>}</label></div>
                <div className="grid gap-4 sm:grid-cols-2"><label><span className="mb-1 block text-sm font-bold">Fare (RM)</span><input type="number" min="0.5" step="0.5" value={draft.fare || ""} onChange={(event) => setDraft({ ...draft, fare: Number(event.target.value) })} className={fieldClass} />{errors.fare && <span className="text-xs text-red-600">{errors.fare}</span>}</label><label><span className="mb-1 block text-sm font-bold">Available seats</span><input type="number" min="0" value={draft.capacity} onChange={(event) => setDraft({ ...draft, capacity: Number(event.target.value) })} className={fieldClass} />{errors.capacity && <span className="text-xs text-red-600">{errors.capacity}</span>}</label></div>
                <label><span className="mb-1 block text-sm font-bold">Status</span><select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as ServiceStatus })} className={fieldClass}>{["Active", "Unavailable", "Delayed", "Disrupted"].map((status) => <option key={status}>{status}</option>)}</select></label>
              </div>
              <div className="mt-6 flex gap-3"><button type="submit" className={primaryButton}>Save service</button>{draft.id && <button type="button" onClick={() => setDraft(emptyDraft)} className={secondaryButton}>Cancel edit</button>}</div>
            </form>
            <div className="grid content-start gap-3">{services.map((service) => <article key={service.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex flex-wrap justify-between gap-4"><div><p className="font-extrabold">{service.provider} · {service.id}</p><p className="mt-1 text-sm text-slate-600">{service.origin} → {service.destination} · {service.depart}–{service.arrive}</p><p className="mt-1 text-sm text-slate-600">{formatMoney(service.fare)} estimated fare · {availableForService(service)} of {service.capacity} seats available</p></div><div className="flex items-start gap-2"><span className={`rounded-full px-3 py-1 text-xs font-extrabold ${statusClass(service.status)}`}>{service.status}</span><button onClick={() => { setDraft({ ...service, providerId: service.providerId ?? providerIdForName(service.provider) }); setMessage(""); setErrors({}); }} className={secondaryButton}>Edit</button></div></div></article>)}</div>
          </div>
        )}
        {page === "operator-timetable" && <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm"><table className="w-full min-w-3xl text-left text-sm"><thead className="bg-[#E8F6F4]"><tr>{["Service", "Route", "Departure", "Arrival", "Status", "Availability"].map((heading) => <th key={heading} className="p-4 font-extrabold">{heading}</th>)}</tr></thead><tbody>{services.map((service) => <tr key={service.id} className="border-t border-slate-100"><td className="p-4 font-bold">{service.id}</td><td className="p-4">{service.destination}</td><td className="p-4">{service.depart}</td><td className="p-4">{service.arrive}</td><td className="p-4"><span className={`rounded-full px-3 py-1 text-xs font-bold ${statusClass(service.status)}`}>{service.status}</span></td><td className="p-4">{availableForService(service)} seats</td></tr>)}</tbody></table></div>}
        {page === "operator-reports" && <div className="grid gap-4 md:grid-cols-2"><article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><h2 className="text-xl font-extrabold">Service status summary</h2>{(["Active", "Delayed", "Disrupted", "Unavailable"] as ServiceStatus[]).map((status) => <p key={status} className="mt-4 flex justify-between"><span>{status}</span><strong>{services.filter((service) => service.status === status).length}</strong></p>)}</article><article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><h2 className="text-xl font-extrabold">Capacity report</h2><p className="mt-6 text-4xl font-extrabold">{services.reduce((sum, service) => sum + service.capacity, 0)}</p><p className="mt-2 text-sm text-slate-600">Total seats currently recorded. These are not live operator statistics.</p></article></div>}
      </section>
    </>
  );
}

function AdminPaymentTesting({ attempts, nextOutcome, pendingResolution, onOutcome, onPendingResolution, onResolve }: {
  attempts: PaymentAttempt[]; nextOutcome: MockPaymentOutcome; pendingResolution: "success" | "failed";
  onOutcome: (outcome: MockPaymentOutcome) => void; onPendingResolution: (outcome: "success" | "failed") => void; onResolve: (id: string, outcome: "success" | "failed") => void;
}) {
  const pending = attempts.filter((attempt) => attempt.status === "Pending");
  return <div className="grid gap-6 lg:grid-cols-[0.65fr_1.35fr]">
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-xl font-extrabold">Next payment outcome</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">Applied once to the next passenger payment attempt, then reset to Success.</p>
      <div className="mt-5 grid gap-2">{(["success", "failed", "pending"] as MockPaymentOutcome[]).map((outcome) => <button key={outcome} onClick={() => onOutcome(outcome)} className={`rounded-xl border p-4 text-left font-extrabold capitalize ${nextOutcome === outcome ? "border-[#087F8C] bg-[#E8F6F4]" : "border-slate-200"}`}><span className="flex items-center justify-between">{outcome}{nextOutcome === outcome && <Icon name="check" className="size-4 text-[#087F8C]" />}</span></button>)}</div>
      {nextOutcome === "pending" && <div className="mt-6 border-t border-slate-200 pt-5"><p className="text-sm font-extrabold">Automatic result after 10 seconds</p><div className="mt-3 grid grid-cols-2 gap-2">{(["success", "failed"] as const).map((outcome) => <button key={outcome} onClick={() => onPendingResolution(outcome)} className={`rounded-xl border p-3 text-sm font-bold capitalize ${pendingResolution === outcome ? "border-[#087F8C] bg-[#E8F6F4]" : "border-slate-200"}`}>{outcome}</button>)}</div></div>}
    </div>
    <div><h2 className="mb-4 text-xl font-extrabold">Pending payment tests</h2><div className="grid gap-3">{pending.length ? pending.map((attempt) => <article key={attempt.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="font-extrabold">{attempt.checkoutId} · {formatMoney(attempt.total)}</p><p className="mt-1 text-sm text-slate-600">{attempt.from} → {attempt.to} · {attempt.passenger.name}</p><p className="mt-2 text-xs font-bold text-amber-800">Automatic resolution: {attempt.resolutionOutcome ?? "success"} · {attempt.resolveAt ? new Date(attempt.resolveAt).toLocaleTimeString("en-MY") : "scheduled"}</p><div className="mt-4 flex gap-2"><button onClick={() => onResolve(attempt.id, "success")} className={primaryButton}>Resolve successful</button><button onClick={() => onResolve(attempt.id, "failed")} className={secondaryButton}>Resolve failed</button></div></article>) : <p className="rounded-xl bg-white p-5 text-slate-600">No pending payment tests.</p>}</div></div>
  </div>;
}

function AdminPage({ page, accounts, providers, services, records, attempts, audit, nextOutcome, pendingResolution, onAccountAction, onRoleChange, onAssignOperator, onToggleProvider, onRenameProvider, onOutcome, onPendingResolution, onResolve }: {
  page: Page; accounts: AccountRecord[]; providers: ProviderRecord[]; services: ManagedService[]; records: BookingRecord[]; attempts: PaymentAttempt[]; audit: AuditEntry[];
  nextOutcome: MockPaymentOutcome; onAccountAction: (id: string, action: "approve" | "reject" | "toggle") => void;
  pendingResolution: "success" | "failed";
  onRoleChange: (id: string, role: Exclude<UserRole, "admin">) => void;
  onAssignOperator: (id: string) => void;
  onToggleProvider: (provider: string) => void; onRenameProvider: (provider: string) => void;
  onOutcome: (outcome: MockPaymentOutcome) => void; onPendingResolution: (outcome: "success" | "failed") => void; onResolve: (id: string, outcome: "success" | "failed") => void;
}) {
  const [query, setQuery] = useState("");
  const pending = accounts.filter((account) => account.status === "pending");
  const filteredAccounts = accounts.filter((account) => `${account.name} ${account.email} ${account.role} ${account.status}`.toLowerCase().includes(query.toLowerCase()));
  const filteredRecords = records.filter((record) => `${record.reference} ${record.passenger.name} ${record.journey.operator}`.toLowerCase().includes(query.toLowerCase()));
  const title = page === "admin" ? "Administrator dashboard" : page === "admin-users" ? "User and role management" : page === "admin-providers" ? "Provider and service management" : page === "admin-records" ? "Booking and payment records" : page === "admin-payments" ? "Payment testing" : "Audit logs and reports";
  return (
    <>
      <StepHeader eyebrow="System administrator" title={title} description="Authorised controls for locally stored Wayfare records." />
      <section className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
        <p className="mb-6 rounded-xl bg-amber-50 p-4 text-sm font-semibold text-amber-900">These actions affect local records only. Passwords and payment credentials are never displayed.</p>
        {page === "admin" && <div className="grid gap-4 md:grid-cols-3">{[["User accounts", accounts.length], ["Pending approvals", pending.length], ["Transport services", services.length], ["Confirmed bookings", records.filter((record) => record.status !== "Cancelled").length], ["Tickets issued", records.filter((record) => record.status !== "Cancelled").length], ["Payment attempts", attempts.length]].map(([label, value]) => <article key={label} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><p className="text-sm font-bold text-slate-500">{label}</p><p className="mt-3 text-4xl font-extrabold">{value}</p></article>)}</div>}
        {page === "admin-users" && <><input value={query} onChange={(event) => setQuery(event.target.value)} className={`${fieldClass} mb-5 max-w-xl`} placeholder="Search accounts, roles or status" /><div className="grid gap-3">{filteredAccounts.map((account) => <article key={account.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex flex-wrap items-center justify-between gap-4"><div><p className="font-extrabold">{account.name}</p><p className="mt-1 text-sm text-slate-600">{account.id.startsWith("demo-") ? "Managed account" : account.email} · {roleLabels[account.role]}</p><p className="mt-1 text-xs text-slate-500">Status: {account.status} · {account.active ? "Active" : "Inactive"}</p>{account.role === "operator" && <p className="mt-1 text-xs font-bold text-[#087F8C]">Provider: {account.organisation || "Not assigned"} · Modes: {account.permittedModes?.join(", ") || "None"}</p>}</div><div className="flex flex-wrap gap-2">{account.status === "pending" && <><button onClick={() => onAccountAction(account.id, "approve")} className={primaryButton}>Approve</button><button onClick={() => onAccountAction(account.id, "reject")} className={secondaryButton}>Reject</button></>} {account.role === "operator" && <button onClick={() => onAssignOperator(account.id)} className={secondaryButton}>Assign provider and modes</button>}{!account.id.startsWith("demo-") && account.status === "approved" && <button onClick={() => onAccountAction(account.id, "toggle")} className={secondaryButton}>{account.active ? "Deactivate" : "Activate"}</button>} {!account.id.startsWith("demo-") && account.role !== "admin" && <select value={account.role} onChange={(event) => onRoleChange(account.id, event.target.value as Exclude<UserRole, "admin">)} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold"><option value="passenger">Passenger</option><option value="operator">Transport Operator</option><option value="support">Support Staff</option></select>}</div></div></article>)}</div></>}
        {page === "admin-providers" && <div className="grid gap-4 md:grid-cols-2">{providers.map((providerRecord) => { const provider = providerRecord.name; const providerServices = services.filter((service) => (service.providerId ?? providerIdForName(service.provider)) === providerRecord.id); const enabled = providerServices.some((service) => service.status !== "Unavailable"); return <article key={providerRecord.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><div className="flex justify-between gap-4"><div><h2 className="text-xl font-extrabold">{provider}</h2><p className="mt-1 text-xs font-bold text-[#087F8C]">{providerRecord.id} · {providerRecord.modes.join(", ")}</p><p className="mt-2 text-sm text-slate-600">{providerServices.length} service records · {providerServices.reduce((sum, service) => sum + service.capacity, 0)} seats</p></div><span className={`h-fit rounded-full px-3 py-1 text-xs font-bold ${enabled ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>{enabled ? "Active" : "Inactive"}</span></div><div className="mt-5 flex flex-wrap gap-2"><button onClick={() => onToggleProvider(provider)} disabled={!providerServices.length} className={`${secondaryButton} disabled:cursor-not-allowed disabled:opacity-50`}>{enabled ? "Deactivate provider services" : "Activate provider services"}</button><button onClick={() => onRenameProvider(provider)} className={secondaryButton}>Edit provider name</button></div></article>; })}</div>}
        {page === "admin-records" && <><input value={query} onChange={(event) => setQuery(event.target.value)} className={`${fieldClass} mb-5 max-w-xl`} placeholder="Search booking reference, passenger or provider" /><div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm"><table className="w-full min-w-4xl text-left text-sm"><thead className="bg-[#E8F6F4]"><tr>{["Reference", "Journey", "Status", "Fare", "Payment", "Ticket"].map((heading) => <th key={heading} className="p-4 font-extrabold">{heading}</th>)}</tr></thead><tbody>{filteredRecords.map((record) => <tr key={record.reference} className="border-t border-slate-100"><td className="p-4 font-bold">{record.reference}</td><td className="p-4">{record.from} → {record.to}<span className="block text-xs text-slate-500">{record.journey.operator}</span></td><td className="p-4">{record.status}</td><td className="p-4">{formatMoney(record.total)}</td><td className="p-4">{record.paymentMethod}<span className="block text-xs">{record.paymentStatus}</span></td><td className="p-4">{record.status === "Cancelled" ? "Invalidated" : record.ticketId}</td></tr>)}</tbody></table></div></>}
        {page === "admin-records" && <div className="mt-8"><h2 className="mb-4 text-xl font-extrabold">Simulated payment attempts</h2><div className="grid gap-3">{attempts.filter((attempt) => `${attempt.checkoutId} ${attempt.passenger.name} ${attempt.status}`.toLowerCase().includes(query.toLowerCase())).map((attempt) => <article key={attempt.id} className="rounded-xl border border-slate-200 bg-white p-4"><div className="flex flex-wrap justify-between gap-3"><div><p className="font-extrabold">{attempt.checkoutId} · {attempt.status}</p><p className="mt-1 text-sm text-slate-600">{attempt.from} → {attempt.to} · {attempt.paymentMethod}</p></div><p className="font-extrabold">{formatMoney(attempt.total)}</p></div></article>)}</div></div>}
        {page === "admin-payments" && <AdminPaymentTesting attempts={attempts} nextOutcome={nextOutcome} pendingResolution={pendingResolution} onOutcome={onOutcome} onPendingResolution={onPendingResolution} onResolve={onResolve} />}
        {page === "admin-audit" && <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]"><div className="grid gap-3">{audit.length ? audit.map((entry) => <article key={entry.id} className="rounded-xl border border-slate-200 bg-white p-4"><div className="flex justify-between gap-4"><p className="font-extrabold">{entry.action}</p><time className="text-xs text-slate-500">{new Date(entry.createdAt).toLocaleString("en-MY")}</time></div><p className="mt-1 text-sm text-slate-600">{entry.detail}</p><p className="mt-2 text-xs font-bold text-[#087F8C]">{entry.actor}</p></article>) : <p className="rounded-xl bg-white p-5">No administrative activity recorded yet.</p>}</div><article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><h2 className="text-xl font-extrabold">Administrative report</h2><p className="mt-5 flex justify-between"><span>Approvals pending</span><strong>{pending.length}</strong></p><p className="mt-4 flex justify-between"><span>Service disruptions</span><strong>{services.filter((service) => service.status === "Disrupted" || service.status === "Delayed").length}</strong></p><p className="mt-4 flex justify-between"><span>Refunds pending</span><strong>{records.filter((record) => record.paymentStatus === "Refund pending").length}</strong></p></article></div>}
      </section>
    </>
  );
}

function EnquiryInbox({ enquiries, onUpdate, onCreateCase }: {
  enquiries: CustomerEnquiry[]; onUpdate: (enquiry: CustomerEnquiry) => void; onCreateCase: (enquiry: CustomerEnquiry) => void;
}) {
  const [selectedId, setSelectedId] = useState(enquiries[0]?.id ?? "");
  const [reply, setReply] = useState("");
  const [filter, setFilter] = useState("All");
  const selected = enquiries.find((enquiry) => enquiry.id === selectedId);
  const visible = filter === "All" ? enquiries : enquiries.filter((enquiry) => enquiry.status === filter);
  const sendReply = () => {
    if (!selected || !reply.trim()) return;
    onUpdate({ ...selected, status: "Answered", messages: [...selected.messages, { id: uniqueCode("MSG-"), author: "Support Staff", message: reply.trim(), createdAt: new Date().toISOString() }] });
    setReply("");
  };
  return <section className="mb-10">
    <div className="mb-5 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#087F8C]">Customer enquiries</p><h2 className="mt-2 text-2xl font-extrabold">Enquiry inbox</h2></div><select value={filter} onChange={(event) => setFilter(event.target.value)} className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold">{["All", "Open", "In Progress", "Answered"].map((status) => <option key={status}>{status}</option>)}</select></div>
    <div className="grid gap-5 lg:grid-cols-[0.75fr_1.25fr]">
      <div className="grid content-start gap-2">{visible.map((enquiry) => <button key={enquiry.id} onClick={() => setSelectedId(enquiry.id)} className={`rounded-xl border p-4 text-left transition ${selectedId === enquiry.id ? "border-[#087F8C] bg-[#E8F6F4]" : "border-slate-200 bg-white hover:border-[#087F8C]/40"}`}><div className="flex justify-between gap-3"><span className="font-extrabold">{enquiry.subject}</span><span className={`h-fit rounded-full px-2 py-1 text-[10px] font-bold ${statusClass(enquiry.status)}`}>{enquiry.status}</span></div><p className="mt-2 text-xs text-slate-500">{enquiry.id} · {enquiry.category} · {new Date(enquiry.createdAt).toLocaleDateString("en-MY")}</p>{enquiry.bookingReference && <p className="mt-1 text-xs font-bold">Booking {enquiry.bookingReference}</p>}</button>)}</div>
      {selected ? <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><div className="flex flex-wrap justify-between gap-4"><div><h3 className="text-xl font-extrabold">{selected.subject}</h3><p className="mt-1 text-sm text-slate-500">{selected.category} · {selected.bookingReference || "No booking reference"}</p></div><div className="flex gap-2"><button onClick={() => onUpdate({ ...selected, status: selected.status === "Answered" ? "Open" : "Answered" })} className={secondaryButton}>{selected.status === "Answered" ? "Reopen" : "Mark answered"}</button><button onClick={() => onCreateCase(selected)} className={secondaryButton}>Create case</button></div></div><div className="mt-6 grid gap-3">{selected.messages.map((message) => <div key={message.id} className={`max-w-[85%] rounded-xl p-4 text-sm ${message.author === "Support Staff" ? "ml-auto bg-[#123047] text-white" : "bg-[#F4F7FA] text-[#123047]"}`}><p className="font-extrabold">{message.author}</p><p className="mt-1 leading-6">{message.message}</p><p className={`mt-2 text-xs ${message.author === "Support Staff" ? "text-white/55" : "text-slate-400"}`}>{new Date(message.createdAt).toLocaleString("en-MY")}</p></div>)}</div><div className="mt-6 border-t border-slate-200 pt-5"><label><span className="mb-2 block text-sm font-bold">Reply</span><textarea value={reply} onChange={(event) => setReply(event.target.value)} className={`${fieldClass} min-h-28 resize-y`} placeholder="Type a helpful response" /></label><p className="mt-2 text-xs text-slate-500">Replies are stored in this browser and are not delivered through an external messaging service.</p><button onClick={sendReply} disabled={!reply.trim()} className={`${primaryButton} mt-4 disabled:cursor-not-allowed disabled:opacity-50`}>Send Reply</button></div></article> : <div className="rounded-2xl bg-white p-8 text-slate-600">Select an enquiry to view its conversation.</div>}
    </div>
  </section>;
}

function SupportPage({ page, records, cases, enquiries, onSaveCase, onSaveEnquiry, onCreateCaseFromEnquiry, onCancel, onRefund }: {
  page: Page; records: BookingRecord[]; cases: SupportCase[]; enquiries: CustomerEnquiry[];
  onSaveCase: (supportCase: SupportCase) => void; onSaveEnquiry: (enquiry: CustomerEnquiry) => void; onCreateCaseFromEnquiry: (enquiry: CustomerEnquiry) => void;
  onCancel: (reference: string) => string; onRefund: (reference: string) => string;
}) {
  const [query, setQuery] = useState("");
  const [searched, setSearched] = useState(false);
  const [message, setMessage] = useState("");
  const [draft, setDraft] = useState({ subject: "", description: "", bookingReference: "" });
  const matches = records.filter((record) => `${record.reference} ${record.ticketId} ${record.passenger.email} ${record.passenger.name}`.toLowerCase().includes(query.trim().toLowerCase()));
  const filteredCases = cases.filter((supportCase) => `${supportCase.id} ${supportCase.subject} ${supportCase.bookingReference} ${supportCase.status}`.toLowerCase().includes(query.toLowerCase()));
  const submitCase = (event: FormEvent) => {
    event.preventDefault();
    if (!draft.subject.trim() || !draft.description.trim()) return setMessage("Enter a case subject and description.");
    onSaveCase({ id: uniqueCode("CASE-"), subject: draft.subject.trim(), description: draft.description.trim(), bookingReference: draft.bookingReference.trim(), status: "Open", notes: "", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    setDraft({ subject: "", description: "", bookingReference: "" });
    setMessage("Support case created.");
  };
  const updateCase = (supportCase: SupportCase, status: SupportCaseStatus) => onSaveCase({ ...supportCase, status, notes: status === "Resolved" ? `${supportCase.notes}${supportCase.notes ? " · " : ""}Resolved by support staff.` : supportCase.notes, updatedAt: new Date().toISOString() });
  const title = page === "support" ? "Support dashboard" : page === "support-lookup" ? "Booking and ticket lookup" : "Customer support cases";
  return (
    <>
      <StepHeader eyebrow="Support staff" title={title} description="Authorised support tools using locally stored booking, enquiry and case records." />
      <section className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
        {page === "support" && <div className="grid gap-4 md:grid-cols-4">{[["Open cases", cases.filter((item) => item.status === "Open").length], ["Enquiries awaiting action", enquiries.filter((item) => item.status !== "Answered").length], ["Booking enquiries", enquiries.filter((item) => item.bookingReference).length], ["Answered enquiries", enquiries.filter((item) => item.status === "Answered").length]].map(([label, value]) => <article key={label} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><p className="text-sm font-bold text-slate-500">{label}</p><p className="mt-3 text-4xl font-extrabold">{value}</p></article>)}</div>}
        {page === "support-lookup" && <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"><h2 className="text-xl font-extrabold">Booking and ticket lookup</h2><p className="mt-2 text-sm text-slate-600">Search by booking reference, ticket ID, passenger name or email.</p><div className="mt-5 flex flex-col gap-3 sm:flex-row"><input value={query} onChange={(event) => { setQuery(event.target.value); setSearched(false); }} className={fieldClass} /><button onClick={() => setSearched(true)} className={`${primaryButton} h-14 shrink-0`}>Look up</button></div>{message && <p className="mt-4 rounded-xl bg-[#E8F6F4] p-3 text-sm font-bold">{message}</p>}{searched && query.trim() && <div className="mt-6 grid gap-3">{matches.length ? matches.map((record) => <article key={record.reference} className="rounded-xl border border-slate-200 p-5"><div className="flex flex-wrap justify-between gap-4"><div><p className="font-extrabold">{record.reference} · Ticket {record.ticketId}</p><p className="mt-1 text-sm text-slate-600">{record.from} → {record.to} · {record.date} · {record.journey.operator}</p><p className="mt-1 text-sm text-slate-600">{record.passenger.name} · {record.passenger.email}</p><p className="mt-2 text-xs font-bold">Booking {record.status} · Payment {record.paymentStatus} · Ticket {record.status === "Cancelled" ? "Invalidated" : "Valid"}</p></div><div className="flex flex-wrap items-start gap-2">{record.status !== "Cancelled" && <button onClick={() => { if (window.confirm(`Cancel booking ${record.reference}?`)) setMessage(onCancel(record.reference)); }} className={secondaryButton}>Cancel booking</button>}{record.paymentStatus === "Refund pending" && <button onClick={() => setMessage(onRefund(record.reference))} className={primaryButton}>Complete refund</button>}</div></div></article>) : <p className="rounded-xl bg-amber-50 p-4 text-sm font-semibold text-amber-900">No matching booking or ticket was found.</p>}</div>}{searched && !query.trim() && <p className="mt-4 text-sm font-bold text-red-700">Enter a booking reference, ticket ID, name or email.</p>}</div>}
        {page === "support-cases" && <><EnquiryInbox enquiries={enquiries} onUpdate={onSaveEnquiry} onCreateCase={onCreateCaseFromEnquiry} /><div className="grid gap-6 border-t border-slate-200 pt-10 lg:grid-cols-[0.7fr_1.3fr]"><form onSubmit={submitCase} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><h2 className="text-xl font-extrabold">Create support case</h2>{message && <p className="mt-4 rounded-xl bg-[#E8F6F4] p-3 text-sm font-bold">{message}</p>}<div className="mt-5 grid gap-4"><label><span className="mb-1 block text-sm font-bold">Subject</span><input value={draft.subject} onChange={(event) => setDraft({ ...draft, subject: event.target.value })} className={fieldClass} /></label><label><span className="mb-1 block text-sm font-bold">Booking reference</span><input value={draft.bookingReference} onChange={(event) => setDraft({ ...draft, bookingReference: event.target.value })} className={fieldClass} /></label><label><span className="mb-1 block text-sm font-bold">Description</span><textarea value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} className={`${fieldClass} min-h-32 resize-y`} /></label></div><button type="submit" className={`${primaryButton} mt-5`}>Create case</button></form><div><input value={query} onChange={(event) => setQuery(event.target.value)} className={`${fieldClass} mb-4`} placeholder="Search cases" /><div className="grid gap-3">{filteredCases.map((supportCase) => <article key={supportCase.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex flex-wrap justify-between gap-4"><div><p className="font-extrabold">{supportCase.id} · {supportCase.subject}</p><p className="mt-1 text-sm text-slate-600">{supportCase.description}</p>{supportCase.bookingReference && <p className="mt-2 text-xs font-bold">Booking {supportCase.bookingReference}</p>}</div><span className={`h-fit rounded-full px-3 py-1 text-xs font-bold ${statusClass(supportCase.status)}`}>{supportCase.status}</span></div><div className="mt-4 flex gap-2">{supportCase.status === "Open" && <button onClick={() => updateCase(supportCase, "In Progress")} className={secondaryButton}>Start work</button>}{supportCase.status !== "Resolved" && <button onClick={() => updateCase(supportCase, "Resolved")} className={primaryButton}>Resolve</button>}</div></article>)}</div></div></div></>}
      </section>
    </>
  );
}

function ExplorePage({ onSearchMode }: { onSearchMode: (mode: string) => void }) {
  const [filter, setFilter] = useState("All");
  const options = [
    { type: "Train", title: "Train", icon: "train" as IconName, description: "Comfortable urban and intercity rail connections for many major Malaysian destinations.", benefits: "Step-free options · Predictable station stops · City-centre links", fare: "Indicative fares RM 4–RM 120", duration: "Typical journeys 25 minutes–7 hours" },
    { type: "Bus", title: "Bus", icon: "bus" as IconName, description: "Local and intercity coach services connecting cities, terminals and regional destinations.", benefits: "Wide route coverage · Flexible departure choices · Value-focused fares", fare: "Indicative fares RM 3–RM 70", duration: "Typical journeys 30 minutes–8 hours" },
    { type: "Taxi", title: "Taxi / Ride-hailing", icon: "car" as IconName, description: "Point-to-point taxi and ride-hailing options for direct and first-or-last-mile travel.", benefits: "Direct travel · Flexible pickup · Useful for luggage", fare: "Indicative estimates RM 10–RM 180", duration: "Typical journeys 15 minutes–3 hours" },
    { type: "Combined", title: "Combined Journeys", icon: "globe" as IconName, description: "Connected itineraries that bring rail, bus and local transport into one journey plan.", benefits: "More route choices · Coordinated connections · End-to-end planning", fare: "Indicative fares RM 8–RM 250", duration: "Typical journeys 1–12 hours" },
  ];
  const visible = filter === "All" ? options : options.filter((option) => option.type === filter);
  return (
    <>
      <StepHeader eyebrow="Go further" title="Explore more ways to move." description="Discover connected transport options and then continue with the standard journey search." />
      <section className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
        <div className="mb-7 flex flex-wrap gap-2">{["All", "Train", "Bus", "Taxi", "Combined"].map((option) => <button key={option} onClick={() => setFilter(option)} className={`rounded-full px-4 py-2 text-sm font-bold transition ${filter === option ? "bg-[#087F8C] text-white" : "bg-white text-[#123047] shadow-sm hover:bg-[#E8F6F4]"}`}>{option === "Taxi" ? "Taxi / Ride-hailing" : option === "Combined" ? "Combined Journeys" : option}</button>)}</div>
        <div className="grid gap-4 md:grid-cols-2">
          {visible.map((option, index) => (
            <article key={option.type} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-start justify-between gap-4"><span className="grid size-12 place-items-center rounded-xl bg-[#E8F6F4] text-[#087F8C]"><Icon name={option.icon} /></span><span className="text-sm font-extrabold text-[#123047]/35">0{index + 1}</span></div>
              <h2 className="mt-6 text-2xl font-extrabold">{option.title}</h2>
              <p className="mt-3 text-sm leading-6 text-slate-600">{option.description}</p>
              <p className="mt-4 text-sm font-bold text-[#087F8C]">{option.benefits}</p>
              <div className="mt-5 grid gap-2 rounded-xl bg-[#F4F7FA] p-4 text-sm"><p className="font-bold">{option.fare}</p><p className="text-slate-600">{option.duration}</p><p className="text-xs text-slate-500">Ranges are illustrative and may vary by route, date and availability.</p></div>
              <button onClick={() => onSearchMode(option.type)} className={`${primaryButton} mt-6`}>Search {option.title} <Icon name="arrow" className="size-4" /></button>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

function InfoPage({ session, passengerEmail, records, paymentAttempts, onHome, onLogin, onBookings, onAmend, onRetryPayment, onSubmitEnquiry }: {
  session: UserSession | null;
  passengerEmail: string;
  records: BookingRecord[];
  paymentAttempts: PaymentAttempt[];
  onHome: () => void;
  onLogin: () => void;
  onBookings: () => void;
  onAmend: (record: BookingRecord) => void;
  onRetryPayment: (attempt: PaymentAttempt) => void;
  onSubmitEnquiry: (enquiry: CustomerEnquiry) => void;
}) {
  const [openSection, setOpenSection] = useState<"booking" | "ticket" | "payment">("booking");
  const [bookingQuery, setBookingQuery] = useState("");
  const [bookingReference, setBookingReference] = useState("");
  const [bookingMessage, setBookingMessage] = useState("");
  const [paymentQuery, setPaymentQuery] = useState("");
  const [paymentResultId, setPaymentResultId] = useState("");
  const [paymentMessage, setPaymentMessage] = useState("");
  const [enquiry, setEnquiry] = useState({ category: "Booking" as CustomerEnquiry["category"], subject: "", bookingReference: "", details: "" });
  const [enquiryConfirmation, setEnquiryConfirmation] = useState("");
  const isPassenger = session?.role === "passenger";
  const ownedRecords = isPassenger ? records.filter((record) => record.passenger.email.toLowerCase() === passengerEmail.toLowerCase()) : [];
  const ownedAttempts = isPassenger ? paymentAttempts.filter((attempt) => attempt.passenger.email.toLowerCase() === passengerEmail.toLowerCase()) : [];
  const selectedRecord = ownedRecords.find((record) => record.reference === bookingReference);
  const selectedAttempt = ownedAttempts.find((attempt) => attempt.id === paymentResultId);

  const findBooking = () => {
    const match = ownedRecords.find((record) => record.reference.toLowerCase() === bookingQuery.trim().toLowerCase());
    setBookingMessage(match ? "" : "No booking with that reference was found in your account.");
    setBookingReference(match?.reference ?? "");
  };
  const findPayment = () => {
    const query = paymentQuery.trim().toLowerCase();
    const booking = ownedRecords.find((record) => record.reference.toLowerCase() === query || record.checkoutId.toLowerCase() === query);
    const attempt = ownedAttempts.find((item) => item.checkoutId.toLowerCase() === query) ?? ownedAttempts.find((item) => item.checkoutId === booking?.checkoutId);
    setPaymentResultId(attempt?.id ?? "");
    setPaymentMessage(attempt ? "" : booking ? `Payment status: ${booking.paymentStatus}.` : "No payment was found for that booking reference or checkout ID.");
  };
  const submitEnquiry = (event: FormEvent) => {
    event.preventDefault();
    if (!enquiry.subject.trim() || !enquiry.details.trim()) return;
    const id = uniqueCode("ENQ-");
    onSubmitEnquiry({
      id,
      subject: enquiry.subject.trim(),
      category: enquiry.category,
      bookingReference: enquiry.bookingReference.trim(),
      status: "Open",
      createdAt: new Date().toISOString(),
      accountId: isPassenger ? session.accountId : undefined,
      messages: [{ id: uniqueCode("MSG-"), author: "Passenger", message: enquiry.details.trim(), createdAt: new Date().toISOString() }],
    });
    setEnquiry({ category: "Booking", subject: "", bookingReference: "", details: "" });
    setEnquiryConfirmation(`Thank you. Your enquiry ${id} has been submitted to Wayfare Support.`);
  };

  const sectionButton = (id: "booking" | "ticket" | "payment", number: string, title: string, copy: string) => (
    <button onClick={() => setOpenSection(id)} aria-expanded={openSection === id} className={`w-full rounded-2xl border p-6 text-left shadow-sm transition ${openSection === id ? "border-[#087F8C] bg-[#E8F6F4]" : "border-slate-200 bg-white hover:border-[#087F8C]/40"}`}>
      <span className="grid size-10 place-items-center rounded-xl bg-white text-sm font-extrabold text-[#087F8C]">{number}</span>
      <h2 className="mt-5 text-xl font-extrabold">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">{copy}</p>
    </button>
  );

  return (
    <>
      <StepHeader eyebrow="Travel support" title="How can we help?" description="Quick answers for a smoother Wayfare journey." />
      <section className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
        <div className="grid gap-4 md:grid-cols-3">
          {sectionButton("booking", "01", "Changing a booking", "Find an eligible booking, compare replacement services and confirm an amendment.")}
          {sectionButton("ticket", "02", "Ticket support", "Open My Bookings to find and view the digital ticket for a confirmed journey.")}
          {sectionButton("payment", "03", "Payment help", "Understand payment statuses, check an attempt and retry only when it has failed.")}
        </div>

        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          {openSection === "booking" && <div>
            <h2 className="text-2xl font-extrabold">Change an eligible booking</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">Changes are available until two hours before departure. Search using a booking reference linked to your passenger account.</p>
            {!isPassenger ? <div className="mt-5 rounded-xl bg-amber-50 p-4"><p className="text-sm font-semibold text-amber-900">Sign in as a passenger to securely find and change a booking.</p><button onClick={onLogin} className={`${primaryButton} mt-4`}>Sign in</button></div> : <>
              <div className="mt-5 flex flex-col gap-3 sm:flex-row"><input value={bookingQuery} onChange={(event) => setBookingQuery(event.target.value)} className={fieldClass} placeholder="Booking reference" /><button onClick={findBooking} className={`${primaryButton} h-14 shrink-0`}>Find booking</button></div>
              {bookingMessage && <p className="mt-4 rounded-xl bg-[#E8F6F4] p-4 text-sm font-bold" role="status">{bookingMessage}</p>}
              {selectedRecord && <article className="mt-6 rounded-xl border border-slate-200 p-5">
                <div className="flex flex-wrap justify-between gap-4"><div><p className="text-xs font-extrabold uppercase tracking-wider text-[#087F8C]">{selectedRecord.reference} · {selectedRecord.status}</p><h3 className="mt-2 text-xl font-extrabold">{selectedRecord.from} → {selectedRecord.to}</h3><p className="mt-2 text-sm text-slate-600">{selectedRecord.date} · {selectedRecord.journey.depart}–{selectedRecord.journey.arrive} · {selectedRecord.journey.operator}</p></div><p className="font-extrabold">{formatMoney(selectedRecord.total)}</p></div>
                {canChangeBooking(selectedRecord) ? <div className="mt-6 border-t border-slate-200 pt-5"><p className="text-sm leading-6 text-slate-600">Continue to the shared amendment workflow to change the route, date, departure time or transport mode, review availability and settle any fare difference.</p><button onClick={() => onAmend(selectedRecord)} className={`${primaryButton} mt-4`}>Amend Booking</button></div> : <p className="mt-5 rounded-xl bg-amber-50 p-4 text-sm font-semibold text-amber-900">This booking is not eligible for changes because it is cancelled or past the change cut-off.</p>}
              </article>}
            </>}
          </div>}
          {openSection === "ticket" && <div><h2 className="text-2xl font-extrabold">Find your digital ticket</h2><p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">Signed-in passengers can open My Bookings, choose the relevant confirmed journey and select View ticket. Cancelled bookings do not have a valid ticket.</p><button onClick={isPassenger ? onBookings : onLogin} className={`${primaryButton} mt-6`}>{isPassenger ? "Open My Bookings" : "Sign in to view tickets"}</button></div>}
          {openSection === "payment" && <div>
            <h2 className="text-2xl font-extrabold">Payment status and recovery</h2>
            <div className="mt-5 grid gap-3 md:grid-cols-3">{[["Successful", "Payment completed and the booking can be issued."], ["Pending", "The result is still being checked. Check the same payment again instead of starting another."], ["Failed", "No booking was issued. You may retry the existing checkout."]].map(([status, copy]) => <article key={status} className="rounded-xl bg-[#F4F7FA] p-4"><p className="font-extrabold">{status}</p><p className="mt-2 text-sm leading-6 text-slate-600">{copy}</p></article>)}</div>
            <p className="mt-5 text-sm text-slate-600">Payments are simulated and no real banking credentials, PINs or OTPs are collected.</p>
            {!isPassenger ? <button onClick={onLogin} className={`${primaryButton} mt-5`}>Sign in to check a payment</button> : <>
              <div className="mt-5 flex flex-col gap-3 sm:flex-row"><input value={paymentQuery} onChange={(event) => setPaymentQuery(event.target.value)} className={fieldClass} placeholder="Booking reference or checkout ID" /><button onClick={findPayment} className={`${primaryButton} h-14 shrink-0`}>Check status</button></div>
              {paymentMessage && <p className="mt-4 rounded-xl bg-[#E8F6F4] p-4 text-sm font-bold" role="status">{paymentMessage}</p>}
              {selectedAttempt && <article className="mt-5 rounded-xl border border-slate-200 p-5"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="font-extrabold">{selectedAttempt.checkoutId}</p><p className="mt-1 text-sm text-slate-600">{selectedAttempt.from} → {selectedAttempt.to} · {selectedAttempt.date}</p><p className="mt-2 text-xs font-bold">Attempted {new Date(selectedAttempt.createdAt).toLocaleString("en-MY")}</p></div><span className={`rounded-full px-3 py-1 text-xs font-bold ${statusClass(selectedAttempt.status)}`}>{selectedAttempt.status}</span></div>{selectedAttempt.status === "Failed" && <button onClick={() => onRetryPayment(selectedAttempt)} className={`${primaryButton} mt-5`}>Retry Payment</button>}{selectedAttempt.status === "Pending" && <button onClick={findPayment} className={`${secondaryButton} mt-5`}>Check status again</button>}</article>}
            </>}
          </div>}
        </div>

        <section className="mt-10 scroll-mt-6 rounded-2xl bg-[#123047] p-6 text-white shadow-sm sm:p-8" id="contact-support">
          <div className="grid gap-8 lg:grid-cols-[0.7fr_1.3fr]"><div><p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5DD4C9]">Wayfare Support</p><h2 className="mt-3 text-3xl font-extrabold">Contact Support</h2><p className="mt-3 text-sm leading-6 text-white/70">Send your question to the support inbox. Include a booking reference when your enquiry relates to a journey.</p></div>
            <form onSubmit={submitEnquiry} className="grid gap-4 rounded-xl bg-white p-5 text-[#123047]">
              {enquiryConfirmation && <p className="rounded-xl bg-[#E8F6F4] p-4 text-sm font-bold" role="status">{enquiryConfirmation}</p>}
              <label><span className="mb-1 block text-sm font-bold">Category</span><select value={enquiry.category} onChange={(event) => setEnquiry({ ...enquiry, category: event.target.value as CustomerEnquiry["category"] })} className={fieldClass}>{["Booking", "Ticket", "Payment", "Journey Planning", "Other"].map((category) => <option key={category}>{category}</option>)}</select></label>
              <label><span className="mb-1 block text-sm font-bold">Subject</span><input required value={enquiry.subject} onChange={(event) => setEnquiry({ ...enquiry, subject: event.target.value })} className={fieldClass} /></label>
              <label><span className="mb-1 block text-sm font-bold">Booking reference <span className="font-normal text-slate-500">(optional)</span></span><input value={enquiry.bookingReference} onChange={(event) => setEnquiry({ ...enquiry, bookingReference: event.target.value })} className={fieldClass} /></label>
              <label><span className="mb-1 block text-sm font-bold">Details</span><textarea required value={enquiry.details} onChange={(event) => setEnquiry({ ...enquiry, details: event.target.value })} className={`${fieldClass} min-h-32 resize-y`} /></label>
              <button type="submit" className={primaryButton}>Submit enquiry</button>
            </form>
          </div>
        </section>
      </section>
      <div className="pb-14 text-center"><button onClick={onHome} className={secondaryButton}>Plan a journey</button></div>
    </>
  );
}

function Stats() {
  return (
    <section className="border-t border-[#123047]/10 bg-[#E8F6F4]">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 sm:grid-cols-3 lg:px-8">
        {[["100+", "trusted operators"], ["24/7", "journey support"], ["RM 0.00", "booking fees"]].map(([value, label]) => (
          <div key={label} className="flex items-baseline gap-3 sm:justify-center"><p className="text-3xl font-extrabold tracking-[-0.05em]">{value}</p><p className="text-sm font-semibold text-[#123047]/55">{label}</p></div>
        ))}
      </div>
    </section>
  );
}

const publicPages: Page[] = ["home", "results", "compare", "journey-details", "login", "register", "explore", "help"];
const passengerOnlyPages: Page[] = ["booking", "payment", "confirmation", "ticket", "bookings", "amendment", "amendment-confirmation", "profile"];
const operatorPages: Page[] = ["operator", "operator-services", "operator-timetable", "operator-reports", "profile"];
const adminPages: Page[] = ["admin", "admin-users", "admin-providers", "admin-records", "admin-payments", "admin-audit", "profile"];
const supportPages: Page[] = ["support", "support-lookup", "support-cases", "profile"];

export function canAccessPage(page: Page, session: UserSession | null) {
  if (!session) return publicPages.includes(page);
  if (session.role === "passenger") return [...publicPages.filter((item) => !["login", "register"].includes(item)), ...passengerOnlyPages].includes(page);
  if (session.role === "operator") return operatorPages.includes(page);
  if (session.role === "admin") return adminPages.includes(page);
  return supportPages.includes(page);
}

export default function App() {
  const [page, setPage] = useState<Page>("home");
  const [session, setSession] = useState<UserSession | null>(null);
  const [accounts, setAccounts] = useState<AccountRecord[]>(() => loadAccounts());
  const [services, setServices] = useState<ManagedService[]>(() => loadServices());
  const [providers, setProviders] = useState<ProviderRecord[]>(() => loadProviders());
  const [supportCases, setSupportCases] = useState<SupportCase[]>(() => loadArray(SUPPORT_CASE_STORAGE_KEY, []));
  const [enquiries, setEnquiries] = useState<CustomerEnquiry[]>(() => loadArray(ENQUIRY_STORAGE_KEY, defaultEnquiries));
  const [audit, setAudit] = useState<AuditEntry[]>(() => loadArray(AUDIT_STORAGE_KEY, []));
  const [paymentAttempts, setPaymentAttempts] = useState<PaymentAttempt[]>(() => loadArray(PAYMENT_ATTEMPT_STORAGE_KEY, []));
  const [amendments, setAmendments] = useState<AmendmentRecord[]>(() => loadArray(AMENDMENT_STORAGE_KEY, []));
  const [nextPaymentOutcome, setNextPaymentOutcome] = useState<MockPaymentOutcome>(() => loadNextPaymentOutcome());
  const [pendingResolutionOutcome, setPendingResolutionOutcome] = useState<"success" | "failed">(() => loadPendingResolutionOutcome());
  const [profile, setProfile] = useState<PassengerProfile>(() => loadPassengerProfile());
  const [pendingPage, setPendingPage] = useState<Page | null>(null);
  const [feedback, setFeedback] = useState("");
  const [from, setFrom] = useState("KL Sentral");
  const [to, setTo] = useState("KLIA");
  const [date, setDate] = useState("2026-07-18");
  const [time, setTime] = useState("09:00");
  const [timePreference, setTimePreference] = useState("Depart after");
  const [passengers, setPassengers] = useState(1);
  const [activeMode, setActiveMode] = useState("All modes");
  const [accessibilityRequired, setAccessibilityRequired] = useState(false);
  const [favourites, setFavourites] = useState<FavouriteRoute[]>([]);
  const [favouriteMessage, setFavouriteMessage] = useState("");
  const [selectedJourney, setSelectedJourney] = useState<Journey>(journeys[0]);
  const [comparedJourneys, setComparedJourneys] = useState<Journey[]>([]);
  const [booking, setBooking] = useState<Booking>({ name: "", email: "", adult: 1, student: 0, elderly: 0 });
  const [records, setRecords] = useState<BookingRecord[]>(() => loadBookingRecords());
  const [activeRecord, setActiveRecord] = useState<BookingRecord | null>(null);
  const [amendmentBookingReference, setAmendmentBookingReference] = useState("");
  const [activeAmendmentId, setActiveAmendmentId] = useState("");
  const [searchErrors, setSearchErrors] = useState<Record<string, string>>({});
  const paymentLock = useRef(false);
  const amendmentLock = useRef(false);
  const [checkoutId, setCheckoutId] = useState(() => uniqueCode("CHK-"));
  const bookingAlternatives = useMemo(
    () => generateJourneys(from, to, date, selectedJourney.depart, "Depart after")
      .map((journey) => journeyWithAvailability(journey, date, records))
      .filter((journey) => journey.id !== selectedJourney.id && hasAvailability(journey, booking)),
    [booking, date, from, records, selectedJourney.depart, selectedJourney.id, to],
  );

  useEffect(() => {
    saveBookingRecords(records);
  }, [records]);

  useEffect(() => saveAccounts(accounts), [accounts]);
  useEffect(() => saveArray(SERVICE_STORAGE_KEY, services), [services]);
  useEffect(() => saveArray(PROVIDER_STORAGE_KEY, providers), [providers]);
  useEffect(() => saveArray(SUPPORT_CASE_STORAGE_KEY, supportCases), [supportCases]);
  useEffect(() => saveArray(ENQUIRY_STORAGE_KEY, enquiries), [enquiries]);
  useEffect(() => saveArray(AUDIT_STORAGE_KEY, audit), [audit]);
  useEffect(() => saveArray(PAYMENT_ATTEMPT_STORAGE_KEY, paymentAttempts), [paymentAttempts]);
  useEffect(() => saveArray(AMENDMENT_STORAGE_KEY, amendments), [amendments]);

  const addAudit = (action: string, detail: string, actor = session?.name ?? "Wayfare system") => {
    setAudit((current) => [{ id: uniqueCode("AUD-"), action, actor, detail, createdAt: new Date().toISOString() }, ...current].slice(0, 100));
  };

  const navigate = (destination: Page) => {
    setFeedback("");
    if (canAccessPage(destination, session)) {
      setPage(destination);
    } else if (!session && passengerOnlyPages.includes(destination)) {
      setPendingPage(destination);
      setFeedback(destination === "booking" || destination === "payment"
        ? "Please sign in as a passenger to book this journey."
        : "Please sign in as a passenger to access bookings and tickets.");
      setPage("login");
    } else {
      setFeedback(`This page is restricted to the appropriate Wayfare role. You have been returned to the ${session ? roleLabels[session.role] : "public"} home page.`);
      setPage(roleHome(session?.role));
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const login = (loginId: string, password: string, selectedRole: UserRole) => {
    const result = authenticateAccount(accounts, loginId, password, selectedRole);
    if (!result.account) return result.error;
    const account = result.account;
    setSession({ accountId: account.id, role: account.role, name: account.name, profilePhoto: account.profilePhoto });
    if (account.role === "passenger") {
      const passengerProfile = account.id === "demo-passenger" ? profile : { fullName: account.name, email: account.email, contactNumber: account.contactNumber };
      setProfile(passengerProfile);
      savePassengerProfile(passengerProfile);
      setSession({ accountId: account.id, role: account.role, name: passengerProfile.fullName, profilePhoto: account.profilePhoto });
    }
    if (account.role === "passenger" && pendingPage && passengerOnlyPages.includes(pendingPage)) {
      setPage(pendingPage);
      setFeedback("Signed in successfully. You can continue where you left off.");
    } else {
      setPage(roleHome(account.role));
      setFeedback(`Signed in successfully as ${roleLabels[account.role]}.`);
    }
    setPendingPage(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
    return null;
  };

  const register = (role: UserRole, fields: Record<string, string>) => {
    const email = fields.email.trim().toLowerCase();
    if (accounts.some((account) => account.email.toLowerCase() === email)) return "ERROR:An account with this email address already exists.";
    const status: AccountStatus = role === "passenger" ? "approved" : role === "admin" ? "restricted" : "pending";
    const account: AccountRecord = {
      id: uniqueCode("ACC-"),
      role,
      name: fields.fullName.trim(),
      email,
      contactNumber: fields.contact.trim(),
      passwordHash: passwordHash(fields.password),
      status,
      active: role === "passenger",
      createdAt: new Date().toISOString(),
      organisation: fields.organisation?.trim() || undefined,
      employeeId: fields.employeeId?.trim() || undefined,
      username: email.split("@")[0],
    };
    setAccounts((current) => [...current, account]);
    addAudit("Account registration", `${account.name} requested ${roleLabels[role]} access. Status: ${status}.`, "Public registration");
    if (role === "passenger") return "Your simulated passenger account is active. You can now sign in with your email address and password.";
    if (role === "admin") return "Your administrator setup request was recorded as restricted. Public registration cannot create an active administrator.";
    return `Your ${roleLabels[role]} request is pending authorised administrator approval.`;
  };

  const logout = () => {
    setSession(null);
    setActiveRecord(null);
    setPendingPage(null);
    setFeedback("You have been logged out successfully.");
    setPage("login");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const saveAccountProfile = (nextProfile: { name: string; email: string; contactNumber: string; username: string; profilePhoto?: string }) => {
    if (!session) return "You must be signed in to update this profile.";
    if (accounts.some((account) => account.id !== session.accountId && account.email.toLowerCase() === nextProfile.email.toLowerCase())) return "That email address is already used by another account.";
    if (accounts.some((account) => account.id !== session.accountId && account.username?.toLowerCase() === nextProfile.username.toLowerCase())) return "That username is already used by another account.";
    const currentAccount = accounts.find((account) => account.id === session.accountId);
    if (!currentAccount) return "The signed-in account could not be found.";
    const previousPassengerEmail = profile.email;
    const updatedAccounts = accounts.map((account) => account.id === session.accountId ? { ...account, name: nextProfile.name, email: nextProfile.email, contactNumber: nextProfile.contactNumber, username: nextProfile.username, profilePhoto: nextProfile.profilePhoto } : account);
    try {
      window.localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify(updatedAccounts));
    } catch {
      return "The profile could not be saved in this browser. Remove the photo or free local storage and try again.";
    }
    setAccounts(updatedAccounts);
    setSession((current) => current ? { ...current, name: nextProfile.name, profilePhoto: nextProfile.profilePhoto } : current);
    if (session.role === "passenger") {
      const passengerProfile = { fullName: nextProfile.name, email: nextProfile.email, contactNumber: nextProfile.contactNumber };
      setProfile(passengerProfile);
      savePassengerProfile(passengerProfile);
      setBooking((current) => ({ ...current, name: nextProfile.name, email: nextProfile.email }));
      setRecords((current) => current.map((record) => record.passenger.email.toLowerCase() === previousPassengerEmail.toLowerCase() ? { ...record, passenger: { ...record.passenger, name: nextProfile.name, email: nextProfile.email } } : record));
    }
    addAudit("Own profile updated", `${currentAccount.id} updated personal account information.`, nextProfile.name);
    return null;
  };

  const changeOwnPassword = (currentPassword: string, newPassword: string) => {
    if (!session) return "You must be signed in to change your password.";
    const account = accounts.find((item) => item.id === session.accountId);
    if (!account || account.passwordHash !== passwordHash(currentPassword)) return "The current password is incorrect.";
    if (newPassword.length < 8) return "The new password must contain at least 8 characters.";
    const updatedAccounts = accounts.map((item) => item.id === session.accountId ? { ...item, passwordHash: passwordHash(newPassword) } : item);
    try {
      window.localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify(updatedAccounts));
    } catch {
      return "The password change could not be saved in this browser.";
    }
    setAccounts(updatedAccounts);
    addAudit("Password changed", `${account.id} changed their own password.`, account.name);
    return null;
  };

  const search = () => {
    const resolvedFrom = resolveLocation(from);
    const resolvedTo = resolveLocation(to);
    const errors = validateSearchInput(from, to, date, time);
    setSearchErrors(errors);
    if (!Object.keys(errors).length && resolvedFrom && resolvedTo) {
      setFrom(resolvedFrom.name);
      setTo(resolvedTo.name);
      setComparedJourneys([]);
      navigate("results");
    }
  };

  const updateSearchField = (field: string, setter: (value: string) => void) => (value: string) => {
    setter(value);
    setSearchErrors((current) => {
      if (!current[field]) return current;
      const nextErrors = { ...current };
      delete nextErrors[field];
      if (field === "from" && current.to === "Origin and destination must be different.") delete nextErrors.to;
      return nextErrors;
    });
  };

  const saveFavourite = () => {
    const cleanFrom = from.trim();
    const cleanTo = to.trim();
    if (!cleanFrom || !cleanTo || cleanFrom.toLowerCase() === cleanTo.toLowerCase()) {
      setFavouriteMessage("Enter two different places before saving this route.");
      return;
    }
    if (favourites.some((route) => route.from.toLowerCase() === cleanFrom.toLowerCase() && route.to.toLowerCase() === cleanTo.toLowerCase())) {
      setFavouriteMessage("This route is already in your favourites.");
      return;
    }
    setFavourites((current) => [...current, { id: Date.now(), from: cleanFrom, to: cleanTo }]);
    setFavouriteMessage("Route saved to favourites.");
  };

  const useFavourite = (route: FavouriteRoute) => {
    setFrom(route.from);
    setTo(route.to);
    setSearchErrors({});
    setFavouriteMessage(`Selected ${route.from} to ${route.to}.`);
  };

  const removeFavourite = (id: number) => {
    setFavourites((current) => current.filter((route) => route.id !== id));
    setFavouriteMessage("Favourite route removed.");
  };

  const viewJourneyDetails = (journey: Journey) => {
    setSelectedJourney(journeyWithAvailability(journey, date, records));
    setFrom(journey.from);
    setTo(journey.to);
    navigate("journey-details");
  };

  const selectJourney = (journey: Journey) => {
    setSelectedJourney(journeyWithAvailability(journey, date, records));
    setFrom(journey.from);
    setTo(journey.to);
    setBooking((current) => ({ ...current, adult: passengers, student: 0, elderly: 0 }));
    paymentLock.current = false;
    setCheckoutId(uniqueCode("CHK-"));
    navigate("booking");
  };

  const toggleComparedJourney = (journey: Journey) => {
    setComparedJourneys((current) => current.some((selected) => selected.id === journey.id)
      ? current.filter((selected) => selected.id !== journey.id)
      : current.length < 3 ? [...current, journey] : current);
  };

  const saveManagedService = (service: ManagedService) => {
    if (session?.role !== "operator") return "Only transport operators can save services.";
    const account = accounts.find((item) => item.id === session.accountId);
    const existing = services.find((item) => item.id === service.id);
    const authorisedProviderIds = account?.authorisedProviderIds?.length
      ? account.authorisedProviderIds
      : account?.organisation ? [providerIdForName(account.organisation)] : [];
    const selectedProvider = providers.find((provider) => provider.id === service.providerId);
    const existingProviderId = existing ? existing.providerId ?? providerIdForName(existing.provider) : undefined;
    if (!account || !selectedProvider || !authorisedProviderIds.includes(selectedProvider.id)) return "The selected provider is not assigned to this account.";
    if (!account.permittedModes?.includes(service.mode) || !selectedProvider.modes.includes(service.mode)) return "The selected provider does not support this authorised transport mode.";
    if (service.provider !== selectedProvider.name) return "The provider relationship is invalid. Select the provider again.";
    if (existing && existingProviderId && !authorisedProviderIds.includes(existingProviderId)) return "You cannot edit another provider’s service.";
    const safeService = { ...service, providerId: selectedProvider.id, provider: selectedProvider.name, capacity: service.mode === "Taxi" ? Math.min(4, Math.max(1, service.capacity)) : Math.max(1, service.capacity) };
    setServices((current) => current.some((item) => item.id === safeService.id) ? current.map((item) => item.id === safeService.id ? safeService : item) : [...current, safeService]);
    addAudit("Service update", `${service.id}: ${service.origin} to ${service.destination}, ${service.status}, ${formatMoney(service.fare)}.`, session.name);
    return null;
  };

  const assignOperatorProvider = (id: string) => {
    if (session?.role !== "admin") return;
    const account = accounts.find((item) => item.id === id && item.role === "operator");
    if (!account) return;
    const currentNames = providers.filter((provider) => account.authorisedProviderIds?.includes(provider.id) || provider.name === account.organisation).map((provider) => provider.name);
    const requestedNames = window.prompt(`Assign existing providers using comma-separated names. Available providers: ${providers.map((provider) => provider.name).join(", ")}`, currentNames.join(", ") || account.organisation || providers[0]?.name)?.split(",").map((name) => name.trim()).filter(Boolean);
    const assignedProviders = requestedNames?.map((name) => providers.find((provider) => provider.name.toLowerCase() === name.toLowerCase()));
    if (!assignedProviders?.length || assignedProviders.some((provider) => !provider)) return window.alert("Every assignment must match an existing provider.");
    const supportedModes = [...new Set(assignedProviders.flatMap((provider) => provider?.modes ?? []))];
    const requestedModes = window.prompt(`Permitted modes across the selected providers (${supportedModes.join(", ")}). Enter comma-separated values.`, account.permittedModes?.join(", ") || supportedModes.join(", "))?.split(",").map((mode) => mode.trim()).filter(Boolean) as Journey["mode"][] | undefined;
    if (!requestedModes?.length || requestedModes.some((mode) => !supportedModes.includes(mode))) return window.alert("Every assigned mode must be supported by at least one selected provider.");
    const validProviders = assignedProviders.filter((provider): provider is ProviderRecord => Boolean(provider));
    setAccounts((current) => current.map((item) => item.id === id ? { ...item, organisation: validProviders[0].name, authorisedProviderIds: validProviders.map((provider) => provider.id), permittedModes: requestedModes } : item));
    addAudit("Operator provider assignment", `${account.name} was assigned to ${validProviders.map((provider) => provider.name).join(", ")}: ${requestedModes.join(", ")}.`, session.name);
  };

  const accountAction = (id: string, action: "approve" | "reject" | "toggle") => {
    if (session?.role !== "admin") return;
    const account = accounts.find((item) => item.id === id);
    if (!account || account.id.startsWith("demo-") || account.role === "admin") return;
    setAccounts((current) => action === "approve" || action === "reject"
      ? updateStaffApproval(current, id, action)
      : current.map((item) => item.id === id && item.status === "approved" ? { ...item, active: !item.active } : item));
    addAudit(`Account ${action}`, `${account.name} (${roleLabels[account.role]}) was ${action === "toggle" ? account.active ? "deactivated" : "activated" : `${action}d`}.`, session.name);
  };

  const changeAccountRole = (id: string, role: Exclude<UserRole, "admin">) => {
    if (session?.role !== "admin") return;
    const account = accounts.find((item) => item.id === id);
    if (!account || account.id.startsWith("demo-") || account.role === "admin") return;
    setAccounts((current) => current.map((item) => item.id === id ? { ...item, role, status: "approved", active: true } : item));
    addAudit("Account role update", `${account.name} was assigned the ${roleLabels[role]} role by an authorised administrator.`, session.name);
  };

  const toggleProvider = (provider: string) => {
    if (session?.role !== "admin") return;
    const enabled = services.some((service) => service.provider === provider && service.status !== "Unavailable");
    setServices((current) => current.map((service) => service.provider === provider ? { ...service, status: enabled ? "Unavailable" : "Active", updatedAt: new Date().toISOString() } : service));
    addAudit("Provider service status", `${provider} services were ${enabled ? "deactivated" : "activated"}.`, session.name);
  };

  const renameProvider = (provider: string) => {
    if (session?.role !== "admin") return;
    const nextName = window.prompt("Enter the updated provider name.", provider)?.trim();
    if (!nextName || nextName === provider) return;
    const includesTaxi = services.some((service) => service.provider === provider && service.mode === "Taxi");
    if (includesTaxi && !taxiProviders.includes(nextName as typeof taxiProviders[number])) {
      window.alert("Taxi providers must use Grab, AirAsia ride or Local Taxi.");
      return;
    }
    setServices((current) => current.map((service) => service.provider === provider ? { ...service, provider: nextName, updatedAt: new Date().toISOString() } : service));
    setProviders((current) => current.map((item) => item.name === provider ? { ...item, name: nextName } : item));
    setAccounts((current) => current.map((account) => account.role === "operator" && account.organisation === provider ? { ...account, organisation: nextName } : account));
    addAudit("Provider update", `${provider} was renamed to ${nextName} in service records.`, session.name);
  };

  const saveSupportCase = (supportCase: SupportCase) => {
    if (session?.role !== "support") return;
    setSupportCases((current) => current.some((item) => item.id === supportCase.id) ? current.map((item) => item.id === supportCase.id ? supportCase : item) : [supportCase, ...current]);
    addAudit("Support case update", `${supportCase.id}: ${supportCase.subject} (${supportCase.status}).`, session.name);
  };

  const saveEnquiry = (enquiry: CustomerEnquiry) => {
    if (session?.role !== "support") return;
    setEnquiries((current) => current.map((item) => item.id === enquiry.id ? enquiry : item));
    addAudit("Customer enquiry update", `${enquiry.id}: ${enquiry.subject} (${enquiry.status}).`, session.name);
  };

  const submitEnquiry = (enquiry: CustomerEnquiry) => {
    setEnquiries((current) => [enquiry, ...current]);
    addAudit("Customer enquiry submitted", `${enquiry.id}: ${enquiry.subject} (Open).`, session?.name ?? "Public visitor");
  };

  const createCaseFromEnquiry = (enquiry: CustomerEnquiry) => {
    if (session?.role !== "support") return;
    const existing = supportCases.find((supportCase) => supportCase.notes.includes(enquiry.id));
    if (existing) return;
    const supportCase: SupportCase = { id: uniqueCode("CASE-"), subject: enquiry.subject, description: enquiry.messages.map((message) => `${message.author}: ${message.message}`).join("\n"), bookingReference: enquiry.bookingReference, status: "Open", notes: `Created from ${enquiry.id}`, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    setSupportCases((current) => [supportCase, ...current]);
    setEnquiries((current) => current.map((item) => item.id === enquiry.id ? { ...item, status: "In Progress" } : item));
    addAudit("Support case created from enquiry", `${supportCase.id} was created from ${enquiry.id}.`, session.name);
  };

  const setPaymentTestingOutcome = (outcome: MockPaymentOutcome) => {
    if (session?.role !== "admin") return;
    setNextPaymentOutcome(outcome);
    window.localStorage.setItem(PAYMENT_OUTCOME_STORAGE_KEY, outcome);
    addAudit("Payment test configured", `Next simulated payment outcome set to ${outcome}.`, session.name);
  };

  const setPendingPaymentResolution = (outcome: "success" | "failed") => {
    if (session?.role !== "admin") return;
    setPendingResolutionOutcome(outcome);
    window.localStorage.setItem(PAYMENT_PENDING_RESOLUTION_STORAGE_KEY, outcome);
    addAudit("Pending payment configuration", `Automatic pending payment resolution set to ${outcome}.`, session.name);
  };

  const consumePaymentOutcome = () => {
    const outcome = nextPaymentOutcome;
    const resolution = pendingResolutionOutcome;
    setNextPaymentOutcome("success");
    window.localStorage.setItem(PAYMENT_OUTCOME_STORAGE_KEY, "success");
    return { outcome, resolution };
  };

  const total = calculateFare(selectedJourney, booking);
  const confirmPaymentAttempt = (attempt: PaymentAttempt, showConfirmation: boolean) => {
    const existingRecord = [...records, ...loadBookingRecords()].find((record) => record.checkoutId === attempt.checkoutId);
    if (existingRecord) {
      if (showConfirmation) {
        paymentLock.current = true;
        setActiveRecord(existingRecord);
        navigate("confirmation");
      }
      return existingRecord;
    }
    const record: BookingRecord = {
      reference: uniqueCode("WYF"),
      ticketId: uniqueCode("TKT-"),
      checkoutId: attempt.checkoutId,
      journey: attempt.journey,
      from: attempt.from,
      to: attempt.to,
      date: attempt.date,
      passenger: { ...attempt.passenger },
      total: attempt.total,
      status: "Confirmed",
      paymentStatus: "Successful",
      paymentMethod: attempt.paymentMethod,
      seat: `${String.fromCharCode(65 + attempt.journey.id % 6)}${1 + attempt.journey.id % 24}`,
      createdAt: new Date().toISOString(),
    };
    setRecords((current) => current.some((item) => item.checkoutId === attempt.checkoutId) ? current : [record, ...current]);
    if (showConfirmation) {
      paymentLock.current = true;
      setActiveRecord(record);
      navigate("confirmation");
    }
    return record;
  };

  const completePayment = (completedCheckoutId: string, paymentMethod: string, outcome: MockPaymentOutcome, resolution: "success" | "failed") => {
    if (session?.role !== "passenger") {
      navigate("payment");
      return null;
    }
    const currentJourney = journeyWithAvailability(selectedJourney, date, records);
    if (paymentLock.current || !hasAvailability(currentJourney, booking)) return null;
    const previousAttempt = paymentAttempts.find((attempt) => attempt.checkoutId === completedCheckoutId);
    const attempt: PaymentAttempt = {
      id: previousAttempt?.id ?? uniqueCode("PAY-"),
      checkoutId: completedCheckoutId,
      status: outcome === "success" ? "Successful" : outcome === "failed" ? "Failed" : "Pending",
      paymentMethod,
      journey: currentJourney,
      from,
      to,
      date,
      passenger: { ...booking },
      total,
      createdAt: previousAttempt?.createdAt ?? new Date().toISOString(),
      resolvedAt: outcome === "success" || outcome === "failed" ? new Date().toISOString() : undefined,
      resolveAt: outcome === "pending" ? new Date(Date.now() + 10000).toISOString() : undefined,
      resolutionOutcome: outcome === "pending" ? resolution : undefined,
    };
    setPaymentAttempts((current) => current.some((item) => item.checkoutId === completedCheckoutId) ? current.map((item) => item.checkoutId === completedCheckoutId ? attempt : item) : [attempt, ...current]);
    addAudit("Payment test outcome", `${completedCheckoutId} completed with ${attempt.status}.`, session.name);
    if (outcome === "pending") paymentLock.current = true;
    if (outcome !== "success") return null;
    return confirmPaymentAttempt(attempt, true);
  };

  const finalizePendingPayment = (id: string, outcome: "success" | "failed", actor: string) => {
    const attempt = paymentAttempts.find((item) => item.id === id);
    if (!attempt || attempt.status !== "Pending") return;
    const stillAvailable = hasAvailability(journeyWithAvailability(attempt.journey, attempt.date, records), attempt.passenger);
    const finalOutcome = outcome === "success" && !stillAvailable ? "failed" : outcome;
    const resolved = resolvePendingPaymentAttempt(attempt, finalOutcome);
    setPaymentAttempts((current) => current.map((item) => item.id === id ? resolved : item));
    if (finalOutcome === "failed" && checkoutId === attempt.checkoutId) paymentLock.current = false;
    const showConfirmation = finalOutcome === "success" && session?.role === "passenger" && checkoutId === attempt.checkoutId && page === "payment";
    if (finalOutcome === "success") confirmPaymentAttempt(resolved, showConfirmation);
    addAudit("Pending payment resolved", `${attempt.checkoutId} was resolved as ${resolved.status}.`, actor);
  };

  const resolvePaymentAttempt = (id: string, outcome: "success" | "failed") => {
    if (session?.role !== "admin") return;
    finalizePendingPayment(id, outcome, session.name);
  };

  useEffect(() => {
    const timers = paymentAttempts.filter((attempt) => attempt.status === "Pending").map((attempt) => {
      const delay = Math.max(0, new Date(attempt.resolveAt ?? attempt.createdAt).getTime() - Date.now());
      return window.setTimeout(() => finalizePendingPayment(attempt.id, attempt.resolutionOutcome ?? "success", "Automatic payment check"), delay);
    });
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [paymentAttempts]);

  const viewTicket = (record: BookingRecord) => {
    setActiveRecord(record);
    navigate("ticket");
  };

  const startAmendment = (record: BookingRecord) => {
    const current = records.find((item) => item.reference === record.reference);
    if (session?.role !== "passenger" || !current || current.passenger.email.toLowerCase() !== profile.email.toLowerCase() || !canChangeBooking(current)) return;
    const unresolved = amendments.find((amendment) => amendment.bookingReference === current.reference && (amendment.status === "Awaiting Payment" || amendment.refundStatus === "Pending"));
    if (unresolved?.status === "Completed") {
      setActiveAmendmentId(unresolved.id);
      setActiveRecord(current);
      navigate("amendment-confirmation");
      return;
    }
    setAmendmentBookingReference(current.reference);
    navigate("amendment");
  };

  const showAmendment = (amendment: AmendmentRecord) => {
    const record = records.find((item) => item.reference === amendment.bookingReference);
    if (session?.role !== "passenger" || !record || record.passenger.email.toLowerCase() !== profile.email.toLowerCase() || amendment.status !== "Completed") return;
    setActiveAmendmentId(amendment.id);
    setActiveRecord(record);
    navigate("amendment-confirmation");
  };

  const completeAmendment = (amendment: AmendmentRecord, showConfirmation = true) => {
    const currentRecord = records.find((record) => record.reference === amendment.bookingReference);
    if (!currentRecord) return amendment;
    const updatedRecord: BookingRecord = currentRecord.ticketId === amendment.updatedTicketId ? currentRecord : {
        ...currentRecord,
        from: amendment.proposedFrom,
        to: amendment.proposedTo,
        date: amendment.proposedDate,
        journey: amendment.proposedJourney,
        total: amendment.newFare,
        ticketId: amendment.updatedTicketId,
        seat: `${String.fromCharCode(65 + amendment.proposedJourney.id % 6)}${1 + amendment.proposedJourney.id % 24}`,
        status: "Amended",
        amendedAt: amendment.updatedAt,
      };
    setRecords((current) => current.map((record) => record.reference === amendment.bookingReference ? updatedRecord : record));
    const completed = { ...amendment, status: "Completed" as const, updatedAt: new Date().toISOString() };
    setAmendments((current) => current.some((item) => item.id === completed.id) ? current.map((item) => item.id === completed.id ? completed : item) : [completed, ...current]);
    setActiveAmendmentId(completed.id);
    setActiveRecord(updatedRecord);
    addAudit("Booking amended", `${amendment.bookingReference} was amended. Ticket ${amendment.updatedTicketId} replaced ${amendment.originalTicketId}.`);
    if (showConfirmation) navigate("amendment-confirmation");
    return completed;
  };

  const submitAmendment = async (proposal: { from: string; to: string; date: string; journey: Journey; method?: string }) => {
    const record = records.find((item) => item.reference === amendmentBookingReference);
    if (session?.role !== "passenger" || !record || record.passenger.email.toLowerCase() !== profile.email.toLowerCase() || !canChangeBooking(record) || amendmentLock.current) return null;
    const availableJourney = journeyWithAvailability(proposal.journey, proposal.date, records.filter((item) => item.reference !== record.reference));
    if (!hasAvailability(availableJourney, record.passenger)) return null;
    const newFare = calculateFare(availableJourney, record.passenger);
    const amendmentFee = 0;
    const fareDifference = Math.round((newFare - record.total + amendmentFee) * 100) / 100;
    const unresolved = amendments.find((item) => item.bookingReference === record.reference && (item.status === "Awaiting Payment" || item.refundStatus === "Pending"));
    if (unresolved) return unresolved;
    const existing = amendments.find((item) =>
      item.bookingReference === record.reference
      && item.proposedDate === proposal.date
      && item.proposedJourney.id === availableJourney.id
      && item.proposedFrom === proposal.from
      && item.proposedTo === proposal.to
      && item.status !== "Completed",
    );
    if (existing?.status === "Awaiting Payment") return existing;
    const now = new Date().toISOString();
    const transaction: AmendmentRecord = {
      id: existing?.id ?? uniqueCode("AMD-"),
      bookingReference: record.reference,
      originalJourney: record.journey,
      originalFrom: record.from,
      originalTo: record.to,
      originalDate: record.date,
      originalTicketId: record.ticketId,
      originalFare: record.total,
      proposedJourney: availableJourney,
      proposedFrom: proposal.from,
      proposedTo: proposal.to,
      proposedDate: proposal.date,
      updatedTicketId: existing?.updatedTicketId ?? uniqueCode("TKT-"),
      newFare,
      amendmentFee,
      fareDifference,
      additionalAmount: Math.max(0, fareDifference),
      refundAmount: Math.max(0, -fareDifference),
      paymentMethod: fareDifference > 0 ? proposal.method : undefined,
      paymentStatus: fareDifference > 0 ? "Pending" : "Not required",
      refundMethod: fareDifference < 0 ? proposal.method : undefined,
      refundStatus: fareDifference < 0 ? "Pending" : "Not required",
      status: fareDifference > 0 ? "Awaiting Payment" : "Completed",
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    if (fareDifference === 0) {
      setAmendments((current) => [transaction, ...current.filter((item) => item.id !== transaction.id)]);
      return completeAmendment(transaction);
    }
    if (!proposal.method) return null;
    amendmentLock.current = true;
    const configuration = consumePaymentOutcome();
    setAmendments((current) => [transaction, ...current.filter((item) => item.id !== transaction.id)]);
    const outcome = await mockPayment(configuration.outcome);
    amendmentLock.current = false;
    if (fareDifference > 0) {
      if (outcome === "failed") {
        const failed = { ...transaction, status: "Payment Failed" as const, paymentStatus: "Failed" as const, updatedAt: new Date().toISOString() };
        setAmendments((current) => current.map((item) => item.id === failed.id ? failed : item));
        addAudit("Amendment payment failed", `${record.reference}: ${formatMoney(fareDifference)} was not charged.`);
        return failed;
      }
      if (outcome === "pending") {
        const pending = { ...transaction, resolveAt: new Date(Date.now() + 10000).toISOString(), resolutionOutcome: configuration.resolution };
        setAmendments((current) => current.map((item) => item.id === pending.id ? pending : item));
        addAudit("Amendment payment pending", `${record.reference}: ${formatMoney(fareDifference)} is pending.`);
        return pending;
      }
      const paid = { ...transaction, paymentStatus: "Successful" as const, updatedAt: new Date().toISOString() };
      return completeAmendment(paid);
    }
    const refundStatus: SettlementStatus = outcome === "success" ? "Refunded" : outcome === "failed" ? "Failed" : "Pending";
    const refunded = {
      ...transaction,
      refundStatus,
      resolveAt: outcome === "pending" ? new Date(Date.now() + 10000).toISOString() : undefined,
      resolutionOutcome: outcome === "pending" ? configuration.resolution : undefined,
      updatedAt: new Date().toISOString(),
    };
    setAmendments((current) => current.map((item) => item.id === refunded.id ? refunded : item));
    addAudit("Amendment refund created", `${record.reference}: ${formatMoney(refunded.refundAmount)} refund ${refundStatus}.`);
    return completeAmendment(refunded);
  };

  const finalizePendingAmendment = (id: string) => {
    const amendment = amendments.find((item) => item.id === id);
    if (!amendment || !amendment.resolveAt) return;
    if (amendment.status === "Awaiting Payment" && amendment.paymentStatus === "Pending") {
      const booking = records.find((record) => record.reference === amendment.bookingReference);
      const available = booking && canChangeBooking(booking) && hasAvailability(
        journeyWithAvailability(amendment.proposedJourney, amendment.proposedDate, records.filter((record) => record.reference !== amendment.bookingReference)),
        booking.passenger,
      );
      if (amendment.resolutionOutcome === "success" && available) {
        const paid = { ...amendment, paymentStatus: "Successful" as const, resolveAt: undefined, resolutionOutcome: undefined, updatedAt: new Date().toISOString() };
        completeAmendment(paid, page === "amendment");
        addAudit("Pending amendment payment resolved", `${amendment.bookingReference}: additional payment succeeded.`);
      } else {
        const failed = { ...amendment, status: "Payment Failed" as const, paymentStatus: "Failed" as const, resolveAt: undefined, resolutionOutcome: undefined, updatedAt: new Date().toISOString() };
        setAmendments((current) => current.map((item) => item.id === id ? failed : item));
        if (page === "amendment") setFeedback("The pending amendment payment failed. Your original booking and ticket remain valid, and you can retry.");
        addAudit("Pending amendment payment resolved", `${amendment.bookingReference}: additional payment failed. The original ticket remains valid.`);
      }
      return;
    }
    if (amendment.status === "Completed" && amendment.refundStatus === "Pending") {
      const resolved = { ...amendment, refundStatus: amendment.resolutionOutcome === "success" ? "Refunded" as const : "Failed" as const, resolveAt: undefined, resolutionOutcome: undefined, updatedAt: new Date().toISOString() };
      setAmendments((current) => current.map((item) => item.id === id ? resolved : item));
      if (activeAmendmentId === id) setActiveAmendmentId(id);
      addAudit("Pending amendment refund resolved", `${amendment.bookingReference}: refund ${resolved.refundStatus}.`);
    }
  };

  useEffect(() => {
    const timers = amendments
      .filter((amendment) => amendment.resolveAt && ((amendment.status === "Awaiting Payment" && amendment.paymentStatus === "Pending") || (amendment.status === "Completed" && amendment.refundStatus === "Pending")))
      .map((amendment) => window.setTimeout(() => finalizePendingAmendment(amendment.id), Math.max(0, new Date(amendment.resolveAt ?? amendment.createdAt).getTime() - Date.now())));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [amendments, page, records]);

  const retryPayment = (attempt: PaymentAttempt) => {
    if (session?.role !== "passenger" || attempt.status !== "Failed" || attempt.passenger.email.toLowerCase() !== profile.email.toLowerCase()) return;
    setSelectedJourney(attempt.journey);
    setFrom(attempt.from);
    setTo(attempt.to);
    setDate(attempt.date);
    setBooking({ ...attempt.passenger });
    setCheckoutId(attempt.checkoutId);
    paymentLock.current = false;
    navigate("payment");
  };

  const cancelBooking = (reference: string) => {
    const record = records.find((item) => item.reference === reference);
    if (!record || record.status === "Cancelled" || (session?.role === "passenger" && record.passenger.email.toLowerCase() !== profile.email.toLowerCase())) return;
    setRecords((current) => current.map((record) => record.reference === reference ? { ...record, status: "Cancelled", paymentStatus: "Refund pending" } : record));
    setActiveRecord((current) => current?.reference === reference ? { ...current, status: "Cancelled", paymentStatus: "Refund pending" } : current);
    addAudit("Booking cancellation", `${reference} was cancelled and a simulated refund was marked pending.`);
  };

  const completeRefund = (reference: string) => {
    const record = records.find((item) => item.reference === reference);
    if (!record || record.paymentStatus !== "Refund pending" || (session?.role === "passenger" && record.passenger.email.toLowerCase() !== profile.email.toLowerCase())) return;
    setRecords((current) => current.map((record) => record.reference === reference ? { ...record, paymentStatus: "Refunded" } : record));
    setActiveRecord((current) => current?.reference === reference ? { ...current, paymentStatus: "Refunded" } : current);
    addAudit("Simulated refund", `${reference} was marked refunded for ${formatMoney(record.total)}.`);
  };

  const supportCancelBooking = (reference: string) => {
    if (session?.role !== "support") return "You are not authorised to cancel this booking.";
    const record = records.find((item) => item.reference === reference);
    if (!record) return "Booking not found.";
    if (record.status === "Cancelled") return "This booking is already cancelled.";
    if (!canChangeBooking(record)) return "This booking is past the cancellation cut-off.";
    cancelBooking(reference);
    return `Booking ${reference} was cancelled. A simulated refund is pending.`;
  };

  const supportCompleteRefund = (reference: string) => {
    if (session?.role !== "support") return "You are not authorised to update this refund.";
    const record = records.find((item) => item.reference === reference);
    if (!record) return "Booking not found.";
    if (record.paymentStatus === "Refunded") return "This simulated refund is already complete.";
    if (record.paymentStatus !== "Refund pending") return "This booking has no pending refund.";
    completeRefund(reference);
    return `A simulated refund of ${formatMoney(record.total)} was completed for ${reference}.`;
  };

  const effectivePage = canAccessPage(page, session) ? page : roleHome(session?.role);
  const signedInAccount = session ? accounts.find((account) => account.id === session.accountId) : undefined;
  const profileAccount = signedInAccount?.role === "passenger" ? { ...signedInAccount, name: profile.fullName, email: profile.email, contactNumber: profile.contactNumber } : signedInAccount;
  const providerRecords = providers;
  const operatorProviderIds = signedInAccount?.role === "operator"
    ? signedInAccount.authorisedProviderIds?.length ? signedInAccount.authorisedProviderIds : signedInAccount.organisation ? [providerIdForName(signedInAccount.organisation)] : []
    : [];
  const operatorProviders = providerRecords.filter((provider) => operatorProviderIds.includes(provider.id));
  const operatorServices = services.filter((service) => operatorProviderIds.includes(service.providerId ?? providerIdForName(service.provider)));
  const passengerRecords = session?.role === "passenger" ? records.filter((record) => record.passenger.email.toLowerCase() === profile.email.toLowerCase()) : [];
  const amendmentRecord = passengerRecords.find((record) => record.reference === amendmentBookingReference);
  const activeAmendment = amendments.find((amendment) => amendment.id === activeAmendmentId);
  const amendedRecord = activeAmendment ? passengerRecords.find((record) => record.reference === activeAmendment.bookingReference) : undefined;
  let content: React.ReactNode;
  if (effectivePage === "home") content = <HomePage from={from} setFrom={updateSearchField("from", setFrom)} to={to} setTo={updateSearchField("to", setTo)} date={date} setDate={updateSearchField("date", setDate)} time={time} setTime={updateSearchField("time", setTime)} timePreference={timePreference} setTimePreference={setTimePreference} passengers={passengers} setPassengers={setPassengers} activeMode={activeMode} setActiveMode={setActiveMode} accessibilityRequired={accessibilityRequired} setAccessibilityRequired={setAccessibilityRequired} favourites={favourites} favouriteMessage={favouriteMessage} onSaveFavourite={saveFavourite} onUseFavourite={useFavourite} onRemoveFavourite={removeFavourite} onSearch={search} onSelect={selectJourney} errors={searchErrors} />;
  else if (effectivePage === "results") content = <ResultsPage from={from} to={to} date={date} time={time} timePreference={timePreference} passengers={passengers} accessibilityRequired={accessibilityRequired} activeMode={activeMode} setActiveMode={setActiveMode} managedServices={services} records={records} comparedJourneys={comparedJourneys} onToggleCompare={toggleComparedJourney} onCompare={() => navigate("compare")} onSelect={selectJourney} onDetails={viewJourneyDetails} onEdit={() => navigate("home")} />;
  else if (effectivePage === "compare") content = <ComparisonPage journeys={comparedJourneys} from={from} to={to} date={date} passengers={passengers} onRemove={toggleComparedJourney} onBack={() => navigate("results")} onBook={selectJourney} />;
  else if (effectivePage === "journey-details") content = <JourneyDetailsPage journey={selectedJourney} from={from} to={to} date={date} time={time} timePreference={timePreference} passengers={passengers} accessibilityRequired={accessibilityRequired} onBack={() => navigate("results")} onSelect={() => selectJourney(selectedJourney)} />;
  else if (effectivePage === "booking") content = <BookingPage journey={selectedJourney} from={from} to={to} date={date} initialPassengers={passengers} booking={booking} setBooking={setBooking} total={total} alternatives={bookingAlternatives} onAlternative={(journey) => setSelectedJourney(journey)} onBack={() => navigate("results")} onContinue={() => navigate("payment")} />;
  else if (effectivePage === "payment") content = <PaymentPage journey={selectedJourney} from={from} to={to} date={date} booking={booking} total={total} checkoutId={checkoutId} currentAttempt={paymentAttempts.find((attempt) => attempt.checkoutId === checkoutId)} onBack={() => navigate("booking")} consumeOutcome={consumePaymentOutcome} onPay={completePayment} />;
  else if (effectivePage === "confirmation" && activeRecord) content = <ConfirmationPage record={activeRecord} onTicket={() => navigate("ticket")} onBookings={() => navigate("bookings")} />;
  else if (effectivePage === "ticket" && activeRecord) content = <TicketPage record={activeRecord} onHome={() => navigate("home")} onBookings={() => navigate("bookings")} />;
  else if (effectivePage === "amendment" && amendmentRecord) content = <AmendmentPage key={`${amendmentRecord.reference}-${amendmentRecord.ticketId}`} record={amendmentRecord} records={records} onCancel={() => navigate("bookings")} onSubmit={submitAmendment} />;
  else if (effectivePage === "amendment-confirmation" && activeAmendment && amendedRecord) content = <AmendmentConfirmationPage amendment={activeAmendment} record={amendedRecord} onTicket={() => viewTicket(amendedRecord)} onBookings={() => navigate("bookings")} />;
  else if (effectivePage === "bookings" || effectivePage === "amendment" || effectivePage === "amendment-confirmation") content = <MyBookingsPage records={passengerRecords} amendments={amendments} onViewTicket={viewTicket} onAmend={startAmendment} onViewAmendment={showAmendment} onCancel={cancelBooking} onRefund={completeRefund} onHome={() => navigate("home")} />;
  else if (effectivePage === "profile" && profileAccount) content = <ProfilePage key={profileAccount.id} account={profileAccount} onSave={saveAccountProfile} onChangePassword={changeOwnPassword} onBack={() => navigate(roleHome(session?.role))} />;
  else if (operatorPages.includes(effectivePage) && signedInAccount?.role === "operator") content = <OperatorPage key={`${effectivePage}-${operatorProviderIds.join("-")}`} page={effectivePage} account={signedInAccount} providers={operatorProviders} services={operatorServices} records={records} onSave={saveManagedService} />;
  else if (adminPages.includes(effectivePage)) content = <AdminPage key={effectivePage} page={effectivePage} accounts={accounts} providers={providers} services={services} records={records} attempts={paymentAttempts} audit={audit} nextOutcome={nextPaymentOutcome} pendingResolution={pendingResolutionOutcome} onAccountAction={accountAction} onRoleChange={changeAccountRole} onAssignOperator={assignOperatorProvider} onToggleProvider={toggleProvider} onRenameProvider={renameProvider} onOutcome={setPaymentTestingOutcome} onPendingResolution={setPendingPaymentResolution} onResolve={resolvePaymentAttempt} />;
  else if (supportPages.includes(effectivePage)) content = <SupportPage key={effectivePage} page={effectivePage} records={records} cases={supportCases} enquiries={enquiries} onSaveCase={saveSupportCase} onSaveEnquiry={saveEnquiry} onCreateCaseFromEnquiry={createCaseFromEnquiry} onCancel={supportCancelBooking} onRefund={supportCompleteRefund} />;
  else if (effectivePage === "login" || effectivePage === "register") content = <AuthPage key={effectivePage} mode={effectivePage} navigate={navigate} onLogin={login} onRegister={register} />;
  else if (effectivePage === "explore") content = <ExplorePage onSearchMode={(mode) => { setActiveMode(mode); setSearchErrors({}); navigate("home"); }} />;
  else if (effectivePage === "help") content = <InfoPage session={session} passengerEmail={profile.email} records={records} paymentAttempts={paymentAttempts} onHome={() => navigate("home")} onLogin={() => navigate("login")} onBookings={() => navigate("bookings")} onAmend={startAmendment} onRetryPayment={retryPayment} onSubmitEnquiry={submitEnquiry} />;
  else content = <HomePage from={from} setFrom={updateSearchField("from", setFrom)} to={to} setTo={updateSearchField("to", setTo)} date={date} setDate={updateSearchField("date", setDate)} time={time} setTime={updateSearchField("time", setTime)} timePreference={timePreference} setTimePreference={setTimePreference} passengers={passengers} setPassengers={setPassengers} activeMode={activeMode} setActiveMode={setActiveMode} accessibilityRequired={accessibilityRequired} setAccessibilityRequired={setAccessibilityRequired} favourites={favourites} favouriteMessage={favouriteMessage} onSaveFavourite={saveFavourite} onUseFavourite={useFavourite} onRemoveFavourite={removeFavourite} onSearch={search} onSelect={selectJourney} errors={searchErrors} />;

  return (
    <main className="min-h-screen bg-[#F4F7FA] font-sans text-[#123047]">
      <AppHeader page={effectivePage} session={session} navigate={navigate} onLogout={logout} />
      {feedback && <div className="border-b border-[#087F8C]/20 bg-[#E8F6F4] px-5 py-3 text-center text-sm font-bold" role="status">{feedback}</div>}
      {content}
    </main>
  );
}

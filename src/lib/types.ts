export type OrgStatus = "draft" | "active" | "inactive";
export type OrgType = "college" | "school" | "ngo" | "other";
export type CounselorRole = "primary" | "backup";
export type AlertLevel = "low" | "medium" | "high" | "test";
export type ChannelName = "sms" | "whatsapp" | "email";
export type DeliveryStatus = "queued" | "sent" | "delivered" | "retrying" | "failed";
export type Outcome =
  | "sent"
  | "test"
  | "low_recorded"
  | "skipped_draft"
  | "skipped_inactive"
  | "skipped_no_org"
  | "skipped_repeat";
export type LogRange = "day" | "week" | "month" | "all";

export const ORG_STATUS_LABEL: Record<OrgStatus, string> = {
  draft: "Draft",
  active: "Active",
  inactive: "Inactive",
};
export const ORG_TYPE_LABEL: Record<OrgType, string> = {
  college: "College",
  school: "School",
  ngo: "NGO",
  other: "Other",
};
export const ROLE_LABEL: Record<CounselorRole, string> = { primary: "Primary", backup: "Backup" };
export const LEVEL_LABEL: Record<AlertLevel, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  test: "Test",
};
export const CHANNEL_LABEL: Record<ChannelName, string> = {
  sms: "SMS",
  whatsapp: "WhatsApp",
  email: "Email",
};
export const OUTCOME_LABEL: Record<Outcome, string> = {
  sent: "Sent",
  test: "Test",
  low_recorded: "Recorded only",
  skipped_draft: "Skipped · organization is Draft",
  skipped_inactive: "Skipped · organization is Inactive",
  skipped_no_org: "Skipped · student has no organization",
  skipped_repeat: "Skipped · repeat within 6 hours",
};
export const RANGE_LABEL: Record<LogRange, string> = {
  day: "Last 24 hours",
  week: "Last 7 days",
  month: "Last 30 days",
  all: "All time",
};

export const COUNSELOR_LANGUAGES = [
  "English",
  "Hindi",
  "Kannada",
  "Malayalam",
  "Tamil",
  "Telugu",
  "Marathi",
  "Bengali",
  "Gujarati",
  "Punjabi",
  "Odia",
  "Assamese",
  "Urdu",
];

export const NO_CONSOLE_ACCESS = "This account doesn't have console access.";

export class ApiError extends Error {
  statusCode: number;
  code: string;
  fieldErrors: Record<string, string[]>;
  extra: Record<string, unknown>;

  constructor(
    statusCode: number,
    code: string,
    detail: string,
    fieldErrors: Record<string, string[]> = {},
    extra: Record<string, unknown> = {},
  ) {
    super(detail);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.extra = extra;
  }

  field(name: string): string | undefined {
    const list = this.fieldErrors[name];
    return list && list.length ? list[0] : undefined;
  }

  get isAuth() {
    return this.statusCode === 401;
  }

  static fromBody(statusCode: number, body: unknown): ApiError {
    const m = asMap(body);
    const errors: Record<string, string[]> = {};
    for (const [k, v] of Object.entries(asMap(m.errors))) {
      errors[k] = Array.isArray(v) ? v.map(String) : [String(v)];
    }
    const extra = { ...m };
    delete extra.detail;
    delete extra.code;
    delete extra.errors;
    return new ApiError(
      statusCode,
      asString(m.code, "error"),
      asString(
        m.detail,
        statusCode >= 500 ? "The server had a problem. Try again in a minute." : "Something went wrong.",
      ),
      errors,
      extra,
    );
  }

  static network() {
    return new ApiError(0, "network_error", "Can't reach the Asha server. Check your connection and try again.");
  }
}

export function asMap(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}
export function asList(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}
export function asString(v: unknown, fallback = ""): string {
  return v == null ? fallback : String(v);
}
export function asNullableString(v: unknown): string | null {
  if (v == null) return null;
  const s = String(v);
  return s === "" ? null : s;
}
export function asInt(v: unknown, fallback = 0): number {
  if (typeof v === "number" && Number.isFinite(v)) return Math.trunc(v);
  if (typeof v === "string") {
    const n = Number.parseInt(v, 10);
    return Number.isNaN(n) ? fallback : n;
  }
  return fallback;
}
export function asBool(v: unknown, fallback = false): boolean {
  if (typeof v === "boolean") return v;
  if (typeof v === "string") return v === "true" || v === "1";
  if (typeof v === "number") return v !== 0;
  return fallback;
}
export function asDate(v: unknown): Date | null {
  if (typeof v !== "string") return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

export type LevelChannels = { sms: boolean; whatsapp: boolean; email: boolean };
export type AlertChannels = { medium: LevelChannels; high: LevelChannels };

export function defaultChannels(): AlertChannels {
  return {
    medium: { sms: true, whatsapp: true, email: true },
    high: { sms: true, whatsapp: true, email: true },
  };
}

export function channelLabel(c: LevelChannels): string {
  const on = [c.sms && "SMS", c.whatsapp && "WhatsApp", c.email && "Email"].filter(Boolean) as string[];
  if (!on.length) return "Not set";
  if (on.length === 1) return `${on[0]} only`;
  return on.join(" + ");
}

export function channelsValid(c: AlertChannels) {
  return (c.medium.sms || c.medium.whatsapp || c.medium.email) && (c.high.sms || c.high.whatsapp || c.high.email);
}

export type PersonRef = { id: string; fullName: string; mobile: string | null };

export type Organization = {
  id: string;
  name: string;
  code: string;
  type: OrgType;
  city: string;
  state: string;
  notes: string;
  status: OrgStatus;
  channels: AlertChannels;
  primaryCounselor: PersonRef | null;
  backupCounselors: PersonRef[];
  highRiskContacts: PersonRef[];
  counselorCount: number;
  contactCount: number;
  setupStep: number;
  createdAt: Date | null;
  activatedAt: Date | null;
};

export type OrgDetailsInput = {
  name: string;
  code: string;
  type: OrgType;
  city: string;
  state: string;
  notes: string;
};

export type OrgContact = {
  id?: string;
  fullName: string;
  title: string;
  mobile: string;
  whatsapp: string | null;
  email: string;
  receivesHighAlerts: boolean;
};

export type Readiness = {
  detailsComplete: boolean;
  code: string;
  highRiskContactCount: number;
  primaryCounselorName: string | null;
  channelsSet: boolean;
  testRun: boolean;
  testsAllReached: boolean;
  missing: string[];
};

export type Assignment = {
  organizationId: string;
  organizationName: string;
  organizationStatus: OrgStatus;
  role: CounselorRole;
  isOnlyPrimary: boolean;
};

export type LastTest = { at: Date | null; sms: string; whatsapp: string | null; email: string | null };

export type Counselor = {
  id: string;
  fullName: string;
  mobile: string;
  whatsapp: string | null;
  email: string;
  languages: string[];
  notes: string;
  consentAt: Date | null;
  isActive: boolean;
  assignments: Assignment[];
  lastTest: LastTest | null;
};

export type CounselorInput = {
  fullName: string;
  mobile: string;
  whatsapp: string | null;
  email: string;
  languages: string[];
  notes: string;
  consent: boolean;
};

export type OrgCounselor = { counselor: Counselor; role: CounselorRole };

export type AdminUser = { id: string; username: string; email: string | null; isStaff: boolean };

export type LogChannel = {
  deliveryId: string;
  channel: ChannelName;
  status: DeliveryStatus;
  attempts: number;
  error: string | null;
  nextRetryAt: Date | null;
  phone: string | null;
};

export type LogRow = {
  id: string;
  time: Date;
  level: AlertLevel;
  outcome: Outcome;
  organizationId: string | null;
  organizationName: string | null;
  studentRef: string | null;
  recipientName: string | null;
  recipientLabel: string | null;
  channels: LogChannel[];
  resolved: boolean;
};

export type LogFilter = {
  organizationId?: string;
  level?: AlertLevel;
  status?: "delivered" | "failed" | "retrying" | "skipped";
  range: LogRange;
  needsAttentionOnly?: boolean;
};

export type ChannelResult = { status: DeliveryStatus; error: string | null; deliveryId: string | null };

export type TestRecipient = {
  name: string;
  roleLabel: string;
  phone: string;
  sms: ChannelResult;
  whatsapp: ChannelResult | null;
  email: ChannelResult | null;
  emailAddress: string | null;
};

export type TestRun = { runAt: Date; recipients: TestRecipient[] };

export type SimPhone = {
  phone: string;
  name: string;
  label: string;
  organizationName: string;
  count: number;
  lastAt: Date | null;
};

export type SimulatorStatus = {
  enabled: boolean;
  smsProvider: string;
  whatsappProvider: string;
  failures: boolean;
  keepDays: number;
  phones: SimPhone[];
};

export type SimMessage = {
  id: string;
  createdAt: Date | null;
  channel: ChannelName;
  phone: string;
  recipientName: string;
  recipientLabel: string;
  organizationName: string;
  level: AlertLevel;
  text: string;
  delivered: boolean;
  error: string | null;
};

export type ApiPage<T> = { results: T[]; count: number; hasMore: boolean };

export function pageOf<T>(results: T[], count: number, hasMore: boolean): ApiPage<T> {
  return { results, count, hasMore };
}

function parseStatus(v: unknown): OrgStatus {
  return v === "active" || v === "inactive" || v === "draft" ? v : "draft";
}
function parseType(v: unknown): OrgType {
  return v === "school" || v === "ngo" || v === "other" || v === "college" ? v : "college";
}
function parseRole(v: unknown): CounselorRole {
  return v === "primary" ? "primary" : "backup";
}
function parseLevel(v: unknown): AlertLevel {
  return v === "low" || v === "medium" || v === "high" || v === "test" ? v : "low";
}
function parseChannel(v: unknown): ChannelName {
  return v === "whatsapp" || v === "email" ? v : "sms";
}
function parseDelivery(v: unknown): DeliveryStatus {
  return v === "sent" || v === "delivered" || v === "retrying" || v === "failed" || v === "queued" ? v : "queued";
}
function parseOutcome(v: unknown): Outcome {
  const known: Outcome[] = [
    "sent",
    "test",
    "low_recorded",
    "skipped_draft",
    "skipped_inactive",
    "skipped_no_org",
    "skipped_repeat",
  ];
  return known.includes(v as Outcome) ? (v as Outcome) : "sent";
}

function parseLevelChannels(v: unknown): LevelChannels {
  const m = asMap(v);
  return {
    sms: asBool(m.sms, true),
    whatsapp: asBool(m.whatsapp, true),
    email: asBool(m.email, true),
  };
}

export function parsePerson(v: unknown): PersonRef {
  const m = asMap(v);
  return { id: asString(m.id), fullName: asString(m.full_name), mobile: asNullableString(m.mobile) };
}

export function parseOrganization(v: unknown): Organization {
  const m = asMap(v);
  return {
    id: asString(m.id),
    name: asString(m.name),
    code: asString(m.code),
    type: parseType(m.type),
    city: asString(m.city),
    state: asString(m.state),
    notes: asString(m.notes),
    status: parseStatus(m.status),
    channels: {
      medium: parseLevelChannels(asMap(m.channels).medium),
      high: parseLevelChannels(asMap(m.channels).high),
    },
    primaryCounselor: m.primary_counselor == null ? null : parsePerson(m.primary_counselor),
    backupCounselors: asList(m.backup_counselors).map(parsePerson),
    highRiskContacts: asList(m.high_risk_contacts).map(parsePerson),
    counselorCount: asInt(m.counselor_count),
    contactCount: asInt(m.contact_count),
    setupStep: asInt(m.setup_step, 1),
    createdAt: asDate(m.created_at),
    activatedAt: asDate(m.activated_at),
  };
}

export function parseContact(v: unknown): OrgContact {
  const m = asMap(v);
  return {
    id: asNullableString(m.id) ?? undefined,
    fullName: asString(m.full_name),
    title: asString(m.title),
    mobile: asString(m.mobile),
    whatsapp: asNullableString(m.whatsapp),
    email: asString(m.email),
    receivesHighAlerts: asBool(m.receives_high_alerts),
  };
}

export function parseReadiness(v: unknown): Readiness {
  const m = asMap(v);
  return {
    detailsComplete: asBool(m.details_complete),
    code: asString(m.code),
    highRiskContactCount: asInt(m.high_risk_contact_count),
    primaryCounselorName: asNullableString(m.primary_counselor_name),
    channelsSet: asBool(m.channels_set),
    testRun: asBool(m.test_run),
    testsAllReached: asBool(m.tests_all_reached),
    missing: asList(m.missing).map((x) => asString(x)),
  };
}

function parseAssignment(v: unknown): Assignment {
  const m = asMap(v);
  const org = asMap(m.organization);
  return {
    organizationId: asString(org.id),
    organizationName: asString(org.name),
    organizationStatus: parseStatus(org.status),
    role: parseRole(m.role),
    isOnlyPrimary: asBool(m.is_only_primary),
  };
}

export function parseCounselor(v: unknown): Counselor {
  const m = asMap(v);
  const last = m.last_test == null ? null : asMap(m.last_test);
  return {
    id: asString(m.id),
    fullName: asString(m.full_name),
    mobile: asString(m.mobile),
    whatsapp: asNullableString(m.whatsapp),
    email: asString(m.email),
    languages: asList(m.languages).map((x) => asString(x)),
    notes: asString(m.notes),
    consentAt: asDate(m.consent_at),
    isActive: asBool(m.is_active, true),
    assignments: asList(m.assignments).map(parseAssignment),
    lastTest: last
      ? {
          at: asDate(last.at),
          sms: asString(last.sms),
          whatsapp: asNullableString(last.whatsapp),
          email: asNullableString(last.email),
        }
      : null,
  };
}

export function parseOrgCounselor(v: unknown): OrgCounselor {
  const m = asMap(v);
  return { counselor: parseCounselor(m.counselor), role: parseRole(m.role) };
}

export function parseUser(v: unknown): AdminUser {
  const m = asMap(v);
  return {
    id: asString(m.id),
    username: asString(m.username),
    email: asNullableString(m.email),
    isStaff: asBool(m.is_staff),
  };
}

function parseLogChannel(v: unknown): LogChannel {
  const m = asMap(v);
  return {
    deliveryId: asString(m.delivery_id),
    channel: parseChannel(m.channel),
    status: parseDelivery(m.status),
    attempts: asInt(m.attempts),
    error: asNullableString(m.error),
    nextRetryAt: asDate(m.next_retry_at),
    phone: asNullableString(m.phone),
  };
}

export function parseLogRow(v: unknown): LogRow {
  const m = asMap(v);
  const org = m.organization == null ? null : asMap(m.organization);
  const rec = m.recipient == null ? null : asMap(m.recipient);
  return {
    id: asString(m.id),
    time: asDate(m.time) ?? new Date(),
    level: parseLevel(m.level),
    outcome: parseOutcome(m.outcome),
    organizationId: org ? asNullableString(org.id) : null,
    organizationName: org ? asNullableString(org.name) : null,
    studentRef: asNullableString(m.student_ref),
    recipientName: rec ? asNullableString(rec.name) : null,
    recipientLabel: rec ? asNullableString(rec.label) : null,
    channels: asList(m.channels).map(parseLogChannel),
    resolved: asBool(m.resolved),
  };
}

function parseChannelResult(v: unknown): ChannelResult {
  const m = asMap(v);
  return {
    status: parseDelivery(m.status),
    error: asNullableString(m.error),
    deliveryId: asNullableString(m.delivery_id),
  };
}

export function parseTestRun(v: unknown): TestRun {
  const m = asMap(v);
  return {
    runAt: asDate(m.run_at) ?? new Date(),
    recipients: asList(m.recipients).map((item) => {
      const r = asMap(item);
      return {
        name: asString(r.name),
        roleLabel: asString(r.role_label),
        phone: asString(r.phone),
        sms: parseChannelResult(r.sms),
        whatsapp: r.whatsapp == null ? null : parseChannelResult(r.whatsapp),
        email: r.email == null ? null : parseChannelResult(r.email),
        emailAddress: asNullableString(r.email_address),
      };
    }),
  };
}

export function parseSimulator(v: unknown): SimulatorStatus {
  const m = asMap(v);
  return {
    enabled: asBool(m.enabled),
    smsProvider: asString(m.sms_provider),
    whatsappProvider: asString(m.whatsapp_provider),
    failures: asBool(m.failures),
    keepDays: asInt(m.keep_days, 7),
    phones: asList(m.phones).map((item) => {
      const p = asMap(item);
      return {
        phone: asString(p.phone),
        name: asString(p.name),
        label: asString(p.label),
        organizationName: asString(p.organization_name),
        count: asInt(p.count),
        lastAt: asDate(p.last_at),
      };
    }),
  };
}

export function parseSimMessage(v: unknown): SimMessage {
  const m = asMap(v);
  return {
    id: asString(m.id),
    createdAt: asDate(m.created_at),
    channel: parseChannel(m.channel),
    phone: asString(m.phone),
    recipientName: asString(m.recipient_name),
    recipientLabel: asString(m.recipient_label),
    organizationName: asString(m.organization_name),
    level: parseLevel(m.level),
    text: asString(m.text),
    delivered: asString(m.status, "delivered") !== "failed",
    error: asNullableString(m.error),
  };
}

export function parsePage<T>(json: unknown, parse: (v: unknown) => T): ApiPage<T> {
  const m = asMap(json);
  const results = asList(m.results).map(parse);
  return {
    results,
    count: asInt(m.count, results.length),
    hasMore: m.next != null,
  };
}

export function blocksDeactivation(a: Assignment) {
  return a.isOnlyPrimary && a.role === "primary" && a.organizationStatus === "active";
}

export function rowNeedsAttention(r: LogRow) {
  return r.level === "high" && r.channels.length > 0 && r.channels.every((c) => c.status === "failed") && !r.resolved;
}

export function anyFailed(r: LogRow) {
  return r.channels.some((c) => c.status === "failed");
}

export function rowAttempts(r: LogRow) {
  return r.channels.reduce((m, c) => (c.attempts > m ? c.attempts : m), 0);
}

export function testAllReached(run: TestRun) {
  return run.recipients.length > 0 && run.recipients.every((r) => recipientReached(r));
}

export function recipientReached(r: TestRecipient) {
  return r.sms.status === "delivered" || r.whatsapp?.status === "delivered" || r.email?.status === "delivered";
}

export function recipientPending(r: TestRecipient) {
  const final = (s: DeliveryStatus) => s === "delivered" || s === "failed";
  return !final(r.sms.status) || (r.whatsapp != null && !final(r.whatsapp.status)) || (r.email != null && !final(r.email.status));
}

export function isSkipped(o: Outcome) {
  return o.startsWith("skipped_");
}

export type OrgSection = "details" | "contacts" | "counselors" | "alerts" | "review" | "overview" | "log";

export const SETUP_STEPS: { id: OrgSection; label: string; step: number }[] = [
  { id: "details", label: "Details", step: 1 },
  { id: "contacts", label: "Contacts", step: 2 },
  { id: "counselors", label: "Counselors", step: 3 },
  { id: "alerts", label: "Alert channels", step: 4 },
  { id: "review", label: "Review & activate", step: 5 },
];

export const ORG_TABS: { id: OrgSection; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "details", label: "Details" },
  { id: "contacts", label: "Contacts" },
  { id: "counselors", label: "Counselors" },
  { id: "alerts", label: "Alert channels" },
  { id: "log", label: "Log" },
];

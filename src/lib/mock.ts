import type { ConsoleApi } from "./api";
import {
  ApiError,
  type AlertChannels,
  type AlertLevel,
  type ChannelName,
  type ChannelResult,
  type Counselor,
  type CounselorInput,
  type CounselorRole,
  type DeliveryStatus,
  type LogChannel,
  type LogFilter,
  type LogRow,
  type OrgContact,
  type OrgCounselor,
  type OrgDetailsInput,
  type OrgStatus,
  type OrgType,
  type Organization,
  type PersonRef,
  type Readiness,
  type SimMessage,
  type TestRecipient,
  type TestRun,
  NO_CONSOLE_ACCESS,
  channelsValid,
  defaultChannels,
  isSkipped,
  pageOf,
  rowNeedsAttention,
  testAllReached,
} from "./types";
import { mobileDigits, normalizeMobile, normalizeOrgCode, validateEmail, validateMobile, validateOrgCode, validateRequired, mobileError } from "./validators";

const MOCK_PASSWORD = "demo1234";

type OrgRec = {
  id: string;
  name: string;
  code: string;
  type: OrgType;
  city: string;
  state: string;
  notes: string;
  status: OrgStatus;
  channels: AlertChannels;
  setupStep: number;
  createdAt: Date;
  activatedAt: Date | null;
  contacts: OrgContact[];
  assignments: { counselorId: string; role: CounselorRole }[];
  lastTest: TestRun | null;
  lastTestFingerprint: string | null;
};

type CounselorRec = {
  id: string;
  fullName: string;
  mobile: string;
  whatsapp: string | null;
  email: string;
  languages: string[];
  notes: string;
  consentAt: Date | null;
  isActive: boolean;
  lastTest: Counselor["lastTest"];
};

type LogEntry = { row: LogRow; recipientKind?: "counselor" | "contact"; recipientId?: string };

type Recipient = {
  kind: "counselor" | "contact";
  id: string;
  name: string;
  role: string;
  phone: string;
  whatsapp: string | null;
};

function err(status: number, code: string, detail: string, fields: Record<string, string[]> = {}, extra: Record<string, unknown> = {}) {
  return new ApiError(status, code, detail, fields, extra);
}

export class MockConsoleApi implements ConsoleApi {
  private orgs = new Map<string, OrgRec>();
  private counselors = new Map<string, CounselorRec>();
  private log: LogEntry[] = [];
  private sim: SimMessage[] = [];
  private seq = 100;
  private user: { id: string; username: string; email: string | null; isStaff: boolean } | null = null;
  private failedLogins = 0;
  private lockedUntil: Date | null = null;

  constructor() {
    this.seed();
  }

  private id(prefix: string) {
    this.seq += 1;
    return `${prefix}-${this.seq}`;
  }

  private async delay<T>(body: () => T): Promise<T> {
    await new Promise((r) => setTimeout(r, 180));
    return body();
  }

  async signIn(login: string, password: string) {
    return this.delay(() => {
      const now = new Date();
      if (this.lockedUntil && now < this.lockedUntil) {
        const mins = Math.floor((this.lockedUntil.getTime() - now.getTime()) / 60000) + 1;
        throw err(429, "login_locked", `Too many wrong attempts. Try again in ${mins} minutes.`, {}, {
          retry_after: Math.floor((this.lockedUntil.getTime() - now.getTime()) / 1000),
        });
      }
      if (password !== MOCK_PASSWORD) {
        this.failedLogins += 1;
        if (this.failedLogins >= 5) {
          this.lockedUntil = new Date(now.getTime() + 15 * 60 * 1000);
          this.failedLogins = 0;
        }
        throw err(401, "invalid_credentials", "Invalid username/email or password.");
      }
      this.failedLogins = 0;
      if (login.trim().toLowerCase() === "student") throw err(403, "not_staff", NO_CONSOLE_ACCESS);
      const name = login.includes("@") ? login.split("@")[0] : login.trim();
      this.user = { id: "admin-1", username: name || "admin", email: null, isStaff: true };
      return this.user;
    });
  }

  async restoreSession() {
    return this.delay(() => this.user);
  }

  async signOut() {
    return this.delay(() => {
      this.user = null;
    });
  }

  private person(c: { id: string; fullName: string; mobile: string }): PersonRef {
    return { id: c.id, fullName: c.fullName, mobile: c.mobile };
  }

  private orgOut(o: OrgRec): Organization {
    const linked = o.assignments
      .map((a) => ({ c: this.counselors.get(a.counselorId), role: a.role }))
      .filter((x): x is { c: CounselorRec; role: CounselorRole } => Boolean(x.c));
    const primary = linked.find((x) => x.role === "primary");
    const high = o.contacts.filter((c) => c.receivesHighAlerts);
    return {
      id: o.id,
      name: o.name,
      code: o.code,
      type: o.type,
      city: o.city,
      state: o.state,
      notes: o.notes,
      status: o.status,
      channels: o.channels,
      primaryCounselor: primary ? this.person(primary.c) : null,
      backupCounselors: linked.filter((x) => x.role === "backup").map((x) => this.person(x.c)),
      highRiskContacts: high.map((c) => ({ id: c.id ?? "", fullName: c.fullName, mobile: c.mobile })),
      counselorCount: linked.length,
      contactCount: o.contacts.length,
      setupStep: o.setupStep,
      createdAt: o.createdAt,
      activatedAt: o.activatedAt,
    };
  }

  private org(id: string) {
    const o = this.orgs.get(id);
    if (!o) throw err(404, "not_found", "Not found.");
    return o;
  }

  private paginate<T>(all: T[], page: number, size = 20) {
    const start = (page - 1) * size;
    const slice = start >= all.length ? [] : all.slice(start, Math.min(start + size, all.length));
    return pageOf(slice, all.length, start + size < all.length);
  }

  async listOrganizations(opts: { search?: string; status?: OrgStatus; page?: number } = {}) {
    return this.delay(() => {
      const q = (opts.search ?? "").trim().toLowerCase();
      const list = [...this.orgs.values()]
        .filter((o) => !opts.status || o.status === opts.status)
        .filter((o) => !q || o.name.toLowerCase().includes(q) || o.code.toLowerCase().includes(q))
        .sort((a, b) => a.name.localeCompare(b.name));
      return this.paginate(list.map((o) => this.orgOut(o)), opts.page ?? 1);
    });
  }

  async getOrganization(id: string) {
    return this.delay(() => this.orgOut(this.org(id)));
  }

  private validateDetails(input: OrgDetailsInput, exceptId?: string) {
    const errors: Record<string, string[]> = {};
    const add = (f: string, m: string | null) => {
      if (m) errors[f] = [m];
    };
    add("name", validateRequired(input.name, "Organization name", 2, 120));
    add("code", validateOrgCode(input.code));
    add("city", validateRequired(input.city, "City", 1, 80));
    add("state", validateRequired(input.state, "State", 1, 80));
    const code = normalizeOrgCode(input.code);
    const clash = [...this.orgs.values()].find((o) => o.code === code && o.id !== exceptId);
    if (clash && !errors.code) errors.code = [`${code} is already used by ${clash.name}.`];
    return errors;
  }

  async createOrganization(input: OrgDetailsInput) {
    return this.delay(() => {
      const errors = this.validateDetails(input);
      if (Object.keys(errors).length) throw err(400, "validation_error", Object.values(errors)[0][0], errors);
      const o: OrgRec = {
        id: this.id("org"),
        name: input.name.trim(),
        code: normalizeOrgCode(input.code),
        type: input.type,
        city: input.city.trim(),
        state: input.state.trim(),
        notes: input.notes.trim(),
        status: "draft",
        channels: defaultChannels(),
        setupStep: 1,
        createdAt: new Date(),
        activatedAt: null,
        contacts: [],
        assignments: [],
        lastTest: null,
        lastTestFingerprint: null,
      };
      this.orgs.set(o.id, o);
      return this.orgOut(o);
    });
  }

  async updateOrganization(id: string, input: OrgDetailsInput) {
    return this.delay(() => {
      const o = this.org(id);
      const errors = this.validateDetails(input, id);
      if (Object.keys(errors).length) throw err(400, "validation_error", Object.values(errors)[0][0], errors);
      o.name = input.name.trim();
      o.code = normalizeOrgCode(input.code);
      o.type = input.type;
      o.city = input.city.trim();
      o.state = input.state.trim();
      o.notes = input.notes.trim();
      return this.orgOut(o);
    });
  }

  async updateChannels(id: string, channels: AlertChannels) {
    return this.delay(() => {
      const o = this.org(id);
      const errors: Record<string, string[]> = {};
      if (!(channels.medium.sms || channels.medium.whatsapp || channels.medium.email)) {
        errors.medium = ["Choose at least one channel for Medium risk."];
      }
      if (!(channels.high.sms || channels.high.whatsapp || channels.high.email)) {
        errors.high = ["Choose at least one channel for High risk."];
      }
      if (Object.keys(errors).length) throw err(400, "validation_error", Object.values(errors)[0][0], errors);
      o.channels = channels;
      return this.orgOut(o);
    });
  }

  async saveSetupStep(id: string, step: number) {
    return this.delay(() => {
      const o = this.org(id);
      if (step > o.setupStep) o.setupStep = Math.min(5, Math.max(1, step));
    });
  }

  async listContacts(orgId: string) {
    return this.delay(() => [...this.org(orgId).contacts]);
  }

  async saveContacts(orgId: string, contacts: OrgContact[]) {
    return this.delay(() => {
      const o = this.org(orgId);
      const errors: Record<string, string[]> = {};
      const out: OrgContact[] = [];
      contacts.forEach((c, i) => {
        const mobile = normalizeMobile(c.mobile);
        const pairs: [string, string | null][] = [
          ["full_name", validateRequired(c.fullName, "Full name")],
          ["title", validateRequired(c.title, "Role", 1, 80)],
          ["mobile", mobile == null ? mobileError : null],
          ["whatsapp", c.whatsapp == null ? null : validateMobile(c.whatsapp)],
          ["email", validateEmail(c.email)],
        ];
        for (const [field, message] of pairs) {
          if (message) errors[`contacts.${i}.${field}`] = [message];
        }
        out.push({
          id: c.id ?? this.id("contact"),
          fullName: c.fullName.trim(),
          title: c.title.trim(),
          mobile: mobile ?? c.mobile,
          whatsapp: c.whatsapp == null ? null : normalizeMobile(c.whatsapp),
          email: c.email.trim(),
          receivesHighAlerts: c.receivesHighAlerts,
        });
      });
      if (Object.keys(errors).length) throw err(400, "validation_error", Object.values(errors)[0][0], errors);
      if (o.status === "active" && !out.some((c) => c.receivesHighAlerts)) {
        throw err(
          409,
          "high_risk_contact_required",
          "An Active organization needs at least one contact who receives High-risk alerts. Tick another contact first, or deactivate the organization.",
        );
      }
      o.contacts = out;
      return [...out];
    });
  }

  private counselorOut(c: CounselorRec): Counselor {
    const assignments = [];
    for (const o of this.orgs.values()) {
      for (const a of o.assignments.filter((x) => x.counselorId === c.id)) {
        assignments.push({
          organizationId: o.id,
          organizationName: o.name,
          organizationStatus: o.status,
          role: a.role,
          isOnlyPrimary: a.role === "primary",
        });
      }
    }
    assignments.sort((a, b) => a.organizationName.localeCompare(b.organizationName));
    return {
      id: c.id,
      fullName: c.fullName,
      mobile: c.mobile,
      whatsapp: c.whatsapp,
      email: c.email,
      languages: [...c.languages],
      notes: c.notes,
      consentAt: c.consentAt,
      isActive: c.isActive,
      assignments,
      lastTest: c.lastTest,
    };
  }

  async listOrgCounselors(orgId: string): Promise<OrgCounselor[]> {
    return this.delay(() => {
      const o = this.org(orgId);
      return o.assignments
        .filter((a) => this.counselors.has(a.counselorId))
        .map((a) => ({ counselor: this.counselorOut(this.counselors.get(a.counselorId)!), role: a.role }));
    });
  }

  async saveOrgCounselors(orgId: string, assignments: { counselorId: string; role: CounselorRole }[]) {
    return this.delay(() => {
      const o = this.org(orgId);
      const ids = new Set<string>();
      for (const a of assignments) {
        const c = this.counselors.get(a.counselorId);
        if (!c) throw err(404, "not_found", "Not found.");
        if (ids.has(a.counselorId)) throw err(400, "validation_error", `${c.fullName} is listed twice.`);
        ids.add(a.counselorId);
        if (!c.consentAt) throw err(400, "consent_missing", `${c.fullName} can't be assigned: consent not recorded.`);
        if (!c.isActive) throw err(400, "counselor_inactive", `${c.fullName} is inactive and can't be assigned.`);
      }
      const primaries = assignments.filter((a) => a.role === "primary").length;
      if (primaries > 1) throw err(400, "one_primary", "Choose exactly one primary counselor.");
      if (o.status === "active" && primaries === 0) {
        throw err(409, "primary_required", "An Active organization needs a primary counselor. Choose one before saving.");
      }
      o.assignments = assignments.map((a) => ({ ...a }));
      return o.assignments.map((a) => ({ counselor: this.counselorOut(this.counselors.get(a.counselorId)!), role: a.role }));
    });
  }

  private recipients(o: OrgRec): Recipient[] {
    const out: Recipient[] = [];
    const sorted = [...o.assignments].sort((a, b) => (a.role === "primary" ? 0 : 1) - (b.role === "primary" ? 0 : 1));
    for (const a of sorted) {
      const c = this.counselors.get(a.counselorId);
      if (!c || !c.isActive) continue;
      out.push({
        kind: "counselor",
        id: c.id,
        name: c.fullName,
        role: `${a.role === "primary" ? "Primary" : "Backup"} counselor`,
        phone: c.mobile,
        whatsapp: c.whatsapp,
      });
    }
    for (const c of o.contacts.filter((x) => x.receivesHighAlerts)) {
      out.push({
        kind: "contact",
        id: c.id ?? "",
        name: c.fullName,
        role: `${c.title} · High-risk contact`,
        phone: c.mobile,
        whatsapp: c.whatsapp,
      });
    }
    return out;
  }

  private fingerprint(o: OrgRec) {
    return this.recipients(o).map((r) => `${r.id}|${r.phone}|${r.whatsapp}`).join(";");
  }

  private simulate(ch: ChannelName, phone: string): ChannelResult {
    const d = mobileDigits(phone) ?? "";
    const deliveryId = this.id("dlv");
    if (ch === "sms" && d.endsWith("00")) return { status: "failed", error: "number unreachable", deliveryId };
    if (ch === "whatsapp" && d.endsWith("0")) return { status: "failed", error: "number not on WhatsApp", deliveryId };
    return { status: "delivered", error: null, deliveryId };
  }

  private logChannel(ch: ChannelName, r: ChannelResult, phone: string): LogChannel {
    return {
      deliveryId: r.deliveryId ?? this.id("dlv"),
      channel: ch,
      status: r.status,
      attempts: r.status === "failed" ? 4 : 1,
      error: r.error,
      nextRetryAt: null,
      phone,
    };
  }

  private readiness(o: OrgRec): Readiness {
    const org = this.orgOut(o);
    const details = Boolean(o.name && o.code && o.city && o.state);
    const testFresh = o.lastTest != null && o.lastTestFingerprint === this.fingerprint(o);
    const allReached = testFresh && testAllReached(o.lastTest!);
    return {
      detailsComplete: details,
      code: o.code,
      highRiskContactCount: org.highRiskContacts.length,
      primaryCounselorName: org.primaryCounselor?.fullName ?? null,
      channelsSet: channelsValid(o.channels),
      testRun: testFresh,
      testsAllReached: allReached,
      missing: [
        ...(!details ? ["details"] : []),
        ...(org.highRiskContacts.length === 0 ? ["high_risk_contact"] : []),
        ...(!org.primaryCounselor ? ["primary_counselor"] : []),
        ...(!channelsValid(o.channels) ? ["channels"] : []),
        ...(!allReached ? ["test_alerts"] : []),
      ],
    };
  }

  async getReadiness(orgId: string) {
    return this.delay(() => this.readiness(this.org(orgId)));
  }

  private hhmm(t: Date) {
    return `${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}`;
  }

  private testText(orgName?: string | null) {
    return `TEST · Asha alert${orgName ? ` — ${orgName}` : ""}\nThis is a test message from the Asha admin console. No student is involved.\nIf you received this, alerts will reach you on this number.`;
  }

  private alertText(level: AlertLevel, orgName: string, ref: string, at: Date) {
    const lines = [
      `Asha ${level.toUpperCase()} alert — ${orgName}`,
      `Student: Sample Student · Ref ${ref} · ${at.getDate()}/${at.getMonth() + 1} ${this.hhmm(at)}`,
      "Last 5 messages:",
      ...Array.from({ length: 5 }, (_, i) => {
        const n = i + 1;
        const t = new Date(at.getTime() - (6 - n) * 60000);
        return `${n}. ${n % 2 ? "Student" : "Asha"} ${this.hhmm(t)}: (sample message ${n})`;
      }),
      "Please follow your safety SOP.",
    ];
    return lines.join("\n");
  }

  private record(
    ch: ChannelName,
    phone: string,
    r: ChannelResult,
    meta: { name: string; label: string; org?: string | null; level: AlertLevel; text: string; at: Date },
  ) {
    this.sim.unshift({
      id: this.id("sim"),
      createdAt: meta.at,
      channel: ch,
      phone,
      recipientName: meta.name,
      recipientLabel: meta.label,
      organizationName: meta.org ?? "",
      level: meta.level,
      text: meta.text,
      delivered: r.status !== "failed",
      error: r.status === "failed" ? `${r.error} (simulated)` : null,
    });
  }

  private runTest(recipients: Recipient[], orgId?: string, orgName?: string): TestRun {
    const now = new Date();
    const results: TestRecipient[] = [];
    for (const r of recipients) {
      const sms = this.simulate("sms", r.phone);
      const wa = r.whatsapp == null ? null : this.simulate("whatsapp", r.whatsapp);
      results.push({
        name: r.name,
        roleLabel: r.role,
        phone: r.phone,
        sms,
        whatsapp: wa,
        email: null,
        emailAddress: null,
      });
      const label = r.kind === "contact" ? "contact" : r.role.split(" ")[0].toLowerCase();
      const text = this.testText(orgName);
      this.record("sms", r.phone, sms, { name: r.name, label, org: orgName, level: "test", at: now, text });
      if (wa && r.whatsapp) {
        this.record("whatsapp", r.whatsapp, wa, { name: r.name, label, org: orgName, level: "test", at: now, text });
      }
      this.log.unshift({
        row: {
          id: this.id("row"),
          time: now,
          level: "test",
          outcome: "test",
          organizationId: orgId ?? null,
          organizationName: orgName ?? null,
          studentRef: null,
          recipientName: r.name,
          recipientLabel: label,
          channels: [this.logChannel("sms", sms, r.phone), ...(wa && r.whatsapp ? [this.logChannel("whatsapp", wa, r.whatsapp)] : [])],
          resolved: false,
        },
        recipientKind: r.kind,
        recipientId: r.id,
      });
      if (r.kind === "counselor") {
        const c = this.counselors.get(r.id);
        if (c) c.lastTest = { at: now, sms: sms.status, whatsapp: wa?.status ?? null, email: null };
      }
    }
    return { runAt: now, recipients: results };
  }

  async sendOrgTestAlerts(orgId: string) {
    return this.delay(() => {
      const o = this.org(orgId);
      const recipients = this.recipients(o);
      if (!recipients.length) {
        throw err(400, "no_recipients", "Add a High-risk contact and a primary counselor before sending test alerts.");
      }
      const run = this.runTest(recipients, o.id, o.name);
      o.lastTest = run;
      o.lastTestFingerprint = this.fingerprint(o);
      return run;
    });
  }

  async latestOrgTest(orgId: string) {
    return this.delay(() => this.org(orgId).lastTest);
  }

  async activate(orgId: string) {
    return this.delay(() => {
      const o = this.org(orgId);
      const r = this.readiness(o);
      if (r.missing.length) {
        throw err(422, "not_ready", "This organization can't be activated yet.", {}, { missing: r.missing });
      }
      o.status = "active";
      o.activatedAt = new Date();
      o.setupStep = 5;
      return this.orgOut(o);
    });
  }

  async deactivate(orgId: string) {
    return this.delay(() => {
      const o = this.org(orgId);
      o.status = "inactive";
      return this.orgOut(o);
    });
  }

  private counselor(id: string) {
    const c = this.counselors.get(id);
    if (!c) throw err(404, "not_found", "Not found.");
    return c;
  }

  async listCounselors(opts: { search?: string; active?: boolean; page?: number } = {}) {
    return this.delay(() => {
      const q = (opts.search ?? "").trim().toLowerCase();
      const digits = q.replace(/\D/g, "");
      const list = [...this.counselors.values()]
        .filter((c) => opts.active == null || c.isActive === opts.active)
        .filter(
          (c) =>
            !q ||
            c.fullName.toLowerCase().includes(q) ||
            (digits.length >= 3 && c.mobile.includes(digits)),
        )
        .sort((a, b) => a.fullName.localeCompare(b.fullName));
      return this.paginate(list.map((c) => this.counselorOut(c)), opts.page ?? 1);
    });
  }

  async getCounselor(id: string) {
    return this.delay(() => this.counselorOut(this.counselor(id)));
  }

  private validateCounselor(input: CounselorInput, exceptId?: string) {
    const errors: Record<string, string[]> = {};
    const add = (f: string, m: string | null) => {
      if (m) errors[f] = [m];
    };
    add("full_name", validateRequired(input.fullName, "Full name"));
    add("mobile", validateMobile(input.mobile));
    if (input.whatsapp != null) add("whatsapp", validateMobile(input.whatsapp));
    add("email", validateEmail(input.email));
    const mobile = normalizeMobile(input.mobile);
    const clash = [...this.counselors.values()].find((c) => c.mobile === mobile && c.id !== exceptId);
    if (clash && !errors.mobile) errors.mobile = [`${clash.fullName} already uses this mobile number.`];
    return errors;
  }

  async createCounselor(input: CounselorInput) {
    return this.delay(() => {
      const errors = this.validateCounselor(input);
      if (!input.consent) errors.consent = ["Record the counselor’s consent before saving."];
      if (Object.keys(errors).length) throw err(400, "validation_error", Object.values(errors)[0][0], errors);
      const c: CounselorRec = {
        id: this.id("counselor"),
        fullName: input.fullName.trim(),
        mobile: normalizeMobile(input.mobile)!,
        whatsapp: input.whatsapp == null ? null : normalizeMobile(input.whatsapp),
        email: input.email.trim(),
        languages: [...input.languages],
        notes: input.notes.trim(),
        consentAt: new Date(),
        isActive: true,
        lastTest: null,
      };
      this.counselors.set(c.id, c);
      return this.counselorOut(c);
    });
  }

  async updateCounselor(id: string, input: CounselorInput) {
    return this.delay(() => {
      const c = this.counselor(id);
      const errors = this.validateCounselor(input, id);
      if (Object.keys(errors).length) throw err(400, "validation_error", Object.values(errors)[0][0], errors);
      c.fullName = input.fullName.trim();
      c.mobile = normalizeMobile(input.mobile)!;
      c.whatsapp = input.whatsapp == null ? null : normalizeMobile(input.whatsapp);
      c.email = input.email.trim();
      c.languages = [...input.languages];
      c.notes = input.notes.trim();
      if (input.consent && !c.consentAt) c.consentAt = new Date();
      return this.counselorOut(c);
    });
  }

  async setCounselorActive(id: string, active: boolean) {
    return this.delay(() => {
      const c = this.counselor(id);
      if (!active) {
        const blocking = this.counselorOut(c).assignments.filter(
          (a) => a.isOnlyPrimary && a.role === "primary" && a.organizationStatus === "active",
        );
        if (blocking.length) {
          const names = blocking.map((a) => a.organizationName).join(", ");
          throw err(409, "only_primary", `${c.fullName} is the only primary counselor for ${names}. Choose a new primary first.`, {}, {
            organizations: blocking.map((a) => a.organizationId),
          });
        }
      }
      c.isActive = active;
      return this.counselorOut(c);
    });
  }

  async sendCounselorTest(id: string) {
    return this.delay(() => {
      const c = this.counselor(id);
      return this.runTest([
        { kind: "counselor", id: c.id, name: c.fullName, role: "Counselor", phone: c.mobile, whatsapp: c.whatsapp },
      ]);
    });
  }

  private matches(r: LogRow, f: LogFilter, now: Date) {
    if (f.organizationId && r.organizationId !== f.organizationId) return false;
    if (f.level && r.level !== f.level) return false;
    const span = f.range === "day" ? 86400000 : f.range === "week" ? 7 * 86400000 : f.range === "month" ? 30 * 86400000 : null;
    if (span != null && r.time.getTime() < now.getTime() - span) return false;
    if (f.needsAttentionOnly && !rowNeedsAttention(r)) return false;
    if (f.status === "delivered") return r.channels.some((c) => c.status === "delivered");
    if (f.status === "failed") return r.channels.some((c) => c.status === "failed");
    if (f.status === "retrying") return r.channels.some((c) => c.status === "retrying");
    if (f.status === "skipped") return isSkipped(r.outcome);
    return true;
  }

  async listLog(filter: LogFilter, page = 1) {
    return this.delay(() => {
      const now = new Date();
      const rows = this.log
        .map((e) => e.row)
        .filter((r) => this.matches(r, filter, now))
        .sort((a, b) => b.time.getTime() - a.time.getTime());
      return this.paginate(rows, page);
    });
  }

  async countNeedsAttention() {
    return this.delay(() => this.log.filter((e) => rowNeedsAttention(e.row)).length);
  }

  async resendDelivery(deliveryId: string) {
    return this.delay(() => {
      const entry = this.log.find((e) => e.row.channels.some((c) => c.deliveryId === deliveryId));
      if (!entry) throw err(404, "not_found", "Not found.");
      const old = entry.row.channels.find((c) => c.deliveryId === deliveryId)!;
      if (old.status !== "failed") throw err(400, "not_failed", "Only failed messages can be resent.");
      let phone: string | null | undefined;
      if (entry.recipientKind === "counselor") {
        const c = this.counselors.get(entry.recipientId ?? "");
        phone = old.channel === "sms" ? c?.mobile : c?.whatsapp;
      } else if (entry.recipientKind === "contact") {
        for (const o of this.orgs.values()) {
          const c = o.contacts.find((x) => x.id === entry.recipientId);
          if (c) phone = old.channel === "sms" ? c.mobile : c.whatsapp;
        }
      }
      if (!phone) throw err(400, "no_number", `This recipient has no ${old.channel === "sms" ? "SMS" : "WhatsApp"} number on file any more.`);
      const result = this.simulate(old.channel, phone);
      const text =
        entry.row.level === "test"
          ? this.testText(entry.row.organizationName)
          : this.alertText(entry.row.level, entry.row.organizationName ?? "", entry.row.studentRef ?? "", new Date());
      this.record(old.channel, phone, result, {
        name: entry.row.recipientName ?? "",
        label: entry.row.recipientLabel ?? "",
        org: entry.row.organizationName,
        level: entry.row.level,
        at: new Date(),
        text,
      });
      this.log.unshift({
        row: {
          ...entry.row,
          id: this.id("row"),
          time: new Date(),
          channels: [this.logChannel(old.channel, result, phone)],
          resolved: false,
        },
        recipientKind: entry.recipientKind,
        recipientId: entry.recipientId,
      });
      if (result.status === "delivered") entry.row = { ...entry.row, resolved: true };
    });
  }

  async getSimulator() {
    return this.delay(() => {
      const byPhone = new Map<string, { latest: SimMessage; count: number }>();
      for (const m of this.sim) {
        const cur = byPhone.get(m.phone);
        byPhone.set(m.phone, { latest: cur?.latest ?? m, count: (cur?.count ?? 0) + 1 });
      }
      return {
        enabled: true,
        smsProvider: "simulator",
        whatsappProvider: "simulator",
        failures: true,
        keepDays: 7,
        phones: [...byPhone.entries()].map(([phone, v]) => ({
          phone,
          name: v.latest.recipientName,
          label: v.latest.recipientLabel,
          organizationName: v.latest.organizationName,
          count: v.count,
          lastAt: v.latest.createdAt,
        })),
      };
    });
  }

  async listSimMessages(opts: { phone?: string; page?: number } = {}) {
    return this.delay(() => {
      const all = opts.phone ? this.sim.filter((m) => m.phone === opts.phone) : this.sim;
      return this.paginate(all, opts.page ?? 1);
    });
  }

  async clearSimMessages(phone?: string) {
    return this.delay(() => {
      const before = this.sim.length;
      this.sim = this.sim.filter((m) => phone != null && m.phone !== phone);
      if (phone == null) this.sim = [];
      return before - this.sim.length;
    });
  }

  private seed() {
    const now = new Date();
    const counselor = (
      name: string,
      mobile: string,
      langs: string[],
      consent = true,
      whatsapp: string | null = mobile,
    ) => {
      const c: CounselorRec = {
        id: this.id("counselor"),
        fullName: name,
        mobile,
        whatsapp,
        email: "",
        languages: langs,
        notes: "",
        consentAt: consent ? new Date(now.getTime() - 30 * 86400000) : null,
        isActive: true,
        lastTest: null,
      };
      this.counselors.set(c.id, c);
      return c;
    };
    const anjali = counselor("Anjali Menon", "+919847012345", ["Malayalam", "English"]);
    const joseph = counselor("Joseph Varghese", "+919847154321", ["Malayalam", "English"]);
    const rahul = counselor("Rahul Iyer", "+919886013579", ["Tamil", "English"]);
    const sneha = counselor("Sneha Kulkarni", "+919822045671", ["Marathi", "Hindi", "English"]);
    counselor("Priya Raghavan", "+919986024681", ["Kannada", "English", "Hindi"]);
    counselor("Prithvi Gowda", "+919845011122", ["Kannada", "English"], false);

    const org = (name: string, code: string, type: OrgType, city: string, state: string, status: OrgStatus) => {
      const o: OrgRec = {
        id: this.id("org"),
        name,
        code,
        type,
        city,
        state,
        notes: "",
        status,
        channels: defaultChannels(),
        setupStep: 5,
        createdAt: new Date(now.getTime() - 60 * 86400000),
        activatedAt: status === "draft" ? null : new Date(now.getTime() - 45 * 86400000),
        contacts: [],
        assignments: [],
        lastTest: null,
        lastTestFingerprint: null,
      };
      this.orgs.set(o.id, o);
      return o;
    };

    const ncc = org("North Campus College", "NCC-01", "college", "Kochi", "Kerala", "active");
    ncc.assignments = [
      { counselorId: anjali.id, role: "primary" },
      { counselorId: joseph.id, role: "backup" },
    ];
    ncc.contacts = [
      { id: this.id("contact"), fullName: "Dr. Thomas Kurian", title: "Principal", mobile: "+919847066778", whatsapp: "+919847066778", email: "", receivesHighAlerts: true },
      { id: this.id("contact"), fullName: "Leela George", title: "Dean of Students", mobile: "+919847033445", whatsapp: "+919847033445", email: "", receivesHighAlerts: true },
    ];

    const dean: OrgContact = {
      id: this.id("contact"),
      fullName: "Dean of Students",
      title: "Dean",
      mobile: "+919443022110",
      whatsapp: "+919443022110",
      email: "",
      receivesHighAlerts: true,
    };
    const rac = org("Riverside Arts College", "RAC", "college", "Coimbatore", "Tamil Nadu", "active");
    rac.assignments = [{ counselorId: rahul.id, role: "primary" }];
    rac.contacts = [dean];

    const hyc = org("Hillview Youth Centre", "HYC", "ngo", "Pune", "Maharashtra", "inactive");
    hyc.assignments = [{ counselorId: sneha.id, role: "primary" }];
    hyc.contacts = [
      { id: this.id("contact"), fullName: "Kiran Joshi", title: "Director", mobile: "+919822077881", whatsapp: null, email: "", receivesHighAlerts: true },
    ];

    for (const o of this.orgs.values()) {
      const people = this.recipients(o);
      o.lastTestFingerprint = people.map((r) => `${r.id}|${r.phone}|${r.whatsapp}`).join(";");
      const ok: ChannelResult = { status: "delivered", error: null, deliveryId: null };
      o.lastTest = {
        runAt: new Date(now.getTime() - 45 * 86400000),
        recipients: people.map((r) => ({
          name: r.name,
          roleLabel: r.role,
          phone: r.phone,
          sms: ok,
          whatsapp: r.whatsapp == null ? null : ok,
          email: null,
          emailAddress: null,
        })),
      };
    }

    const ch = (channel: ChannelName, status: DeliveryStatus, attempts: number, phone: string, error?: string, next?: Date): LogChannel => ({
      deliveryId: this.id("dlv"),
      channel,
      status,
      attempts,
      error: error ?? null,
      nextRetryAt: next ?? null,
      phone,
    });

    const t1 = new Date(now.getTime() - 8 * 3600000);
    this.log.push({
      row: {
        id: this.id("row"),
        time: t1,
        level: "high",
        outcome: "sent",
        organizationId: rac.id,
        organizationName: rac.name,
        studentRef: "ASH-7H3D",
        recipientName: dean.fullName,
        recipientLabel: "contact",
        channels: [
          ch("sms", "failed", 4, "+919443022110", "number unreachable"),
          ch("whatsapp", "failed", 4, "+919443022110", "number not on WhatsApp"),
        ],
        resolved: false,
      },
      recipientKind: "contact",
      recipientId: dean.id,
    });
    this.log.push({
      row: {
        id: this.id("row"),
        time: t1,
        level: "high",
        outcome: "sent",
        organizationId: rac.id,
        organizationName: rac.name,
        studentRef: "ASH-7H3D",
        recipientName: rahul.fullName,
        recipientLabel: "primary",
        channels: [ch("sms", "delivered", 1, rahul.mobile), ch("whatsapp", "delivered", 1, rahul.mobile)],
        resolved: false,
      },
      recipientKind: "counselor",
      recipientId: rahul.id,
    });
    const medAt = new Date(now.getTime() - 3 * 60000);
    this.log.push({
      row: {
        id: this.id("row"),
        time: medAt,
        level: "medium",
        outcome: "sent",
        organizationId: ncc.id,
        organizationName: ncc.name,
        studentRef: "ASH-9Q2M",
        recipientName: anjali.fullName,
        recipientLabel: "primary",
        channels: [
          ch("sms", "delivered", 1, anjali.mobile),
          ch("whatsapp", "retrying", 2, anjali.mobile, "provider timeout", new Date(now.getTime() + 5 * 60000)),
        ],
        resolved: false,
      },
      recipientKind: "counselor",
      recipientId: anjali.id,
    });
    this.log.push({
      row: {
        id: this.id("row"),
        time: new Date(now.getTime() - 26 * 3600000),
        level: "medium",
        outcome: "skipped_no_org",
        organizationId: null,
        organizationName: null,
        studentRef: "ASH-5T1Z",
        recipientName: null,
        recipientLabel: null,
        channels: [],
        resolved: false,
      },
    });
    this.log.push({
      row: {
        id: this.id("row"),
        time: new Date(now.getTime() - 2 * 86400000),
        level: "medium",
        outcome: "skipped_repeat",
        organizationId: ncc.id,
        organizationName: ncc.name,
        studentRef: "ASH-2K8P",
        recipientName: null,
        recipientLabel: null,
        channels: [],
        resolved: false,
      },
    });
    this.log.push({
      row: {
        id: this.id("row"),
        time: new Date(now.getTime() - 3 * 86400000),
        level: "low",
        outcome: "low_recorded",
        organizationId: ncc.id,
        organizationName: ncc.name,
        studentRef: "ASH-1B4C",
        recipientName: null,
        recipientLabel: null,
        channels: [],
        resolved: false,
      },
    });

    const ok: ChannelResult = { status: "delivered", error: null, deliveryId: null };
    const medText = this.alertText("medium", ncc.name, "ASH-9Q2M", medAt);
    this.record("sms", anjali.mobile, ok, { name: anjali.fullName, label: "primary", org: ncc.name, level: "medium", text: medText, at: medAt });
    const highText = this.alertText("high", rac.name, "ASH-7H3D", t1);
    for (const channel of ["sms", "whatsapp"] as const) {
      this.record(channel, rahul.mobile, ok, { name: rahul.fullName, label: "primary", org: rac.name, level: "high", text: highText, at: t1 });
      this.record(
        channel,
        "+919443022110",
        { status: "failed", error: channel === "sms" ? "number unreachable" : "number not on WhatsApp", deliveryId: null },
        { name: dean.fullName, label: "contact", org: rac.name, level: "high", text: highText, at: t1 },
      );
    }
    this.sim.sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
  }
}

let singleton: MockConsoleApi | null = null;

export function getMockApi(): MockConsoleApi {
  if (typeof window === "undefined") return new MockConsoleApi();
  const w = window as Window & { __ashaMock?: MockConsoleApi };
  if (!w.__ashaMock) w.__ashaMock = new MockConsoleApi();
  singleton = w.__ashaMock;
  return singleton;
}

import type { ConsoleApi } from "./api";
import {
  ApiError,
  NO_CONSOLE_ACCESS,
  asInt,
  asList,
  asMap,
  asNullableString,
  asString,
  parseContact,
  parseCounselor,
  parseLogRow,
  parseOrganization,
  parseOrgCounselor,
  parsePage,
  parseReadiness,
  parseSimMessage,
  parseSimulator,
  parseTestRun,
  parseUser,
  type AlertChannels,
  type CounselorInput,
  type CounselorRole,
  type LogFilter,
  type OrgContact,
  type OrgDetailsInput,
  type OrgStatus,
} from "./types";

const ACCESS = "asha_console_access_token";
const REFRESH = "asha_console_refresh_token";

function tokens() {
  return {
    access: () => localStorage.getItem(ACCESS),
    refresh: () => localStorage.getItem(REFRESH),
    save(access: string, refresh: string) {
      localStorage.setItem(ACCESS, access);
      localStorage.setItem(REFRESH, refresh);
    },
    clear() {
      localStorage.removeItem(ACCESS);
      localStorage.removeItem(REFRESH);
    },
  };
}

function jwtExpiry(token: string): Date | null {
  try {
    const part = token.split(".")[1];
    if (!part) return null;
    const json = JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/"))) as { exp?: number };
    if (typeof json.exp !== "number") return null;
    return new Date(json.exp * 1000);
  } catch {
    return null;
  }
}

export class HttpConsoleApi implements ConsoleApi {
  private refreshing: Promise<boolean> | null = null;
  private store = tokens();

  constructor(private baseUrl: string) {}

  private uri(path: string, query?: Record<string, string | undefined>) {
    const u = new URL(path, this.baseUrl.endsWith("/") ? this.baseUrl : `${this.baseUrl}/`);
    if (query) {
      for (const [k, v] of Object.entries(query)) {
        if (v != null && v !== "") u.searchParams.set(k, v);
      }
    }
    return u.toString();
  }

  private async freshAccess() {
    const access = this.store.access();
    if (!access) return null;
    const exp = jwtExpiry(access);
    if (exp && exp.getTime() < Date.now() + 30000) {
      if (await this.refresh()) return this.store.access();
    }
    return access;
  }

  private refresh() {
    if (this.refreshing) return this.refreshing;
    const job = this.doRefresh().finally(() => {
      if (this.refreshing === job) this.refreshing = null;
    });
    this.refreshing = job;
    return job;
  }

  private async doRefresh() {
    const refresh = this.store.refresh();
    if (!refresh) return false;
    try {
      const res = await fetch(this.uri("/api/auth/token/refresh/"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh }),
      });
      if (!res.ok) return false;
      const m = asMap(await res.json());
      const access = asNullableString(m.access);
      if (!access) return false;
      this.store.save(access, asNullableString(m.refresh) ?? refresh);
      return true;
    } catch {
      return false;
    }
  }

  private async send(method: string, path: string, opts: { body?: unknown; query?: Record<string, string | undefined>; auth?: boolean; retried?: boolean } = {}): Promise<unknown> {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (opts.body !== undefined) headers["Content-Type"] = "application/json";
    if (opts.auth !== false) {
      const t = await this.freshAccess();
      if (t) headers.Authorization = `Bearer ${t}`;
    }
    let res: Response;
    try {
      res = await fetch(this.uri(path, opts.query), {
        method,
        headers,
        body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      });
    } catch {
      throw ApiError.network();
    }
    if (res.status === 401 && opts.auth !== false && !opts.retried) {
      if (await this.refresh()) return this.send(method, path, { ...opts, retried: true });
    }
    let decoded: unknown = null;
    const text = await res.text();
    if (text) {
      try {
        decoded = JSON.parse(text);
      } catch {
        decoded = null;
      }
    }
    if (res.ok) return decoded;
    if (res.status === 401 && opts.auth !== false) this.store.clear();
    throw ApiError.fromBody(res.status, decoded);
  }

  async signIn(login: string, password: string) {
    const m = asMap(await this.send("POST", "/api/auth/login/", { body: { login: login.trim(), password }, auth: false }));
    this.store.save(asString(m.access), asString(m.refresh));
    const user = parseUser(await this.send("GET", "/api/auth/me/"));
    if (!user.isStaff) {
      await this.signOut();
      throw new ApiError(403, "not_staff", NO_CONSOLE_ACCESS);
    }
    return user;
  }

  async restoreSession() {
    if (!this.store.access()) return null;
    try {
      const user = parseUser(await this.send("GET", "/api/auth/me/"));
      if (!user.isStaff) {
        this.store.clear();
        return null;
      }
      return user;
    } catch (e) {
      if (e instanceof ApiError && (e.isAuth || e.statusCode === 403)) {
        this.store.clear();
        return null;
      }
      throw e;
    }
  }

  async signOut() {
    const refresh = this.store.refresh();
    try {
      if (this.store.access()) await this.send("POST", "/api/auth/logout/", { body: { refresh } });
    } catch {
      /* local sign-out still succeeds */
    } finally {
      this.store.clear();
    }
  }

  private static c = "/api/console";

  async listOrganizations(opts: { search?: string; status?: OrgStatus; page?: number } = {}) {
    return parsePage(
      await this.send("GET", `${HttpConsoleApi.c}/organizations/`, {
        query: { search: opts.search?.trim(), status: opts.status, page: String(opts.page ?? 1) },
      }),
      parseOrganization,
    );
  }

  async getOrganization(id: string) {
    return parseOrganization(await this.send("GET", `${HttpConsoleApi.c}/organizations/${id}/`));
  }

  async createOrganization(input: OrgDetailsInput) {
    return parseOrganization(await this.send("POST", `${HttpConsoleApi.c}/organizations/`, { body: detailsBody(input) }));
  }

  async updateOrganization(id: string, input: OrgDetailsInput) {
    return parseOrganization(await this.send("PATCH", `${HttpConsoleApi.c}/organizations/${id}/`, { body: detailsBody(input) }));
  }

  async updateChannels(id: string, channels: AlertChannels) {
    return parseOrganization(await this.send("PATCH", `${HttpConsoleApi.c}/organizations/${id}/`, { body: { channels } }));
  }

  async saveSetupStep(id: string, step: number) {
    await this.send("PATCH", `${HttpConsoleApi.c}/organizations/${id}/`, { body: { setup_step: step } });
  }

  async listContacts(orgId: string) {
    return asList(await this.send("GET", `${HttpConsoleApi.c}/organizations/${orgId}/contacts/`)).map(parseContact);
  }

  async saveContacts(orgId: string, contacts: OrgContact[]) {
    return asList(
      await this.send("PUT", `${HttpConsoleApi.c}/organizations/${orgId}/contacts/`, {
        body: contacts.map((c) => ({
          ...(c.id ? { id: c.id } : {}),
          full_name: c.fullName,
          title: c.title,
          mobile: c.mobile,
          whatsapp: c.whatsapp,
          email: c.email,
          receives_high_alerts: c.receivesHighAlerts,
        })),
      }),
    ).map(parseContact);
  }

  async listOrgCounselors(orgId: string) {
    return asList(await this.send("GET", `${HttpConsoleApi.c}/organizations/${orgId}/counselors/`)).map(parseOrgCounselor);
  }

  async saveOrgCounselors(orgId: string, assignments: { counselorId: string; role: CounselorRole }[]) {
    return asList(
      await this.send("PUT", `${HttpConsoleApi.c}/organizations/${orgId}/counselors/`, {
        body: assignments.map((a) => ({ counselor_id: a.counselorId, role: a.role })),
      }),
    ).map(parseOrgCounselor);
  }

  async getReadiness(orgId: string) {
    return parseReadiness(await this.send("GET", `${HttpConsoleApi.c}/organizations/${orgId}/readiness/`));
  }

  async sendOrgTestAlerts(orgId: string) {
    return parseTestRun(await this.send("POST", `${HttpConsoleApi.c}/organizations/${orgId}/test-alerts/`, { body: {} }));
  }

  async latestOrgTest(orgId: string) {
    try {
      return parseTestRun(await this.send("GET", `${HttpConsoleApi.c}/organizations/${orgId}/test-alerts/latest/`));
    } catch (e) {
      if (e instanceof ApiError && e.statusCode === 404) return null;
      throw e;
    }
  }

  async activate(orgId: string) {
    return parseOrganization(await this.send("POST", `${HttpConsoleApi.c}/organizations/${orgId}/activate/`, { body: {} }));
  }

  async deactivate(orgId: string) {
    return parseOrganization(await this.send("POST", `${HttpConsoleApi.c}/organizations/${orgId}/deactivate/`, { body: {} }));
  }

  async listCounselors(opts: { search?: string; active?: boolean; page?: number } = {}) {
    return parsePage(
      await this.send("GET", `${HttpConsoleApi.c}/counselors/`, {
        query: {
          search: opts.search?.trim(),
          is_active: opts.active == null ? undefined : String(opts.active),
          page: String(opts.page ?? 1),
        },
      }),
      parseCounselor,
    );
  }

  async getCounselor(id: string) {
    return parseCounselor(await this.send("GET", `${HttpConsoleApi.c}/counselors/${id}/`));
  }

  async createCounselor(input: CounselorInput) {
    return parseCounselor(await this.send("POST", `${HttpConsoleApi.c}/counselors/`, { body: counselorBody(input) }));
  }

  async updateCounselor(id: string, input: CounselorInput) {
    return parseCounselor(await this.send("PATCH", `${HttpConsoleApi.c}/counselors/${id}/`, { body: counselorBody(input) }));
  }

  async setCounselorActive(id: string, active: boolean) {
    return parseCounselor(await this.send("PATCH", `${HttpConsoleApi.c}/counselors/${id}/`, { body: { is_active: active } }));
  }

  async sendCounselorTest(id: string) {
    return parseTestRun(await this.send("POST", `${HttpConsoleApi.c}/counselors/${id}/test-alert/`, { body: {} }));
  }

  async listLog(filter: LogFilter, page = 1) {
    const span = filter.range === "day" ? 86400000 : filter.range === "week" ? 7 * 86400000 : filter.range === "month" ? 30 * 86400000 : null;
    return parsePage(
      await this.send("GET", `${HttpConsoleApi.c}/alerts/`, {
        query: {
          organization: filter.organizationId,
          level: filter.level,
          status: filter.status,
          from: span == null ? undefined : new Date(Date.now() - span).toISOString(),
          needs_attention: filter.needsAttentionOnly ? "true" : undefined,
          page: String(page),
        },
      }),
      parseLogRow,
    );
  }

  async countNeedsAttention() {
    return asInt(asMap(await this.send("GET", `${HttpConsoleApi.c}/alerts/summary/`)).needs_attention);
  }

  async resendDelivery(deliveryId: string) {
    await this.send("POST", `${HttpConsoleApi.c}/alerts/${deliveryId}/resend/`, { body: {} });
  }

  async getSimulator() {
    return parseSimulator(await this.send("GET", `${HttpConsoleApi.c}/simulator/`));
  }

  async listSimMessages(opts: { phone?: string; page?: number } = {}) {
    return parsePage(
      await this.send("GET", `${HttpConsoleApi.c}/simulator/messages/`, {
        query: { phone: opts.phone, page: String(opts.page ?? 1) },
      }),
      parseSimMessage,
    );
  }

  async clearSimMessages(phone?: string) {
    return asInt(asMap(await this.send("DELETE", `${HttpConsoleApi.c}/simulator/messages/`, { query: { phone } })).deleted);
  }
}

function detailsBody(input: OrgDetailsInput) {
  return {
    name: input.name.trim(),
    code: input.code.trim().toUpperCase(),
    type: input.type,
    city: input.city.trim(),
    state: input.state.trim(),
    notes: input.notes.trim(),
  };
}

function counselorBody(input: CounselorInput) {
  return {
    full_name: input.fullName.trim(),
    mobile: input.mobile,
    whatsapp: input.whatsapp,
    email: input.email.trim(),
    languages: input.languages,
    notes: input.notes.trim(),
    consent: input.consent,
  };
}

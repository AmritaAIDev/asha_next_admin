import type {
  AdminUser,
  AlertChannels,
  ApiPage,
  Counselor,
  CounselorInput,
  CounselorRole,
  LogFilter,
  LogRow,
  OrgContact,
  OrgCounselor,
  OrgDetailsInput,
  OrgStatus,
  Organization,
  Readiness,
  SimMessage,
  SimulatorStatus,
  TestRun,
} from "./types";

export type ConsoleApi = {
  signIn(login: string, password: string): Promise<AdminUser>;
  restoreSession(): Promise<AdminUser | null>;
  signOut(): Promise<void>;
  listOrganizations(opts?: { search?: string; status?: OrgStatus; page?: number }): Promise<ApiPage<Organization>>;
  getOrganization(id: string): Promise<Organization>;
  createOrganization(input: OrgDetailsInput): Promise<Organization>;
  updateOrganization(id: string, input: OrgDetailsInput): Promise<Organization>;
  updateChannels(id: string, channels: AlertChannels): Promise<Organization>;
  saveSetupStep(id: string, step: number): Promise<void>;
  listContacts(orgId: string): Promise<OrgContact[]>;
  saveContacts(orgId: string, contacts: OrgContact[]): Promise<OrgContact[]>;
  listOrgCounselors(orgId: string): Promise<OrgCounselor[]>;
  saveOrgCounselors(orgId: string, assignments: { counselorId: string; role: CounselorRole }[]): Promise<OrgCounselor[]>;
  getReadiness(orgId: string): Promise<Readiness>;
  sendOrgTestAlerts(orgId: string): Promise<TestRun>;
  latestOrgTest(orgId: string): Promise<TestRun | null>;
  activate(orgId: string): Promise<Organization>;
  deactivate(orgId: string): Promise<Organization>;
  listCounselors(opts?: { search?: string; active?: boolean; page?: number }): Promise<ApiPage<Counselor>>;
  getCounselor(id: string): Promise<Counselor>;
  createCounselor(input: CounselorInput): Promise<Counselor>;
  updateCounselor(id: string, input: CounselorInput): Promise<Counselor>;
  setCounselorActive(id: string, active: boolean): Promise<Counselor>;
  sendCounselorTest(id: string): Promise<TestRun>;
  listLog(filter: LogFilter, page?: number): Promise<ApiPage<LogRow>>;
  countNeedsAttention(): Promise<number>;
  resendDelivery(deliveryId: string): Promise<void>;
  getSimulator(): Promise<SimulatorStatus>;
  listSimMessages(opts?: { phone?: string; page?: number }): Promise<ApiPage<SimMessage>>;
  clearSimMessages(phone?: string): Promise<number>;
};

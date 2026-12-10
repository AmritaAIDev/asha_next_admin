"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { INDIAN_STATES } from "@/lib/india";
import { errorText, useSession } from "@/lib/session";
import {
  ApiError,
  ORG_TYPE_LABEL,
  SETUP_STEPS,
  ORG_TABS,
  channelLabel,
  defaultChannels,
  recipientPending,
  recipientReached,
  type AlertChannels,
  type Counselor,
  type CounselorRole,
  type OrgContact,
  type OrgCounselor,
  type OrgSection,
  type OrgType,
  type Organization,
  type Readiness,
  type TestRun,
} from "@/lib/types";
import { formatDateTime, formatPhone, mobileHelp, normalizeMobile, orgCodeHelp, validateEmail, validateMobile, validateOrgCode, validateRequired } from "@/lib/validators";
import { LogView } from "./LogView";
import { Banner, Button, Field, LevelChip, PageHeader, StatusChip, Table } from "./ui";

const PREVIEW =
  "Asha LEVEL alert — ORG\nStudent: [Student name] · Ref ASH-XXXX · [date] [time]\nLast 5 messages:\n1. Student [time]: [message]\n2. Asha [time]: [message]\n3. Student [time]: [message]\n4. Asha [time]: [message]\n5. Student [time]: [message]\nPlease follow your safety SOP.";

function stepOf(section: string | undefined): OrgSection {
  const known = [...SETUP_STEPS.map((s) => s.id), ...ORG_TABS.map((t) => t.id)];
  return known.includes(section as OrgSection) ? (section as OrgSection) : "overview";
}

export default function OrgWorkspace({ orgId, section }: { orgId?: string; section?: string }) {
  const { api, handleAuthError, toast, confirm } = useSession();
  const router = useRouter();
  const [org, setOrg] = useState<Organization | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(orgId));

  async function load() {
    if (!api || !orgId) return;
    setLoading(true);
    try {
      const next = await api.getOrganization(orgId);
      setOrg(next);
      setError(null);
      if (next.status === "draft") {
        const allowed = SETUP_STEPS.map((s) => s.id);
        if (!section || !allowed.includes(section as OrgSection)) {
          const step = Math.min(5, Math.max(1, next.setupStep + 1));
          router.replace(`/superadmin/organizations/${next.id}/${SETUP_STEPS[step - 1].id}`);
        }
      } else if (!section) {
        router.replace(`/superadmin/organizations/${next.id}/overview`);
      }
    } catch (e) {
      handleAuthError(e);
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, [api, orgId, section]);

  async function afterSave(current: OrgSection, after: "stay" | "next" | "exit") {
    if (!api || !org) return;
    if (org.status === "draft") {
      const step = SETUP_STEPS.find((s) => s.id === current)?.step ?? 0;
      if (step) await api.saveSetupStep(org.id, step).catch(() => undefined);
    }
    if (after === "exit") {
      toast(`${org.name} saved as Draft.`);
      router.push("/superadmin/organizations");
      return;
    }
    if (after === "stay") {
      toast("Saved.");
      await load();
      return;
    }
    await load();
    const i = SETUP_STEPS.findIndex((s) => s.id === current);
    if (i >= 0 && i < SETUP_STEPS.length - 1) router.push(`/superadmin/organizations/${org.id}/${SETUP_STEPS[i + 1].id}`);
  }

  if (!orgId) {
    return (
      <div className="stack">
        <PageHeader title="New organization" crumbs={[{ label: "Organizations", href: "/superadmin/organizations" }, { label: "New organization" }]} />
        <Stepper current="details" completedThrough={0} />
        <DetailsForm
          org={null}
          setup
          onCancel={() => router.push("/superadmin/organizations")}
          onCreated={async (created, after) => {
            if (!api) return;
            await api.saveSetupStep(created.id, 1);
            if (after === "next") router.push(`/superadmin/organizations/${created.id}/contacts`);
            else {
              toast(`${created.name} saved as Draft.`);
              router.push("/superadmin/organizations");
            }
          }}
        />
      </div>
    );
  }

  if (error) return <Banner kind="danger" action={<Button kind="outline" onClick={() => void load()}>Try again</Button>}>{error}</Banner>;
  if (!org || loading && !org) return <div className="center">Loading…</div>;
  if (!org) return null;

  const setup = org.status === "draft";
  const current = setup ? (SETUP_STEPS.some((s) => s.id === section) ? (section as OrgSection) : "details") : stepOf(section);

  async function deactivate() {
    if (!api) return;
    const ok = await confirm({
      title: `Deactivate ${org!.name}?`,
      message: `Alerts stop for every student linked with code ${org!.code}. Risk events are still recorded and appear in the log as skipped.`,
      confirmLabel: "Deactivate",
      danger: true,
    });
    if (!ok) return;
    try {
      await api.deactivate(org!.id);
      toast(`${org!.name} is inactive. Alerts are off.`);
      await load();
    } catch (e) {
      handleAuthError(e);
      toast(errorText(e));
    }
  }

  return (
    <div className="stack">
      <PageHeader
        title={org.name}
        crumbs={[{ label: "Organizations", href: "/superadmin/organizations" }, { label: org.name }]}
        chip={setup ? <span className="pill" style={{ background: "var(--warning-bg)", color: "var(--warning)" }}>Draft</span> : <StatusChip status={org.status} long />}
        actions={setup ? null : (
          <>
            {org.status === "active" ? (
              <Button kind="danger" onClick={() => void deactivate()}>Deactivate</Button>
            ) : (
              <Button kind="accent" onClick={() => router.push(`/superadmin/organizations/${org.id}/review`)}>Activate</Button>
            )}
            <Button kind="outline" onClick={() => router.push(`/superadmin/organizations/${org.id}/review`)}>Send test alerts</Button>
          </>
        )}
      />
      {setup ? (
        <Stepper
          current={current}
          completedThrough={org.setupStep}
          onPick={(id) => {
            const step = SETUP_STEPS.find((s) => s.id === id)?.step ?? 1;
            if (step <= org.setupStep + 1) router.push(`/superadmin/organizations/${org.id}/${id}`);
          }}
        />
      ) : (
        <div className="tabs">
          {ORG_TABS.map((t) => (
            <button key={t.id} type="button" className={t.id === current ? "on" : ""} onClick={() => router.push(`/superadmin/organizations/${org.id}/${t.id}`)}>{t.label}</button>
          ))}
        </div>
      )}
      {current === "details" && (
        <DetailsForm org={org} setup={setup} onSaved={(after) => afterSave("details", after)} onCancel={setup ? () => router.push("/superadmin/organizations") : undefined} />
      )}
      {current === "contacts" && <ContactsForm org={org} setup={setup} onSaved={(after) => afterSave("contacts", after)} onBack={() => router.push(`/superadmin/organizations/${org.id}/details`)} />}
      {current === "counselors" && <CounselorsForm org={org} setup={setup} onSaved={(after) => afterSave("counselors", after)} onBack={() => router.push(`/superadmin/organizations/${org.id}/contacts`)} />}
      {current === "alerts" && <ChannelsForm org={org} setup={setup} onSaved={(after) => afterSave("alerts", after)} onBack={() => router.push(`/superadmin/organizations/${org.id}/counselors`)} />}
      {current === "review" && (
        <ReviewForm
          org={org}
          setup={setup}
          onActivated={async () => {
            toast(`${org.name} is active. Alerts are on.`);
            router.push(`/superadmin/organizations/${org.id}/overview`);
          }}
          onKeepDraft={() => { toast(`${org.name} kept as Draft.`); router.push("/superadmin/organizations"); }}
        />
      )}
      {current === "overview" && <Overview org={org} />}
      {current === "log" && <LogView fixedOrganizationId={org.id} />}
    </div>
  );
}

function Stepper({ current, completedThrough, onPick }: { current: OrgSection; completedThrough: number; onPick?: (id: OrgSection) => void }) {
  return (
    <div className="card">
      <div className="steps">
        {SETUP_STEPS.map((s) => {
          const done = s.id !== current && s.step <= completedThrough;
          const cls = s.id === current ? "step current" : done ? "step done" : "step";
          return (
            <button key={s.id} type="button" className={cls} disabled={!onPick || s.step > completedThrough + 1} onClick={() => onPick?.(s.id)}>
              <span className="dot">{done ? "✓" : s.step}</span>
              {s.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Footer({ setup, onSave, onBack, backLabel = "Back" }: { setup: boolean; onSave: (after: "stay" | "next" | "exit") => void; onBack?: () => void; backLabel?: string }) {
  const [busy, setBusy] = useState<"stay" | "next" | "exit" | null>(null);
  async function go(after: "stay" | "next" | "exit") {
    setBusy(after);
    try { await onSave(after); } finally { setBusy(null); }
  }
  if (!setup) return <div className="footer-row"><Button disabled={!!busy} onClick={() => void go("stay")}>{busy ? "Saving…" : "Save changes"}</Button></div>;
  return (
    <div className="footer-row">
      {onBack && <Button kind="text" className="left" onClick={onBack}>{backLabel}</Button>}
      <Button kind="outline" disabled={!!busy} onClick={() => void go("exit")}>Save draft</Button>
      <Button disabled={!!busy} onClick={() => void go("next")}>{busy === "next" ? "Saving…" : "Save and continue"}</Button>
    </div>
  );
}

function DetailsForm({
  org,
  setup,
  onSaved,
  onCreated,
  onCancel,
}: {
  org: Organization | null;
  setup: boolean;
  onSaved?: (after: "stay" | "next" | "exit") => Promise<void>;
  onCreated?: (org: Organization, after: "stay" | "next" | "exit") => Promise<void>;
  onCancel?: () => void;
}) {
  const { api, handleAuthError, toast } = useSession();
  const [name, setName] = useState(org?.name ?? "");
  const [code, setCode] = useState(org?.code ?? "");
  const [type, setType] = useState<OrgType>(org?.type ?? "college");
  const [city, setCity] = useState(org?.city ?? "");
  const [state, setState] = useState(org?.state ?? "");
  const [notes, setNotes] = useState(org?.notes ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function save(after: "stay" | "next" | "exit") {
    if (!api) return;
    const next: Record<string, string> = {};
    const nameErr = validateRequired(name, "Organization name", 2, 120);
    const codeErr = validateOrgCode(code);
    const cityErr = validateRequired(city, "City", 1, 80);
    if (nameErr) next.name = nameErr;
    if (codeErr) next.code = codeErr;
    if (cityErr) next.city = cityErr;
    if (!state) next.state = "State is required.";
    setErrors(next);
    if (Object.keys(next).length) return;
    const input = { name, code, type, city, state, notes };
    try {
      if (!org) {
        const created = await api.createOrganization(input);
        await onCreated?.(created, after);
      } else {
        await api.updateOrganization(org.id, input);
        await onSaved?.(after);
      }
    } catch (e) {
      handleAuthError(e);
      if (e instanceof ApiError && Object.keys(e.fieldErrors).length) {
        const map: Record<string, string> = {};
        for (const [k, v] of Object.entries(e.fieldErrors)) map[k] = v[0];
        setErrors(map);
      } else toast(errorText(e));
    }
  }

  const states = [...new Set([...INDIAN_STATES, state].filter(Boolean))].sort();
  return (
    <div>
      <div className="card stack">
        <div>
          <div className="section-title">Organization details</div>
          <div className="section-sub">{!org || org.status === "draft" ? "Saving creates a Draft. Drafts never send alerts." : "Changing the code means new students must use the new code."}</div>
        </div>
        <div className="grid-2">
          <Field label="Organization name" required error={errors.name}><input value={name} maxLength={120} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="Short code" required hint={orgCodeHelp} error={errors.code}>
            <input className="mono" value={code} maxLength={12} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ""))} />
          </Field>
          <Field label="Type" required>
            <select value={type} onChange={(e) => setType(e.target.value as OrgType)}>
              {(Object.keys(ORG_TYPE_LABEL) as OrgType[]).map((t) => <option key={t} value={t}>{ORG_TYPE_LABEL[t]}</option>)}
            </select>
          </Field>
          <Field label="City" required error={errors.city}><input value={city} onChange={(e) => setCity(e.target.value)} /></Field>
          <Field label="State" required error={errors.state}>
            <select value={state} onChange={(e) => setState(e.target.value)}>
              <option value="">Choose a state</option>
              {states.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Notes (optional)">
          <textarea value={notes} placeholder="Anything other admins should know about this organization" onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </div>
      <Footer setup={setup} onSave={save} onBack={onCancel} backLabel="Cancel" />
    </div>
  );
}

type DraftContact = OrgContact & { same: boolean; waText: string };

function ContactsForm({ org, setup, onSaved, onBack }: { org: Organization; setup: boolean; onSaved: (after: "stay" | "next" | "exit") => Promise<void>; onBack?: () => void }) {
  const { api, handleAuthError, toast } = useSession();
  const [rows, setRows] = useState<DraftContact[] | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!api) return;
    api.listContacts(org.id).then((list) => {
      const drafts = (list.length ? list : [{ fullName: "", title: "", mobile: "", whatsapp: null, email: "", receivesHighAlerts: true }]).map((c) => ({
        ...c,
        same: c.whatsapp == null || c.whatsapp === c.mobile,
        waText: c.whatsapp && c.whatsapp !== c.mobile ? formatPhone(c.whatsapp) : "",
        mobile: c.mobile ? formatPhone(c.mobile) : "",
      }));
      if (!list.length) drafts[0].receivesHighAlerts = true;
      setRows(drafts);
    }).catch((e) => handleAuthError(e));
  }, [api, org.id, handleAuthError]);

  function patch(i: number, part: Partial<DraftContact>) {
    setRows((list) => list?.map((row, idx) => (idx === i ? { ...row, ...part } : row)) ?? list);
  }

  async function save(after: "stay" | "next" | "exit") {
    if (!api || !rows) return;
    const next: Record<string, string> = {};
    const payload: OrgContact[] = rows.map((r, i) => {
      const nameErr = validateRequired(r.fullName, "Full name");
      const titleErr = validateRequired(r.title, "Role", 1, 80);
      const mobileErr = validateMobile(r.mobile);
      const waErr = r.same ? null : validateMobile(r.waText, false);
      const emailErr = validateEmail(r.email);
      if (nameErr) next[`contacts.${i}.full_name`] = nameErr;
      if (titleErr) next[`contacts.${i}.title`] = titleErr;
      if (mobileErr) next[`contacts.${i}.mobile`] = mobileErr;
      if (waErr) next[`contacts.${i}.whatsapp`] = waErr;
      if (emailErr) next[`contacts.${i}.email`] = emailErr;
      const mobile = normalizeMobile(r.mobile) ?? r.mobile;
      return {
        id: r.id,
        fullName: r.fullName,
        title: r.title,
        mobile,
        whatsapp: r.same ? mobile : r.waText.trim() ? normalizeMobile(r.waText) : null,
        email: r.email,
        receivesHighAlerts: r.receivesHighAlerts,
      };
    });
    setErrors(next);
    if (Object.keys(next).length) return;
    try {
      const saved = await api.saveContacts(org.id, payload);
      setRows(saved.map((c) => ({
        ...c,
        same: c.whatsapp == null || c.whatsapp === c.mobile,
        waText: c.whatsapp && c.whatsapp !== c.mobile ? formatPhone(c.whatsapp) : "",
        mobile: c.mobile ? formatPhone(c.mobile) : "",
      })));
      await onSaved(after);
    } catch (e) {
      handleAuthError(e);
      if (e instanceof ApiError) {
        const map: Record<string, string> = {};
        for (const [k, v] of Object.entries(e.fieldErrors)) map[k] = v[0];
        if (Object.keys(map).length) setErrors(map);
        else toast(e.message);
      } else toast(errorText(e));
    }
  }

  if (!rows) return <div className="center">Loading contacts…</div>;
  const high = rows.filter((r) => r.receivesHighAlerts).length;
  return (
    <div>
      <div className="section-head">
        <div>
          <div className="section-title">Organization contacts</div>
          <div className="section-sub">People at the organization who are told about High-risk cases. Counselors are added in the next step.</div>
        </div>
        <Button kind="outline" onClick={() => setRows([...rows, { fullName: "", title: "", mobile: "", whatsapp: null, email: "", receivesHighAlerts: false, same: true, waText: "" }])}>Add contact</Button>
      </div>
      {rows.map((r, i) => (
        <div className="card stack" key={r.id ?? i} style={{ marginTop: 16 }}>
          <strong>Contact {i + 1}</strong>
          <div className="grid-2">
            <Field label="Full name" required error={errors[`contacts.${i}.full_name`]}><input value={r.fullName} onChange={(e) => patch(i, { fullName: e.target.value })} /></Field>
            <Field label="Role" required error={errors[`contacts.${i}.title`]}><input value={r.title} placeholder="Principal" onChange={(e) => patch(i, { title: e.target.value })} /></Field>
            <Field label="Mobile" required hint={mobileHelp} error={errors[`contacts.${i}.mobile`]}><input value={r.mobile} onChange={(e) => patch(i, { mobile: e.target.value })} /></Field>
            <Field label="Email" error={errors[`contacts.${i}.email`]}><input value={r.email} onChange={(e) => patch(i, { email: e.target.value })} /></Field>
          </div>
          <div className="actions">
            <label className="check"><input type="checkbox" checked={r.same} onChange={(e) => patch(i, { same: e.target.checked })} /> WhatsApp same as mobile</label>
            <label className="check"><input type="checkbox" checked={r.receivesHighAlerts} onChange={(e) => patch(i, { receivesHighAlerts: e.target.checked })} /> Receives High-risk alerts</label>
          </div>
          {!r.same && (
            <Field label="WhatsApp number" hint="Leave empty if they don’t use WhatsApp." error={errors[`contacts.${i}.whatsapp`]}>
              <input value={r.waText} onChange={(e) => patch(i, { waText: e.target.value })} />
            </Field>
          )}
          {rows.length > 1 && <Button kind="text" className="danger" onClick={() => setRows(rows.filter((_, idx) => idx !== i))}>Remove contact</Button>}
        </div>
      ))}
      <div style={{ marginTop: 16 }}>
        <Banner kind={high ? "info" : "warning"}>{high ? `${high} contact${high === 1 ? "" : "s"} receive High-risk alerts.` : "Tick at least one contact to receive High-risk alerts before activating."}</Banner>
      </div>
      <Footer setup={setup} onSave={save} onBack={setup ? onBack : undefined} />
    </div>
  );
}

function CounselorsForm({ org, setup, onSaved, onBack }: { org: Organization; setup: boolean; onSaved: (after: "stay" | "next" | "exit") => Promise<void>; onBack?: () => void }) {
  const { api, handleAuthError, toast } = useSession();
  const added = useSearchParams().get("added");
  const [rows, setRows] = useState<OrgCounselor[] | null>(null);
  const [pool, setPool] = useState<Counselor[]>([]);
  const [pick, setPick] = useState("");

  useEffect(() => {
    if (!api) return;
    Promise.all([api.listOrgCounselors(org.id), api.listCounselors({ page: 1 })]).then(async ([assigned, page]) => {
      let list = [...assigned];
      if (added && !list.some((a) => a.counselor.id === added)) {
        try {
          const created = await api.getCounselor(added);
          const hasPrimary = list.some((a) => a.role === "primary");
          list.push({ counselor: created, role: hasPrimary ? "backup" : "primary" });
        } catch { /* ignore missing */ }
      }
      setRows(list);
      setPool(page.results);
    }).catch((e) => handleAuthError(e));
  }, [api, org.id, added, handleAuthError]);

  function setRole(i: number, role: CounselorRole) {
    setRows((list) => {
      if (!list) return list;
      return list.map((row, idx) => {
        if (role === "primary" && row.role === "primary") return { ...row, role: "backup" };
        if (idx === i) return { ...row, role };
        return row;
      });
    });
  }

  function addPicked() {
    const c = pool.find((p) => p.id === pick);
    if (!c || !rows || rows.some((r) => r.counselor.id === c.id)) return;
    if (!c.consentAt || !c.isActive) {
      toast(!c.consentAt ? `${c.fullName} can't be assigned: consent not recorded.` : `${c.fullName} is inactive and can't be assigned.`);
      return;
    }
    const hasPrimary = rows.some((r) => r.role === "primary");
    setRows([...rows, { counselor: c, role: hasPrimary ? "backup" : "primary" }]);
    setPick("");
  }

  function remove(i: number) {
    setRows((list) => {
      if (!list) return list;
      const next = list.filter((_, idx) => idx !== i);
      if (list[i].role === "primary" && next.length && !next.some((r) => r.role === "primary")) next[0] = { ...next[0], role: "primary" };
      return next;
    });
  }

  async function save(after: "stay" | "next" | "exit") {
    if (!api || !rows) return;
    if (setup && after === "next" && !rows.some((r) => r.role === "primary")) {
      toast("Choose a primary counselor before continuing.");
      return;
    }
    try {
      await api.saveOrgCounselors(org.id, rows.map((r) => ({ counselorId: r.counselor.id, role: r.role })));
      await onSaved(after);
    } catch (e) {
      handleAuthError(e);
      toast(errorText(e));
    }
  }

  if (!rows) return <div className="center">Loading counselors…</div>;
  const available = pool.filter((c) => !rows.some((r) => r.counselor.id === c.id));
  return (
    <div className="stack">
      <div>
        <div className="section-title">Counselors</div>
        <div className="section-sub">Medium and High alerts go to the primary counselor. A backup gets them only if the primary is inactive.</div>
      </div>
      <div className="filters">
        <Field label="Add an existing counselor">
          <select value={pick} onChange={(e) => setPick(e.target.value)}>
            <option value="">Choose…</option>
            {available.map((c) => <option key={c.id} value={c.id}>{c.fullName} · {formatPhone(c.mobile)}{c.consentAt ? "" : " · no consent"}</option>)}
          </select>
        </Field>
        <Button kind="outline" disabled={!pick} onClick={addPicked}>Add</Button>
        <Link href={`/superadmin/counselors/new?assignTo=${org.id}`} className="btn btn-outline">Create new counselor</Link>
      </div>
      {!rows.some((r) => r.role === "primary") && <Banner kind="warning">Choose one primary counselor.</Banner>}
      <Table
        columns={["Counselor", "Mobile", "WhatsApp", "Languages", "Role", ""]}
        empty="No counselors assigned yet."
        rows={rows.map((r, i) => [
          <Link key="n" href={`/superadmin/counselors/${r.counselor.id}`}>{r.counselor.fullName}</Link>,
          formatPhone(r.counselor.mobile),
          r.counselor.whatsapp ? formatPhone(r.counselor.whatsapp) : "None",
          r.counselor.languages.join(", ") || "—",
          <select key="role" value={r.role} onChange={(e) => setRole(i, e.target.value as CounselorRole)}>
            <option value="primary">Primary</option>
            <option value="backup">Backup</option>
          </select>,
          <Button key="rm" kind="text" className="danger" onClick={() => remove(i)}>Remove</Button>,
        ])}
      />
      <Footer setup={setup} onSave={save} onBack={setup ? onBack : undefined} />
    </div>
  );
}

function ChannelsForm({ org, setup, onSaved, onBack }: { org: Organization; setup: boolean; onSaved: (after: "stay" | "next" | "exit") => Promise<void>; onBack?: () => void }) {
  const { api, handleAuthError, toast } = useSession();
  const [channels, setChannels] = useState<AlertChannels>(org.channels ?? defaultChannels());

  function toggle(level: "medium" | "high", key: "sms" | "whatsapp" | "email") {
    setChannels((c) => ({ ...c, [level]: { ...c[level], [key]: !c[level][key] } }));
  }

  async function save(after: "stay" | "next" | "exit") {
    if (!api) return;
    try {
      await api.updateChannels(org.id, channels);
      await onSaved(after);
    } catch (e) {
      handleAuthError(e);
      toast(errorText(e));
    }
  }

  const primary = org.primaryCounselor?.fullName;
  const contacts = org.highRiskContacts.map((c) => c.fullName).join(", ");
  const mediumWho = primary ? `primary counselor (${primary})` : "primary counselor (not chosen yet)";
  const highWho = contacts ? `primary counselor + ${contacts}` : `${mediumWho} + High-risk contacts (none yet)`;

  function card(level: "medium" | "high", who: string, chip: React.ReactNode) {
    const on = channels[level];
    const any = on.sms || on.whatsapp || on.email;
    return (
      <div className="card stack" style={{ borderColor: level === "high" ? "var(--accent)" : undefined }}>
        {chip}
        <div className="muted">Goes to {who}</div>
        {(["sms", "whatsapp", "email"] as const).map((key) => (
          <label key={key} className="check">
            <input type="checkbox" checked={on[key]} onChange={() => toggle(level, key)} />
            {key === "sms" ? "SMS" : key === "whatsapp" ? "WhatsApp" : "Email"}
          </label>
        ))}
        {!any && <small className="bad">Choose at least one channel.</small>}
      </div>
    );
  }

  return (
    <div>
      <div className="section-title">How alerts are sent</div>
      <p className="section-sub">Choose at least one channel for each level. SMS and WhatsApp together are recommended. Email goes to each recipient who has an email address, with the same text.</p>
      <div className="grid-3" style={{ marginTop: 16 }}>
        <div className="card stack">
          <LevelChip level="low" />
          <div className="muted">Goes to nobody</div>
          <p>Recorded in the system only. No notification in Phase 1.</p>
        </div>
        {card("medium", mediumWho, <LevelChip level="medium" />)}
        {card("high", highWho, <LevelChip level="high" />)}
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <strong>Message preview</strong>
        <div className="split" style={{ marginTop: 12 }}>
          <div>
            <div className="muted">Medium · {channelLabel(channels.medium)}</div>
            <div className="preview" style={{ background: "var(--medium-bg)" }}>{PREVIEW.replace("LEVEL", "MEDIUM").replace("ORG", org.name)}</div>
          </div>
          <div>
            <div className="muted">High · {channelLabel(channels.high)}</div>
            <div className="preview" style={{ background: "var(--danger-bg)" }}>{PREVIEW.replace("LEVEL", "HIGH").replace("ORG", org.name)}</div>
          </div>
        </div>
        <p className="muted">The delivery log never shows this text. It shows only the ASH-XXXX reference.</p>
      </div>
      <Footer setup={setup} onSave={save} onBack={setup ? onBack : undefined} />
    </div>
  );
}

function testNote(run: TestRun) {
  const unreached = run.recipients.filter((r) => !recipientReached(r) && !recipientPending(r)).map((r) => r.name);
  const waOnly = run.recipients.filter((r) => r.sms.status === "delivered" && r.whatsapp?.status === "failed").map((r) => r.name);
  if (unreached.length) return `${unreached.join(", ")} got no test message. Fix the number, then send test alerts again.`;
  if (waOnly.length) return `${waOnly.join(", ")} will still get SMS. Fix the WhatsApp number or leave it as is.`;
  return null;
}

function resultText(status: string | null | undefined, missing: string) {
  if (status == null) return <span className="muted">{missing}</span>;
  if (status === "delivered") return <span className="ok">Delivered</span>;
  if (status === "failed") return <span className="bad">Failed</span>;
  if (status === "retrying") return <span className="warn">Retrying…</span>;
  return <span className="muted">Sending…</span>;
}

function ReviewForm({ org, setup, onActivated, onKeepDraft }: { org: Organization; setup: boolean; onActivated: () => Promise<void>; onKeepDraft: () => void }) {
  const { api, handleAuthError, confirm, toast } = useSession();
  const router = useRouter();
  const [ready, setReady] = useState<Readiness | null>(null);
  const [test, setTest] = useState<TestRun | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    if (!api) return;
    try {
      const [r, t] = await Promise.all([api.getReadiness(org.id), api.latestOrgTest(org.id)]);
      setReady(r);
      setTest(t);
      setError(null);
    } catch (e) {
      handleAuthError(e);
      setError(errorText(e));
    }
  }
  useEffect(() => { void load(); }, [api, org.id]);

  async function send() {
    if (!api) return;
    setSending(true);
    try {
      const run = await api.sendOrgTestAlerts(org.id);
      setTest(run);
      await load();
      toast("Test alerts sent. Results are in the delivery log.");
    } catch (e) {
      handleAuthError(e);
      toast(errorText(e));
    } finally {
      setSending(false);
    }
  }

  async function activate() {
    if (!api || !ready || ready.missing.length > 0) return;
    const ok = await confirm({
      title: `Activate ${org.name}?`,
      message: `Students who register with code ${org.code} will trigger real alerts when Asha detects Medium or High risk.`,
      confirmLabel: "Activate",
    });
    if (!ok) return;
    try {
      await api.activate(org.id);
      await onActivated();
    } catch (e) {
      handleAuthError(e);
      toast(errorText(e));
    }
  }

  if (error) return <Banner kind="danger">{error}</Banner>;
  if (!ready) return <div className="center">Checking readiness…</div>;
  const note = test ? testNote(test) : null;
  const items: { ok: boolean; text: string; href: string }[] = [
    { ok: ready.detailsComplete, text: `Details complete · code ${ready.code}`, href: "details" },
    { ok: ready.highRiskContactCount > 0, text: ready.highRiskContactCount > 0 ? `${ready.highRiskContactCount} contact${ready.highRiskContactCount === 1 ? " receives" : "s receive"} High-risk alerts` : "No contact receives High-risk alerts", href: "contacts" },
    { ok: Boolean(ready.primaryCounselorName), text: ready.primaryCounselorName ? `Primary counselor: ${ready.primaryCounselorName}` : "No primary counselor", href: "counselors" },
    { ok: ready.channelsSet, text: "Channels set for Medium and High", href: "alerts" },
    { ok: ready.testsAllReached, text: !ready.testRun ? "Send test alerts (recipients changed or no test yet)" : ready.testsAllReached ? "Test alert reached every recipient on at least one channel" : "A recipient got no test message on any channel", href: "review" },
  ];

  return (
    <div className="stack">
      <div className="split">
        <div className="card">
          <div className="section-title">Ready to activate?</div>
          {items.map((item) => (
            <div key={item.text} className="kv">
              <span>{item.ok ? "✓" : "•"} {item.text}</span>
              {!item.ok && item.href !== "review" && <Link href={`/superadmin/organizations/${org.id}/${item.href}`}>Fix</Link>}
            </div>
          ))}
        </div>
        <div className="card" style={{ background: "var(--success-bg)", borderColor: "var(--success-bg)" }}>
          <div className="section-title">{org.status === "active" ? "This organization is active" : "What activating does"}</div>
          <p>From now on, students who registered with code <strong>{org.code}</strong> trigger real alerts when Asha detects Medium or High risk.</p>
          <p>You can deactivate it at any time from the organization page.</p>
        </div>
      </div>
      <div className="section-head">
        <div>
          <div className="section-title">Test alerts</div>
          <div className="section-sub">Sends a message marked TEST to every recipient. Results are saved in the delivery log.</div>
        </div>
        <Button kind="outline" disabled={sending} onClick={() => void send()}>{sending ? "Sending…" : test ? "Send test alerts again" : "Send test alerts"}</Button>
      </div>
      {!test && <Banner kind="info">No test sent yet. Send test alerts before activating.</Banner>}
      {test && (
        <>
          <Table
            columns={["Recipient", "Role", "Number", "SMS", "WhatsApp", "Email"]}
            empty="No recipients yet."
            rows={test.recipients.map((r) => [
              r.name,
              r.roleLabel,
              formatPhone(r.phone),
              resultText(r.sms.status, "—"),
              resultText(r.whatsapp?.status, "No WhatsApp number"),
              resultText(r.email?.status, "No email on file"),
            ])}
          />
          <p className="muted">Last sent {formatDateTime(test.runAt)}.{note ? ` ${note}` : ""}</p>
          <Link href="/superadmin/simulator">See what each phone received in the Message simulator</Link>
        </>
      )}
      {org.status !== "active" && (
        <div className="footer-row">
          {setup && <Button kind="text" className="left" onClick={() => router.push(`/superadmin/organizations/${org.id}/alerts`)}>Back</Button>}
          {setup && <Button kind="outline" onClick={onKeepDraft}>Keep as draft</Button>}
          <Button kind="accent" disabled={ready.missing.length > 0} onClick={() => void activate()}>Activate organization</Button>
        </div>
      )}
    </div>
  );
}

function Overview({ org }: { org: Organization }) {
  const person = (name: string, mobile: string | null) => (mobile ? `${name} · ${formatPhone(mobile)}` : name);
  return (
    <div className="stack">
      <div className="cards">
        <div className="card">
          <strong>Details</strong>
          <div className="kv"><span>Code students enter</span><strong className="mono">{org.code}</strong></div>
          <div className="kv"><span>Type</span><strong>{ORG_TYPE_LABEL[org.type]}</strong></div>
          <div className="kv"><span>Location</span><strong>{[org.city, org.state].filter(Boolean).join(", ")}</strong></div>
        </div>
        <div className="card">
          <strong>Counselors</strong>
          <div className="kv"><span>Primary</span><strong className={org.primaryCounselor ? undefined : "bad"}>{org.primaryCounselor ? person(org.primaryCounselor.fullName, org.primaryCounselor.mobile) : "Not assigned"}</strong></div>
          {org.backupCounselors.map((b) => <div className="kv" key={b.id}><span>Backup</span><strong>{person(b.fullName, b.mobile)}</strong></div>)}
        </div>
        <div className="card">
          <strong>High-risk contacts</strong>
          {!org.highRiskContacts.length && <p className="bad">None</p>}
          {org.highRiskContacts.map((c) => <div className="kv" key={c.id}><span>Contact</span><strong>{person(c.fullName, c.mobile)}</strong></div>)}
        </div>
        <div className="card">
          <strong>Alert channels</strong>
          <div className="kv"><span>Medium</span><strong>{channelLabel(org.channels.medium)}</strong></div>
          <div className="kv"><span>High</span><strong>{channelLabel(org.channels.high)}</strong></div>
          <div className="kv"><span>Low</span><strong>Recorded only</strong></div>
        </div>
      </div>
      <h2 className="section-title">Recent alerts</h2>
      <LogView fixedOrganizationId={org.id} compact />
      <Banner kind="info">
        {org.status === "active"
          ? `Alerts are on for students who register with ${org.code}.`
          : `Alerts are off. Students can still register with ${org.code}, but nothing is sent until you activate.`}
        {org.activatedAt ? ` Activated ${formatDateTime(org.activatedAt)}.` : ""}
      </Banner>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { errorText, useSession } from "@/lib/session";
import {
  ApiError,
  COUNSELOR_LANGUAGES,
  ROLE_LABEL,
  blocksDeactivation,
  type Counselor,
  type TestRun,
} from "@/lib/types";
import { formatDateTime, formatPhone, mobileHelp, normalizeMobile, validateEmail, validateMobile, validateRequired } from "@/lib/validators";
import { Banner, Button, Field, PageHeader, StatusChip, Table } from "./ui";

export function CounselorList() {
  const { api, handleAuthError } = useSession();
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<"" | "true" | "false">("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Counselor[]>([]);
  const [count, setCount] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => { setPage(1); setQuery(search); }, 300);
    return () => window.clearTimeout(t);
  }, [search]);

  useEffect(() => {
    if (!api) return;
    let cancel = false;
    api.listCounselors({
      search: query,
      active: active === "" ? undefined : active === "true",
      page,
    })
      .then((p) => {
        if (cancel) return;
        setItems((prev) => (page === 1 ? p.results : [...prev, ...p.results]));
        setCount(p.count);
        setHasMore(p.hasMore);
        setError(null);
      })
      .catch((e) => {
        if (cancel) return;
        handleAuthError(e);
        setError(errorText(e));
      });
    return () => { cancel = true; };
  }, [api, query, active, page, handleAuthError]);

  return (
    <div className="stack">
      <PageHeader
        title="Counselors"
        subtitle="Counselors are shared. One person can be primary at one organization and backup at another."
        actions={<Link href="/superadmin/counselors/new" className="btn">New counselor</Link>}
      />
      <div className="filters">
        <Field label="Search">
          <input value={search} placeholder="Name or mobile" onChange={(e) => setSearch(e.target.value)} />
        </Field>
        <Field label="Status">
          <select value={active} onChange={(e) => { setPage(1); setActive(e.target.value as "" | "true" | "false"); }}>
            <option value="">All</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </Field>
      </div>
      {error && <Banner kind="danger">{error}</Banner>}
      <Table
        columns={["Counselor", "Mobile", "Languages", "Organizations", "Consent", "Status"]}
        empty="No counselors match."
        rows={items.map((c) => [
          <Link key="n" href={`/superadmin/counselors/${c.id}`}>{c.fullName}</Link>,
          formatPhone(c.mobile),
          c.languages.join(", ") || "—",
          c.assignments.length
            ? c.assignments.map((a) => `${a.organizationName} (${ROLE_LABEL[a.role]})`).join(", ")
            : "Not assigned",
          c.consentAt ? "Recorded" : <span key="c" className="warn">Missing</span>,
          c.isActive ? "Active" : "Inactive",
        ])}
      />
      <div className="footer-row" style={{ justifyContent: "space-between" }}>
        <span className="muted">Showing {items.length} of {count}</span>
        {hasMore && <Button kind="outline" onClick={() => setPage((p) => p + 1)}>Load more</Button>}
      </div>
    </div>
  );
}

export function CounselorForm({ counselorId, assignTo }: { counselorId?: string; assignTo?: string }) {
  const { api, handleAuthError, toast } = useSession();
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");
  const [same, setSame] = useState(true);
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [languages, setLanguages] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [consent, setConsent] = useState(false);
  const [hadConsent, setHadConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(!counselorId);

  useEffect(() => {
    if (!api || !counselorId) return;
    api.getCounselor(counselorId).then((c) => {
      setFullName(c.fullName);
      setMobile(formatPhone(c.mobile));
      const sameNumber = c.whatsapp != null && c.whatsapp === c.mobile;
      setSame(c.whatsapp == null || sameNumber);
      setWhatsapp(c.whatsapp && !sameNumber ? formatPhone(c.whatsapp) : "");
      setEmail(c.email);
      setLanguages(c.languages);
      setNotes(c.notes);
      setConsent(Boolean(c.consentAt));
      setHadConsent(Boolean(c.consentAt));
      setLoaded(true);
    }).catch((e) => { handleAuthError(e); setErrors({ form: errorText(e) }); });
  }, [api, counselorId, handleAuthError]);

  function toggleLang(lang: string) {
    setLanguages((list) => (list.includes(lang) ? list.filter((l) => l !== lang) : [...list, lang]));
  }

  async function save() {
    if (!api) return;
    const next: Record<string, string> = {};
    const nameErr = validateRequired(fullName, "Full name");
    const mobileErr = validateMobile(mobile);
    const waErr = same ? null : validateMobile(whatsapp, false);
    const emailErr = validateEmail(email);
    if (nameErr) next.full_name = nameErr;
    if (mobileErr) next.mobile = mobileErr;
    if (waErr) next.whatsapp = waErr;
    if (emailErr) next.email = emailErr;
    if (!counselorId && !consent) next.consent = "Record the counselor’s consent before saving.";
    setErrors(next);
    if (Object.keys(next).length) return;
    const wa = same ? normalizeMobile(mobile) : whatsapp.trim() ? normalizeMobile(whatsapp) : null;
    setBusy(true);
    try {
      const saved = counselorId
        ? await api.updateCounselor(counselorId, {
            fullName, mobile, whatsapp: wa, email, languages, notes, consent: consent || hadConsent,
          })
        : await api.createCounselor({
            fullName, mobile, whatsapp: wa, email, languages, notes, consent,
          });
      toast("Saved.");
      if (assignTo) router.push(`/superadmin/organizations/${assignTo}/counselors?added=${saved.id}`);
      else router.push(`/superadmin/counselors/${saved.id}`);
    } catch (e) {
      handleAuthError(e);
      if (e instanceof ApiError && Object.keys(e.fieldErrors).length) {
        const map: Record<string, string> = {};
        for (const [k, v] of Object.entries(e.fieldErrors)) map[k] = v[0];
        setErrors(map);
      } else setErrors({ form: errorText(e) });
    } finally {
      setBusy(false);
    }
  }

  if (!loaded) return <div className="center">Loading…</div>;

  return (
    <div className="stack">
      <PageHeader
        title={counselorId ? "Edit counselor" : "New counselor"}
        crumbs={[
          { label: "Counselors", href: "/superadmin/counselors" },
          { label: counselorId ? fullName || "Edit" : "New counselor" },
        ]}
      />
      {assignTo && <Banner kind="info">After saving, you return to the organization so you can assign this counselor.</Banner>}
      {errors.form && <Banner kind="danger">{errors.form}</Banner>}
      <div className="card stack">
        <div className="grid-2">
          <Field label="Full name" required error={errors.full_name}>
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </Field>
          <Field label="Mobile" required hint={mobileHelp} error={errors.mobile}>
            <input value={mobile} onChange={(e) => setMobile(e.target.value)} />
          </Field>
          <Field label="Email" error={errors.email}>
            <input value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
        </div>
        <label className="check"><input type="checkbox" checked={same} onChange={(e) => setSame(e.target.checked)} /> WhatsApp same as mobile</label>
        {!same && (
          <Field label="WhatsApp number" hint="Leave empty if they don’t use WhatsApp." error={errors.whatsapp}>
            <input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} />
          </Field>
        )}
        <div>
          <div className="field"><span>Languages</span></div>
          <div className="langs">
            {COUNSELOR_LANGUAGES.map((lang) => (
              <label key={lang} className="check">
                <input type="checkbox" checked={languages.includes(lang)} onChange={() => toggleLang(lang)} /> {lang}
              </label>
            ))}
          </div>
        </div>
        <Field label="Notes">
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
        <label className="check">
          <input type="checkbox" checked={consent} disabled={hadConsent} onChange={(e) => setConsent(e.target.checked)} />
          Counselor has consented to receive student risk alerts
        </label>
        {errors.consent && <small className="bad">{errors.consent}</small>}
      </div>
      <div className="footer-row">
        <Button kind="text" onClick={() => router.back()}>Cancel</Button>
        <Button disabled={busy} onClick={() => void save()}>{busy ? "Saving…" : "Save counselor"}</Button>
      </div>
    </div>
  );
}

function channelStatus(status: string | null | undefined) {
  if (!status) return "—";
  if (status === "delivered") return "Delivered";
  if (status === "failed") return "Failed";
  return status;
}

export function CounselorDetail({ id }: { id: string }) {
  const { api, handleAuthError, confirm, toast } = useSession();
  const [c, setC] = useState<Counselor | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [test, setTest] = useState<TestRun | null>(null);

  async function load() {
    if (!api) return;
    try {
      setC(await api.getCounselor(id));
      setError(null);
    } catch (e) {
      handleAuthError(e);
      setError(errorText(e));
    }
  }

  useEffect(() => { void load(); }, [api, id]);

  async function toggle() {
    if (!api || !c) return;
    if (c.isActive) {
      const blocking = c.assignments.filter(blocksDeactivation);
      if (blocking.length) {
        toast(`${c.fullName} is the only primary counselor for ${blocking.map((a) => a.organizationName).join(", ")}. Choose a new primary first.`);
        return;
      }
      const ok = await confirm({
        title: `Deactivate ${c.fullName}?`,
        message: "They stop receiving alerts. Existing assignments stay, and you can activate them again.",
        confirmLabel: "Deactivate",
        danger: true,
      });
      if (!ok) return;
    }
    try {
      setC(await api.setCounselorActive(id, !c.isActive));
      toast(c.isActive ? "Counselor deactivated." : "Counselor activated.");
    } catch (e) {
      handleAuthError(e);
      toast(errorText(e));
    }
  }

  async function sendTest() {
    if (!api) return;
    try {
      setTest(await api.sendCounselorTest(id));
      await load();
    } catch (e) {
      handleAuthError(e);
      toast(errorText(e));
    }
  }

  if (error) return <Banner kind="danger" action={<Button kind="outline" onClick={() => void load()}>Try again</Button>}>{error}</Banner>;
  if (!c) return <div className="center">Loading…</div>;

  return (
    <div className="stack">
      <PageHeader
        title={c.fullName}
        crumbs={[{ label: "Counselors", href: "/superadmin/counselors" }, { label: c.fullName }]}
        chip={<span className="pill" style={{ background: c.isActive ? "var(--success-bg)" : "var(--neutral-bg)", color: c.isActive ? "var(--success)" : "var(--neutral-ink)" }}>{c.isActive ? "Active" : "Inactive"}</span>}
        actions={
          <>
            <Link href={`/superadmin/counselors/${c.id}/edit`} className="btn btn-outline">Edit</Link>
            <Button kind="outline" onClick={() => void sendTest()}>Send test alert</Button>
            <Button kind={c.isActive ? "danger" : "primary"} onClick={() => void toggle()}>{c.isActive ? "Deactivate" : "Activate"}</Button>
          </>
        }
      />
      <div className="split">
        <div className="card">
          <div className="kv"><span>Mobile</span><strong>{formatPhone(c.mobile)}</strong></div>
          <div className="kv"><span>WhatsApp</span><strong>{c.whatsapp ? formatPhone(c.whatsapp) : "None"}</strong></div>
          <div className="kv"><span>Email</span><strong>{c.email || "—"}</strong></div>
          <div className="kv"><span>Languages</span><strong>{c.languages.join(", ") || "—"}</strong></div>
          <div className="kv"><span>Consent</span><strong>{c.consentAt ? formatDateTime(c.consentAt) : "Not recorded"}</strong></div>
          {c.notes && <p>{c.notes}</p>}
        </div>
        <div className="card">
          <h2 className="section-title">Last test</h2>
          {c.lastTest ? (
            <div style={{ marginTop: 12 }}>
              <div className="kv"><span>When</span><strong>{formatDateTime(c.lastTest.at)}</strong></div>
              <div className="kv"><span>SMS</span><strong>{channelStatus(c.lastTest.sms)}</strong></div>
              <div className="kv"><span>WhatsApp</span><strong>{channelStatus(c.lastTest.whatsapp)}</strong></div>
            </div>
          ) : <p className="muted">No test sent yet.</p>}
        </div>
      </div>
      <h2 className="section-title">Assignments</h2>
      <Table
        columns={["Organization", "Role", "Organization status", ""]}
        empty="Not assigned to an organization yet."
        rows={c.assignments.map((a) => [
          <Link key="o" href={`/superadmin/organizations/${a.organizationId}`}>{a.organizationName}</Link>,
          ROLE_LABEL[a.role],
          <StatusChip key="s" status={a.organizationStatus} />,
          blocksDeactivation(a) ? <span key="b" className="warn">Only primary</span> : "",
        ])}
      />
      {test && (
        <Banner kind={test.recipients.every((r) => r.sms.status === "delivered" || r.whatsapp?.status === "delivered") ? "success" : "warning"}>
          Test sent {formatDateTime(test.runAt)}. SMS {test.recipients[0]?.sms.status}
          {test.recipients[0]?.whatsapp ? `, WhatsApp ${test.recipients[0].whatsapp.status}` : ""}.
        </Banner>
      )}
    </div>
  );
}

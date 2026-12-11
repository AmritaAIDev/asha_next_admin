"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { errorText, useSession } from "@/lib/session";
import { ORG_STATUS_LABEL, ORG_TYPE_LABEL, type OrgStatus, type Organization } from "@/lib/types";
import { Banner, Button, Field, PageHeader, StatusChip, Table } from "./ui";

export default function Organizations() {
  const { api, handleAuthError } = useSession();
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<OrgStatus | "">("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Organization[]>([]);
  const [count, setCount] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setPage(1);
      setQuery(search);
    }, 300);
    return () => window.clearTimeout(t);
  }, [search]);

  useEffect(() => {
    if (!api) return;
    let cancel = false;
    setLoading(true);
    setError(null);
    api.listOrganizations({ search: query, status: status || undefined, page })
      .then((p) => {
        if (cancel) return;
        setItems((prev) => (page === 1 ? p.results : [...prev, ...p.results]));
        setCount(p.count);
        setHasMore(p.hasMore);
      })
      .catch((e) => {
        if (cancel) return;
        handleAuthError(e);
        setError(errorText(e));
      })
      .finally(() => {
        if (!cancel) setLoading(false);
      });
    return () => {
      cancel = true;
    };
  }, [api, query, status, page, handleAuthError]);

  return (
    <div className="stack">
      <PageHeader
        title="Organizations"
        subtitle="Only Active organizations send alerts to their counselors and contacts."
        actions={<Link href="/superadmin/organizations/new" className="btn">New organization</Link>}
      />
      <div className="filters">
        <Field label="Search">
          <input value={search} placeholder="Name or code" onChange={(e) => setSearch(e.target.value)} />
        </Field>
        <Field label="Status">
          <select value={status} onChange={(e) => { setPage(1); setStatus(e.target.value as OrgStatus | ""); }}>
            <option value="">All statuses</option>
            {(Object.keys(ORG_STATUS_LABEL) as OrgStatus[]).map((s) => <option key={s} value={s}>{ORG_STATUS_LABEL[s]}</option>)}
          </select>
        </Field>
      </div>
      {error ? (
        <Banner kind="danger" action={<Button kind="outline" onClick={() => setPage(1)}>Try again</Button>}>{error}</Banner>
      ) : (
        <Table
          columns={["Organization", "Code", "Type", "City", "Primary counselor", "High-risk contacts", "Status"]}
          empty={loading ? "Loading…" : "No organizations match."}
          rows={items.map((o) => [
            <Link key="n" href={`/superadmin/organizations/${o.id}`}>{o.name}</Link>,
            <span key="c" className="mono">{o.code}</span>,
            ORG_TYPE_LABEL[o.type],
            [o.city, o.state].filter(Boolean).join(", "),
            o.primaryCounselor ? o.primaryCounselor.fullName : <span key="p" className="warn">Not assigned</span>,
            <span key="h" className={o.highRiskContacts.length ? undefined : "warn"}>{o.highRiskContacts.length}</span>,
            <StatusChip key="s" status={o.status} />,
          ])}
        />
      )}
      <div className="footer-row" style={{ justifyContent: "space-between" }}>
        <span className="muted">Showing {items.length} of {count} organizations.</span>
        {hasMore && <Button kind="outline" disabled={loading} onClick={() => setPage((p) => p + 1)}>Load more</Button>}
      </div>
    </div>
  );
}

"use client";

import { useParams } from "next/navigation";
import OrgWorkspace from "@/components/OrgWorkspace";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return <OrgWorkspace orgId={id} />;
}

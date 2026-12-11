"use client";

import { useParams } from "next/navigation";
import OrgWorkspace from "@/components/OrgWorkspace";

export default function Page() {
  const { id, section } = useParams<{ id: string; section: string }>();
  return <OrgWorkspace orgId={id} section={section} />;
}

"use client";

import { useSearchParams } from "next/navigation";
import DeliveryLogPage from "@/components/LogView";

export default function Page() {
  const org = useSearchParams().get("org") ?? undefined;
  return <DeliveryLogPage organizationId={org} />;
}

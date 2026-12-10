"use client";

import { useSearchParams } from "next/navigation";
import { CounselorForm } from "@/components/Counselors";

export default function Page() {
  const assignTo = useSearchParams().get("assignTo") ?? undefined;
  return <CounselorForm assignTo={assignTo} />;
}

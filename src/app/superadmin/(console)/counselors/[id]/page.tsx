"use client";

import { useParams } from "next/navigation";
import { CounselorDetail } from "@/components/Counselors";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return <CounselorDetail id={id} />;
}

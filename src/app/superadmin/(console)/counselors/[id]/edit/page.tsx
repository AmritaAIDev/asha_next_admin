"use client";

import { useParams } from "next/navigation";
import { CounselorForm } from "@/components/Counselors";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return <CounselorForm counselorId={id} />;
}

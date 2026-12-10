"use client";

import CoordinatorShell from "@/components/CoordinatorShell";

export default function StudentsLayout({ children }: { children: React.ReactNode }) {
  return <CoordinatorShell>{children}</CoordinatorShell>;
}

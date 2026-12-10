"use client";

import { useEffect, useState } from "react";
import { Banner, Button, Field, PageHeader, Table } from "@/components/ui";
import {
  AGE_GROUPS,
  GENDERS,
  STUDENT_LANGUAGES,
  addStudent,
  listStudents,
  removeStudent,
  type Student,
} from "@/lib/coordinator";
import { useSession } from "@/lib/session";
import { formatDateTime } from "@/lib/validators";

const empty = { name: "", ageGroup: "", className: "", gender: "", language: "" };

export default function Students() {
  const { confirm, toast } = useSession();
  const [students, setStudents] = useState<Student[]>([]);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setStudents(listStudents());
  }, []);

  function set<K extends keyof typeof empty>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const name = form.name.trim();
    if (name.length < 2) {
      setError("Enter the student’s name.");
      return;
    }
    if (!form.ageGroup || !form.gender || !form.language) {
      setError("Choose an age group, gender, and language.");
      return;
    }
    addStudent({
      name,
      ageGroup: form.ageGroup,
      className: form.className,
      gender: form.gender,
      language: form.language,
    });
    setStudents(listStudents());
    setForm(empty);
    setError(null);
    toast(`${name} added.`);
  }

  async function remove(student: Student) {
    const ok = await confirm({
      title: `Remove ${student.name}?`,
      message: "They will come off this coordinator list. This does not delete an account in the student app.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (!ok) return;
    removeStudent(student.id);
    setStudents(listStudents());
    toast(`${student.name} removed.`);
  }

  return (
    <div className="stack">
      <PageHeader
        title="Students"
        subtitle="Add a student for your college. Class is optional."
      />
      <form className="card" onSubmit={submit}>
        <h2 className="section-title">Add a student</h2>
        {error && <div style={{ marginTop: 12 }}><Banner kind="danger">{error}</Banner></div>}
        <div className="grid-2" style={{ marginTop: 16 }}>
          <Field label="Name" required>
            <input value={form.name} autoComplete="name" onChange={(e) => set("name", e.target.value)} />
          </Field>
          <Field label="Age group" required>
            <select value={form.ageGroup} onChange={(e) => set("ageGroup", e.target.value)}>
              <option value="">Choose an age group</option>
              {AGE_GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </Field>
          <Field label="Class" hint="Optional. For example 8, 10, 12, or BSc 1st year.">
            <input value={form.className} onChange={(e) => set("className", e.target.value)} />
          </Field>
          <Field label="Gender" required>
            <select value={form.gender} onChange={(e) => set("gender", e.target.value)}>
              <option value="">Choose a gender</option>
              {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </Field>
          <Field label="Language" required>
            <select value={form.language} onChange={(e) => set("language", e.target.value)}>
              <option value="">Choose a language</option>
              {STUDENT_LANGUAGES.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </Field>
        </div>
        <div style={{ marginTop: 16 }}>
          <Button type="submit">Add student</Button>
        </div>
      </form>
      <Table
        columns={["Name", "Age group", "Class", "Gender", "Language", "Added", ""]}
        empty="No students yet. Add one above."
        rows={students.map((s) => [
          s.name,
          s.ageGroup,
          s.className || "—",
          s.gender,
          s.language,
          formatDateTime(new Date(s.addedAt)),
          <Button key={s.id} kind="text" className="danger" onClick={() => void remove(s)}>Remove</Button>,
        ])}
      />
    </div>
  );
}

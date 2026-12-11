import { COUNSELOR_LANGUAGES } from "./types";

export const COORDINATOR_PASSWORD = "coord1234";

export const AGE_GROUPS = ["12–14", "15–17", "18–21", "22–24"] as const;

export const GENDERS = ["Female", "Male", "Non-binary", "Prefer not to say"] as const;

export const STUDENT_LANGUAGES = COUNSELOR_LANGUAGES;

export type Student = {
  id: string;
  name: string;
  ageGroup: string;
  className: string;
  gender: string;
  language: string;
  addedAt: string;
};

const USER_KEY = "asha_coordinator_user";
const STUDENTS_KEY = "asha_coordinator_students";

const SAMPLE: Student[] = [
  {
    id: "stu-meera",
    name: "Meera Nair",
    ageGroup: "15–17",
    className: "11",
    gender: "Female",
    language: "Malayalam",
    addedAt: "2026-03-02T09:15:00.000Z",
  },
  {
    id: "stu-arjun",
    name: "Arjun Das",
    ageGroup: "18–21",
    className: "BSc 1st year",
    gender: "Male",
    language: "English",
    addedAt: "2026-03-04T11:40:00.000Z",
  },
];

export function coordinatorUser(): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(USER_KEY);
}

export function signInCoordinator(login: string, password: string): string {
  const name = login.trim();
  if (!name || !password) throw new Error("Enter your username and password.");
  if (password !== COORDINATOR_PASSWORD) throw new Error("That password is not right. The sample password is coord1234.");
  sessionStorage.setItem(USER_KEY, name);
  return name;
}

export function signOutCoordinator() {
  sessionStorage.removeItem(USER_KEY);
}

function readStudents(): Student[] {
  const raw = localStorage.getItem(STUDENTS_KEY);
  if (!raw) {
    localStorage.setItem(STUDENTS_KEY, JSON.stringify(SAMPLE));
    return SAMPLE;
  }
  try {
    const parsed = JSON.parse(raw) as Student[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function listStudents(): Student[] {
  if (typeof window === "undefined") return [];
  return readStudents().sort((a, b) => b.addedAt.localeCompare(a.addedAt));
}

export function addStudent(input: Omit<Student, "id" | "addedAt">): Student {
  const student: Student = {
    ...input,
    name: input.name.trim(),
    className: input.className.trim(),
    id: crypto.randomUUID(),
    addedAt: new Date().toISOString(),
  };
  const next = [student, ...readStudents()];
  localStorage.setItem(STUDENTS_KEY, JSON.stringify(next));
  return student;
}

export function removeStudent(id: string) {
  const next = readStudents().filter((s) => s.id !== id);
  localStorage.setItem(STUDENTS_KEY, JSON.stringify(next));
}

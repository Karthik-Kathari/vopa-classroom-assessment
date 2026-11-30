import type { Student, ResultRequest } from "./types";

const BASE_URL = "http://localhost:8000";

export async function fetchStudents(): Promise<Student[]> {
  const res = await fetch(`${BASE_URL}/students`);
  if (!res.ok) {
    throw new Error(`Failed to fetch students: ${res.statusText}`);
  }
  return res.json();
}

export async function saveResult(
  studentId: string,
  body: ResultRequest
): Promise<Student> {
  const res = await fetch(`${BASE_URL}/students/${studentId}/result`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => null);
    const message =
      errorData?.detail ?? `Error ${res.status}: ${res.statusText}`;
    throw new Error(message);
  }

  return res.json();
}

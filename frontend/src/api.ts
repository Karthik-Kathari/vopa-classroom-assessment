import type { Student, ResultRequest } from "./types";

const BASE_URL = "http://localhost:8000";

export class ApiError extends Error {
  status?: number;
  isNetworkError: boolean;

  constructor(message: string, status?: number, isNetworkError = false) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.isNetworkError = isNetworkError;
  }
}

function mapSaveErrorMessage(status: number, detail?: string): string {
  if (status === 409) {
    return "A result was already recorded for this student. Refreshing roster...";
  }
  if (status === 404) {
    return "Student record not found.";
  }
  if (status === 400 || status === 422) {
    return "Invalid assessment result selected.";
  }
  return detail ?? `Error ${status}: Unable to save result.`;
}

export async function fetchStudents(): Promise<Student[]> {
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}/students`);
  } catch {
    throw new ApiError(
      "Unable to connect to server. Please check your connection and try again.",
      undefined,
      true
    );
  }

  if (!res.ok) {
    throw new ApiError(`Failed to fetch students: ${res.statusText}`, res.status);
  }
  return res.json();
}

export async function saveResult(
  studentId: string,
  body: ResultRequest
): Promise<Student> {
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}/students/${studentId}/result`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      "Unable to connect to server. Please check your connection and try again.",
      undefined,
      true
    );
  }

  if (!res.ok) {
    const errorData = await res.json().catch(() => null);
    const message = mapSaveErrorMessage(res.status, errorData?.detail);
    throw new ApiError(message, res.status, false);
  }

  return res.json();
}

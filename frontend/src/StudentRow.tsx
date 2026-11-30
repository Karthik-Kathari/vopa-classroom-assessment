import { useState } from "react";
import type { Student } from "./types";

interface Props {
  student: Student;
  isSaving: boolean;
  saveError: string | null;
  onSave: (studentId: string, result: "NIPUN" | "NON_NIPUN" | "ABSENT") => void;
}

const RESULT_OPTIONS: { label: string; value: "NIPUN" | "NON_NIPUN" | "ABSENT" }[] = [
  { label: "Nipun", value: "NIPUN" },
  { label: "Non-Nipun", value: "NON_NIPUN" },
  { label: "Absent", value: "ABSENT" },
];

const STATUS_LABELS: Record<string, string> = {
  PENDING: "Pending",
  NIPUN: "Nipun",
  NON_NIPUN: "Non-Nipun",
  ABSENT: "Absent",
};

export default function StudentRow({ student, isSaving, saveError, onSave }: Props) {
  const [selectedResult, setSelectedResult] = useState<"NIPUN" | "NON_NIPUN" | "ABSENT">("NIPUN");
  const isPending = student.status === "PENDING";

  return (
    <li className={`student-row ${isPending ? "pending" : "completed"}`}>
      <div className="student-info">
        <span className="student-id">{student.id}</span>
        <span className="student-name">{student.name}</span>
        <span className={`status-badge status-${student.status.toLowerCase()}`}>
          {STATUS_LABELS[student.status] ?? student.status}
        </span>
      </div>

      {isPending && (
        <div className="student-action">
          <select
            value={selectedResult}
            disabled={isSaving}
            aria-label={`Result for ${student.name}`}
            onChange={(e) =>
              setSelectedResult(e.target.value as "NIPUN" | "NON_NIPUN" | "ABSENT")
            }
          >
            {RESULT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <button
            disabled={isSaving}
            aria-busy={isSaving}
            onClick={() => onSave(student.id, selectedResult)}
            className="save-btn"
          >
            {isSaving ? "Saving…" : "Save"}
          </button>
        </div>
      )}

      {saveError && (
        <p className="save-error" role="alert">
          ⚠ {saveError}
        </p>
      )}
    </li>
  );
}


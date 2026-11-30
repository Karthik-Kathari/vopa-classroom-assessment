import { useState } from "react";
import type { Student } from "./types";

type ResultChoice = "NIPUN" | "NON_NIPUN" | "ABSENT";

interface Props {
  student: Student;
  index?: number;
  isSaving: boolean;
  saveError: string | null;
  onRequestSave: (student: Student, result: ResultChoice) => void;
}

const RESULT_OPTIONS: { label: string; value: ResultChoice }[] = [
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

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function StudentRow({
  student,
  index = 0,
  isSaving,
  saveError,
  onRequestSave,
}: Props) {
  const [selectedResult, setSelectedResult] = useState<ResultChoice | null>(
    null
  );
  const isPending = student.status === "PENDING";
  const statusKey = student.status.toLowerCase();

  return (
    <li
      className={`student-card ${isPending ? "is-pending" : "is-completed"}`}
      style={{ animationDelay: `${Math.min(index * 45, 250)}ms` }}
    >
      <div className="student-card-main">
        <div className="student-identity">
          <div className={`avatar avatar-${statusKey}`} aria-hidden="true">
            {getInitials(student.name)}
          </div>

          <div className="student-details">
            <div className="student-name-row">
              <span className="student-name">{student.name}</span>
              <span className="student-id">{student.id}</span>
            </div>
          </div>
        </div>

        <div className="student-status-wrap">
          <span className={`status-pill status-${statusKey}`}>
            <span className="status-dot" aria-hidden="true" />
            {STATUS_LABELS[student.status] ?? student.status}
          </span>
        </div>
      </div>

      {isPending && (
        <div className="student-actions-bar">
          <div
            className="segmented-options"
            role="radiogroup"
            aria-label={`Select assessment result for ${student.name}`}
          >
            {RESULT_OPTIONS.map((opt) => {
              const isSelected = selectedResult === opt.value;
              const optClass = opt.value.toLowerCase();
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={isSaving}
                  onClick={() => setSelectedResult(opt.value)}
                  className={`option-btn option-${optClass} ${
                    isSelected ? "selected" : ""
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={isSaving || selectedResult === null}
            aria-busy={isSaving}
            onClick={() => {
              if (selectedResult !== null) {
                onRequestSave(student, selectedResult);
              }
            }}
            className="save-btn"
          >
            {isSaving ? (
              <>
                <span className="btn-spinner" aria-hidden="true" />
                Saving&#8230;
              </>
            ) : (
              "Save"
            )}
          </button>
        </div>
      )}

      {saveError && (
        <div className="save-error-banner" role="alert">
          <span className="save-error-icon" aria-hidden="true">!</span>
          <span>{saveError}</span>
        </div>
      )}
    </li>
  );
}

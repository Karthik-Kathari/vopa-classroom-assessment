import { useState } from "react";
import type { Student, FilterType } from "./types";
import { saveResult } from "./api";
import StudentRow from "./StudentRow";

interface Props {
  students: Student[];
  onStudentUpdated: (updated: Student) => void;
}

const FILTER_OPTIONS: { label: string; value: FilterType }[] = [
  { label: "All", value: "ALL" },
  { label: "Pending", value: "PENDING" },
  { label: "Completed", value: "COMPLETED" },
];

const COMPLETED_STATUSES = new Set(["NIPUN", "NON_NIPUN", "ABSENT"]);

export default function StudentRoster({ students, onStudentUpdated }: Props) {
  const [activeFilter, setActiveFilter] = useState<FilterType>("ALL");

  // Per-student saving state: studentId → { saving, error }
  const [savingMap, setSavingMap] = useState<
    Record<string, { saving: boolean; error: string | null }>
  >({});

  const filteredStudents = students.filter((s) => {
    if (activeFilter === "ALL") return true;
    if (activeFilter === "PENDING") return s.status === "PENDING";
    if (activeFilter === "COMPLETED") return COMPLETED_STATUSES.has(s.status);
    return true;
  });

  const handleSave = async (
    studentId: string,
    result: "NIPUN" | "NON_NIPUN" | "ABSENT"
  ) => {
    setSavingMap((prev) => ({
      ...prev,
      [studentId]: { saving: true, error: null },
    }));

    try {
      const updated = await saveResult(studentId, { result });
      setSavingMap((prev) => ({
        ...prev,
        [studentId]: { saving: false, error: null },
      }));
      onStudentUpdated(updated);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Save failed.";
      setSavingMap((prev) => ({
        ...prev,
        [studentId]: { saving: false, error: message },
      }));
    }
  };

  return (
    <div className="roster">
      {/* Filter tabs */}
      <div className="filter-tabs" role="tablist" aria-label="Filter students">
        {FILTER_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            role="tab"
            aria-selected={activeFilter === opt.value}
            className={`filter-tab ${activeFilter === opt.value ? "active" : ""}`}
            onClick={() => setActiveFilter(opt.value)}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Student list */}
      {filteredStudents.length === 0 ? (
        <p className="empty-message">
          No students match the &ldquo;{activeFilter.toLowerCase()}&rdquo; filter.
        </p>
      ) : (
        <ul className="student-list" aria-label="Student roster">
          {filteredStudents.map((student) => {
            const state = savingMap[student.id];
            return (
              <StudentRow
                key={student.id}
                student={student}
                isSaving={state?.saving ?? false}
                saveError={state?.error ?? null}
                onSave={handleSave}
              />
            );
          })}
        </ul>
      )}
    </div>
  );
}

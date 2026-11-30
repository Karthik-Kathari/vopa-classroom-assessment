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
  const [savingMap, setSavingMap] = useState<
    Record<string, { saving: boolean; error: string | null }>
  >({});

  const counts: Record<FilterType, number> = {
    ALL: students.length,
    PENDING: students.filter((s) => s.status === "PENDING").length,
    COMPLETED: students.filter((s) => COMPLETED_STATUSES.has(s.status)).length,
  };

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
    <section className="roster-section" aria-label="Student assessment roster">
      <div className="roster-toolbar">
        <div className="filter-tabs" role="tablist" aria-label="Filter students">
          {FILTER_OPTIONS.map((opt) => {
            const isActive = activeFilter === opt.value;
            return (
              <button
                key={opt.value}
                role="tab"
                aria-selected={isActive}
                className={`filter-tab ${isActive ? "active" : ""}`}
                onClick={() => setActiveFilter(opt.value)}
              >
                <span>{opt.label}</span>
                <span className="filter-count">{counts[opt.value]}</span>
              </button>
            );
          })}
        </div>
      </div>

      {filteredStudents.length === 0 ? (
        <div className="empty-banner" role="status">
          <div className="empty-icon" aria-hidden="true">&#128203;</div>
          <p className="empty-title">
            No {activeFilter.toLowerCase()} students found
          </p>
          <p className="empty-subtitle">
            {activeFilter === "PENDING"
              ? "All students have received an assessment result."
              : "Switch to another filter tab to view the class roster."}
          </p>
        </div>
      ) : (
        <ul className="student-list" aria-label="Student roster">
          {filteredStudents.map((student, index) => {
            const state = savingMap[student.id];
            return (
              <StudentRow
                key={student.id}
                student={student}
                index={index}
                isSaving={state?.saving ?? false}
                saveError={state?.error ?? null}
                onSave={handleSave}
              />
            );
          })}
        </ul>
      )}
    </section>
  );
}

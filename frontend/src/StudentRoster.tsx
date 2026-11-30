import { useState } from "react";
import type { Student, FilterType } from "./types";
import { ApiError, saveResult } from "./api";
import StudentRow from "./StudentRow";
import ConfirmModal from "./ConfirmModal";

interface Props {
  students: Student[];
  onStudentUpdated: (updated: Student) => void;
  onRefreshRoster: () => Promise<void>;
  onNotify: (type: "success" | "error", message: string) => void;
}

const FILTER_OPTIONS: { label: string; value: FilterType }[] = [
  { label: "All", value: "ALL" },
  { label: "Pending", value: "PENDING" },
  { label: "Completed", value: "COMPLETED" },
];

const RESULT_LABELS: Record<"NIPUN" | "NON_NIPUN" | "ABSENT", string> = {
  NIPUN: "Nipun",
  NON_NIPUN: "Non-Nipun",
  ABSENT: "Absent",
};

const COMPLETED_STATUSES = new Set(["NIPUN", "NON_NIPUN", "ABSENT"]);

interface PendingConfirm {
  student: Student;
  result: "NIPUN" | "NON_NIPUN" | "ABSENT";
}

function getEmptyState(filter: FilterType): { title: string; subtitle: string } {
  if (filter === "PENDING") {
    return {
      title: "All students have been assessed!",
      subtitle: "Every student in the roster now has a recorded reading result.",
    };
  }
  if (filter === "COMPLETED") {
    return {
      title: "No completed assessments yet.",
      subtitle: "Select a result for a pending student and save to see it here.",
    };
  }
  return {
    title: "No students in the roster.",
    subtitle: "There are currently no student records available.",
  };
}

export default function StudentRoster({
  students,
  onStudentUpdated,
  onRefreshRoster,
  onNotify,
}: Props) {
  const [activeFilter, setActiveFilter] = useState<FilterType>("ALL");
  const [savingMap, setSavingMap] = useState<
    Record<string, { saving: boolean; error: string | null }>
  >({});
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(
    null
  );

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

  const handleRequestSave = (
    student: Student,
    result: "NIPUN" | "NON_NIPUN" | "ABSENT"
  ) => {
    setPendingConfirm({ student, result });
  };

  const handleConfirmSave = async () => {
    if (!pendingConfirm) return;
    const { student, result } = pendingConfirm;
    setPendingConfirm(null);

    setSavingMap((prev) => ({
      ...prev,
      [student.id]: { saving: true, error: null },
    }));

    try {
      const updated = await saveResult(student.id, { result });
      setSavingMap((prev) => ({
        ...prev,
        [student.id]: { saving: false, error: null },
      }));
      onStudentUpdated(updated);
      onNotify("success", `Saved ${RESULT_LABELS[result]} for ${student.name}`);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to save result.";

      setSavingMap((prev) => ({
        ...prev,
        [student.id]: { saving: false, error: message },
      }));
      onNotify("error", message);

      if (err instanceof ApiError && err.status === 409) {
        await onRefreshRoster();
      }
    }
  };

  const emptyState = getEmptyState(activeFilter);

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
          <p className="empty-title">{emptyState.title}</p>
          <p className="empty-subtitle">{emptyState.subtitle}</p>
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
                onRequestSave={handleRequestSave}
              />
            );
          })}
        </ul>
      )}

      {pendingConfirm && (
        <ConfirmModal
          studentId={pendingConfirm.student.id}
          studentName={pendingConfirm.student.name}
          resultLabel={RESULT_LABELS[pendingConfirm.result]}
          onCancel={() => setPendingConfirm(null)}
          onConfirm={handleConfirmSave}
        />
      )}
    </section>
  );
}

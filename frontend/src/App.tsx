import { useEffect, useState } from "react";
import type { Student } from "./types";
import { fetchStudents } from "./api";
import StudentRoster from "./StudentRoster";
import "./index.css";

const COMPLETED_STATUSES = new Set(["NIPUN", "NON_NIPUN", "ABSENT"]);

export default function App() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const loadStudents = async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const data = await fetchStudents();
      setStudents(data);
    } catch (err) {
      setFetchError(
        err instanceof Error ? err.message : "Failed to load students."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, []);

  const handleStudentUpdated = (updated: Student) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === updated.id ? updated : s))
    );
  };

  const totalCount = students.length;
  const pendingCount = students.filter((s) => s.status === "PENDING").length;
  const completedCount = students.filter((s) =>
    COMPLETED_STATUSES.has(s.status)
  ).length;

  return (
    <div className="dashboard-page">
      <div className="dashboard-container">
        <header className="header-card">
          <div className="header-top">
            <div className="header-title-group">
              <div className="subject-tag">
                <span className="subject-dot" aria-hidden="true" />
                Reading Assessment
              </div>
              <h1>Classroom Assessment &#8212; Reading</h1>
              <p className="subtitle">
                Track class progress and record each student&apos;s reading outcome.
              </p>
            </div>
          </div>

          <div className="summary-grid" aria-label="Assessment summary">
            <div className="summary-card summary-total">
              <span className="summary-label">Total Students</span>
              <span className="summary-value">
                {loading ? "—" : totalCount}
              </span>
            </div>
            <div className="summary-card summary-pending">
              <span className="summary-label">Pending</span>
              <span className="summary-value">
                {loading ? "—" : pendingCount}
              </span>
            </div>
            <div className="summary-card summary-completed">
              <span className="summary-label">Completed</span>
              <span className="summary-value">
                {loading ? "—" : completedCount}
              </span>
            </div>
          </div>
        </header>

        <main className="dashboard-main">
          {loading && (
            <div
              className="loading-card"
              role="status"
              aria-live="polite"
            >
              <div className="loading-header">
                <span className="spinner" aria-hidden="true" />
                <span>Loading class roster&hellip;</span>
              </div>
              <div className="skeleton-list" aria-hidden="true">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="skeleton-row">
                    <div className="skeleton-avatar shimmer" />
                    <div className="skeleton-lines">
                      <div className="skeleton-line short shimmer" />
                      <div className="skeleton-line long shimmer" />
                    </div>
                    <div className="skeleton-pill shimmer" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {!loading && fetchError && (
            <div className="fetch-error-card" role="alert">
              <div className="error-icon" aria-hidden="true">!</div>
              <div className="error-content">
                <h2>Unable to load class roster</h2>
                <p>{fetchError}</p>
              </div>
              <button onClick={loadStudents} className="retry-btn">
                Try Again
              </button>
            </div>
          )}

          {!loading && !fetchError && (
            <StudentRoster
              students={students}
              onStudentUpdated={handleStudentUpdated}
            />
          )}
        </main>
      </div>
    </div>
  );
}

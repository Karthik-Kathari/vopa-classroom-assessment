import { useEffect, useState } from "react";
import type { Student } from "./types";
import { fetchStudents } from "./api";
import StudentRoster from "./StudentRoster";
import "./index.css";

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

  return (
    <div className="app">
      <header className="app-header">
        <h1>Classroom Assessment &#8212; Reading</h1>
        <p className="subtitle">Record each student&apos;s reading assessment result.</p>
      </header>

      <main className="app-main">
        {loading && (
          <div className="loading" role="status" aria-live="polite">
            <span className="spinner" aria-hidden="true" />
            Loading roster&hellip;
          </div>
        )}

        {!loading && fetchError && (
          <div className="fetch-error" role="alert">
            <p>&#9888; {fetchError}</p>
            <button onClick={loadStudents} className="retry-btn">
              Retry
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
  );
}

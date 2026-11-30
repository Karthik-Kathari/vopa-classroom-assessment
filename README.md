# Classroom Assessment — Full-Stack Application

A single-screen teacher-facing application for recording student Reading assessment results.

**Tech Stack:** React + TypeScript (Vite) · FastAPI + Python · SQLite

---

## Screenshots

![Classroom Assessment Dashboard](docs/screenshots/Screenshot1.png)

![Recording Result and Confirmation](docs/screenshots/Screenshot2.png)

---

## Prerequisites

| Tool | Minimum version |
|------|----------------|
| Python | 3.11 |
| Node.js | 18 |
| npm | 9 |

---

## Installation & Local Run

### 1. Backend (FastAPI)

```bash
cd backend

# (Optional) create a virtual environment
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate

pip install -r requirements.txt

# Start the API server (auto-seeds the database on first run)
uvicorn main:app --reload --port 8000
```

The API is now available at **http://localhost:8000**  
Interactive docs: **http://localhost:8000/docs**

### 2. Frontend (React + TypeScript)

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## Running the Backend Tests

```bash
cd backend
pytest tests/ -v
```

Two tests run:
1. **`test_save_result_success`** – A PENDING student's result is saved successfully (HTTP 200) and the roster reflects the new status.
2. **`test_duplicate_result_rejected`** – Submitting a second result for the same student returns HTTP 409 and the original result is preserved.

---

## Architecture

### Frontend Architecture

**Organisation**
- `src/types.ts` — Shared TypeScript interfaces (`Student`, `FilterType`, `ResultRequest`).
- `src/api.ts` — Thin service layer; all `fetch` calls live here (`fetchStudents`, `saveResult`). The rest of the app never calls `fetch` directly.
- `src/App.tsx` — Root component; owns the `students[]` state, the top-level loading/error state, and the `loadStudents` side-effect.
- `src/StudentRoster.tsx` — Renders the filter tabs, applies client-side filtering, and owns per-student `saving`/`error` state.
- `src/StudentRow.tsx` — Renders one student; shows the result selector and Save button only for PENDING students.

**Data flow — initial load**
1. `App` mounts → calls `fetchStudents()` → `GET /students`.
2. While in-flight: `loading = true` → spinner is shown.
3. On success: `students` state is set; roster renders.
4. On failure: `fetchError` is set; error message + Retry button are shown.

**Data flow — save**
1. Teacher selects a result and clicks Save on a PENDING student.
2. `StudentRoster.handleSave` sets `savingMap[studentId].saving = true` → Save button is disabled.
3. `saveResult()` calls `POST /students/{id}/result`.
4. On success: the returned student object replaces the matching entry in `students[]` via `onStudentUpdated`; no full re-fetch is needed.
5. On failure: the error message is stored in `savingMap[studentId].error` and shown beneath the row; the student's status is **not** changed optimistically.

**Filtering** is applied in-memory inside `StudentRoster`: NIPUN, NON_NIPUN, and ABSENT are treated as "Completed".

---

### Backend Architecture

**Route structure**

| Method | Path | Responsibility |
|--------|------|---------------|
| GET | `/students` | Returns all students (id, name, status). |
| POST | `/students/{id}/result` | Validates and persists the result for one student. |

**Request/response validation**  
Pydantic models enforce types at the boundary. `ResultValue` is a `str` Enum limited to `NIPUN`, `NON_NIPUN`, and `ABSENT`; any other value causes a 422 Unprocessable Entity before the handler is even called.

**SQLite persistence & initial seed data**  
A single `students` table stores `id`, `name`, and `status`. The DB file (`assessment.db`) lives next to `main.py`. On startup, `init_db()` creates the table if absent and seeds the five sample students only if the table is empty — so a restart never overwrites saved data:

| Student ID | Student Name | Initial Status |
|------------|--------------|----------------|
| `S001` | Asha Pawar | `PENDING` |
| `S002` | Rohan More | `PENDING` |
| `S003` | Meera Jadhav | `NIPUN` |
| `S004` | Kiran Patil | `PENDING` |
| `S005` | Neha Shinde | `ABSENT` |

**Duplicate prevention**  
The POST handler checks whether `status != 'PENDING'` before writing. If already set, it returns HTTP 409 without touching the row. The original result is therefore always preserved.

**HTTP status codes**

| Code | When |
|------|------|
| 200 | Successful save |
| 404 | Student ID not found |
| 409 | Result already recorded |
| 422 | Invalid result value (Pydantic) |

---

### End-to-End Data Flow

```
Initial page load
─────────────────
Browser → React (App mounts)
       → GET /students
       → FastAPI (reads SQLite)
       → JSON [ {id, name, status}, … ]
       → React state → StudentRoster renders

Saving a result
───────────────
Teacher selects result → clicks Save
→ React disables Save button (isSaving = true)
→ POST /students/{id}/result  { "result": "NIPUN" }
→ FastAPI:
    1. Looks up student (404 if missing)
    2. Checks status == PENDING (409 if not)
    3. UPDATE students SET status = 'NIPUN' WHERE id = ?
    4. Returns updated student JSON
→ React: replaces student in local state → UI updates status badge
         (no full re-fetch needed)
```

---

## Implementation Decisions

1. **Pre-Save Confirmation Modal + HTTP 409 Auto-Sync**  
   Because each student's assessment result can only be recorded once (enforced by the backend returning `409 Conflict` on duplicates), clicking **Save** requires an explicit selection first (no silent default) and opens a lightweight confirmation modal (`Confirm recording [Result] for [Student Name] ([ID])? This action cannot be undone.`) to prevent accidental submissions. If a `409` still occurs (e.g., from another open tab), the frontend displays an error toast and automatically re-fetches `GET /students` so the UI immediately syncs with the server without any optimistic state mutation.

2. **Client-side filtering instead of query-parameter filtering**  
   The PDF explicitly permits frontend filtering. With only five students the full roster fits in a single small response; adding `?status=PENDING` query params would add backend complexity for no measurable benefit at this scale. If the class size grew significantly, moving filtering to the API would be the natural next step.

---

## Known Limitations / Unfinished Work

- **No authentication** — the app is intentionally a standalone, single-teacher tool as specified. A real deployment would add auth.
- **Single subject / single assessment date** — the data model stores one status per student; supporting multiple subjects or dates would require a schema change.
- **Frontend tests** — the brief required only two backend tests; no frontend unit or integration tests were added within the timebox.
- **CORS origins** — currently hardcoded to `localhost:5173` and `localhost:3000`. In production these would be environment-variable-driven.


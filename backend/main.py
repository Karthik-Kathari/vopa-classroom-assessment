from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from enum import Enum
from typing import Optional
import sqlite3
import os

app = FastAPI(title="Classroom Assessment API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_PATH = os.path.join(os.path.dirname(__file__), "assessment.db")


class ResultValue(str, Enum):
    NIPUN = "NIPUN"
    NON_NIPUN = "NON_NIPUN"
    ABSENT = "ABSENT"


class ResultRequest(BaseModel):
    result: ResultValue


class Student(BaseModel):
    id: str
    name: str
    status: str


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS students (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'PENDING'
        )
    """)

    # Seed data only if table is empty
    cursor.execute("SELECT COUNT(*) FROM students")
    count = cursor.fetchone()[0]
    if count == 0:
        seed_data = [
            ("S001", "Asha Pawar", "PENDING"),
            ("S002", "Rohan More", "PENDING"),
            ("S003", "Meera Jadhav", "NIPUN"),
            ("S004", "Kiran Patil", "PENDING"),
            ("S005", "Neha Shinde", "ABSENT"),
        ]
        cursor.executemany(
            "INSERT INTO students (id, name, status) VALUES (?, ?, ?)",
            seed_data
        )

    conn.commit()
    conn.close()


# Initialise DB on startup
init_db()


@app.get("/students", response_model=list[Student])
def get_students():
    """Return the full class roster."""
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT id, name, status FROM students ORDER BY id")
    rows = cursor.fetchall()
    conn.close()
    return [Student(id=row["id"], name=row["name"], status=row["status"]) for row in rows]


@app.post("/students/{student_id}/result", response_model=Student)
def save_result(student_id: str, body: ResultRequest):
    """
    Save an assessment result for a student.
    - 404 if student not found.
    - 409 if a result has already been recorded (status != PENDING).
    """
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("SELECT id, name, status FROM students WHERE id = ?", (student_id,))
    row = cursor.fetchone()

    if row is None:
        conn.close()
        raise HTTPException(status_code=404, detail=f"Student '{student_id}' not found.")

    if row["status"] != "PENDING":
        conn.close()
        raise HTTPException(
            status_code=409,
            detail=f"A result has already been recorded for student '{student_id}'."
        )

    cursor.execute(
        "UPDATE students SET status = ? WHERE id = ?",
        (body.result.value, student_id)
    )
    conn.commit()

    cursor.execute("SELECT id, name, status FROM students WHERE id = ?", (student_id,))
    updated = cursor.fetchone()
    conn.close()

    return Student(id=updated["id"], name=updated["name"], status=updated["status"])

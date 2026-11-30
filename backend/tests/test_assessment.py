"""
Backend tests for the Classroom Assessment API.
Tests:
  1. Successful result save (PENDING → NIPUN).
  2. Duplicate result rejection – original result is preserved.
"""
import os
import tempfile
import pytest
from fastapi.testclient import TestClient


# ---------------------------------------------------------------------------
# Override DB_PATH BEFORE importing the app so tests use a temp database.
# ---------------------------------------------------------------------------
_tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_tmp.close()
os.environ["TEST_DB_PATH"] = _tmp.name   # for reference; we patch directly below

# Patch the module-level DB_PATH before import
import importlib
import backend.main as main_module   # noqa: E402  (import after env setup)
main_module.DB_PATH = _tmp.name
main_module.init_db()   # seed test database

client = TestClient(main_module.app)


# ---------------------------------------------------------------------------
# Test 1 – Successful result save
# ---------------------------------------------------------------------------
def test_save_result_success():
    """
    POSTing a valid result for a PENDING student returns HTTP 200
    and the student's status is updated to the submitted result.
    """
    response = client.post(
        "/students/S001/result",
        json={"result": "NIPUN"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == "S001"
    assert data["status"] == "NIPUN"

    # Confirm the roster reflects the change
    roster = client.get("/students").json()
    s001 = next(s for s in roster if s["id"] == "S001")
    assert s001["status"] == "NIPUN"


# ---------------------------------------------------------------------------
# Test 2 – Duplicate result rejection; original result preserved
# ---------------------------------------------------------------------------
def test_duplicate_result_rejected():
    """
    POSTing a second result for the same student returns HTTP 409.
    The student's status must NOT change to the new value.
    """
    # S002 is PENDING initially; first save succeeds
    first = client.post("/students/S002/result", json={"result": "NON_NIPUN"})
    assert first.status_code == 200
    assert first.json()["status"] == "NON_NIPUN"

    # Second attempt with a different value must be rejected
    second = client.post("/students/S002/result", json={"result": "ABSENT"})
    assert second.status_code == 409

    # Original result (NON_NIPUN) must still be stored
    roster = client.get("/students").json()
    s002 = next(s for s in roster if s["id"] == "S002")
    assert s002["status"] == "NON_NIPUN"

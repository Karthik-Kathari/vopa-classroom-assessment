import os
import tempfile
from fastapi.testclient import TestClient

_tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_tmp.close()

import backend.main as main_module

main_module.DB_PATH = _tmp.name
main_module.init_db()

client = TestClient(main_module.app)


def test_save_result_success():
    response = client.post(
        "/students/S001/result",
        json={"result": "NIPUN"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == "S001"
    assert data["status"] == "NIPUN"

    roster = client.get("/students").json()
    s001 = next(s for s in roster if s["id"] == "S001")
    assert s001["status"] == "NIPUN"


def test_duplicate_result_rejected():
    first = client.post("/students/S002/result", json={"result": "NON_NIPUN"})
    assert first.status_code == 200
    assert first.json()["status"] == "NON_NIPUN"

    second = client.post("/students/S002/result", json={"result": "ABSENT"})
    assert second.status_code == 409

    roster = client.get("/students").json()
    s002 = next(s for s in roster if s["id"] == "S002")
    assert s002["status"] == "NON_NIPUN"

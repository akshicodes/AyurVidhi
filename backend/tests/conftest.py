from __future__ import annotations

import os
import sys

import pytest
from fastapi.testclient import TestClient

backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from app.main import create_app


@pytest.fixture()
def client() -> TestClient:
    return TestClient(create_app())

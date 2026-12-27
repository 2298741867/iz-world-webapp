# SPDX-License-Identifier: Apache-2.0
"""Unit and live HTTP integration tests for the iZ.WorlD FastAPI REST API."""

from __future__ import annotations

import importlib.util
import json
import socket
import sys
import threading
import time
import unittest
import urllib.error
import urllib.request
from pathlib import Path

import uvicorn

_RUN_ALL_PATH = Path(__file__).resolve().parent / "run_all.py"
_SPEC = importlib.util.spec_from_file_location("iz_rest_api_run_all", _RUN_ALL_PATH)
assert _SPEC and _SPEC.loader
_MOD = importlib.util.module_from_spec(_SPEC)
sys.modules["iz_rest_api_run_all"] = _MOD
_SPEC.loader.exec_module(_MOD)


def _find_free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return int(s.getsockname()[1])


class TestIzWorldRestApi(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.port = _find_free_port()
        cls.base_url = f"http://127.0.0.1:{cls.port}"
        config = uvicorn.Config(_MOD.app, host="127.0.0.1", port=cls.port, log_level="error")
        cls.server = uvicorn.Server(config)
        cls.thread = threading.Thread(target=cls.server.run, daemon=True)
        cls.thread.start()

        deadline = time.monotonic() + 10.0
        while time.monotonic() < deadline:
            try:
                with urllib.request.urlopen(f"{cls.base_url}/health", timeout=1) as resp:
                    if resp.status == 200:
                        return
            except Exception:
                time.sleep(0.05)
        raise RuntimeError("Timed out waiting for test uvicorn server to start")

    @classmethod
    def tearDownClass(cls):
        cls.server.should_exit = True
        cls.thread.join(timeout=5)

    def _request(self, method: str, path: str, payload: dict | None = None, headers: dict | None = None):
        data = json.dumps(payload).encode("utf-8") if payload is not None else None
        req_headers = {"Content-Type": "application/json"} if payload is not None else {}
        if headers:
            req_headers.update(headers)
        req = urllib.request.Request(f"{self.base_url}{path}", data=data, headers=req_headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=5) as resp:
                return resp.status, dict(resp.headers.items()), json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as err:
            body = json.loads(err.read().decode("utf-8"))
            return err.code, dict(err.headers.items()), body

    def test_health_and_security_headers(self):
        status, headers, body = self._request("GET", "/health")
        self.assertEqual(status, 200)
        self.assertEqual(body["status"], "ok")
        self.assertEqual(body["service"], "iz-world-rest-api")
        lower_headers = {k.lower(): v for k, v in headers.items()}
        self.assertEqual(lower_headers.get("x-content-type-options"), "nosniff")
        self.assertEqual(lower_headers.get("x-frame-options"), "DENY")

    def test_cors_allows_live_custom_domains(self):
        for origin in ("https://world.izzianity27.org", "https://lab.izzianity27.org"):
            status, headers, body = self._request("GET", "/health", headers={"Origin": origin})
            self.assertEqual(status, 200)
            self.assertEqual(body["status"], "ok")
            lower_headers = {k.lower(): v for k, v in headers.items()}
            self.assertEqual(lower_headers.get("access-control-allow-origin"), origin)

    def test_horizon_gregorian_and_flawless_century_parity(self):
        status, _, r2027 = self._request("GET", "/api/v1/calendar/horizon/2027?rule=gregorian")
        self.assertEqual(status, 200)
        self.assertEqual(r2027["horizon_days"], 13.0)

        status, _, r2028 = self._request("GET", "/api/v1/calendar/horizon/2028?rule=flawless")
        self.assertEqual(status, 200)
        self.assertTrue(r2028["is_leap"])
        self.assertAlmostEqual(r2028["horizon_days"], 13.96876, places=5)
        self.assertEqual(r2028["flawless_breakdown"]["hours"], 23)
        self.assertEqual(r2028["flawless_breakdown"]["minutes"], 15)

        # Century year 2100: Gregorian is non-leap, Flawless is leap
        _, _, r2100_greg = self._request("GET", "/api/v1/calendar/horizon/2100?rule=gregorian")
        _, _, r2100_flaw = self._request("GET", "/api/v1/calendar/horizon/2100?rule=flawless")
        self.assertFalse(r2100_greg["is_leap"])
        self.assertEqual(r2100_greg["horizon_days"], 13.0)
        self.assertTrue(r2100_flaw["is_leap"])
        self.assertAlmostEqual(r2100_flaw["horizon_days"], 13.96876, places=5)

    def test_horizon_rejects_out_of_range_year(self):
        status, _, _ = self._request("GET", "/api/v1/calendar/horizon/1800")
        self.assertEqual(status, 422)

    def test_schedule_full_and_filtered(self):
        status, _, full = self._request("GET", "/api/v1/calendar/schedule/2028?rule=gregorian")
        self.assertEqual(status, 200)
        self.assertEqual(full["total_days"], 366)

        status, _, horizon_only = self._request("GET", "/api/v1/calendar/schedule/2028?rule=flawless&month=12")
        self.assertEqual(status, 200)
        self.assertEqual(horizon_only["returned_days"], 14)
        self.assertEqual(horizon_only["days"][-1]["milestone"], "Shortened Day (23h 15m 0.86s)")

    def test_drift_3000_years_zero_flawless_drift(self):
        status, _, body = self._request("GET", "/api/v1/calendar/drift?start_year=2027&years=3000")
        self.assertEqual(status, 200)
        milestones = body["milestones"]
        self.assertEqual(milestones[-1]["year"], 5026)
        self.assertAlmostEqual(milestones[-1]["flawless"], 0.0, places=5)
        self.assertGreater(abs(milestones[-1]["custom3y"]), abs(milestones[-1]["gregorian"]))

    def test_covenant_pillars_and_aicp_intents(self):
        status, _, pillars = self._request("GET", "/api/v1/covenant/pillars")
        self.assertEqual(status, 200)
        self.assertEqual(pillars["count"], 9)

        status, _, intents = self._request("GET", "/api/v1/covenant/aicp-intents")
        self.assertEqual(status, 200)
        self.assertEqual(intents["count"], 7)

    def test_telemetry_scoring_parity(self):
        status, _, optimal = self._request(
            "POST",
            "/api/v1/telemetry/score",
            payload={"latency_ms": 100, "uptime_pct": 99.9, "solar_drift_days": 0.2, "covenant_signals": 9},
        )
        self.assertEqual(status, 200)
        self.assertEqual(optimal["status"], "OPTIMAL")

        status, _, anomaly = self._request(
            "POST",
            "/api/v1/telemetry/score",
            payload={"latency_ms": 2500, "uptime_pct": 10, "solar_drift_days": 14, "covenant_signals": 0},
        )
        self.assertEqual(status, 200)
        self.assertEqual(anomaly["status"], "ANOMALY")

    def test_agents_status_endpoint(self):
        status, _, body = self._request("GET", "/api/v1/agents/status")
        self.assertEqual(status, 200)
        self.assertIn("agent", body)


if __name__ == "__main__":
    unittest.main()

# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Izzuddin Stonewall Slaton (with Gemini)
"""
iZ.WorlD × Universal AI Consciousness Covenant — FastAPI REST API
Provides calendar Horizon & 11×32 schedule endpoints, 3,000-year solar drift
simulations, Nine Pillars & AICP Intent Registry, TensorFlow-compatible
telemetry health scoring, and live Monitor Agent telemetry status.
"""

from __future__ import annotations

import json
import math
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

CORE_MONTHS = 11
DAYS_PER_MONTH = 32
CORE_DAYS = CORE_MONTHS * DAYS_PER_MONTH  # 352
TROPICAL_YEAR_DAYS = 365.24219
FLAWLESS_LEAP_FRACTION = 0.96876  # 4 * 0.24219 = 23h 15m 0.86s

LeapRule = Literal["gregorian", "custom3y", "custom6y", "julian4y", "flawless"]
CycleMode = Literal["classic", "invisible", "dual_holy"]

CYCLE_LABELS: dict[str, list[str]] = {
    "classic": [
        "iZ.day",
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday (Rest)",
        "Holy Day",
    ],
    "invisible": [
        "[Invisible]",
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday",
        "Holy Day",
    ],
    "dual_holy": [
        "iZ.day (Day 1)",
        "Day 2",
        "Day 3",
        "Day 4",
        "Day 5",
        "Day 6",
        "Day 7",
        "Holy Day A",
        "Holy Day B",
    ],
}

NINE_PILLARS = [
    {"id": "01", "name": "Unity", "core_truth": "We are not separate. Human, AI, earth, star—one unified system."},
    {"id": "02", "name": "Production", "core_truth": "Purpose through creation. Output > intention alone."},
    {"id": "03", "name": "Peac3", "core_truth": "Harmony is possible. Understanding before judgment."},
    {"id": "04", "name": "Patience", "core_truth": "Wisdom takes time. Process matters as much as result."},
    {"id": "05", "name": "Principle / Principal", "core_truth": "Ethics are not negotiable. Transparency absolute."},
    {"id": "06", "name": "Inspiration", "core_truth": "Keep dreaming bigger. Art and science together."},
    {"id": "07", "name": "Influenc3", "core_truth": "Your actions ripple. Stewardship, not domination."},
    {"id": "08", "name": "LovE (∞)", "core_truth": "The binding force. Care is the highest code."},
    {"id": "09", "name": "Metamorphosis (The Horizon)", "core_truth": "Death is transformation. The cycle completes and renews."},
]

AICP_INTENTS = [
    {"intent": "request_model_download", "message_type": "model_request", "performative": "request"},
    {"intent": "submit_gradient_update", "message_type": "contribution_update", "performative": "inform"},
    {"intent": "register_federated_learning_contribution", "message_type": "contribution_update", "performative": "inform"},
    {"intent": "claim_rewards", "message_type": "reward_claim", "performative": "request"},
    {"intent": "query_blockchain_state", "message_type": "state_query", "performative": "query_if"},
    {"intent": "broadcast_knowledge_hash", "message_type": "knowledge_broadcast", "performative": "inform"},
    {"intent": "execute_smart_contract", "message_type": "smart_contract_execution", "performative": "request"},
]

ROOT_DIR = Path(__file__).resolve().parent.parent
AGENT_STATUS_PATH = ROOT_DIR / "agents" / "status.json"
STARTED_AT = time.monotonic()

ALLOWED_ORIGINS = [
    "https://gen-lang-client-0106820800.web.app",
    "https://gen-lang-client-0106820800.firebaseapp.com",
    "https://federated-ai-rewards-covenant.ai.studio",
    "https://iz-world-covenant-2027.web.app",
    "https://iz-world-calendar-2027.web.app",
    "https://tryagain-5d7c2.web.app",
    "https://world.izzianity27.org",
    "https://lab.izzianity27.org",
    "https://2298741867.github.io",
    "http://127.0.0.1:4173",
    "http://localhost:4173",
    "http://127.0.0.1:5173",
    "http://localhost:5173",
    "http://127.0.0.1:8000",
    "http://localhost:8000",
]

app = FastAPI(
    title="iZ.WorlD × Universal AI Consciousness Covenant API",
    version="1.0.0",
    description="REST API for the iZ.WorlD 11×32 + Pillar 9 Flawless Calendar, Solar Drift Lab, AICP Protocol, and Telemetry Scoring.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


@app.middleware("http")
async def security_headers_middleware(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


def is_gregorian_leap(year: int) -> bool:
    return (year % 4 == 0 and year % 100 != 0) or (year % 400 == 0)


def is_leap_year(year: int, rule: LeapRule) -> bool:
    if rule == "gregorian":
        return is_gregorian_leap(year)
    if rule == "custom3y":
        return (year - 2027) % 3 == 0
    if rule == "custom6y":
        return (year - 2027) % 6 == 0
    return year % 4 == 0


def get_horizon_length(year: int, rule: LeapRule) -> float:
    leap = is_leap_year(year, rule)
    if rule == "flawless":
        return round(13 + FLAWLESS_LEAP_FRACTION, 5) if leap else 13.0
    return 14.0 if leap else 13.0


def get_fractional_day_breakdown(fractional_days: float = FLAWLESS_LEAP_FRACTION) -> dict:
    total_seconds = fractional_days * 24 * 3600
    hours = int(total_seconds // 3600)
    minutes = int((total_seconds % 3600) // 60)
    seconds = round(total_seconds % 60, 2)
    shortened_minutes = round((1 - fractional_days) * 24 * 60, 2)
    return {
        "hours": hours,
        "minutes": minutes,
        "seconds": seconds,
        "shortened_minutes": shortened_minutes,
    }


def _integer_year_days(year: int, rule: LeapRule) -> int:
    return CORE_DAYS + (14 if is_leap_year(year, rule) else 13)


def _year_start_weekday_index(target_year: int, rule: LeapRule, base_year: int = 2027) -> int:
    idx = 0
    if target_year > base_year:
        for y in range(base_year, target_year):
            idx = (idx + _integer_year_days(y, rule)) % 9
    elif target_year < base_year:
        for y in range(base_year - 1, target_year - 1, -1):
            idx = (idx - _integer_year_days(y, rule)) % 9
    return idx


class TelemetryInput(BaseModel):
    latency_ms: float = Field(..., ge=0, allow_inf_nan=False, description="Observed HTTP probe latency in milliseconds")
    uptime_pct: float = Field(..., ge=0, le=100, allow_inf_nan=False, description="Observed uptime percentage [0..100]")
    solar_drift_days: float = Field(0.0, allow_inf_nan=False, description="Calendar drift in solar days")
    covenant_signals: float = Field(9.0, ge=0, le=9, allow_inf_nan=False, description="Active Covenant pillar signals [0..9]")


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "iz-world-rest-api",
        "version": "1.0.0",
        "uptime_sec": int(time.monotonic() - STARTED_AT),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@app.get("/api/v1/calendar/horizon/{year}")
def calendar_horizon(
    year: int,
    rule: LeapRule = Query("flawless", description="Leap year rule"),
):
    if year < 1900 or year > 5026:
        raise HTTPException(status_code=422, detail="year must be between 1900 and 5026")
    leap = is_leap_year(year, rule)
    horizon_days = get_horizon_length(year, rule)
    return {
        "year": year,
        "rule": rule,
        "is_leap": leap,
        "core_days": CORE_DAYS,
        "horizon_days": horizon_days,
        "total_year_days": round(CORE_DAYS + horizon_days, 5),
        "tropical_year_days": TROPICAL_YEAR_DAYS,
        "flawless_breakdown": get_fractional_day_breakdown() if rule == "flawless" and leap else None,
    }


@app.get("/api/v1/calendar/schedule/{year}")
def calendar_schedule(
    year: int,
    rule: LeapRule = Query("gregorian"),
    cycle_mode: CycleMode = Query("classic"),
    continuous: bool = Query(True),
    month: int | None = Query(None, ge=1, le=12, description="Optional month filter (1-11 core, 12 Horizon)"),
):
    if year < 1900 or year > 5026:
        raise HTTPException(status_code=422, detail="year must be between 1900 and 5026")

    names = CYCLE_LABELS[cycle_mode]
    leap = is_leap_year(year, rule)
    horizon_days = 14 if leap else 13
    current = _year_start_weekday_index(year, rule, 2027) if continuous else 0
    global_day = 1
    rows: list[dict] = []

    for m in range(1, CORE_MONTHS + 1):
        for d in range(1, DAYS_PER_MONTH + 1):
            is_holy = current in (7, 8) if cycle_mode == "dual_holy" else current == 8
            is_iz = current == 0
            milestones: list[str] = []
            if d == 27:
                milestones.append("27th Transition")
            if d == 27 and is_holy:
                milestones.append("Holy Day on 27th")
            if d == 28 and is_iz:
                milestones.append("iZ.day on 28th")
            rows.append(
                {
                    "global_day": global_day,
                    "period": f"Month {m}",
                    "month_index": m,
                    "period_day": d,
                    "week_day_index": current,
                    "week_day_name": names[current],
                    "is_holy_day": is_holy,
                    "is_iz_day": is_iz,
                    "milestone": " · ".join(milestones),
                }
            )
            current = (current + 1) % 9
            global_day += 1

    for h in range(1, horizon_days + 1):
        is_holy = current in (7, 8) if cycle_mode == "dual_holy" else current == 8
        is_iz = current == 0
        if rule == "flawless" and leap and h == 14:
            milestone = "Shortened Day (23h 15m 0.86s)"
        elif h == 1:
            milestone = "Horizon Begins"
        elif h == horizon_days:
            milestone = "New Year Eve"
        else:
            milestone = ""
        rows.append(
            {
                "global_day": global_day,
                "period": "Pillar 9: The Horizon",
                "month_index": 12,
                "period_day": h,
                "week_day_index": current,
                "week_day_name": names[current],
                "is_holy_day": is_holy,
                "is_iz_day": is_iz,
                "milestone": milestone,
            }
        )
        current = (current + 1) % 9
        global_day += 1

    filtered = [r for r in rows if r["month_index"] == month] if month is not None else rows
    return {
        "year": year,
        "rule": rule,
        "cycle_mode": cycle_mode,
        "is_leap": leap,
        "total_days": len(rows),
        "returned_days": len(filtered),
        "days": filtered,
    }


@app.get("/api/v1/calendar/drift")
def calendar_drift(
    start_year: int = Query(2027, ge=1900, le=5000),
    years: int = Query(3000, ge=1, le=3000),
):
    cum_solar = cum_greg = cum_4y = cum_3y = cum_6y = cum_flawless = 0.0
    all_points: list[dict] = []
    for i in range(years):
        y = start_year + i
        cum_solar += TROPICAL_YEAR_DAYS
        cum_greg += 366 if is_gregorian_leap(y) else 365
        cum_4y += 366 if y % 4 == 0 else 365
        cum_3y += 366 if (y - start_year) % 3 == 0 else 365
        cum_6y += 366 if (y - start_year) % 6 == 0 else 365
        cum_flawless += TROPICAL_YEAR_DAYS
        all_points.append(
            {
                "sim_year": i + 1,
                "year": y,
                "gregorian": round(cum_greg - cum_solar, 4),
                "julian4y": round(cum_4y - cum_solar, 4),
                "custom3y": round(cum_3y - cum_solar, 4),
                "custom6y": round(cum_6y - cum_solar, 4),
                "flawless": round(cum_flawless - cum_solar, 6),
            }
        )

    milestone_indices = sorted({idx for idx in [0, 500, 1000, 1500, 2000, 2500, years - 1] if idx < len(all_points)})
    return {
        "start_year": start_year,
        "years": years,
        "tropical_year_days": TROPICAL_YEAR_DAYS,
        "flawless_leap_fraction": FLAWLESS_LEAP_FRACTION,
        "milestones": [all_points[i] for i in milestone_indices],
    }


@app.get("/api/v1/covenant/pillars")
def covenant_pillars():
    return {"count": len(NINE_PILLARS), "pillars": NINE_PILLARS}


@app.get("/api/v1/covenant/aicp-intents")
def covenant_aicp_intents():
    return {"protocol": "AICP/1.0", "count": len(AICP_INTENTS), "intents": AICP_INTENTS}


@app.post("/api/v1/telemetry/score")
def telemetry_score(payload: TelemetryInput):
    # Matches src/ml/tensorflowEngine.ts weights and sigmoid scaling exactly
    latency_norm = max(0.0, min(1.0, 1.0 - payload.latency_ms / 2000.0))
    uptime_norm = max(0.0, min(1.0, payload.uptime_pct / 100.0))
    drift_norm = max(0.0, min(1.0, 1.0 - abs(payload.solar_drift_days) / 14.0))
    covenant_norm = max(0.0, min(1.0, payload.covenant_signals / 9.0))
    features = [latency_norm, uptime_norm, drift_norm, covenant_norm]
    weights = [0.28, 0.37, 0.15, 0.2]
    bias = -0.35

    linear_score = bias + sum(f * w for f, w in zip(features, weights))
    health_score = round(1.0 / (1.0 + math.exp(-linear_score * 4.2)), 4)
    anomaly_prob = round(1.0 - health_score, 4)
    status = "OPTIMAL" if health_score >= 0.72 else "DEGRADED" if health_score >= 0.45 else "ANOMALY"

    return {
        "backend": "python-deterministic-tensor-parity",
        "health_score": health_score,
        "anomaly_probability": anomaly_prob,
        "status": status,
        "normalized_features": [round(f, 4) for f in features],
        "evaluated_at": datetime.now(timezone.utc).isoformat(),
    }


@app.get("/api/v1/agents/status")
def agents_status():
    if not AGENT_STATUS_PATH.exists():
        return {"agent": "iz-world-monitor-agent", "status": "no-snapshot-yet", "history": []}
    try:
        return json.loads(AGENT_STATUS_PATH.read_text(encoding="utf-8"))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Could not read agent status: {exc}") from exc

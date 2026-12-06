"""Application configuration for EV Battery Intelligence Flask backend."""

import os
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BACKEND_DIR.parent
DEFAULT_DB_PATH = PROJECT_ROOT / "database" / "ev_analysis.db"


def _parse_cors_origins() -> list[str]:
    """Parse and normalize allowed CORS origins for local dev and production Vercel hosting."""
    default_origins = (
        "http://localhost:5173,http://127.0.0.1:5173,"
        "http://localhost:3000,http://127.0.0.1:3000"
    )
    raw = os.environ.get("EV_CORS_ORIGINS") or os.environ.get("CORS_ORIGINS") or default_origins
    origins = [o.strip().rstrip("/") for o in raw.split(",") if o.strip()]

    frontend_url = os.environ.get("FRONTEND_URL", "").strip().rstrip("/")
    if frontend_url and frontend_url not in origins:
        origins.append(frontend_url)
    return origins


class Config:
    """Base configuration loaded from environment with safe defaults."""

    DB_PATH: Path = Path(
        os.environ.get("EV_DB_PATH", str(DEFAULT_DB_PATH))
    ).resolve()

    CORS_ORIGINS: list[str] = _parse_cors_origins()

    # Production hosting configuration
    HOST: str = "0.0.0.0"
    PORT: int = int(os.environ.get("PORT", "5000"))

    DEBUG: bool = os.environ.get("EV_API_DEBUG", "false").lower() == "true"

    ALLOWED_TABLES = frozenset(
        {
            "battery_data",
            "range_data",
            "ev_specs",
            "charging_sessions",
            "charging_user_inputs",
        }
    )

    TABLE_DESCRIPTIONS = {
        "battery_data": "EV battery health, degradation metrics, and State of Health (SoH %) across 10,000 vehicle records.",
        "range_data": "Indian EV certified (ARAI) vs real-world range dataset across 7,291 driving scenarios.",
        "ev_specs": "US EV specifications catalog (154 models/trims, EPA range, usable battery capacity, charging power).",
        "charging_sessions": "ACN-Data EV charging station sessions (7,591 sessions with timestamps, delivered energy, and plug-in duration).",
        "charging_user_inputs": "Extracted EV driver charging requests (7,699 input entries across 6,527 sessions).",
    }

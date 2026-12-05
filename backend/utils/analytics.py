"""Reusable analytical, filtering, and sanitization helpers."""

import math
from typing import Any

import numpy as np
import pandas as pd


def clean_float(value: Any, decimals: int = 2) -> float | None:
    """Convert numeric value to rounded Python float, returning None for NaN/Inf/None."""
    if value is None:
        return None
    try:
        num = float(value)
    except (TypeError, ValueError):
        return None
    if math.isnan(num) or math.isinf(num):
        return None
    return round(num, decimals)


def parse_multi_param(raw_value: str | None) -> list[str]:
    """Parse a comma-separated query parameter into clean non-empty strings."""
    if not raw_value:
        return []
    parts = [item.strip() for item in raw_value.split(",")]
    return [p for p in parts if p and p.lower() != "all"]


def build_in_clause(column: str, values: list[str], table_alias: str = "") -> tuple[str, list[str]]:
    """Build a parameterized SQL IN clause for a fixed, hardcoded column name."""
    placeholders = ",".join(["?"] * len(values))
    prefix = f"{table_alias}." if table_alias else ""
    return f'{prefix}"{column}" IN ({placeholders})', list(values)


def compute_spearman_rho(x: pd.Series, y: pd.Series) -> float | None:
    """Compute Spearman rank correlation using average ranks without external SciPy dependency."""
    valid = pd.DataFrame(
        {"x": pd.to_numeric(x, errors="coerce"), "y": pd.to_numeric(y, errors="coerce")}
    ).dropna()
    if len(valid) < 2 or valid["x"].nunique() < 2 or valid["y"].nunique() < 2:
        return None
    rho = valid["x"].rank(method="average").corr(valid["y"].rank(method="average"))
    return clean_float(rho, 4)


def compute_linear_trend(x: pd.Series, y: pd.Series) -> dict[str, Any] | None:
    """Compute exact OLS linear regression slope, intercept, Pearson r, Spearman rho, and endpoints."""
    valid = pd.DataFrame({"x": pd.to_numeric(x, errors="coerce"), "y": pd.to_numeric(y, errors="coerce")}).dropna()
    if len(valid) < 2 or valid["x"].nunique() < 2:
        return None

    xv = valid["x"].to_numpy(dtype=float)
    yv = valid["y"].to_numpy(dtype=float)

    slope, intercept = np.polyfit(xv, yv, 1)
    r_matrix = np.corrcoef(xv, yv)
    r_val = float(r_matrix[0, 1]) if not np.isnan(r_matrix[0, 1]) else 0.0
    rho_val = compute_spearman_rho(valid["x"], valid["y"])
    x_min = float(np.min(xv))
    x_max = float(np.max(xv))

    return {
        "n": int(len(valid)),
        "slope": clean_float(slope, 6),
        "intercept": clean_float(intercept, 4),
        "pearson_r": clean_float(r_val, 4),
        "spearman_rho": rho_val,
        "r_squared": clean_float(r_val ** 2, 4),
        "line": [
            {"x": clean_float(x_min, 4), "y": clean_float(slope * x_min + intercept, 4)},
            {"x": clean_float(x_max, 4), "y": clean_float(slope * x_max + intercept, 4)},
        ],
    }


def sanitize_csv_cell(value: Any) -> Any:
    """Neutralize spreadsheet formula injection in text cells while preserving legitimate numbers."""
    if value is None or isinstance(value, (int, float, bool)):
        return value
    text = str(value)
    if text and text[0] in ("=", "+", "-", "@", "\t", "\r"):
        return "'" + text
    return text


def summarize_series(series: pd.Series, decimals: int = 2) -> dict[str, Any]:
    """Compute summary statistics for a numeric series."""
    clean = pd.to_numeric(series, errors="coerce").dropna()
    if clean.empty:
        return {"count": 0, "mean": None, "median": None, "std": None, "min": None, "max": None}
    return {
        "count": int(len(clean)),
        "mean": clean_float(clean.mean(), decimals),
        "median": clean_float(clean.median(), decimals),
        "std": clean_float(clean.std(ddof=1), decimals) if len(clean) > 1 else 0.0,
        "min": clean_float(clean.min(), decimals),
        "max": clean_float(clean.max(), decimals),
    }

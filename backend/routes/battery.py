"""Battery health and degradation API routes."""

from flask import Blueprint, jsonify, request
import pandas as pd

from database import fetch_all, read_dataframe
from utils.analytics import (
    build_in_clause,
    clean_float,
    compute_linear_trend,
    compute_spearman_rho,
    parse_multi_param,
    summarize_series,
)

battery_bp = Blueprint("battery", __name__, url_prefix="/api/battery")


def _build_battery_where() -> tuple[str, list[str], dict[str, list[str]]]:
    """Build parameterized WHERE clause from supported battery query parameters."""
    clauses = []
    params: list[str] = []
    applied: dict[str, list[str]] = {}

    mapping = [
        ("car_model", "Car_Model"),
        ("battery_type", "Battery_Type"),
        ("battery_status", "Battery_Status"),
        ("driving_style", "Driving_Style"),
    ]
    for qparam, col in mapping:
        vals = parse_multi_param(request.args.get(qparam))
        if vals:
            clause, p = build_in_clause(col, vals)
            clauses.append(clause)
            params.extend(p)
            applied[qparam] = vals

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    return where_sql, params, applied


@battery_bp.get("/filters")
def get_battery_filters():
    """Return distinct categorical filter options for battery_data."""
    models = [r["v"] for r in fetch_all("SELECT DISTINCT Car_Model AS v FROM battery_data ORDER BY v")]
    types = [r["v"] for r in fetch_all("SELECT DISTINCT Battery_Type AS v FROM battery_data ORDER BY v")]
    statuses = [r["v"] for r in fetch_all("SELECT DISTINCT Battery_Status AS v FROM battery_data ORDER BY v")]
    styles = [r["v"] for r in fetch_all("SELECT DISTINCT Driving_Style AS v FROM battery_data ORDER BY v")]
    return jsonify(
        {
            "car_models": models,
            "battery_types": types,
            "battery_statuses": statuses,
            "driving_styles": styles,
        }
    )


@battery_bp.get("/health-by-model")
def get_health_by_model():
    """Return battery health and capacity by model plus status breakdown under active filters."""
    where_sql, params, applied = _build_battery_where()
    models = fetch_all(
        f"""
        SELECT
            Car_Model AS model,
            COUNT(*) AS count,
            AVG(SoH_Percent) AS avg_soh,
            MIN(SoH_Percent) AS min_soh,
            MAX(SoH_Percent) AS max_soh,
            AVG(Battery_Capacity_kWh) AS avg_capacity_kwh,
            AVG(Total_Charging_Cycles) AS avg_cycles
        FROM battery_data
        {where_sql}
        GROUP BY Car_Model
        ORDER BY avg_soh DESC
        """,
        params,
    )
    for m in models:
        m["avg_soh"] = clean_float(m["avg_soh"], 2)
        m["min_soh"] = clean_float(m["min_soh"], 2)
        m["max_soh"] = clean_float(m["max_soh"], 2)
        m["avg_capacity_kwh"] = clean_float(m["avg_capacity_kwh"], 2)
        m["avg_cycles"] = clean_float(m["avg_cycles"], 1)

    statuses = fetch_all(
        f"""
        SELECT
            Battery_Status AS status,
            COUNT(*) AS count,
            AVG(SoH_Percent) AS avg_soh,
            MIN(SoH_Percent) AS min_soh,
            MAX(SoH_Percent) AS max_soh
        FROM battery_data
        {where_sql}
        GROUP BY Battery_Status
        ORDER BY count DESC
        """,
        params,
    )
    for s in statuses:
        s["avg_soh"] = clean_float(s["avg_soh"], 2)
        s["min_soh"] = clean_float(s["min_soh"], 2)
        s["max_soh"] = clean_float(s["max_soh"], 2)

    return jsonify(
        {
            "applied_filters": applied,
            "total_records": sum(m["count"] for m in models),
            "models": models,
            "statuses": statuses,
        }
    )


@battery_bp.get("/health-by-type")
def get_health_by_type():
    """Return battery health grouped by Battery_Type."""
    where_sql, params, applied = _build_battery_where()
    rows = fetch_all(
        f"""
        SELECT
            Battery_Type AS battery_type,
            COUNT(*) AS count,
            AVG(SoH_Percent) AS avg_soh,
            MIN(SoH_Percent) AS min_soh,
            MAX(SoH_Percent) AS max_soh,
            AVG(Total_Charging_Cycles) AS avg_cycles,
            AVG(Internal_Resistance_Ohm) AS avg_resistance_ohm
        FROM battery_data
        {where_sql}
        GROUP BY Battery_Type
        ORDER BY avg_soh DESC
        """,
        params,
    )
    for r in rows:
        r["avg_soh"] = clean_float(r["avg_soh"], 2)
        r["min_soh"] = clean_float(r["min_soh"], 2)
        r["max_soh"] = clean_float(r["max_soh"], 2)
        r["avg_cycles"] = clean_float(r["avg_cycles"], 1)
        r["avg_resistance_ohm"] = clean_float(r["avg_resistance_ohm"], 4)
    return jsonify({"applied_filters": applied, "types": rows})


@battery_bp.get("/health-by-driving-style")
def get_health_by_driving_style():
    """Return battery health grouped by Driving_Style."""
    where_sql, params, applied = _build_battery_where()
    rows = fetch_all(
        f"""
        SELECT
            Driving_Style AS driving_style,
            COUNT(*) AS count,
            AVG(SoH_Percent) AS avg_soh,
            MIN(SoH_Percent) AS min_soh,
            MAX(SoH_Percent) AS max_soh,
            AVG(Fast_Charge_Ratio) AS avg_fast_charge_ratio,
            AVG(Avg_Discharge_Rate_C) AS avg_discharge_rate_c
        FROM battery_data
        {where_sql}
        GROUP BY Driving_Style
        ORDER BY avg_soh DESC
        """,
        params,
    )
    for r in rows:
        r["avg_soh"] = clean_float(r["avg_soh"], 2)
        r["min_soh"] = clean_float(r["min_soh"], 2)
        r["max_soh"] = clean_float(r["max_soh"], 2)
        r["avg_fast_charge_ratio"] = clean_float(r["avg_fast_charge_ratio"], 3)
        r["avg_discharge_rate_c"] = clean_float(r["avg_discharge_rate_c"], 3)
    return jsonify({"applied_filters": applied, "driving_styles": rows})


DEGRADATION_METRICS = [
    {"key": "Vehicle_Age_Months", "label": "Vehicle Age", "unit": "months"},
    {"key": "Avg_Temperature_C", "label": "Average Temperature", "unit": "°C"},
    {"key": "Total_Charging_Cycles", "label": "Total Charging Cycles", "unit": "cycles"},
    {"key": "Internal_Resistance_Ohm", "label": "Internal Resistance", "unit": "Ω"},
    {"key": "Fast_Charge_Ratio", "label": "Fast Charging Ratio", "unit": "ratio (0–1)"},
    {"key": "Avg_Discharge_Rate_C", "label": "Average Discharge Rate", "unit": "C"},
]


@battery_bp.get("/degradation")
def get_degradation():
    """Return representative scatter points, exact full-dataset trendlines, and summary stats."""
    where_sql, params, applied = _build_battery_where()
    try:
        sample_size = int(request.args.get("sample_size", 450))
    except ValueError:
        return jsonify({"error": "Invalid sample_size parameter"}), 400
    sample_size = max(50, min(sample_size, 2000))

    df = read_dataframe(
        f"""
        SELECT
            Vehicle_ID,
            Car_Model,
            Battery_Type,
            Battery_Status,
            Driving_Style,
            Vehicle_Age_Months,
            Avg_Temperature_C,
            Total_Charging_Cycles,
            Internal_Resistance_Ohm,
            Fast_Charge_Ratio,
            Avg_Discharge_Rate_C,
            SoH_Percent
        FROM battery_data
        {where_sql}
        """,
        params,
    )

    if df.empty:
        return jsonify(
            {
                "applied_filters": applied,
                "total_records": 0,
                "sampled_records": 0,
                "points": [],
                "trendlines": {},
                "summary_stats": {},
            }
        )

    trendlines = {}
    summary_stats = {"SoH_Percent": summarize_series(df["SoH_Percent"], 2)}
    for m in DEGRADATION_METRICS:
        col = m["key"]
        trendlines[col] = compute_linear_trend(df[col], df["SoH_Percent"])
        summary_stats[col] = summarize_series(df[col], 4 if col == "Internal_Resistance_Ohm" else 2)

    # Deterministic, reproducible sampling across sorted index so points stay representative
    # Also ensure any 'Replace Required' rows are always included so critical points are visible
    critical_df = df[df["Battery_Status"] == "Replace Required"]
    other_df = df[df["Battery_Status"] != "Replace Required"]
    remaining_budget = max(0, sample_size - len(critical_df))
    if len(other_df) > remaining_budget and remaining_budget > 0:
        other_sampled = other_df.sample(n=remaining_budget, random_state=42)
    else:
        other_sampled = other_df
    sampled = pd.concat([critical_df, other_sampled], ignore_index=True)

    points = [
        {
            "vehicle_id": str(row.Vehicle_ID),
            "car_model": str(row.Car_Model),
            "battery_type": str(row.Battery_Type),
            "battery_status": str(row.Battery_Status),
            "driving_style": str(row.Driving_Style),
            "Vehicle_Age_Months": int(row.Vehicle_Age_Months),
            "Avg_Temperature_C": clean_float(row.Avg_Temperature_C, 2),
            "Total_Charging_Cycles": int(row.Total_Charging_Cycles),
            "Internal_Resistance_Ohm": clean_float(row.Internal_Resistance_Ohm, 4),
            "Fast_Charge_Ratio": clean_float(row.Fast_Charge_Ratio, 3),
            "Avg_Discharge_Rate_C": clean_float(row.Avg_Discharge_Rate_C, 3),
            "SoH_Percent": clean_float(row.SoH_Percent, 2),
        }
        for row in sampled.itertuples(index=False)
    ]

    return jsonify(
        {
            "applied_filters": applied,
            "total_records": int(len(df)),
            "sampled_records": int(len(points)),
            "metrics": DEGRADATION_METRICS,
            "points": points,
            "trendlines": trendlines,
            "summary_stats": summary_stats,
            "note": "Trend lines and summary statistics are calculated on all matching database records; scatter plot displays a deterministic sample (preserving all critical Replace Required vehicles). Correlation does not prove causation.",
        }
    )


@battery_bp.get("/correlation")
def get_correlation():
    """Return Pearson correlation coefficients against SoH_Percent on all matching rows."""
    where_sql, params, applied = _build_battery_where()
    df = read_dataframe(
        f"""
        SELECT
            Vehicle_Age_Months,
            Avg_Temperature_C,
            Total_Charging_Cycles,
            Internal_Resistance_Ohm,
            Fast_Charge_Ratio,
            Avg_Discharge_Rate_C,
            Battery_Capacity_kWh,
            SoH_Percent
        FROM battery_data
        {where_sql}
        """,
        params,
    )

    if len(df) < 2:
        return jsonify({"applied_filters": applied, "total_records": int(len(df)), "correlations": []})

    fields = DEGRADATION_METRICS + [{"key": "Battery_Capacity_kWh", "label": "Battery Capacity", "unit": "kWh"}]
    results = []
    for f in fields:
        col = f["key"]
        valid = df[[col, "SoH_Percent"]].dropna()
        if len(valid) >= 2 and valid[col].nunique() > 1 and valid["SoH_Percent"].nunique() > 1:
            r = float(valid[col].corr(valid["SoH_Percent"]))
            rho = compute_spearman_rho(valid[col], valid["SoH_Percent"])
        else:
            r = None
            rho = None
        abs_r = abs(r) if r is not None else 0.0
        strength = "Strong" if abs_r >= 0.6 else ("Moderate" if abs_r >= 0.3 else ("Weak" if abs_r >= 0.1 else "Very Weak"))
        direction = "Negative" if (r is not None and r < 0) else ("Positive" if (r is not None and r > 0) else "Neutral")
        results.append(
            {
                "metric": col,
                "label": f["label"],
                "unit": f["unit"],
                "pearson_r": clean_float(r, 4),
                "spearman_rho": rho,
                "r_squared": clean_float(r ** 2, 4) if r is not None else None,
                "direction": direction,
                "strength": strength,
            }
        )

    results.sort(key=lambda item: abs(item["pearson_r"] or 0.0), reverse=True)
    return jsonify(
        {
            "applied_filters": applied,
            "total_records": int(len(df)),
            "correlations": results,
            "disclaimer": "Pearson r measures linear association and Spearman rho measures monotonic rank association; neither proves causation.",
        }
    )

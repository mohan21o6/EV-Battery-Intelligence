"""Indian EV range analysis API routes (separate from US ev_specs)."""

from flask import Blueprint, jsonify, request

from database import fetch_all, fetch_one
from utils.analytics import build_in_clause, clean_float, parse_multi_param

range_bp = Blueprint("range", __name__, url_prefix="/api/range")


def _build_range_where() -> tuple[str, list[str], dict[str, list[str]]]:
    """Build parameterized WHERE clause from supported range_data filters."""
    clauses = []
    params: list[str] = []
    applied: dict[str, list[str]] = {}

    str_mapping = [
        ("make", "make"),
        ("model", "model"),
        ("city_road_type", "city_road_type"),
    ]
    for qparam, col in str_mapping:
        vals = parse_multi_param(request.args.get(qparam))
        if vals:
            clause, p = build_in_clause(col, vals)
            clauses.append(clause)
            params.extend(p)
            applied[qparam] = vals

    int_mapping = [
        ("ac_usage", "ac_usage"),
        ("terrain_type", "terrain_type"),
        ("traffic_condition", "traffic_condition"),
        ("driving_style", "driving_style"),
    ]
    for qparam, col in int_mapping:
        raw_vals = parse_multi_param(request.args.get(qparam))
        if raw_vals:
            try:
                int_vals = [str(int(v)) for v in raw_vals]
            except ValueError as exc:
                raise ValueError(f"Invalid integer filter value for {qparam}") from exc
            placeholders = ",".join(["?"] * len(int_vals))
            clauses.append(f'"{col}" IN ({placeholders})')
            params.extend(int_vals)
            applied[qparam] = int_vals

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    return where_sql, params, applied


@range_bp.get("/summary")
def get_range_summary():
    """Return summary KPIs, filter options, and category breakdowns for Indian EV range_data."""
    try:
        where_sql, params, applied = _build_range_where()
    except ValueError as err:
        return jsonify({"error": str(err)}), 400

    agg = fetch_one(
        f"""
        SELECT
            COUNT(*) AS total_records,
            COUNT(DISTINCT make) AS distinct_makes,
            COUNT(DISTINCT make || ' ' || model) AS distinct_models,
            COUNT(DISTINCT make || ' ' || model || ' ' || variant) AS distinct_variants,
            AVG(ARAI_certified_range_km) AS avg_arai_range_km,
            AVG(real_world_range_km) AS avg_real_world_range_km,
            AVG(ARAI_certified_range_km - real_world_range_km) AS avg_range_gap_km,
            AVG((real_world_range_km * 100.0) / NULLIF(ARAI_certified_range_km, 0)) AS avg_retention_pct,
            MIN(real_world_range_km) AS min_real_world_range_km,
            MAX(real_world_range_km) AS max_real_world_range_km,
            AVG(energy_consumption_kWh_per_km) AS avg_energy_kwh_per_km,
            AVG(price_lakh_INR) AS avg_price_lakh_inr
        FROM range_data
        {where_sql}
        """,
        params,
    )

    city_breakdown = fetch_all(
        f"""
        SELECT
            city_road_type AS category,
            COUNT(*) AS count,
            AVG(ARAI_certified_range_km) AS avg_arai_km,
            AVG(real_world_range_km) AS avg_real_world_km,
            AVG(ARAI_certified_range_km - real_world_range_km) AS avg_gap_km,
            AVG(energy_consumption_kWh_per_km) AS avg_kwh_per_km
        FROM range_data
        {where_sql}
        GROUP BY city_road_type
        ORDER BY avg_real_world_km DESC
        """,
        params,
    )
    for row in city_breakdown:
        row["avg_arai_km"] = clean_float(row["avg_arai_km"], 2)
        row["avg_real_world_km"] = clean_float(row["avg_real_world_km"], 2)
        row["avg_gap_km"] = clean_float(row["avg_gap_km"], 2)
        row["avg_kwh_per_km"] = clean_float(row["avg_kwh_per_km"], 4)

    # Encoded numeric categories kept strictly as raw codes without guessing undocumented labels
    encoded_breakdowns = {}
    for col in ("ac_usage", "terrain_type", "traffic_condition", "driving_style"):
        rows = fetch_all(
            f"""
            SELECT
                {col} AS code,
                COUNT(*) AS count,
                AVG(ARAI_certified_range_km) AS avg_arai_km,
                AVG(real_world_range_km) AS avg_real_world_km,
                AVG(energy_consumption_kWh_per_km) AS avg_kwh_per_km
            FROM range_data
            {where_sql}
            GROUP BY {col}
            ORDER BY {col}
            """,
            params,
        )
        for r in rows:
            r["label"] = f"Code {r['code']}"
            r["avg_arai_km"] = clean_float(r["avg_arai_km"], 2)
            r["avg_real_world_km"] = clean_float(r["avg_real_world_km"], 2)
            r["avg_kwh_per_km"] = clean_float(r["avg_kwh_per_km"], 4)
        encoded_breakdowns[col] = rows

    filters = {
        "makes": [r["v"] for r in fetch_all("SELECT DISTINCT make AS v FROM range_data ORDER BY v")],
        "models": [r["v"] for r in fetch_all("SELECT DISTINCT model AS v FROM range_data ORDER BY v")],
        "city_road_types": [r["v"] for r in fetch_all("SELECT DISTINCT city_road_type AS v FROM range_data ORDER BY v")],
        "ac_usage_codes": [r["v"] for r in fetch_all("SELECT DISTINCT ac_usage AS v FROM range_data ORDER BY v")],
        "terrain_type_codes": [r["v"] for r in fetch_all("SELECT DISTINCT terrain_type AS v FROM range_data ORDER BY v")],
        "traffic_condition_codes": [r["v"] for r in fetch_all("SELECT DISTINCT traffic_condition AS v FROM range_data ORDER BY v")],
        "driving_style_codes": [r["v"] for r in fetch_all("SELECT DISTINCT driving_style AS v FROM range_data ORDER BY v")],
    }

    return jsonify(
        {
            "applied_filters": applied,
            "summary": {
                "total_records": int(agg["total_records"]),
                "distinct_makes": int(agg["distinct_makes"]),
                "distinct_models": int(agg["distinct_models"]),
                "distinct_variants": int(agg["distinct_variants"]),
                "avg_arai_range_km": clean_float(agg["avg_arai_range_km"], 2),
                "avg_real_world_range_km": clean_float(agg["avg_real_world_range_km"], 2),
                "avg_range_gap_km": clean_float(agg["avg_range_gap_km"], 2),
                "avg_retention_pct": clean_float(agg["avg_retention_pct"], 2),
                "min_real_world_range_km": clean_float(agg["min_real_world_range_km"], 2),
                "max_real_world_range_km": clean_float(agg["max_real_world_range_km"], 2),
                "avg_energy_kwh_per_km": clean_float(agg["avg_energy_kwh_per_km"], 4),
                "avg_price_lakh_inr": clean_float(agg["avg_price_lakh_inr"], 2),
            },
            "city_road_breakdown": city_breakdown,
            "encoded_breakdowns": encoded_breakdowns,
            "filters": filters,
            "note": "Data sourced strictly from the Indian EV range dataset (range_data). Integer-encoded fields (ac_usage, terrain_type, traffic_condition, driving_style) are shown with raw numeric codes because their label dictionary is not defined in the source dataset.",
        }
    )


@range_bp.get("/model-comparison")
def get_range_model_comparison():
    """Return model and variant comparison of certified vs real-world range."""
    try:
        where_sql, params, applied = _build_range_where()
    except ValueError as err:
        return jsonify({"error": str(err)}), 400

    rows = fetch_all(
        f"""
        SELECT
            make,
            model,
            variant,
            COUNT(*) AS records,
            AVG(battery_capacity_kWh_new) AS battery_capacity_kwh_new,
            AVG(ARAI_certified_range_km) AS arai_certified_range_km,
            AVG(real_world_range_km) AS avg_real_world_range_km,
            AVG(ARAI_certified_range_km - real_world_range_km) AS avg_range_gap_km,
            AVG((real_world_range_km * 100.0) / NULLIF(ARAI_certified_range_km, 0)) AS retention_pct,
            AVG(energy_consumption_kWh_per_km) AS avg_energy_kwh_per_km,
            AVG(price_lakh_INR) AS price_lakh_inr
        FROM range_data
        {where_sql}
        GROUP BY make, model, variant
        ORDER BY avg_real_world_range_km DESC
        """,
        params,
    )
    for r in rows:
        r["label"] = f"{r['make']} {r['model']} ({r['variant']})"
        r["battery_capacity_kwh_new"] = clean_float(r["battery_capacity_kwh_new"], 1)
        r["arai_certified_range_km"] = clean_float(r["arai_certified_range_km"], 2)
        r["avg_real_world_range_km"] = clean_float(r["avg_real_world_range_km"], 2)
        r["avg_range_gap_km"] = clean_float(r["avg_range_gap_km"], 2)
        r["retention_pct"] = clean_float(r["retention_pct"], 2)
        r["avg_energy_kwh_per_km"] = clean_float(r["avg_energy_kwh_per_km"], 4)
        r["price_lakh_inr"] = clean_float(r["price_lakh_inr"], 2)

    make_summary = fetch_all(
        f"""
        SELECT
            make,
            COUNT(*) AS records,
            AVG(ARAI_certified_range_km) AS avg_arai_km,
            AVG(real_world_range_km) AS avg_real_world_km,
            AVG(ARAI_certified_range_km - real_world_range_km) AS avg_gap_km
        FROM range_data
        {where_sql}
        GROUP BY make
        ORDER BY avg_real_world_km DESC
        """,
        params,
    )
    for m in make_summary:
        m["avg_arai_km"] = clean_float(m["avg_arai_km"], 2)
        m["avg_real_world_km"] = clean_float(m["avg_real_world_km"], 2)
        m["avg_gap_km"] = clean_float(m["avg_gap_km"], 2)

    return jsonify(
        {
            "applied_filters": applied,
            "models": rows,
            "by_make": make_summary,
        }
    )


@range_bp.get("/distribution")
def get_range_distribution():
    """Return distribution of real-world range and certified-vs-real-world gap."""
    try:
        where_sql, params, applied = _build_range_where()
    except ValueError as err:
        return jsonify({"error": str(err)}), 400

    range_bins = fetch_all(
        f"""
        SELECT
            CASE
                WHEN real_world_range_km < 150 THEN '< 150 km'
                WHEN real_world_range_km < 250 THEN '150–250 km'
                WHEN real_world_range_km < 350 THEN '250–350 km'
                WHEN real_world_range_km < 450 THEN '350–450 km'
                WHEN real_world_range_km < 550 THEN '450–550 km'
                ELSE '550+ km'
            END AS bucket,
            CASE
                WHEN real_world_range_km < 150 THEN 1
                WHEN real_world_range_km < 250 THEN 2
                WHEN real_world_range_km < 350 THEN 3
                WHEN real_world_range_km < 450 THEN 4
                WHEN real_world_range_km < 550 THEN 5
                ELSE 6
            END AS sort_order,
            COUNT(*) AS count
        FROM range_data
        {where_sql}
        GROUP BY bucket, sort_order
        ORDER BY sort_order
        """,
        params,
    )

    gap_bins = fetch_all(
        f"""
        SELECT
            CASE
                WHEN (ARAI_certified_range_km - real_world_range_km) < 50 THEN '< 50 km'
                WHEN (ARAI_certified_range_km - real_world_range_km) < 100 THEN '50–100 km'
                WHEN (ARAI_certified_range_km - real_world_range_km) < 150 THEN '100–150 km'
                WHEN (ARAI_certified_range_km - real_world_range_km) < 200 THEN '150–200 km'
                WHEN (ARAI_certified_range_km - real_world_range_km) < 300 THEN '200–300 km'
                ELSE '300+ km'
            END AS bucket,
            CASE
                WHEN (ARAI_certified_range_km - real_world_range_km) < 50 THEN 1
                WHEN (ARAI_certified_range_km - real_world_range_km) < 100 THEN 2
                WHEN (ARAI_certified_range_km - real_world_range_km) < 150 THEN 3
                WHEN (ARAI_certified_range_km - real_world_range_km) < 200 THEN 4
                WHEN (ARAI_certified_range_km - real_world_range_km) < 300 THEN 5
                ELSE 6
            END AS sort_order,
            COUNT(*) AS count
        FROM range_data
        {where_sql}
        GROUP BY bucket, sort_order
        ORDER BY sort_order
        """,
        params,
    )

    return jsonify(
        {
            "applied_filters": applied,
            "real_world_range_bins": range_bins,
            "range_gap_bins": gap_bins,
        }
    )

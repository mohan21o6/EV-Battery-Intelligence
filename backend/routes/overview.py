"""Overview dashboard API routes."""

from flask import Blueprint, jsonify

from config import Config
from database import fetch_all, fetch_one
from utils.analytics import clean_float

overview_bp = Blueprint("overview", __name__, url_prefix="/api/overview")


@overview_bp.get("/kpis")
def get_overview_kpis():
    """Return executive KPI metrics computed from all database tables."""
    bat = fetch_one(
        """
        SELECT
            COUNT(*) AS total_battery_records,
            AVG(SoH_Percent) AS avg_soh_percent,
            AVG(Total_Charging_Cycles) AS avg_charging_cycles,
            SUM(CASE WHEN Battery_Status = 'Healthy' THEN 1 ELSE 0 END) AS healthy_battery_count,
            SUM(CASE WHEN Battery_Status = 'Replace Required' THEN 1 ELSE 0 END) AS replace_required_count,
            AVG(Battery_Capacity_kWh) AS avg_battery_capacity_kwh,
            AVG(Internal_Resistance_Ohm) AS avg_internal_resistance_ohm
        FROM battery_data
        """
    )
    rng = fetch_one(
        """
        SELECT
            COUNT(*) AS total_range_records,
            AVG(ARAI_certified_range_km) AS avg_arai_range_km,
            AVG(real_world_range_km) AS avg_real_world_range_km,
            COUNT(DISTINCT make || '|' || model) AS distinct_range_models
        FROM range_data
        """
    )
    chg = fetch_one(
        """
        SELECT
            COUNT(*) AS total_charging_sessions,
            SUM(kWhDelivered) AS total_kwh_delivered,
            AVG(kWhDelivered) AS avg_kwh_delivered,
            AVG(connection_duration_min) AS avg_connection_duration_min,
            COUNT(DISTINCT stationID) AS distinct_stations
        FROM charging_sessions
        """
    )
    specs = fetch_one("SELECT COUNT(*) AS total_ev_specs FROM ev_specs")
    inputs = fetch_one("SELECT COUNT(*) AS total_user_inputs FROM charging_user_inputs")

    total_records = (
        int(bat["total_battery_records"])
        + int(rng["total_range_records"])
        + int(chg["total_charging_sessions"])
        + int(specs["total_ev_specs"])
        + int(inputs["total_user_inputs"])
    )

    # Compute analytical highlights directly from database queries
    top_model = fetch_one(
        """
        SELECT Car_Model, AVG(SoH_Percent) AS avg_soh
        FROM battery_data
        GROUP BY Car_Model
        ORDER BY avg_soh DESC
        LIMIT 1
        """
    )
    lfp_vs_nmc = fetch_all(
        """
        SELECT Battery_Type, COUNT(*) AS count, AVG(SoH_Percent) AS avg_soh
        FROM battery_data
        GROUP BY Battery_Type
        ORDER BY avg_soh DESC
        """
    )
    range_gap_pct = (
        ((rng["avg_arai_range_km"] - rng["avg_real_world_range_km"]) / rng["avg_arai_range_km"]) * 100
        if rng and rng["avg_arai_range_km"]
        else None
    )

    return jsonify(
        {
            "kpis": {
                "total_battery_records": int(bat["total_battery_records"]),
                "avg_soh_percent": clean_float(bat["avg_soh_percent"], 2),
                "avg_charging_cycles": clean_float(bat["avg_charging_cycles"], 2),
                "healthy_battery_count": int(bat["healthy_battery_count"]),
                "replace_required_count": int(bat["replace_required_count"]),
                "healthy_share_pct": clean_float(
                    (bat["healthy_battery_count"] / bat["total_battery_records"]) * 100, 2
                ),
                "total_range_records": int(rng["total_range_records"]),
                "total_charging_sessions": int(chg["total_charging_sessions"]),
                "total_ev_specs": int(specs["total_ev_specs"]),
                "total_user_inputs": int(inputs["total_user_inputs"]),
                "total_database_records": total_records,
                "avg_kwh_delivered": clean_float(chg["avg_kwh_delivered"], 2),
                "total_kwh_delivered": clean_float(chg["total_kwh_delivered"], 2),
                "avg_real_world_range_km": clean_float(rng["avg_real_world_range_km"], 2),
                "avg_arai_range_km": clean_float(rng["avg_arai_range_km"], 2),
                "distinct_stations": int(chg["distinct_stations"]),
            },
            "dataset_overview": [
                {"table": t, "description": Config.TABLE_DESCRIPTIONS[t]}
                for t in sorted(Config.ALLOWED_TABLES)
            ],
            "highlights": [
                f"{top_model['Car_Model']} leads fleet average State of Health at {clean_float(top_model['avg_soh'], 2)}%."
                if top_model
                else "",
                (
                    f"{lfp_vs_nmc[0]['Battery_Type']} packs average {clean_float(lfp_vs_nmc[0]['avg_soh'], 2)}% SoH "
                    f"({lfp_vs_nmc[0]['count']:,} records) vs {clean_float(lfp_vs_nmc[1]['avg_soh'], 2)}% for "
                    f"{lfp_vs_nmc[1]['Battery_Type']} ({lfp_vs_nmc[1]['count']:,} records)."
                )
                if len(lfp_vs_nmc) >= 2
                else "",
                f"Real-world EV range averages {clean_float(rng['avg_real_world_range_km'], 2)} km vs {clean_float(rng['avg_arai_range_km'], 2)} km ARAI certified (avg {clean_float(range_gap_pct, 2)}% gap).",
                f"{int(chg['total_charging_sessions']):,} ACN charging sessions delivered {clean_float(chg['total_kwh_delivered'], 1):,} kWh across {int(chg['distinct_stations'])} stations.",
            ],
        }
    )


@overview_bp.get("/battery-status")
def get_overview_battery_status():
    """Return battery status breakdown and battery type comparison."""
    rows = fetch_all(
        """
        SELECT
            Battery_Status AS status,
            COUNT(*) AS count,
            AVG(SoH_Percent) AS avg_soh,
            MIN(SoH_Percent) AS min_soh,
            MAX(SoH_Percent) AS max_soh,
            AVG(Total_Charging_Cycles) AS avg_cycles
        FROM battery_data
        GROUP BY Battery_Status
        ORDER BY count DESC
        """
    )
    total = sum(r["count"] for r in rows) or 1
    for r in rows:
        r["percentage"] = clean_float((r["count"] / total) * 100, 2)
        r["avg_soh"] = clean_float(r["avg_soh"], 2)
        r["min_soh"] = clean_float(r["min_soh"], 2)
        r["max_soh"] = clean_float(r["max_soh"], 2)
        r["avg_cycles"] = clean_float(r["avg_cycles"], 1)

    by_type = fetch_all(
        """
        SELECT
            Battery_Type AS battery_type,
            COUNT(*) AS count,
            AVG(SoH_Percent) AS avg_soh,
            AVG(Battery_Capacity_kWh) AS avg_capacity_kwh
        FROM battery_data
        GROUP BY Battery_Type
        ORDER BY avg_soh DESC
        """
    )
    for t in by_type:
        t["avg_soh"] = clean_float(t["avg_soh"], 2)
        t["avg_capacity_kwh"] = clean_float(t["avg_capacity_kwh"], 2)

    return jsonify({"statuses": rows, "by_type": by_type})


@overview_bp.get("/health-distribution")
def get_overview_health_distribution():
    """Return SoH_Percent distribution histogram bins and summary stats."""
    rows = fetch_all(
        """
        SELECT
            CASE
                WHEN SoH_Percent < 85 THEN '< 85%'
                WHEN SoH_Percent < 90 THEN '85–90%'
                WHEN SoH_Percent < 93 THEN '90–93%'
                WHEN SoH_Percent < 96 THEN '93–96%'
                WHEN SoH_Percent < 98 THEN '96–98%'
                ELSE '98–100%'
            END AS bucket,
            CASE
                WHEN SoH_Percent < 85 THEN 1
                WHEN SoH_Percent < 90 THEN 2
                WHEN SoH_Percent < 93 THEN 3
                WHEN SoH_Percent < 96 THEN 4
                WHEN SoH_Percent < 98 THEN 5
                ELSE 6
            END AS sort_order,
            COUNT(*) AS count,
            AVG(SoH_Percent) AS avg_soh
        FROM battery_data
        GROUP BY bucket, sort_order
        ORDER BY sort_order
        """
    )
    for r in rows:
        r["avg_soh"] = clean_float(r["avg_soh"], 2)

    stats = fetch_one(
        """
        SELECT
            MIN(SoH_Percent) AS min_soh,
            MAX(SoH_Percent) AS max_soh,
            AVG(SoH_Percent) AS avg_soh
        FROM battery_data
        """
    )
    return jsonify(
        {
            "bins": rows,
            "summary": {
                "min_soh": clean_float(stats["min_soh"], 2),
                "max_soh": clean_float(stats["max_soh"], 2),
                "avg_soh": clean_float(stats["avg_soh"], 2),
            },
        }
    )


@overview_bp.get("/model-comparison")
def get_overview_model_comparison():
    """Return model-level battery comparison and monthly charging overview."""
    models = fetch_all(
        """
        SELECT
            Car_Model AS model,
            COUNT(*) AS count,
            AVG(SoH_Percent) AS avg_soh,
            AVG(Battery_Capacity_kWh) AS avg_capacity_kwh,
            AVG(Total_Charging_Cycles) AS avg_cycles,
            AVG(Internal_Resistance_Ohm) AS avg_resistance_ohm,
            AVG(Vehicle_Age_Months) AS avg_age_months
        FROM battery_data
        GROUP BY Car_Model
        ORDER BY avg_soh DESC
        """
    )
    for m in models:
        m["avg_soh"] = clean_float(m["avg_soh"], 2)
        m["avg_capacity_kwh"] = clean_float(m["avg_capacity_kwh"], 2)
        m["avg_cycles"] = clean_float(m["avg_cycles"], 1)
        m["avg_resistance_ohm"] = clean_float(m["avg_resistance_ohm"], 4)
        m["avg_age_months"] = clean_float(m["avg_age_months"], 1)

    charging_monthly = fetch_all(
        """
        SELECT
            SUBSTR(connectionTime, 1, 7) AS month,
            COUNT(*) AS sessions,
            SUM(kWhDelivered) AS total_kwh,
            AVG(kWhDelivered) AS avg_kwh
        FROM charging_sessions
        GROUP BY month
        ORDER BY month
        """
    )
    for c in charging_monthly:
        c["total_kwh"] = clean_float(c["total_kwh"], 1)
        c["avg_kwh"] = clean_float(c["avg_kwh"], 2)

    return jsonify({"models": models, "charging_overview": charging_monthly})

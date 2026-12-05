"""Charging session and user-input analysis API routes."""

from datetime import datetime
from flask import Blueprint, jsonify, request
import pandas as pd

from database import fetch_all, fetch_one, read_dataframe
from utils.analytics import build_in_clause, clean_float, parse_multi_param

charging_bp = Blueprint("charging", __name__, url_prefix="/api/charging")


def _validate_iso_date(value: str | None) -> str | None:
    if not value:
        return None
    try:
        datetime.strptime(value, "%Y-%m-%d")
    except ValueError as exc:
        raise ValueError(f"Invalid date format (expected YYYY-MM-DD): {value}") from exc
    return value


def _build_charging_where(table_alias: str = "") -> tuple[str, list[str], dict[str, object]]:
    """Build parameterized WHERE clause with optional explicit SQL table alias."""
    clauses = []
    params: list[str] = []
    applied: dict[str, object] = {}

    prefix = f"{table_alias}." if table_alias else ""
    start_date = _validate_iso_date(request.args.get("start_date"))
    end_date = _validate_iso_date(request.args.get("end_date"))
    stations = parse_multi_param(request.args.get("station_id"))

    if start_date:
        clauses.append(f"SUBSTR({prefix}connectionTime, 1, 10) >= ?")
        params.append(start_date)
        applied["start_date"] = start_date
    if end_date:
        clauses.append(f"SUBSTR({prefix}connectionTime, 1, 10) <= ?")
        params.append(end_date)
        applied["end_date"] = end_date
    if stations:
        clause, p = build_in_clause("stationID", stations, table_alias=table_alias)
        clauses.append(clause)
        params.extend(p)
        applied["station_id"] = stations

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    return where_sql, params, applied


@charging_bp.get("/summary")
def get_charging_summary():
    """Return charging session KPIs, median/mean durations, data-quality counts, and deduplicated session-level user inputs."""
    try:
        where_sql, params, applied = _build_charging_where()
    except ValueError as err:
        return jsonify({"error": str(err)}), 400

    sess = fetch_one(
        f"""
        SELECT
            COUNT(*) AS total_sessions,
            COUNT(DISTINCT stationID) AS distinct_stations,
            COUNT(DISTINCT spaceID) AS distinct_spaces,
            SUM(kWhDelivered) AS total_kwh_delivered,
            AVG(kWhDelivered) AS avg_kwh_delivered,
            MIN(kWhDelivered) AS min_kwh_delivered,
            MAX(kWhDelivered) AS max_kwh_delivered,
            AVG(connection_duration_min) AS avg_connection_duration_min,
            MIN(connection_duration_min) AS min_connection_duration_min,
            MAX(connection_duration_min) AS max_connection_duration_min,
            SUM(CASE WHEN doneChargingTime IS NOT NULL THEN 1 ELSE 0 END) AS sessions_with_done_charging,
            SUM(CASE WHEN doneChargingTime IS NULL THEN 1 ELSE 0 END) AS missing_done_charging_count,
            SUM(CASE WHEN userID IS NULL THEN 1 ELSE 0 END) AS missing_user_id_count,
            MIN(SUBSTR(connectionTime, 1, 10)) AS min_date,
            MAX(SUBSTR(connectionTime, 1, 10)) AS max_date
        FROM charging_sessions
        {where_sql}
        """,
        params,
    )

    # Compute plug-in median and active charging mean/median (excluding negative timestamp anomalies)
    df_dur = read_dataframe(
        f"""
        SELECT connectionTime, doneChargingTime, connection_duration_min
        FROM charging_sessions
        {where_sql}
        """,
        params,
    )

    median_connection_min = None
    avg_active_charging_min = None
    median_active_charging_min = None
    excluded_negative_active_count = 0
    valid_active_count = 0

    if not df_dur.empty:
        conn_dur = pd.to_numeric(df_dur["connection_duration_min"], errors="coerce").dropna()
        if not conn_dur.empty:
            median_connection_min = clean_float(conn_dur.median(), 1)

        done_rows = df_dur[df_dur["doneChargingTime"].notna()]
        if not done_rows.empty:
            conn_ts = pd.to_datetime(done_rows["connectionTime"], errors="coerce", utc=True)
            done_ts = pd.to_datetime(done_rows["doneChargingTime"], errors="coerce", utc=True)
            active_min = ((done_ts - conn_ts).dt.total_seconds() / 60.0).dropna()
            excluded_negative_active_count = int((active_min < 0).sum())
            valid_active = active_min[active_min >= 0]
            valid_active_count = int(len(valid_active))
            if not valid_active.empty:
                avg_active_charging_min = clean_float(valid_active.mean(), 1)
                median_active_charging_min = clean_float(valid_active.median(), 1)

    # Aggregate user inputs cleanly per sessionID after removing exact duplicate rows
    ui_raw_cnt = fetch_one(
        f"""
        SELECT COUNT(*) AS raw_cnt
        FROM charging_user_inputs ui
        WHERE ui.sessionID IN (SELECT sessionID FROM charging_sessions {where_sql})
        """,
        params,
    )
    ui_dedup_cnt = fetch_one(
        f"""
        SELECT COUNT(*) AS dedup_cnt
        FROM (
            SELECT DISTINCT *
            FROM charging_user_inputs
        ) ui
        WHERE ui.sessionID IN (SELECT sessionID FROM charging_sessions {where_sql})
        """,
        params,
    )
    ui_agg = fetch_one(
        f"""
        WITH dedup_inputs AS (
            SELECT DISTINCT
                sessionID,
                WhPerMile,
                kWhRequested,
                milesRequested,
                minutesAvailable,
                modifiedAt,
                paymentRequired,
                requestedDeparture,
                userID
            FROM charging_user_inputs
        ),
        per_session_input AS (
            SELECT
                sessionID,
                AVG(kWhRequested) AS kwh_requested,
                AVG(milesRequested) AS miles_requested,
                AVG(WhPerMile) AS wh_per_mile,
                AVG(minutesAvailable) AS minutes_available,
                MAX(paymentRequired) AS payment_required
            FROM dedup_inputs
            WHERE sessionID IN (SELECT sessionID FROM charging_sessions {where_sql})
            GROUP BY sessionID
        )
        SELECT
            COUNT(*) AS sessions_with_user_inputs,
            (SELECT COUNT(DISTINCT userID) FROM dedup_inputs WHERE sessionID IN (SELECT sessionID FROM charging_sessions {where_sql})) AS distinct_users,
            AVG(kwh_requested) AS avg_kwh_requested,
            AVG(miles_requested) AS avg_miles_requested,
            AVG(wh_per_mile) AS avg_wh_per_mile,
            AVG(minutes_available) AS avg_minutes_available,
            SUM(CASE WHEN payment_required = 1 THEN 1 ELSE 0 END) AS payment_required_sessions
        FROM per_session_input
        """,
        [*params, *params],
    )

    raw_input_records = int(ui_raw_cnt["raw_cnt"] or 0)
    dedup_input_records = int(ui_dedup_cnt["dedup_cnt"] or 0)
    exact_duplicate_input_rows = raw_input_records - dedup_input_records

    stations = [r["v"] for r in fetch_all("SELECT DISTINCT stationID AS v FROM charging_sessions ORDER BY v")]
    date_bounds = fetch_one(
        "SELECT MIN(SUBSTR(connectionTime, 1, 10)) AS min_date, MAX(SUBSTR(connectionTime, 1, 10)) AS max_date FROM charging_sessions"
    )

    return jsonify(
        {
            "applied_filters": applied,
            "summary": {
                "total_sessions": int(sess["total_sessions"] or 0),
                "distinct_stations": int(sess["distinct_stations"] or 0),
                "distinct_spaces": int(sess["distinct_spaces"] or 0),
                "total_kwh_delivered": clean_float(sess["total_kwh_delivered"], 2),
                "avg_kwh_delivered": clean_float(sess["avg_kwh_delivered"], 2),
                "min_kwh_delivered": clean_float(sess["min_kwh_delivered"], 3),
                "max_kwh_delivered": clean_float(sess["max_kwh_delivered"], 2),
                "avg_connection_duration_min": clean_float(sess["avg_connection_duration_min"], 1),
                "median_connection_duration_min": median_connection_min,
                "avg_connection_duration_hrs": clean_float((sess["avg_connection_duration_min"] or 0) / 60.0, 2)
                if sess["avg_connection_duration_min"] is not None
                else None,
                "avg_active_charging_duration_min": avg_active_charging_min,
                "median_active_charging_duration_min": median_active_charging_min,
                "valid_active_charging_sessions": valid_active_count,
                "excluded_negative_active_duration_count": excluded_negative_active_count,
                "sessions_with_done_charging": int(sess["sessions_with_done_charging"] or 0),
                "missing_done_charging_count": int(sess["missing_done_charging_count"] or 0),
                "missing_user_id_count": int(sess["missing_user_id_count"] or 0),
                "min_date": sess["min_date"],
                "max_date": sess["max_date"],
            },
            "user_inputs_summary": {
                "total_user_input_records": raw_input_records,
                "deduplicated_user_input_records": dedup_input_records,
                "exact_duplicate_input_rows": exact_duplicate_input_rows,
                "sessions_with_user_inputs": int(ui_agg["sessions_with_user_inputs"] or 0),
                "distinct_users": int(ui_agg["distinct_users"] or 0),
                "avg_kwh_requested": clean_float(ui_agg["avg_kwh_requested"], 2),
                "avg_miles_requested": clean_float(ui_agg["avg_miles_requested"], 1),
                "avg_wh_per_mile": clean_float(ui_agg["avg_wh_per_mile"], 1),
                "avg_minutes_available": clean_float(ui_agg["avg_minutes_available"], 1),
                "payment_required_count": int(ui_agg["payment_required_sessions"] or 0),
                "aggregation_level": "per_session_deduplicated",
            },
            "filters": {
                "stations": stations,
                "min_date": date_bounds["min_date"],
                "max_date": date_bounds["max_date"],
            },
            "data_quality_note": (
                "connection_duration_min measures total plug-in duration (disconnectTime - connectionTime), NOT active charging time. "
                "Active charging duration excludes sessions with missing doneChargingTime or negative timestamp inversions (doneChargingTime < connectionTime). "
                "User input averages are deduplicated and aggregated per sessionID to prevent duplicate input rows from inflating session-level metrics."
            ),
        }
    )


@charging_bp.get("/station-analysis")
def get_station_analysis():
    """Return station-level session counts, delivered kWh, and connection duration."""
    try:
        where_sql, params, applied = _build_charging_where()
    except ValueError as err:
        return jsonify({"error": str(err)}), 400

    rows = fetch_all(
        f"""
        SELECT
            stationID AS station_id,
            spaceID AS space_id,
            COUNT(*) AS sessions,
            SUM(kWhDelivered) AS total_kwh,
            AVG(kWhDelivered) AS avg_kwh,
            AVG(connection_duration_min) AS avg_connection_duration_min,
            SUM(CASE WHEN doneChargingTime IS NOT NULL THEN 1 ELSE 0 END) AS done_charging_present
        FROM charging_sessions
        {where_sql}
        GROUP BY stationID, spaceID
        ORDER BY sessions DESC
        """,
        params,
    )
    for r in rows:
        r["total_kwh"] = clean_float(r["total_kwh"], 2)
        r["avg_kwh"] = clean_float(r["avg_kwh"], 2)
        r["avg_connection_duration_min"] = clean_float(r["avg_connection_duration_min"], 1)

    return jsonify(
        {
            "applied_filters": applied,
            "total_stations": len(rows),
            "top_stations": rows[:15],
            "stations": rows,
        }
    )


@charging_bp.get("/patterns")
def get_charging_patterns():
    """Return monthly trends, local-hour arrival patterns, duration bins, and requested vs delivered energy."""
    try:
        where_sql, params, applied = _build_charging_where()
        cs_where_sql, cs_params, _ = _build_charging_where(table_alias="cs")
    except ValueError as err:
        return jsonify({"error": str(err)}), 400

    df = read_dataframe(
        f"""
        SELECT
            sessionID,
            connectionTime,
            doneChargingTime,
            kWhDelivered,
            connection_duration_min
        FROM charging_sessions
        {where_sql}
        """,
        params,
    )

    if df.empty:
        return jsonify(
            {
                "applied_filters": applied,
                "monthly": [],
                "hourly": [],
                "duration_bins": [],
                "energy_bins": [],
                "user_input_comparison": [],
            }
        )

    conn_utc = pd.to_datetime(df["connectionTime"], errors="coerce", utc=True)
    conn_local = conn_utc.dt.tz_convert("America/Los_Angeles")
    df["month"] = conn_local.dt.strftime("%Y-%m")
    df["local_hour"] = conn_local.dt.hour

    monthly_df = (
        df.groupby("month", as_index=False)
        .agg(
            sessions=("sessionID", "count"),
            total_kwh=("kWhDelivered", "sum"),
            avg_kwh=("kWhDelivered", "mean"),
            avg_connection_min=("connection_duration_min", "mean"),
        )
        .sort_values("month")
    )
    monthly = [
        {
            "month": r.month,
            "sessions": int(r.sessions),
            "total_kwh": clean_float(r.total_kwh, 1),
            "avg_kwh": clean_float(r.avg_kwh, 2),
            "avg_connection_min": clean_float(r.avg_connection_min, 1),
        }
        for r in monthly_df.itertuples(index=False)
    ]

    hourly_df = (
        df.groupby("local_hour", as_index=False)
        .agg(sessions=("sessionID", "count"), avg_kwh=("kWhDelivered", "mean"))
        .sort_values("local_hour")
    )
    hourly = [
        {
            "hour": int(r.local_hour),
            "label": f"{int(r.local_hour):02d}:00",
            "sessions": int(r.sessions),
            "avg_kwh": clean_float(r.avg_kwh, 2),
        }
        for r in hourly_df.itertuples(index=False)
    ]

    dur_bins_sql = fetch_all(
        f"""
        SELECT
            CASE
                WHEN connection_duration_min < 60 THEN '< 1 hr'
                WHEN connection_duration_min < 180 THEN '1–3 hrs'
                WHEN connection_duration_min < 360 THEN '3–6 hrs'
                WHEN connection_duration_min < 540 THEN '6–9 hrs'
                WHEN connection_duration_min < 720 THEN '9–12 hrs'
                ELSE '12+ hrs'
            END AS bucket,
            CASE
                WHEN connection_duration_min < 60 THEN 1
                WHEN connection_duration_min < 180 THEN 2
                WHEN connection_duration_min < 360 THEN 3
                WHEN connection_duration_min < 540 THEN 4
                WHEN connection_duration_min < 720 THEN 5
                ELSE 6
            END AS sort_order,
            COUNT(*) AS count
        FROM charging_sessions
        {where_sql}
        GROUP BY bucket, sort_order
        ORDER BY sort_order
        """,
        params,
    )

    energy_bins_sql = fetch_all(
        f"""
        SELECT
            CASE
                WHEN kWhDelivered < 5 THEN '< 5 kWh'
                WHEN kWhDelivered < 10 THEN '5–10 kWh'
                WHEN kWhDelivered < 20 THEN '10–20 kWh'
                WHEN kWhDelivered < 35 THEN '20–35 kWh'
                ELSE '35+ kWh'
            END AS bucket,
            CASE
                WHEN kWhDelivered < 5 THEN 1
                WHEN kWhDelivered < 10 THEN 2
                WHEN kWhDelivered < 20 THEN 3
                WHEN kWhDelivered < 35 THEN 4
                ELSE 5
            END AS sort_order,
            COUNT(*) AS count
        FROM charging_sessions
        {where_sql}
        GROUP BY bucket, sort_order
        ORDER BY sort_order
        """,
        params,
    )

    ui_comp = fetch_all(
        f"""
        WITH dedup_inputs AS (
            SELECT DISTINCT
                sessionID,
                WhPerMile,
                kWhRequested,
                milesRequested,
                minutesAvailable,
                modifiedAt,
                paymentRequired,
                requestedDeparture,
                userID
            FROM charging_user_inputs
        ),
        per_session_input AS (
            SELECT
                sessionID,
                AVG(kWhRequested) AS kwh_requested,
                AVG(milesRequested) AS miles_requested,
                AVG(WhPerMile) AS wh_per_mile
            FROM dedup_inputs
            GROUP BY sessionID
        )
        SELECT
            CASE
                WHEN psi.kwh_requested < 10 THEN '< 10 kWh req'
                WHEN psi.kwh_requested < 20 THEN '10–20 kWh req'
                WHEN psi.kwh_requested < 35 THEN '20–35 kWh req'
                WHEN psi.kwh_requested < 50 THEN '35–50 kWh req'
                ELSE '50+ kWh req'
            END AS bucket,
            CASE
                WHEN psi.kwh_requested < 10 THEN 1
                WHEN psi.kwh_requested < 20 THEN 2
                WHEN psi.kwh_requested < 35 THEN 3
                WHEN psi.kwh_requested < 50 THEN 4
                ELSE 5
            END AS sort_order,
            COUNT(*) AS sessions,
            AVG(psi.kwh_requested) AS avg_kwh_requested,
            AVG(cs.kWhDelivered) AS avg_kwh_delivered
        FROM charging_sessions cs
        INNER JOIN per_session_input psi ON cs.sessionID = psi.sessionID
        {cs_where_sql}
        GROUP BY bucket, sort_order
        ORDER BY sort_order
        """,
        cs_params,
    )
    for row in ui_comp:
        row["avg_kwh_requested"] = clean_float(row["avg_kwh_requested"], 2)
        row["avg_kwh_delivered"] = clean_float(row["avg_kwh_delivered"], 2)

    return jsonify(
        {
            "applied_filters": applied,
            "timezone_note": "Arrival hours and monthly buckets are converted from UTC to America/Los_Angeles (the site timezone).",
            "monthly": monthly,
            "hourly": hourly,
            "duration_bins": dur_bins_sql,
            "energy_bins": energy_bins_sql,
            "user_input_comparison": ui_comp,
        }
    )

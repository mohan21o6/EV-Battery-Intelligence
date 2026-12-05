"""Interactive Data Explorer API routes with strict table/column allowlists."""

import csv
import io
from flask import Blueprint, Response, jsonify, request

from config import Config
from database import fetch_all, fetch_one, get_ro_connection, get_table_columns, validate_table_name
from utils.analytics import sanitize_csv_cell

explorer_bp = Blueprint("explorer", __name__, url_prefix="/api/explorer")


def _validate_column(table_name: str, col_name: str | None) -> str | None:
    if not col_name:
        return None
    valid_cols = {c["name"] for c in get_table_columns(table_name)}
    if col_name not in valid_cols:
        raise ValueError(f"Invalid column {col_name!r} for table {table_name!r}")
    return col_name


def _build_explorer_where(
    table_name: str,
    columns: list[dict],
    search: str | None,
    filter_col: str | None,
    filter_val: str | None,
) -> tuple[str, list[str]]:
    clauses: list[str] = []
    params: list[str] = []

    if filter_col and filter_val not in (None, ""):
        safe_col = _validate_column(table_name, filter_col)
        clauses.append(f'CAST("{safe_col}" AS TEXT) LIKE ?')
        params.append(f"%{filter_val.strip()}%")

    if search and search.strip():
        term = f"%{search.strip()}%"
        or_parts = [f'CAST("{c["name"]}" AS TEXT) LIKE ?' for c in columns]
        clauses.append("(" + " OR ".join(or_parts) + ")")
        params.extend([term] * len(columns))

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    return where_sql, params


@explorer_bp.get("/tables")
def list_tables():
    """Return allowlisted tables with exact row and column counts."""
    tables = []
    for tname in sorted(Config.ALLOWED_TABLES):
        cnt = fetch_one(f'SELECT COUNT(*) AS row_count FROM "{tname}"')
        cols = get_table_columns(tname)
        tables.append(
            {
                "name": tname,
                "row_count": int(cnt["row_count"]),
                "column_count": len(cols),
                "description": Config.TABLE_DESCRIPTIONS.get(tname, ""),
            }
        )
    return jsonify({"tables": tables})


@explorer_bp.get("/schema")
def get_schema():
    """Return column names, types, and null counts for a selected table."""
    table_name = request.args.get("table", "battery_data")
    try:
        safe_table = validate_table_name(table_name)
    except ValueError as err:
        return jsonify({"error": str(err)}), 400

    cols = get_table_columns(safe_table)
    total_row = fetch_one(f'SELECT COUNT(*) AS cnt FROM "{safe_table}"')
    total_rows = int(total_row["cnt"])

    with get_ro_connection() as conn:
        for col in cols:
            cname = col["name"]
            nulls = conn.execute(f'SELECT COUNT(*) FROM "{safe_table}" WHERE "{cname}" IS NULL').fetchone()[0]
            col["null_count"] = int(nulls)
            col["non_null_count"] = total_rows - int(nulls)

    return jsonify({"table": safe_table, "total_rows": total_rows, "columns": cols})


@explorer_bp.get("/data")
def get_data():
    """Return paginated, filtered, and sorted records for an allowlisted table."""
    table_name = request.args.get("table", "battery_data")
    try:
        safe_table = validate_table_name(table_name)
        page = max(1, int(request.args.get("page", 1)))
        page_size = max(1, min(int(request.args.get("page_size", 25)), 100))
    except ValueError as err:
        return jsonify({"error": str(err)}), 400

    search = request.args.get("search", "")
    filter_col = request.args.get("filter_col", "")
    filter_val = request.args.get("filter_val", "")
    sort_by = request.args.get("sort_by", "")
    sort_dir = request.args.get("sort_dir", "asc").lower()
    if sort_dir not in ("asc", "desc"):
        return jsonify({"error": "sort_dir must be 'asc' or 'desc'"}), 400

    cols = get_table_columns(safe_table)
    try:
        where_sql, params = _build_explorer_where(safe_table, cols, search, filter_col, filter_val)
        safe_sort = _validate_column(safe_table, sort_by) if sort_by else None
    except ValueError as err:
        return jsonify({"error": str(err)}), 400

    order_sql = f'ORDER BY "{safe_sort}" {sort_dir.upper()}' if safe_sort else ""
    total_filtered = fetch_one(f'SELECT COUNT(*) AS cnt FROM "{safe_table}" {where_sql}', params)["cnt"]
    total_pages = max(1, (total_filtered + page_size - 1) // page_size)
    offset = (page - 1) * page_size

    rows = fetch_all(
        f'SELECT * FROM "{safe_table}" {where_sql} {order_sql} LIMIT ? OFFSET ?',
        [*params, page_size, offset],
    )

    return jsonify(
        {
            "table": safe_table,
            "columns": cols,
            "rows": rows,
            "pagination": {
                "page": page,
                "page_size": page_size,
                "total_filtered": int(total_filtered),
                "total_pages": int(total_pages),
            },
        }
    )


@explorer_bp.get("/export")
def export_csv():
    """Export filtered and sorted records for an allowlisted table as CSV."""
    table_name = request.args.get("table", "battery_data")
    try:
        safe_table = validate_table_name(table_name)
    except ValueError as err:
        return jsonify({"error": str(err)}), 400

    search = request.args.get("search", "")
    filter_col = request.args.get("filter_col", "")
    filter_val = request.args.get("filter_val", "")
    sort_by = request.args.get("sort_by", "")
    sort_dir = request.args.get("sort_dir", "asc").lower()
    if sort_dir not in ("asc", "desc"):
        return jsonify({"error": "sort_dir must be 'asc' or 'desc'"}), 400

    cols = get_table_columns(safe_table)
    try:
        where_sql, params = _build_explorer_where(safe_table, cols, search, filter_col, filter_val)
        safe_sort = _validate_column(safe_table, sort_by) if sort_by else None
    except ValueError as err:
        return jsonify({"error": str(err)}), 400

    order_sql = f'ORDER BY "{safe_sort}" {sort_dir.upper()}' if safe_sort else ""
    rows = fetch_all(f'SELECT * FROM "{safe_table}" {where_sql} {order_sql}', params)

    col_names = [c["name"] for c in cols]
    buf = io.StringIO()
    writer = csv.DictWriter(buf, fieldnames=col_names)
    writer.writeheader()
    for row in rows:
        writer.writerow({k: sanitize_csv_cell(v) for k, v in row.items()})

    return Response(
        buf.getvalue(),
        mimetype="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{safe_table}_export.csv"'},
    )

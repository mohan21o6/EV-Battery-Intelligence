"""Read-only SQLite database access helpers."""

import sqlite3
from contextlib import contextmanager
from pathlib import Path
from typing import Any, Iterable

import pandas as pd

from config import Config


class DatabaseError(Exception):
    """Raised when a database path, schema, or query operation fails."""


def get_db_path() -> Path:
    """Return resolved database path and ensure it exists."""
    db_path = Config.DB_PATH
    if not db_path.exists():
        raise DatabaseError(f"SQLite database not found at {db_path}")
    return db_path


@contextmanager
def get_ro_connection():
    """Yield a strict read-only SQLite connection (`mode=ro`) with Row factory."""
    db_path = get_db_path()
    uri = f"file:{db_path.as_posix()}?mode=ro"
    conn = sqlite3.connect(uri, uri=True, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
    finally:
        conn.close()


def fetch_all(query: str, params: Iterable[Any] = ()) -> list[dict[str, Any]]:
    """Execute a parameterized SELECT query and return a list of dicts."""
    with get_ro_connection() as conn:
        rows = conn.execute(query, tuple(params)).fetchall()
        return [dict(row) for row in rows]


def fetch_one(query: str, params: Iterable[Any] = ()) -> dict[str, Any] | None:
    """Execute a parameterized SELECT query and return a single dict or None."""
    with get_ro_connection() as conn:
        row = conn.execute(query, tuple(params)).fetchone()
        return dict(row) if row is not None else None


def read_dataframe(query: str, params: Iterable[Any] = ()) -> pd.DataFrame:
    """Load a parameterized SELECT query into a Pandas DataFrame via read-only connection."""
    with get_ro_connection() as conn:
        return pd.read_sql_query(query, conn, params=tuple(params))


def validate_table_name(table_name: str) -> str:
    """Validate table name against the strict allowlist."""
    if not table_name or table_name not in Config.ALLOWED_TABLES:
        raise ValueError(f"Unsupported or unknown table: {table_name!r}")
    return table_name


def get_table_columns(table_name: str) -> list[dict[str, Any]]:
    """Return column metadata for an allowlisted table."""
    safe_table = validate_table_name(table_name)
    with get_ro_connection() as conn:
        rows = conn.execute(f'PRAGMA table_info("{safe_table}")').fetchall()
        return [
            {
                "cid": r["cid"],
                "name": r["name"],
                "type": r["type"] or "TEXT",
                "notnull": bool(r["notnull"]),
                "pk": bool(r["pk"]),
            }
            for r in rows
        ]


import sqlite3
import pandas as pd
from pathlib import Path

PROJECT_DIR = Path(__file__).resolve().parent.parent

DB_PATH = PROJECT_DIR / "database" / "ev_analysis.db"
OUTPUT_DIR = PROJECT_DIR / "tableau_data"

OUTPUT_DIR.mkdir(exist_ok=True)

tables = [
    "battery_data",
    "range_data",
    "ev_specs",
    "charging_sessions",
    "charging_user_inputs"
]

connection = sqlite3.connect(DB_PATH)

try:
    for table in tables:
        df = pd.read_sql_query(
            f'SELECT * FROM "{table}"',
            connection
        )

        output_file = OUTPUT_DIR / f"{table}.csv"
        df.to_csv(output_file, index=False)

        print(f"Exported {table}: {len(df)} rows")

    print("\nAll tables exported successfully!")

finally:
    connection.close()

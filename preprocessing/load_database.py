
import sqlite3
import pandas as pd
from pathlib import Path

# Project folders
PROJECT_DIR = Path(__file__).resolve().parent.parent
DATASET_DIR = PROJECT_DIR / "datasets"
DATABASE_DIR = PROJECT_DIR / "database"

# Create database folder if it doesn't exist
DATABASE_DIR.mkdir(exist_ok=True)

# Database file
DB_PATH = DATABASE_DIR / "ev_analysis.db"

# CSV files and their SQLite table names
files = {
    "cleaned_battery_data.csv": "battery_data",
    "cleaned_range_data.csv": "range_data",
    "cleaned_ev_specs.csv": "ev_specs",
    "cleaned_charging_sessions.csv": "charging_sessions",
    "cleaned_charging_user_inputs.csv": "charging_user_inputs"
}

# Connect to SQLite database
connection = sqlite3.connect(DB_PATH)

try:
    for csv_file, table_name in files.items():

        file_path = DATASET_DIR / csv_file

        print(f"\nLoading: {csv_file}")

        df = pd.read_csv(file_path, low_memory=False)

        df.to_sql(
            table_name,
            connection,
            if_exists="replace",
            index=False
        )

        print(f"Successfully loaded {len(df)} rows into {table_name}")

    print("\nAll datasets loaded successfully!")

finally:
    connection.close()


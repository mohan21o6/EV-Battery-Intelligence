
import json
from pathlib import Path

import pandas as pd

# Project folders
PROJECT_DIR = Path(__file__).resolve().parent.parent
DATASET_DIR = PROJECT_DIR / "datasets"


def inspect_csv(file_name):
    file_path = DATASET_DIR / file_name

    print("\n" + "=" * 60)
    print(f"DATASET: {file_name}")
    print("=" * 60)

    df = pd.read_csv(file_path)

    print("Rows:", len(df))
    print("Columns:", len(df.columns))
    print("\nColumn names:")
    print(df.columns.tolist())

    print("\nMissing values:")
    print(df.isnull().sum())

    print("\nDuplicate rows:", df.duplicated().sum())


def inspect_ev_json():
    file_path = DATASET_DIR / "ev_specifications.json"

    with open(file_path, "r", encoding="utf-8") as file:
        data = json.load(file)

    models = data["models"]
    df = pd.json_normalize(models)

    print("\n" + "=" * 60)
    print("DATASET: ev_specifications.json")
    print("=" * 60)

    print("Vehicle records:", len(df))
    print("Columns:", len(df.columns))
    print("\nColumn names:")
    print(df.columns.tolist())

    print("\nMissing values:")
    print(df.isnull().sum())


def inspect_charging_json():
    file_path = DATASET_DIR / "acndata_sessions.json"

    with open(file_path, "r", encoding="utf-8") as file:
        data = json.load(file)

    sessions = data["_items"]
    df = pd.json_normalize(sessions)

    print("\n" + "=" * 60)
    print("DATASET: acndata_sessions.json")
    print("=" * 60)

    print("Charging sessions:", len(df))
    print("Columns:", len(df.columns))
    print("\nColumn names:")
    print(df.columns.tolist())

    print("\nMissing values:")
    print(df.isnull().sum())

    print("\nDuplicate session IDs:", df["sessionID"].duplicated().sum())


if __name__ == "__main__":
    inspect_csv("ev_battery_degradation_v1.csv")
    inspect_csv("india_ev_range_dataset.csv")
    inspect_ev_json()
    inspect_charging_json()

    print("\nAll four datasets inspected successfully!")

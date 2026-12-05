
import json
from pathlib import Path
import pandas as pd

# Locate project folders
PROJECT_DIR = Path(__file__).resolve().parent.parent
DATASET_DIR = PROJECT_DIR / "datasets"

# Read original JSON file
input_file = DATASET_DIR / "ev_specifications.json"

with open(input_file, "r", encoding="utf-8") as file:
    data = json.load(file)

# Extract vehicle records and flatten nested fields
df = pd.json_normalize(data["models"])

print("Original vehicle records:", len(df))
print("Original columns:", len(df.columns))

# Remove duplicate vehicle records using their unique ID
if "id" in df.columns:
    df = df.drop_duplicates(subset=["id"])

# Convert important numeric fields
numeric_columns = [
    "modelYear",
    "msrp",
    "battery.usableKwh",
    "battery.warrantyYears",
    "battery.warrantyMiles",
    "range.epaMiles",
    "performance.horsepowerHp",
    "performance.zeroTo60Sec",
    "performance.topSpeedMph",
    "charging.maxDcKw",
    "charging.level2Kw"
]

for column in numeric_columns:
    if column in df.columns:
        df[column] = pd.to_numeric(df[column], errors="coerce")

# Report missing values
print("\nMissing values in important columns:")

for column in numeric_columns:
    if column in df.columns:
        print(column, ":", df[column].isnull().sum())

# Save cleaned data separately
output_file = DATASET_DIR / "cleaned_ev_specs.csv"
df.to_csv(output_file, index=False)

print("\nEV specifications processing completed!")
print("Final records:", len(df))
print("Final columns:", len(df.columns))
print("Saved to:", output_file)

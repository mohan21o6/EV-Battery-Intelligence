
from pathlib import Path
import pandas as pd

# Locate project and dataset folders
PROJECT_DIR = Path(__file__).resolve().parent.parent
DATASET_DIR = PROJECT_DIR / "datasets"

# Read original battery dataset
input_file = DATASET_DIR / "ev_battery_degradation_v1.csv"

df = pd.read_csv(input_file)

print("Original dataset shape:", df.shape)

# Remove duplicate rows
df = df.drop_duplicates()

# Check required columns
required_columns = [
    "Vehicle_ID",
    "Battery_Capacity_kWh",
    "Total_Charging_Cycles",
    "SoH_Percent",
    "Battery_Status"
]

print("\nChecking required columns:")

for column in required_columns:
    if column in df.columns:
        print(column, "- Available")
    else:
        print(column, "- Missing")

# Check numeric values
numeric_columns = [
    "Battery_Capacity_kWh",
    "Vehicle_Age_Months",
    "Total_Charging_Cycles",
    "Avg_Temperature_C",
    "Fast_Charge_Ratio",
    "Avg_Discharge_Rate_C",
    "Internal_Resistance_Ohm",
    "SoH_Percent"
]

for column in numeric_columns:
    df[column] = pd.to_numeric(df[column], errors="coerce")

# Save cleaned dataset separately
output_file = DATASET_DIR / "cleaned_battery_data.csv"
df.to_csv(output_file, index=False)

print("\nCleaning completed!")
print("Final dataset shape:", df.shape)
print("Saved to:", output_file)

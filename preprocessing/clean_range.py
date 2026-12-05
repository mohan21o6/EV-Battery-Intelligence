
from pathlib import Path
import pandas as pd

# Locate project and dataset folders
PROJECT_DIR = Path(__file__).resolve().parent.parent
DATASET_DIR = PROJECT_DIR / "datasets"

# Read original dataset
input_file = DATASET_DIR / "india_ev_range_dataset.csv"
df = pd.read_csv(input_file)

print("Original dataset shape:", df.shape)

# Remove duplicate rows
df = df.drop_duplicates()

# Convert numeric columns
numeric_columns = [
    "battery_capacity_kWh",
    "battery_capacity_kWh_new",
    "motor_power_kW",
    "vehicle_weight_kg",
    "drag_coefficient_Cd",
    "frontal_area_m2",
    "rolling_resistance_Cr",
    "motor_efficiency_pct",
    "ARAI_certified_range_km",
    "avg_driving_speed_kmh",
    "ambient_temperature_C",
    "passengers",
    "battery_age_years",
    "tyre_pressure_deviation_psi",
    "energy_consumption_kWh_per_km",
    "real_world_range_km",
    "price_lakh_INR"
]

for column in numeric_columns:
    df[column] = pd.to_numeric(df[column], errors="coerce")

# Inspect category codes without guessing their meanings
category_columns = [
    "ac_usage",
    "terrain_type",
    "traffic_condition",
    "driving_style",
    "city_road_type"
]

print("\nCategory values:")
for column in category_columns:
    print(f"\n{column}:")
    print(df[column].value_counts(dropna=False).sort_index())

# Save a separate cleaned copy
output_file = DATASET_DIR / "cleaned_range_data.csv"
df.to_csv(output_file, index=False)

print("\nCleaning completed!")
print("Final dataset shape:", df.shape)
print("Saved to:", output_file)

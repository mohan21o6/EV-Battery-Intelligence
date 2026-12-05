
import json
from pathlib import Path
import pandas as pd

# Locate project folders
PROJECT_DIR = Path(__file__).resolve().parent.parent
DATASET_DIR = PROJECT_DIR / "datasets"

# Read original charging-session JSON
input_file = DATASET_DIR / "acndata_sessions.json"

with open(input_file, "r", encoding="utf-8") as file:
    data = json.load(file)

sessions = data["_items"]

# Convert charging sessions into a DataFrame
df = pd.json_normalize(sessions)

print("Original charging sessions:", len(df))

# Remove duplicate sessions using sessionID
df = df.drop_duplicates(subset=["sessionID"])

# Convert timestamps
time_columns = [
    "connectionTime",
    "disconnectTime",
    "doneChargingTime"
]

for column in time_columns:
    df[column] = pd.to_datetime(df[column], errors="coerce", utc=True)

# Convert delivered energy to numeric
df["kWhDelivered"] = pd.to_numeric(
    df["kWhDelivered"], errors="coerce"
)

# Calculate connection duration in minutes
df["connection_duration_min"] = (
    df["disconnectTime"] - df["connectionTime"]
).dt.total_seconds() / 60

# Extract nested user inputs into a separate table
user_input_records = []

for session in sessions:
    user_inputs = session.get("userInputs")

    if isinstance(user_inputs, list):
        for user_input in user_inputs:
            record = {
                "sessionID": session.get("sessionID"),
                **user_input
            }
            user_input_records.append(record)

user_inputs_df = pd.DataFrame(user_input_records)

# Save the two separate CSV files
sessions_output = DATASET_DIR / "cleaned_charging_sessions.csv"
inputs_output = DATASET_DIR / "cleaned_charging_user_inputs.csv"

df.to_csv(sessions_output, index=False)
user_inputs_df.to_csv(inputs_output, index=False)

print("\nCharging-session processing completed!")
print("Final sessions:", len(df))
print("Extracted user input records:", len(user_inputs_df))
print("Missing values in sessions:")
print(df.isnull().sum())

print("\nSaved files:")
print(sessions_output)
print(inputs_output)

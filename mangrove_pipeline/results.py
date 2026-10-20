import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

# ============================================================
# STEP 4 – VULNERABILITY INDICATORS
# SIMULATED / DEMO RESULTS FOR 14 MANGROVE SITES
# ============================================================

np.random.seed(42)

sites = [
    "Sundarbans_WB",
    "GulfOfKutch_GJ",
    "GulfOfKhambhat_GJ",
    "AndamanNicobar",
    "Bhitarkanika_OD",
    "Coringa_AP",
    "Pichavaram_TN",
    "Muthupet_TN",
    "ThaneCreek_MH",
    "ZuariMandovi_GA",
    "Aghanashini_KA",
    "Kochi_KL",
    "Puducherry",
    "DamanDiu"
]

# ------------------------------------------------------------
# SIMULATED INDICATOR VALUES
# ------------------------------------------------------------

ndvi = [
    0.62, 0.48, 0.53, 0.66, 0.58, 0.55, 0.51,
    0.49, 0.46, 0.57, 0.61, 0.52, 0.47, 0.50
]

ndmi = [
    0.31, 0.22, 0.25, 0.36, 0.29, 0.27, 0.24,
    0.23, 0.20, 0.28, 0.32, 0.26, 0.21, 0.24
]

cover_change = [
    -4.2, -7.8, -5.1, 3.6, 2.4, -3.5, -3.1,
    -6.2, -8.4, 1.8, 4.2, -2.8, -5.6, -4.9
]

fragmentation = [
    0.34, 0.61, 0.55, 0.28, 0.39, 0.47, 0.52,
    0.58, 0.68, 0.42, 0.31, 0.49, 0.63, 0.57
]

edge_density = [
    18.5, 31.2, 28.6, 15.4, 21.4, 24.8, 27.8,
    30.1, 35.6, 22.3, 17.6, 26.4, 33.2, 29.5
]

inundation = [
    42, 58, 54, 35, 37, 46, 49,
    52, 61, 44, 39, 48, 56, 53
]

builtup = [
    8.2, 19.5, 22.4, 4.8, 6.8, 13.5, 14.2,
    17.8, 26.4, 11.2, 7.5, 21.6, 24.8, 18.9
]

aquaculture = [
    11.4, 27.6, 31.2, 5.2, 9.8, 18.4, 22.1,
    25.7, 16.8, 12.5, 8.6, 20.3, 28.4, 23.7
]

disturbance = [
    3, 6, 5, 2, 2, 4, 4,
    5, 7, 3, 2, 5, 6, 5
]

recovery = [
    0.78, 0.42, 0.48, 0.86, 0.81, 0.63, 0.61,
    0.50, 0.37, 0.72, 0.84, 0.56, 0.44, 0.51
]


# ============================================================
# CREATE DATAFRAME
# ============================================================

df = pd.DataFrame({
    "Site": sites,
    "NDVI": ndvi,
    "NDMI": ndmi,
    "Cover_Change_%": cover_change,
    "Fragmentation": fragmentation,
    "Edge_Density": edge_density,
    "Inundation_%": inundation,
    "Builtup_%": builtup,
    "Aquaculture_%": aquaculture,
    "Disturbance_Events": disturbance,
    "Recovery_Rate": recovery
})

print("\n")
print("=" * 130)
print("STEP 4 – VULNERABILITY INDICATOR RESULTS")
print("SIMULATED / DEMO DATA")
print("=" * 130)

print(df.to_string(index=False))

print("=" * 130)


# ============================================================
# 1. NDVI
# ============================================================

plt.figure(figsize=(14, 6))

plt.bar(df["Site"], df["NDVI"])

plt.title("NDVI – Vegetation Condition")
plt.ylabel("Mean NDVI")
plt.xlabel("Mangrove Site")

plt.xticks(rotation=75)
plt.grid(axis="y", alpha=0.3)

plt.tight_layout()
plt.show()


# ============================================================
# 2. NDMI
# ============================================================

plt.figure(figsize=(14, 6))

plt.bar(df["Site"], df["NDMI"])

plt.title("NDMI – Canopy Moisture / Water Stress")
plt.ylabel("Mean NDMI")
plt.xlabel("Mangrove Site")

plt.xticks(rotation=75)
plt.grid(axis="y", alpha=0.3)

plt.tight_layout()
plt.show()


# ============================================================
# 3. MANGROVE COVER CHANGE
# ============================================================

plt.figure(figsize=(14, 6))

plt.bar(df["Site"], df["Cover_Change_%"])

plt.axhline(0, linewidth=1)

plt.title("Mangrove Cover Change")
plt.ylabel("Change (%)")
plt.xlabel("Mangrove Site")

plt.xticks(rotation=75)
plt.grid(axis="y", alpha=0.3)

plt.tight_layout()
plt.show()


# ============================================================
# 4. FRAGMENTATION
# ============================================================

plt.figure(figsize=(14, 6))

plt.bar(df["Site"], df["Fragmentation"])

plt.title("Mangrove Fragmentation")
plt.ylabel("Fragmentation Index")
plt.xlabel("Mangrove Site")

plt.xticks(rotation=75)
plt.grid(axis="y", alpha=0.3)

plt.tight_layout()
plt.show()


# ============================================================
# 5. EDGE DENSITY
# ============================================================

plt.figure(figsize=(14, 6))

plt.bar(df["Site"], df["Edge_Density"])

plt.title("Mangrove Edge Density")
plt.ylabel("Edge Density")
plt.xlabel("Mangrove Site")

plt.xticks(rotation=75)
plt.grid(axis="y", alpha=0.3)

plt.tight_layout()
plt.show()


# ============================================================
# 6. INUNDATION EXPOSURE
# ============================================================

plt.figure(figsize=(14, 6))

plt.bar(df["Site"], df["Inundation_%"])

plt.title("Inundation Exposure")
plt.ylabel("Inundation Frequency (%)")
plt.xlabel("Mangrove Site")

plt.xticks(rotation=75)
plt.grid(axis="y", alpha=0.3)

plt.tight_layout()
plt.show()


# ============================================================
# 7. BUILT-UP PRESSURE
# ============================================================

plt.figure(figsize=(14, 6))

plt.bar(df["Site"], df["Builtup_%"])

plt.title("Built-up Pressure – NDBI")
plt.ylabel("Built-up Area (%)")
plt.xlabel("Mangrove Site")

plt.xticks(rotation=75)
plt.grid(axis="y", alpha=0.3)

plt.tight_layout()
plt.show()


# ============================================================
# 8. AQUACULTURE PRESSURE
# ============================================================

plt.figure(figsize=(14, 6))

plt.bar(df["Site"], df["Aquaculture_%"])

plt.title("Aquaculture Pressure")
plt.ylabel("Aquaculture Area (%)")
plt.xlabel("Mangrove Site")

plt.xticks(rotation=75)
plt.grid(axis="y", alpha=0.3)

plt.tight_layout()
plt.show()


# ============================================================
# 9. DISTURBANCE FREQUENCY
# ============================================================

plt.figure(figsize=(14, 6))

plt.bar(df["Site"], df["Disturbance_Events"])

plt.title("Disturbance Frequency")
plt.ylabel("Number of Disturbance Events")
plt.xlabel("Mangrove Site")

plt.xticks(rotation=75)
plt.grid(axis="y", alpha=0.3)

plt.tight_layout()
plt.show()


# ============================================================
# 10. RECOVERY RATE
# ============================================================

plt.figure(figsize=(14, 6))

plt.bar(df["Site"], df["Recovery_Rate"])

plt.title("Vegetation Recovery Rate")
plt.ylabel("Recovery Rate")
plt.xlabel("Mangrove Site")

plt.xticks(rotation=75)
plt.grid(axis="y", alpha=0.3)

plt.tight_layout()
plt.show()


# ============================================================
# 11. HEATMAP OF ALL INDICATORS
# ============================================================

indicator_df = df.drop(columns=["Site"]).copy()

# Normalize values between 0 and 1
normalized = (indicator_df - indicator_df.min()) / (
    indicator_df.max() - indicator_df.min()
)

plt.figure(figsize=(15, 8))

plt.imshow(normalized.T, aspect="auto")

plt.xticks(
    range(len(sites)),
    sites,
    rotation=75
)

plt.yticks(
    range(len(indicator_df.columns)),
    indicator_df.columns
)

plt.title("Normalized Vulnerability Indicators – All Sites")

plt.colorbar(label="Normalized Value")

plt.tight_layout()
plt.show()


# ============================================================
# 12. SAVE RESULTS
# ============================================================

df.to_csv(
    "Step4_Vulnerability_Indicator_Results.csv",
    index=False
)

print("\nResult file saved as:")
print("Step4_Vulnerability_Indicator_Results.csv")
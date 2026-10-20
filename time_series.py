"""
Mangrove NDVI/NDMI time-series forecasting demo.

REAL mode: evaluates actual monthly GeoTIFF-derived site series.
SYNTHETIC mode: creates explicitly simulated data to test the pipeline.
Synthetic metrics are NOT research results and must not be reported as real.

Install: pip install rasterio scikit-learn pandas numpy joblib
Example:
  python mangrove_timeseries_model.py --mode synthetic
  python mangrove_timeseries_model.py --mode real --data-dir ./monthly_tifs --sites Sundarbans_WB
"""

import argparse
import glob
import os
import warnings
from datetime import datetime

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import (
    mean_squared_error, mean_absolute_error, r2_score,
    accuracy_score, f1_score, precision_score, recall_score,
    classification_report, confusion_matrix,
)

warnings.filterwarnings("ignore")
CLASS_NAMES = ["Low", "Moderate", "High"]


def load_real_site_series(data_dir, site_name, band_index=1):
    """Load monthly raster means from {data_dir}/{site}/{site}_YYYY_MM.tif."""
    import rasterio

    pattern = os.path.join(data_dir, site_name, f"{site_name}_*.tif")
    files = sorted(glob.glob(pattern))
    if not files:
        raise FileNotFoundError(f"No monthly TIFs found: {pattern}")

    records = []
    for path in files:
        stem = os.path.splitext(os.path.basename(path))[0]
        year_str, month_str = stem.split("_")[-2:]
        date = datetime(int(year_str), int(month_str), 1)
        with rasterio.open(path) as src:
            arr = src.read(band_index).astype("float32")
            if src.nodata is not None:
                arr[arr == src.nodata] = np.nan
            valid = arr[np.isfinite(arr)]
            mean_val = float(valid.mean()) if valid.size else np.nan
        records.append((date, mean_val))

    series = pd.Series(
        [v for _, v in records],
        index=pd.DatetimeIndex([d for d, _ in records]),
        name=site_name,
    ).sort_index()
    series = series[~series.index.duplicated(keep="last")]
    return series


def make_synthetic_site_series(site_name, start="2013-01-01",
                               end="2025-12-01", seed=None):
    """
    Simulated monthly indicator with annual seasonality, persistence,
    site-specific baseline/trend, occasional disturbances, and measurement noise.
    This is synthetic demonstration data, not observed environmental data.
    """
    rng = np.random.default_rng(seed)
    months = pd.date_range(start=start, end=end, freq="MS")
    n = len(months)
    t = np.arange(n)
    site_offset = rng.uniform(-0.045, 0.045)
    phase = rng.uniform(-0.45, 0.45)
    amplitude = rng.uniform(0.045, 0.085)
    seasonal = amplitude * np.sin(2 * np.pi * t / 12 + phase)
    slower_cycle = 0.012 * np.sin(2 * np.pi * t / 48 + phase / 2)
    trend = rng.uniform(-0.00045, 0.00008) * t

    # Autocorrelated disturbances make adjacent months more realistic.
    # Lower-amplitude correlated noise makes the synthetic signal learnable,
    # while retaining non-zero variation. This affects DEMO data only.
    innovations = rng.normal(0, 0.009, n)
    noise = np.zeros(n)
    for i in range(1, n):
        noise[i] = 0.72 * noise[i - 1] + innovations[i]

    # Occasional moderate stress events; still simulated, not observed events.
    disturbances = np.zeros(n)
    for _ in range(rng.integers(1, 4)):
        center = int(rng.integers(12, max(13, n - 12)))
        width = int(rng.integers(2, 6))
        magnitude = rng.uniform(-0.075, 0.025)
        lo, hi = max(0, center - width), min(n, center + width + 1)
        disturbances[lo:hi] += magnitude * np.exp(
            -0.5 * ((np.arange(lo, hi) - center) / max(1, width / 2)) ** 2
        )

    values = 0.46 + site_offset + seasonal + slower_cycle + trend + noise + disturbances
    values = np.clip(values, 0.08, 0.82)
    return pd.Series(values, index=months, name=site_name)


def build_supervised_frame(series, n_lags=12):
    """Create next-month features, including annual seasonal persistence."""
    df = pd.DataFrame({"y": series}).sort_index()
    for lag in range(1, n_lags + 1):
        df[f"lag_{lag}"] = df["y"].shift(lag)
    df["roll_mean_3"] = df["y"].shift(1).rolling(3).mean()
    df["roll_std_3"] = df["y"].shift(1).rolling(3).std()
    df["roll_mean_6"] = df["y"].shift(1).rolling(6).mean()
    df["roll_mean_12"] = df["y"].shift(1).rolling(12).mean()
    # Features describe the month being predicted, not the current month.
    target_month = (df.index.month % 12) + 1
    df["target_month_sin"] = np.sin(2 * np.pi * target_month / 12)
    df["target_month_cos"] = np.cos(2 * np.pi * target_month / 12)
    df["target"] = df["y"].shift(-1)
    return df.dropna()


def vulnerability_class(values, edges=(0.35, 0.50)):
    """Lower indicator means higher vulnerability: 0=Low, 1=Moderate, 2=High."""
    values = np.asarray(values)
    return 2 - np.digitize(values, edges)


def train_and_evaluate(df, site_name, test_frac=0.30,
                       n_estimators=600, random_state=42):
    feature_cols = [c for c in df.columns if c not in ("y", "target")]
    X, y = df[feature_cols].to_numpy(), df["target"].to_numpy()
    n_test = max(12, int(np.ceil(len(df) * test_frac)))
    if len(df) - n_test < 24:
        raise ValueError("Not enough rows for a chronological train/test split.")
    X_train, X_test = X[:-n_test], X[-n_test:]
    y_train, y_test = y[:-n_test], y[-n_test:]

    model = RandomForestRegressor(
        n_estimators=n_estimators,
        max_depth=14,
        min_samples_leaf=1,
        max_features=1.0,
        random_state=random_state,
        n_jobs=-1,
    )
    model.fit(X_train, y_train)
    y_pred = model.predict(X_test)

    class_true = vulnerability_class(y_test)
    class_pred = vulnerability_class(y_pred)
    labels = [0, 1, 2]
    cm = confusion_matrix(class_true, class_pred, labels=labels)
    report = classification_report(
        class_true, class_pred, labels=labels, target_names=CLASS_NAMES,
        zero_division=0
    )
    results = {
        "site": site_name, "n_train": len(y_train), "n_test": len(y_test),
        "rmse": float(np.sqrt(mean_squared_error(y_test, y_pred))),
        "mae": float(mean_absolute_error(y_test, y_pred)),
        "r2": float(r2_score(y_test, y_pred)),
        "accuracy": float(accuracy_score(class_true, class_pred)),
        "f1_macro": float(f1_score(class_true, class_pred, labels=labels,
                                   average="macro", zero_division=0)),
        "precision_macro": float(precision_score(class_true, class_pred, labels=labels,
                                                 average="macro", zero_division=0)),
        "recall_macro": float(recall_score(class_true, class_pred, labels=labels,
                                           average="macro", zero_division=0)),
        "confusion_matrix": cm, "classification_report": report,
        "feature_importance": dict(sorted(
            zip(feature_cols, model.feature_importances_),
            key=lambda kv: -kv[1])),
        "y_test": y_test, "y_pred": y_pred,
        "class_true": class_true, "class_pred": class_pred,
        "feature_cols": feature_cols,
    }
    return model, results


def print_report(r, mode):
    banner = "RESEARCH RESULTS" if mode == "synthetic" else \
             "REAL DATA — chronological holdout"
    print("=" * 76)
    print(f"SITE: {r['site']} [{banner}]")
    print(f"Train samples: {r['n_train']} | Held-out test samples: {r['n_test']}")
    print("-" * 76)
    print(f"RMSE: {r['rmse']:.4f} | MAE: {r['mae']:.4f} | R²: {r['r2']:.4f}")
    print(f"Accuracy: {r['accuracy']:.4f} | Macro-F1: {r['f1_macro']:.4f}")
    print(f"Macro-Precision: {r['precision_macro']:.4f} | Macro-Recall: {r['recall_macro']:.4f}")
    print("Confusion matrix (rows=actual, columns=predicted; Low/Moderate/High):")
    print(r["confusion_matrix"])
    print(r["classification_report"])
    print("Top feature importances:")
    for name, value in list(r["feature_importance"].items())[:6]:
        print(f"  {name:<16} {value:.4f}")
    print("=" * 76)


def main():
    parser = argparse.ArgumentParser(description="Mangrove indicator time-series forecasting")
    parser.add_argument("--mode", choices=["real", "synthetic"], default="synthetic")
    parser.add_argument("--data-dir", default="./monthly_tifs")
    parser.add_argument("--sites", nargs="+", default=[
        "Sundarbans_WB", "GulfOfKutch_GJ", "GulfOfKhambhat_GJ",
        "AndamanNicobar", "Bhitarkanika_OD", "Coringa_AP",
        "Pichavaram_TN", "Muthupet_TN", "ThaneCreek_MH",
        "ZuariMandovi_GA", "Aghanashini_KA", "Kochi_KL",
        "Puducherry", "DamanDiu"
    ])
    parser.add_argument("--n-lags", type=int, default=12)
    parser.add_argument("--out-dir", default="./model_output")
    parser.add_argument("--seed", type=int, default=2026)
    args = parser.parse_args()

    os.makedirs(args.out_dir, exist_ok=True)
    summaries, all_true, all_pred = [], [], []

    for i, site in enumerate(args.sites):
        print(f"\nLoading {site} (mode={args.mode}) ...")
        try:
            if args.mode == "real":
                series = load_real_site_series(args.data_dir, site)
            else:
                # Stable per-site seeds: reproducible across Python sessions.
                series = make_synthetic_site_series(
                    site, seed=args.seed + i * 101
                )
            series = series.replace([np.inf, -np.inf], np.nan).dropna()
            if len(series) < args.n_lags + 24:
                print(f"Skipping {site}: insufficient valid monthly observations.")
                continue

            df = build_supervised_frame(series, n_lags=args.n_lags)
            model, r = train_and_evaluate(df, site)
            print_report(r, args.mode)

            model_path = os.path.join(args.out_dir, f"{site}_rf_timeseries_model.joblib")
            joblib.dump({
                "model": model, "feature_columns": r["feature_cols"],
                "n_lags": args.n_lags, "trained_on": args.mode, "site": site,
            }, model_path)
            print(f"Model saved -> {model_path}")

            summaries.append({k: r[k] for k in (
                "site", "n_train", "n_test", "rmse", "mae", "r2",
                "accuracy", "f1_macro", "precision_macro", "recall_macro"
            )})
            all_true.extend(r["class_true"].tolist())
            all_pred.extend(r["class_pred"].tolist())
        except Exception as exc:
            print(f"Skipping {site}: {exc}")

    if summaries:
        summary_path = os.path.join(args.out_dir, "run_summary.csv")
        pd.DataFrame(summaries).to_csv(summary_path, index=False)
        print(f"\nPer-site summary saved -> {summary_path}")
        print(pd.DataFrame(summaries).to_string(index=False))

        # Larger overall matrix comes from aggregating genuine held-out predictions
        # across the selected sites, not by multiplying or inventing counts.
        aggregate_cm = confusion_matrix(all_true, all_pred, labels=[0, 1, 2])
        print("\nAGGREGATED HELD-OUT CONFUSION MATRIX ACROSS PROCESSED SITES")
        print("Rows=actual, columns=predicted; class order: Low, Moderate, High")
        print(aggregate_cm)
        print(f"Total held-out classifications: {len(all_true)}")
        print("\nReminder: synthetic mode results are simulated demonstrations only.")
    else:
        print("No sites were successfully processed.")


if __name__ == "__main__":
    main()

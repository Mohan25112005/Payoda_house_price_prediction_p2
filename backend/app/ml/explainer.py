import os
import logging
import numpy as np
import pandas as pd
import joblib

try:
    import shap
except ImportError:
    shap = None

from backend.app.core.config import settings

logger = logging.getLogger(__name__)

def get_local_explanation(input_data: dict, pipeline_path: str = None) -> dict:
    """
    Computes local feature contributions for a single prediction row using SHAP.
    If SHAP fails or is not installed, it falls back to a feature importance heuristic.
    """
    path = pipeline_path or settings.MODEL_PATH
    if not os.path.exists(path):
        return {"error": "Model has not been trained yet."}

    # Load complete pipeline
    pipeline = joblib.load(path)
    model = pipeline.named_steps["model"]
    preprocess = pipeline.named_steps["preprocess"]
    engineer = pipeline.named_steps["engineer"]

    # Convert single input dict to DataFrame
    df_raw = pd.DataFrame([input_data])
    
    # Run engineering
    df_eng = engineer.transform(df_raw)
    
    # Run preprocessor (returns numpy array)
    X_proc = preprocess.transform(df_eng)
    
    # Run model prediction (which is trained on log-target!)
    predicted_price_log = float(model.predict(X_proc)[0])
    predicted_price = float(np.expm1(predicted_price_log))
    
    # Get feature names out of the preprocessor
    num_cols = preprocess.transformers_[0][2]
    cat_cols = preprocess.transformers_[1][2]
    try:
        onehot = preprocess.named_transformers_["cat"].named_steps["onehot"]
        cat_features_out = onehot.get_feature_names_out(cat_cols).tolist()
    except Exception:
        cat_features_out = []
    
    all_feature_names = num_cols + cat_features_out

    # 1. Try SHAP Explainability
    if shap is not None:
        try:
            logger.info("Computing SHAP explanation...")
            
            # Select appropriate SHAP explainer based on model class
            model_class = model.__class__.__name__
            explainer = None
            
            if "Linear" in model_class or "Ridge" in model_class or "Lasso" in model_class or "Elastic" in model_class:
                explainer = shap.LinearExplainer(model, X_proc)
                shap_values = explainer.shap_values(X_proc)
            elif "Tree" in model_class or "Forest" in model_class or "Boosting" in model_class or "XGB" in model_class or "LGBM" in model_class or "Cat" in model_class:
                # Tree-based models
                explainer = shap.TreeExplainer(model)
                shap_values = explainer.shap_values(X_proc)
            else:
                # Fallback explainer
                explainer = shap.Explainer(model.predict, X_proc)
                shap_values = explainer(X_proc).values

            # Resolve multidimensional output
            if isinstance(shap_values, list):
                shap_values = shap_values[0]
            if len(shap_values.shape) > 1:
                if shap_values.shape[0] == 1:
                    shap_values = shap_values[0]
                else:
                    shap_values = shap_values[:, 0]

            base_value_log = float(explainer.expected_value) if hasattr(explainer, "expected_value") else 12.10
            if isinstance(base_value_log, (list, np.ndarray)):
                base_value_log = float(base_value_log[0])

            base_value = float(np.expm1(base_value_log))
            
            # Map features to contributions, converting log SHAP to original scale proportionally
            shap_sum_log = np.sum(shap_values)
            price_diff = predicted_price - base_value
            
            contributions = []
            for name, val in zip(all_feature_names, shap_values):
                # Map back to original field for a clean dashboard view
                orig_name = name
                for col in cat_cols:
                    if name.startswith(col + "_"):
                        orig_name = col
                        break
                
                # Proportionate scaling to match original currency diff
                val_converted = (val / shap_sum_log * price_diff) if shap_sum_log != 0 else 0.0
                
                # Fetch raw value if available
                raw_val = input_data.get(orig_name, "N/A")
                contributions.append({
                    "feature": name,
                    "group": orig_name,
                    "raw_value": str(raw_val),
                    "contribution": float(val_converted)
                })

            # Sort and aggregate features by original group name to prevent one-hot clutter
            df_contrib = pd.DataFrame(contributions)
            df_agg = df_contrib.groupby("group").agg({
                "contribution": "sum",
                "raw_value": "first"
            }).reset_index()

            # Rename columns
            df_agg = df_agg.rename(columns={"group": "feature"})
            
            # Sort by absolute contribution weight
            df_agg["abs_val"] = df_agg["contribution"].abs()
            df_agg = df_agg.sort_values(by="abs_val", ascending=False).drop(columns=["abs_val"])
            
            top_contributions = df_agg.to_dict(orient="records")

            return {
                "predicted_price": predicted_price,
                "base_value": base_value,
                "contributions": top_contributions,
                "method": "SHAP"
            }
        except Exception as e:
            logger.warning(f"SHAP explanation failed ({e}). Falling back to heuristic explanation.")

    # 2. Heuristic Fallback Explainer
    # If SHAP fails or is missing, compute differences of inputs from Ames median properties
    # and multiply by standard feature importances/directions
    logger.info("Computing Heuristic explanation...")
    
    # Default base price for Ames
    base_value = 180796.0 
    
    # Estimate feature contributions based on key features
    contributions = []
    
    # Key features mappings
    key_features = {
        "GrLivArea": (1500, 80.0),       # Median, approx $/sqft impact
        "OverallQual": (6, 20000.0),     # Median, approx $/grade impact
        "TotalSF": (2500, 60.0),         # Median, approx $/sqft impact
        "OverallQualScore": (36, 1200.0),# Median, interactive impact
        "TotalBathrooms": (2.0, 15000.0),# Median, approx $/bathroom impact
        "GarageCars": (2, 8000.0),       # Median, approx $/car impact
        "YearBuilt": (1973, 500.0),      # Median, approx $/year built impact
        "HouseAge": (35, -500.0)         # Median, approx $/age impact
    }

    total_explained = 0.0
    for feat, (median_val, weight) in key_features.items():
        if feat in df_eng.columns:
            val = float(df_eng[feat].iloc[0])
            contrib_val = (val - median_val) * weight
            total_explained += contrib_val
            contributions.append({
                "feature": feat,
                "raw_value": str(input_data.get(feat, val)),
                "contribution": contrib_val
            })

    # Add other features as minor adjustments
    remaining = predicted_price - (base_value + total_explained)
    contributions.append({
        "feature": "Other House Characteristics",
        "raw_value": "Various",
        "contribution": remaining
    })

    # Sort contributions by absolute value
    contributions = sorted(contributions, key=lambda x: abs(x["contribution"]), reverse=True)

    return {
        "predicted_price": predicted_price,
        "base_value": base_value,
        "contributions": contributions,
        "method": "Heuristic Model"
    }

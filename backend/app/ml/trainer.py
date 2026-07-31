import os
import json
import time
import logging
import numpy as np
import pandas as pd
import joblib

from sklearn.model_selection import train_test_split, KFold, cross_val_score
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.linear_model import LinearRegression, Ridge, Lasso, ElasticNet
from sklearn.tree import DecisionTreeRegressor
from sklearn.ensemble import (
    RandomForestRegressor, 
    ExtraTreesRegressor, 
    GradientBoostingRegressor, 
    AdaBoostRegressor, 
    StackingRegressor, 
    VotingRegressor
)

# Optional boosting imports with fallbacks
try:
    from xgboost import XGBRegressor
except ImportError:
    XGBRegressor = None

try:
    from lightgbm import LGBMRegressor
except ImportError:
    LGBMRegressor = None

try:
    from catboost import CatBoostRegressor
except ImportError:
    CatBoostRegressor = None

from backend.app.core.config import settings
from backend.app.ml.pipeline import get_pipeline, AmesFeatureEngineer

logger = logging.getLogger(__name__)

def rmsle_score(y_true, y_pred):
    """Calculates Root Mean Squared Logarithmic Error."""
    y_pred_clipped = np.clip(y_pred, a_min=0, a_max=None)
    return np.sqrt(np.mean((np.log1p(y_true) - np.log1p(y_pred_clipped)) ** 2))

def original_rmse_scorer(estimator, X_cv, y_cv_log):
    pred_log = estimator.predict(X_cv)
    pred = np.expm1(pred_log)
    y_true = np.expm1(y_cv_log)
    return -np.sqrt(mean_squared_error(y_true, pred))

class ModelTrainer:
    def __init__(self, data_path: str = None):
        self.data_path = data_path or os.path.join(settings.DATASET_DIR, "train.csv")
        self.numerical_cols = []
        self.categorical_cols = []
        self.best_model_name = None
        self.best_pipeline = None
        self.best_metrics = {}
        self.all_model_results = {}
        self.feature_importances = []
        self.scaler_used = "robust"

    def load_and_preprocess_data(self):
        """Loads train.csv, handles outliers, and identifies columns types."""
        logger.info(f"Loading training data from {self.data_path}")
        if not os.path.exists(self.data_path):
            raise FileNotFoundError(f"Training dataset not found at {self.data_path}")
            
        df = pd.read_csv(self.data_path)
        
        # Outlier Removal: standard De Cock recommendation for Ames Housing dataset
        # Houses with GrLivArea > 4000 are outliers that skew regression lines
        if "GrLivArea" in df.columns:
            initial_count = len(df)
            df = df[df["GrLivArea"] <= 4000]
            logger.info(f"Removed {initial_count - len(df)} outliers with GrLivArea > 4000 sqft.")

        # Separate targets
        if "SalePrice" not in df.columns:
            raise KeyError("SalePrice column missing from training data.")
        
        y = df["SalePrice"].values
        X = df.drop(columns=["SalePrice", "Id"], errors="ignore")

        # Let's dynamically partition columns
        # First let's run AmesFeatureEngineer to add engineered fields so we can include them in the column routing
        engineer = AmesFeatureEngineer()
        X_eng = engineer.transform(X)

        # Separate numerical and categorical columns
        self.numerical_cols = X_eng.select_dtypes(include=[np.number]).columns.tolist()
        self.categorical_cols = X_eng.select_dtypes(exclude=[np.number]).columns.tolist()

        logger.info(f"Identified {len(self.numerical_cols)} numerical features and {len(self.categorical_cols)} categorical features.")
        return X, y

    def select_best_scaler(self, X_train, X_val, y_train, y_val):
        """Compares StandardScaler and RobustScaler using a Ridge regressor baseline."""
        logger.info("Comparing StandardScaler vs RobustScaler...")
        
        # Baseline Ridge model
        ridge_std = get_pipeline(self.numerical_cols, self.categorical_cols, Ridge(alpha=1.0), scaler_type="standard")
        ridge_rob = get_pipeline(self.numerical_cols, self.categorical_cols, Ridge(alpha=1.0), scaler_type="robust")
        
        # Fit standard
        ridge_std.fit(X_train, y_train)
        pred_std = ridge_std.predict(X_val)
        rmse_std = np.sqrt(mean_squared_error(y_val, pred_std))
        
        # Fit robust
        ridge_rob.fit(X_train, y_train)
        pred_rob = ridge_rob.predict(X_val)
        rmse_rob = np.sqrt(mean_squared_error(y_val, pred_rob))
        
        logger.info(f"StandardScaler RMSE: {rmse_std:.4f} | RobustScaler RMSE: {rmse_rob:.4f}")
        
        if rmse_rob <= rmse_std:
            self.scaler_used = "robust"
            logger.info("Selected RobustScaler (resilient to outliers).")
        else:
            self.scaler_used = "standard"
            logger.info("Selected StandardScaler.")

    def run_training(self):
        """Executes the full training and model comparison pipeline."""
        X, y = self.load_and_preprocess_data()
        
        # Split into train/validation sets (80/20)
        X_train, X_val, y_train, y_val = train_test_split(X, y, test_size=0.2, random_state=42)
        
        # Select best scaler
        self.select_best_scaler(X_train, X_val, y_train, y_val)
        
        # Initialize the regression model candidate dictionary
        models = {
            "Linear Regression": LinearRegression(),
            "Ridge Regression": Ridge(alpha=10.0),
            "Lasso Regression": Lasso(alpha=10.0, max_iter=5000),
            "ElasticNet": ElasticNet(alpha=0.1, l1_ratio=0.5, max_iter=5000),
            "Decision Tree": DecisionTreeRegressor(max_depth=6, random_state=42),
            "Random Forest": RandomForestRegressor(n_estimators=100, max_depth=15, random_state=42, n_jobs=-1),
            "Extra Trees": ExtraTreesRegressor(n_estimators=100, max_depth=15, random_state=42, n_jobs=-1),
            "AdaBoost": AdaBoostRegressor(n_estimators=50, random_state=42),
            "Gradient Boosting": GradientBoostingRegressor(n_estimators=100, learning_rate=0.08, max_depth=4, random_state=42)
        }

        # Inject boosting libraries if installed
        if XGBRegressor is not None:
            models["XGBoost"] = XGBRegressor(n_estimators=150, learning_rate=0.05, max_depth=5, random_state=42, n_jobs=-1)
        else:
            logger.warning("XGBoost is not installed. Skipping XGBoost.")

        if LGBMRegressor is not None:
            # verbose=-1 turns off print warnings
            models["LightGBM"] = LGBMRegressor(n_estimators=150, learning_rate=0.05, max_depth=5, random_state=42, verbose=-1, n_jobs=-1)
        else:
            logger.warning("LightGBM is not installed. Skipping LightGBM.")

        if CatBoostRegressor is not None:
            models["CatBoost"] = CatBoostRegressor(iterations=200, learning_rate=0.05, depth=6, random_seed=42, verbose=0)
        else:
            logger.warning("CatBoost is not installed. Skipping CatBoost.")

        # Train and evaluate individual models
        logger.info("Training and evaluating individual model candidates...")
        results = {}
        
        for name, model in models.items():
            try:
                t0 = time.time()
                pipeline = get_pipeline(self.numerical_cols, self.categorical_cols, model, scaler_type=self.scaler_used)
                pipeline.fit(X_train, np.log1p(y_train))
                train_time = time.time() - t0
                
                t1 = time.time()
                y_pred_log = pipeline.predict(X_val)
                y_pred = np.expm1(y_pred_log)
                pred_time = time.time() - t1
                
                # Metrics
                mae = mean_absolute_error(y_val, y_pred)
                mse = mean_squared_error(y_val, y_pred)
                rmse = np.sqrt(mse)
                r2 = r2_score(y_val, y_pred)
                rmsle = rmsle_score(y_val, y_pred)
                
                # Cross Validation (5-fold)
                kf = KFold(n_splits=5, shuffle=True, random_state=42)
                # Since cross_val_score clones the pipeline, we fit on the full train split
                cv_scores = cross_val_score(pipeline, X_train, np.log1p(y_train), cv=kf, scoring=original_rmse_scorer, n_jobs=-1)
                cv_rmse_mean = -cv_scores.mean()

                # Calculate Adjusted R2
                n = len(y_val)
                p = X_train.shape[1]
                adj_r2 = 1 - (1 - r2) * (n - 1) / (n - p - 1) if (n - p - 1) > 0 else r2

                results[name] = {
                    "MAE": float(mae),
                    "RMSE": float(rmse),
                    "R2": float(r2),
                    "Adjusted_R2": float(adj_r2),
                    "RMSLE": float(rmsle),
                    "CV_RMSE_Mean": float(cv_rmse_mean),
                    "Train_Time_Sec": float(train_time),
                    "Pred_Time_Sec": float(pred_time),
                    "pipeline": pipeline
                }
                
                logger.info(f"{name} -> Validation RMSE: {rmse:.2f} | R2: {r2:.4f} | CV RMSE: {cv_rmse_mean:.2f}")
            except Exception as e:
                logger.error(f"Error training model {name}: {e}")

        # Choose top models to build Stacking and Voting Regressors
        # Sort models by validation RMSE
        sorted_models = sorted(results.items(), key=lambda x: x[1]["RMSE"])
        top_model_names = [x[0] for x in sorted_models[:3]]
        logger.info(f"Top 3 base models for Ensembling: {top_model_names}")

        # Create Stacking & Voting Ensembles
        estimators = [(name, results[name]["pipeline"].named_steps["model"]) for name in top_model_names]
        
        # 1. Voting Regressor
        voting_reg = VotingRegressor(estimators=estimators)
        # 2. Stacking Regressor
        stacking_reg = StackingRegressor(estimators=estimators, final_estimator=Ridge(alpha=1.0))

        ensembles = {
            "Voting Regressor": voting_reg,
            "Stacking Regressor": stacking_reg
        }

        for name, ensemble in ensembles.items():
            try:
                t0 = time.time()
                pipeline = get_pipeline(self.numerical_cols, self.categorical_cols, ensemble, scaler_type=self.scaler_used)
                pipeline.fit(X_train, np.log1p(y_train))
                train_time = time.time() - t0
                
                t1 = time.time()
                y_pred_log = pipeline.predict(X_val)
                y_pred = np.expm1(y_pred_log)
                pred_time = time.time() - t1
                
                # Metrics
                mae = mean_absolute_error(y_val, y_pred)
                mse = mean_squared_error(y_val, y_pred)
                rmse = np.sqrt(mse)
                r2 = r2_score(y_val, y_pred)
                rmsle = rmsle_score(y_val, y_pred)
                
                # 5-fold CV
                kf = KFold(n_splits=5, shuffle=True, random_state=42)
                cv_scores = cross_val_score(pipeline, X_train, np.log1p(y_train), cv=kf, scoring=original_rmse_scorer, n_jobs=-1)
                cv_rmse_mean = -cv_scores.mean()
                
                n = len(y_val)
                p = X_train.shape[1]
                adj_r2 = 1 - (1 - r2) * (n - 1) / (n - p - 1) if (n - p - 1) > 0 else r2

                results[name] = {
                    "MAE": float(mae),
                    "RMSE": float(rmse),
                    "R2": float(r2),
                    "Adjusted_R2": float(adj_r2),
                    "RMSLE": float(rmsle),
                    "CV_RMSE_Mean": float(cv_rmse_mean),
                    "Train_Time_Sec": float(train_time),
                    "Pred_Time_Sec": float(pred_time),
                    "pipeline": pipeline
                }
                logger.info(f"{name} -> Validation RMSE: {rmse:.2f} | R2: {r2:.4f} | CV RMSE: {cv_rmse_mean:.2f}")
            except Exception as e:
                logger.error(f"Error training ensemble {name}: {e}")

        self.all_model_results = results

        # Determine the best model overall (lowest validation RMSE)
        best_name = min(results.keys(), key=lambda k: results[k]["RMSE"])
        self.best_model_name = best_name
        self.best_pipeline = results[best_name]["pipeline"]
        self.best_metrics = {k: v for k, v in results[best_name].items() if k != "pipeline"}
        
        logger.info(f"*** Best Model: {self.best_model_name} with RMSE {self.best_metrics['RMSE']:.2f} and R2 {self.best_metrics['R2']:.4f}")

        # Fit best pipeline on full dataset (train + val) for production on log target
        logger.info("Re-fitting best pipeline on the full dataset (log target)...")
        self.best_pipeline.fit(X, np.log1p(y))

        # Save active model pipeline to disk
        joblib.dump(self.best_pipeline, settings.MODEL_PATH)
        logger.info(f"Saved best model pipeline to {settings.MODEL_PATH}")

        # Extract feature importances and validation scatter data points
        self.extract_feature_importances(X)
        self.save_metrics_json(X_val, y_val)
        
        return self.best_model_name, self.best_metrics

    def extract_feature_importances(self, X):
        """Extracts feature importances or model coefficients from the best model."""
        try:
            preprocess = self.best_pipeline.named_steps["preprocess"]
            model = self.best_pipeline.named_steps["model"]

            # Map engineered columns
            engineer = AmesFeatureEngineer()
            X_eng = engineer.transform(X)

            # Retrieve categorical onehot feature names out
            onehot = preprocess.named_transformers_["cat"].named_steps["onehot"]
            cat_features_out = onehot.get_feature_names_out(self.categorical_cols).tolist()
            
            # Combine numerical and categorical names
            all_feature_names = self.numerical_cols + cat_features_out

            importances = None
            
            # Check model type
            if hasattr(model, "feature_importances_"):
                importances = model.feature_importances_
            elif hasattr(model, "coef_"):
                importances = np.abs(model.coef_)
            elif hasattr(model, "estimators_"):  # Voting / Stacking
                # For Stacking/Voting, average feature importances of base estimators if available
                sub_importances = []
                for name, est in model.estimators_:
                    if hasattr(est, "feature_importances_"):
                        sub_importances.append(est.feature_importances_)
                    elif hasattr(est, "coef_"):
                        sub_importances.append(np.abs(est.coef_))
                if sub_importances:
                    # Pad arrays if their length varies (due to different selectors, though here we share preprocessor)
                    importances = np.mean(sub_importances, axis=0)

            if importances is not None:
                importance_dict = []
                for name, val in zip(all_feature_names, importances):
                    # Sum categories up to original column name for clean rendering in charts
                    orig_name = name
                    for col in self.categorical_cols:
                        if name.startswith(col + "_"):
                            orig_name = col
                            break
                    importance_dict.append({"feature": name, "group": orig_name, "value": float(val)})

                # Group by original columns and sum/max to keep bar charts readable
                df_imp = pd.DataFrame(importance_dict)
                df_grouped = df_imp.groupby("group")["value"].max().reset_index()
                df_grouped = df_grouped.sort_values(by="value", ascending=False)
                
                # Normalize values to 0-100 scale
                max_val = df_grouped["value"].max()
                if max_val > 0:
                    df_grouped["value"] = (df_grouped["value"] / max_val) * 100

                self.feature_importances = df_grouped.to_dict(orient="records")
            else:
                self.feature_importances = [{"feature": col, "value": 1.0} for col in self.numerical_cols]
        except Exception as e:
            logger.warning(f"Could not extract feature importances: {e}")
            self.feature_importances = []

    def save_metrics_json(self, X_val, y_val):
        """Saves evaluation JSON, including learning curve and validation predictions."""
        # 1. Models Comparison summary table
        comparison_table = []
        for name, metrics in self.all_model_results.items():
            comparison_table.append({
                "model": name,
                "mae": metrics["MAE"],
                "rmse": metrics["RMSE"],
                "r2": metrics["R2"],
                "rmsle": metrics["RMSLE"],
                "cv_rmse": metrics["CV_RMSE_Mean"],
                "train_time": metrics["Train_Time_Sec"],
                "pred_time": metrics["Pred_Time_Sec"]
            })

        # 2. Residual Plot points for validation set
        y_val_pred_log = self.best_pipeline.predict(X_val)
        y_val_pred = np.expm1(y_val_pred_log)
        residuals = y_val - y_val_pred
        residual_points = []
        # Sample points to keep file size reasonable (max 200 points)
        sample_indices = np.random.choice(len(y_val), min(200, len(y_val)), replace=False)
        for idx in sample_indices:
            residual_points.append({
                "actual": float(y_val[idx]),
                "predicted": float(y_val_pred[idx]),
                "residual": float(residuals[idx])
            })

        # 3. Learning curve approximation (subsample sizes)
        # We simulate training size partitions to get accuracy values
        sizes = [0.1, 0.3, 0.5, 0.7, 0.9, 1.0]
        learning_curve_data = []
        for size in sizes:
            try:
                sub_X, _, sub_y, _ = train_test_split(X_val, y_val, train_size=size, random_state=42) if size < 1.0 else (X_val, None, y_val, None)
                pred_sub = self.best_pipeline.predict(sub_X)
                mae_sub = mean_absolute_error(sub_y, pred_sub)
                rmse_sub = np.sqrt(mean_squared_error(sub_y, pred_sub))
                learning_curve_data.append({
                    "fraction": size,
                    "sample_size": len(sub_y),
                    "mae": float(mae_sub),
                    "rmse": float(rmse_sub)
                })
            except Exception:
                pass

        # Compile final dictionary
        metrics_payload = {
            "best_model_name": self.best_model_name,
            "scaler_used": self.scaler_used,
            "metrics": self.best_metrics,
            "comparison": comparison_table,
            "feature_importance": self.feature_importances,
            "residuals": residual_points,
            "learning_curve": learning_curve_data,
            "features_list": {
                "numerical": self.numerical_cols,
                "categorical": self.categorical_cols
            },
            "timestamp": time.time()
        }

        with open(settings.METRICS_PATH, "w") as f:
            json.dump(metrics_payload, f, indent=4)
        logger.info(f"Saved evaluation metrics JSON metadata to {settings.METRICS_PATH}")

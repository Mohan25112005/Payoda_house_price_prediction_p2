import os
import json
import logging
from fastapi import APIRouter, Depends, BackgroundTasks, HTTPException, status
from sqlalchemy.orm import Session

from backend.app.db.session import get_db
from backend.app.db.models import ModelMetric
from backend.app.api.auth import get_current_admin
from backend.app.ml.trainer import ModelTrainer
from backend.app.core.config import settings

logger = logging.getLogger(__name__)

router = APIRouter(tags=["Model Training"])

def async_train_task(db_session_factory):
    """Background task to run model training and save metrics to DB."""
    try:
        logger.info("Starting background training task...")
        trainer = ModelTrainer()
        best_name, metrics = trainer.run_training()
        
        # Write metrics to SQL database ModelMetric table
        db = db_session_factory()
        
        # Deactivate old metrics
        db.query(ModelMetric).update({ModelMetric.is_active: False})
        
        # Add new metrics
        new_metric = ModelMetric(
            model_name=best_name,
            mae=metrics["MAE"],
            rmse=metrics["RMSE"],
            r2=metrics["R2"],
            rmsle=metrics["RMSLE"],
            train_time_sec=metrics["Train_Time_Sec"],
            cv_score_mean=metrics["CV_RMSE_Mean"],
            is_active=True
        )
        db.add(new_metric)
        db.commit()
        db.close()
        logger.info("Background training task completed successfully and metrics logged to database!")
    except Exception as e:
        logger.error(f"Background training task failed: {e}")

@router.post("/train", status_code=status.HTTP_202_ACCEPTED)
def train_models(
    background_tasks: BackgroundTasks,
    current_admin = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    """Triggers retraining of all machine learning models in the background (Admins only)."""
    # Verify dataset exists before starting
    train_data_path = os.path.join(settings.DATASET_DIR, "train.csv")
    if not os.path.exists(train_data_path):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Training data train.csv not found. Please upload dataset or run downloader script first."
        )

    # Pass DB SessionLocal factory to background thread to handle its own session lifecycle safely
    from backend.app.db.session import SessionLocal
    background_tasks.add_task(async_train_task, SessionLocal)
    return {"status": "Training started", "message": "The pipeline is running in the background. Check logs or query /api/metrics for updates."}

@router.get("/model-info")
def get_model_info():
    """Returns general specifications of the active model and active features."""
    if not os.path.exists(settings.METRICS_PATH):
        raise HTTPException(status_code=404, detail="Model metrics metadata not found. Model might not be trained yet.")
        
    try:
        with open(settings.METRICS_PATH, "r") as f:
            meta = json.load(f)
        return {
            "model_name": meta["best_model_name"],
            "scaler_used": meta["scaler_used"],
            "features_count": {
                "numerical": len(meta["features_list"]["numerical"]),
                "categorical": len(meta["features_list"]["categorical"])
            },
            "features_list": meta["features_list"],
            "timestamp": meta["timestamp"]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to read model metadata: {str(e)}")

@router.get("/feature-importance")
def get_feature_importance():
    """Exposes global feature importances of the active model."""
    if not os.path.exists(settings.METRICS_PATH):
        raise HTTPException(status_code=404, detail="Model metrics metadata not found. Model might not be trained yet.")
        
    try:
        with open(settings.METRICS_PATH, "r") as f:
            meta = json.load(f)
        return meta.get("feature_importance", [])
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to read feature importances: {str(e)}")

@router.get("/metrics")
def get_model_metrics():
    """Serves comparison metrics of all trained regressors and detail performance plots data."""
    if not os.path.exists(settings.METRICS_PATH):
        raise HTTPException(status_code=404, detail="Model metrics metadata not found. Model might not be trained yet.")
        
    try:
        with open(settings.METRICS_PATH, "r") as f:
            meta = json.load(f)
        return {
            "active_model_name": meta["best_model_name"],
            "scaler_used": meta["scaler_used"],
            "active_metrics": meta["metrics"],
            "comparison": meta["comparison"],
            "residuals_plot": meta["residuals"],
            "learning_curve": meta["learning_curve"]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to load metrics data: {str(e)}")

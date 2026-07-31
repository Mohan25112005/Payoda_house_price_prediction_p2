import os
import logging
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from sqlalchemy.orm import Session
from typing import List

from backend.app.db.session import get_db
from backend.app.db.models import User, Prediction, DatasetUpload, SystemLog, ModelMetric
from backend.app.api.auth import get_current_admin
from backend.app.schemas.user import UserResponse
from backend.app.core.config import settings

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/admin", tags=["Admin panel"])

@router.get("/stats", dependencies=[Depends(get_current_admin)])
def get_admin_stats(db: Session = Depends(get_db)):
    """Returns general administrative system statistics."""
    total_users = db.query(User).count()
    total_predictions = db.query(Prediction).count()
    total_uploads = db.query(DatasetUpload).count()
    
    active_model = db.query(ModelMetric).filter(ModelMetric.is_active == True).first()
    model_name = active_model.model_name if active_model else "None (Not Trained)"
    model_rmse = active_model.rmse if active_model else 0.0

    return {
        "total_users": total_users,
        "total_predictions": total_predictions,
        "total_uploads": total_uploads,
        "active_model": model_name,
        "model_rmse": model_rmse
    }

@router.get("/users", response_model=List[UserResponse], dependencies=[Depends(get_current_admin)])
def list_users(db: Session = Depends(get_db)):
    """Lists all registered users (Admins only)."""
    return db.query(User).order_by(User.created_at.desc()).all()

@router.get("/logs", dependencies=[Depends(get_current_admin)])
def get_system_logs(limit: int = 100, db: Session = Depends(get_db)):
    """Returns the tail of stored application logs (Admins only)."""
    logs = db.query(SystemLog).order_by(SystemLog.timestamp.desc()).limit(limit).all()
    # Return formatted list
    return [
        {
            "id": l.id,
            "level": l.level,
            "message": l.message,
            "timestamp": l.timestamp.strftime("%Y-%m-%d %H:%M:%S")
        } for l in logs
    ]

@router.post("/upload-dataset", dependencies=[Depends(get_current_admin)])
def upload_dataset(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_admin = Depends(get_current_admin)
):
    """Allows administrators to upload an updated train.csv file."""
    if not file.filename.endswith(".csv"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file format. Only CSV files are supported."
        )

    try:
        import io
        import pandas as pd

        # Read CSV contents to validate headers and size
        contents = file.file.read()
        df = pd.read_csv(io.BytesIO(contents))
        
        # Verify required columns (e.g. SalePrice)
        if "SalePrice" not in df.columns:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid dataset structure. Missing target column 'SalePrice'."
            )

        # Overwrite local train.csv
        dest_path = os.path.join(settings.DATASET_DIR, "train.csv")
        with open(dest_path, "wb") as f:
            f.write(contents)

        # Record upload history
        upload_record = DatasetUpload(
            filename=file.filename,
            row_count=len(df),
            uploaded_by=current_admin.id,
            is_active=True
        )
        # Mark other uploads as inactive
        db.query(DatasetUpload).update({DatasetUpload.is_active: False})
        
        db.add(upload_record)
        db.commit()

        logger.info(f"Admin {current_admin.username} uploaded new train dataset: {file.filename} ({len(df)} rows)")
        return {
            "status": "Success",
            "message": f"Dataset {file.filename} successfully uploaded and configured. Total rows: {len(df)}.",
            "row_count": len(df)
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to upload dataset: {e}")
        raise HTTPException(status_code=500, detail=f"Dataset upload failed: {str(e)}")

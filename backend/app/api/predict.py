import os
import time
import logging
import io
import pandas as pd
import numpy as np
import joblib
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Response, status
from fastapi.responses import FileResponse, StreamingResponse
from sqlalchemy.orm import Session

from backend.app.db.session import get_db
from backend.app.db.models import Prediction
from backend.app.schemas.predict import HousePredictionInput, PredictionResponse, PredictionHistoryResponse
from backend.app.api.auth import get_current_user
from backend.app.ml.explainer import get_local_explanation
from backend.app.utils.report import generate_pdf_report
from backend.app.core.config import settings

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/predict", tags=["Predictions"])

# Helper to check if user is logged in, without raising exception if not (optional authentication)
def get_optional_user(db: Session = Depends(get_db), current_user = None) -> Optional[int]:
    # We will fetch token inside endpoint if available to handle optional user headers
    return None

@router.post("", response_model=PredictionResponse)
def predict_single(
    payload: HousePredictionInput, 
    db: Session = Depends(get_db),
    # Use Header token optionally to check authentication
    authorization: Optional[str] = None
):
    """
    Predicts sale price for a single house.
    Optionally links prediction history to the logged-in user if token is valid.
    """
    t0 = time.time()
    
    # Load model and verify
    if not os.path.exists(settings.MODEL_PATH):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Machine learning model is currently not trained. Please train the model first."
        )

    # Decode optional user token
    user_id = None
    if authorization and authorization.startswith("Bearer "):
        try:
            from backend.app.api.auth import get_current_user
            token = authorization.split(" ")[1]
            from backend.app.core.security import decode_access_token
            decoded = decode_access_token(token)
            if decoded:
                from backend.app.db.models import User
                user = db.query(User).filter(User.username == decoded.get("sub")).first()
                if user:
                    user_id = user.id
        except Exception:
            pass # Ignore token decode errors for guest prediction

    try:
        # Convert Pydantic object to dictionary using field aliases
        input_dict = payload.model_dump(by_alias=True)
        
        # Get explanation (includes prediction value)
        explanation = get_local_explanation(input_dict)
        if "error" in explanation:
            raise HTTPException(status_code=500, detail=explanation["error"])

        predicted_price = explanation["predicted_price"]
        latency_ms = (time.time() - t0) * 1000

        # Save to DB Prediction history
        history_entry = Prediction(
            user_id=user_id,
            input_features=input_dict,
            predicted_price=predicted_price,
            prediction_time_ms=latency_ms,
            model_version=explanation.get("method", "Standard Model")
        )
        db.add(history_entry)
        db.commit()
        db.refresh(history_entry)

        return {
            "predicted_price": predicted_price,
            "base_value": explanation["base_value"],
            "contributions": explanation["contributions"],
            "prediction_time_ms": latency_ms,
            "model_version": settings.PROJECT_NAME + " - " + settings.VERSION,
            "method": explanation["method"]
        }
    except Exception as e:
        logger.error(f"Prediction failed: {e}")
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")

@router.post("/batch")
def predict_batch(file: UploadFile = File(...)):
    """
    Uploads a CSV containing house features, executes batch prediction,
    and returns a downloadable CSV. If it matches Kaggle test.csv (lacks SalePrice),
    outputs a Kaggle-compliant submission.csv (Id, SalePrice).
    """
    if not os.path.exists(settings.MODEL_PATH):
        raise HTTPException(status_code=503, detail="Model not trained yet.")

    try:
        # Read uploaded file
        contents = file.file.read()
        df = pd.read_csv(io.BytesIO(contents))
        
        # Load best pipeline
        pipeline = joblib.load(settings.MODEL_PATH)
        
        # If Id is present, keep track
        ids = df["Id"] if "Id" in df.columns else None

        # Predict
        # We need to fill columns with defaults from Pydantic schema if missing in uploaded CSV
        # Retrieve Pydantic model default fields
        schema_defaults = {k: v.default for k, v in HousePredictionInput.model_fields.items()}
        
        # Align dataframe columns to fit pipeline expectations
        for col, default_val in schema_defaults.items():
            if col not in df.columns:
                df[col] = default_val

        # Execute model prediction on log scale and transform back to original scale
        y_pred = np.expm1(pipeline.predict(df))
        
        # Return format check: if this looks like Kaggle test set
        if ids is not None and "SalePrice" not in df.columns:
            # Build Kaggle Submission structure
            out_df = pd.DataFrame({
                "Id": ids,
                "SalePrice": y_pred
            })
            filename = "submission.csv"
        else:
            # Append prediction to original dataset
            df["SalePrice_Predicted"] = y_pred
            out_df = df
            filename = f"batch_predictions_{int(time.time())}.csv"

        # Export to CSV bytes
        stream = io.StringIO()
        out_df.to_csv(stream, index=False)
        response_bytes = stream.getvalue().encode("utf-8")
        
        return StreamingResponse(
            io.BytesIO(response_bytes),
            media_type="text/csv",
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )
    except Exception as e:
        logger.error(f"Batch prediction failed: {e}")
        raise HTTPException(status_code=400, detail=f"Failed to process CSV file: {str(e)}")

@router.get("/report/{prediction_id}")
def download_prediction_report(prediction_id: int, db: Session = Depends(get_db)):
    """Generates and downloads a detailed PDF report summarizing a specific prediction history record."""
    pred = db.query(Prediction).filter(Prediction.id == prediction_id).first()
    if not pred:
        raise HTTPException(status_code=404, detail="Prediction record not found.")

    try:
        # Local explainability calculation for report features list
        explanation = get_local_explanation(pred.input_features)
        contributions = explanation.get("contributions", [])
        
        # Call generator
        report_path = generate_pdf_report(
            prediction_id=pred.id,
            input_features=pred.input_features,
            predicted_price=pred.predicted_price,
            contributions=contributions,
            model_version=pred.model_version,
            created_at=pred.created_at
        )

        if not report_path or not os.path.exists(report_path):
            raise HTTPException(status_code=500, detail="Failed to compile report.")

        # Stream file back
        media_type = "application/pdf" if report_path.endswith(".pdf") else "text/plain"
        return FileResponse(
            report_path,
            media_type=media_type,
            filename=os.path.basename(report_path)
        )
    except Exception as e:
        logger.error(f"Report generation failed: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to generate report: {str(e)}")

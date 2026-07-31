import os
from pathlib import Path

# Paths
BASE_DIR = Path(__file__).resolve().parent.parent.parent
MODEL_DIR = os.path.join(BASE_DIR.parent, "model")
DATASET_DIR = os.path.join(BASE_DIR.parent, "dataset")
REPORTS_DIR = os.path.join(BASE_DIR.parent, "reports")
LOG_DIR = os.path.join(BASE_DIR, "logs")

# Ensure folders exist
os.makedirs(MODEL_DIR, exist_ok=True)
os.makedirs(DATASET_DIR, exist_ok=True)
os.makedirs(REPORTS_DIR, exist_ok=True)
os.makedirs(LOG_DIR, exist_ok=True)

class Settings:
    PROJECT_NAME: str = "House Price Prediction System"
    VERSION: str = "1.0.0"
    API_STR: str = "/api"
    
    # Directories Paths
    MODEL_DIR: str = MODEL_DIR
    DATASET_DIR: str = DATASET_DIR
    REPORTS_DIR: str = REPORTS_DIR
    LOG_DIR: str = LOG_DIR
    
    # Security
    SECRET_KEY: str = os.getenv("SECRET_KEY", "7d4b4a1b058c49e29f379198abf98504f4648bc78bde9038234857b29a285d8e")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 1 day
    
    # Database
    # Standard postgres URL for docker compose, fallback to SQLite locally
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL", 
        f"sqlite:///{os.path.join(BASE_DIR, 'house_prediction.db')}"
    )
    
    # Paths
    MODEL_PATH: str = os.path.join(MODEL_DIR, "best_model.joblib")
    METRICS_PATH: str = os.path.join(MODEL_DIR, "metrics.json")
    LOG_FILE_PATH: str = os.path.join(LOG_DIR, "app.log")

settings = Settings()

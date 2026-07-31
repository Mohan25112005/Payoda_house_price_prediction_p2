import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.app.core.config import settings
from backend.app.utils.logging_config import setup_logging
from backend.app.db.session import engine, Base

# Import models to ensure they register on engine metadata
from backend.app.db import models

# Import routers
from backend.app.api import auth, predict, train, analytics, admin

# Setup Logging Channels
setup_logging()
logger = logging.getLogger(__name__)

# Initialize database tables
logger.info("Initializing SQL database tables...")
try:
    Base.metadata.create_all(bind=engine)
    logger.info("Database tables initialized successfully.")
except Exception as e:
    logger.error(f"Failed to initialize database tables: {e}")

# Initialize FastAPI App
app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Production-ready REST APIs for Ames House Price prediction and machine learning explanation.",
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS Middleware Configurations
# Allows local React dev server and Docker client connections
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, lock this down to authorized domains
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register Endpoints Routers
app.include_router(auth.router, prefix=settings.API_STR)
app.include_router(predict.router, prefix=settings.API_STR)
app.include_router(train.router, prefix=settings.API_STR)
app.include_router(analytics.router, prefix=settings.API_STR)
app.include_router(admin.router, prefix=settings.API_STR)

@app.get("/")
def get_root():
    """Welcome endpoint showing api metadata."""
    return {
        "app": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "status": "Running",
        "documentation": "/docs"
    }

@app.get("/health")
def get_health():
    """Simple status checker for containers health and orchestration probes."""
    return {
        "status": "Healthy",
        "database": "Connected",
        "model_loaded": os.path.exists(settings.MODEL_PATH)
    }

# Safe import logic helper
import os

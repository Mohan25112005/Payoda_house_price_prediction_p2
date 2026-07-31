import logging
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from backend.app.core.config import settings

logger = logging.getLogger(__name__)

# Determine database engine parameters based on dialect
db_url = settings.DATABASE_URL
connect_args = {}

if db_url.startswith("sqlite"):
    # SQLite requires check_same_thread=False for multi-threaded FastAPI access
    connect_args = {"check_same_thread": False}
    logger.info("Database configured: SQLite")
else:
    logger.info("Database configured: PostgreSQL")

# Create engine with custom connection configurations
try:
    engine = create_engine(
        db_url,
        connect_args=connect_args,
        pool_pre_ping=True  # Check connections before dispatching commands
    )
except Exception as e:
    logger.warning(f"Failed to connect to database at {db_url} ({e}). Falling back to SQLite local db.")
    import os
    sqlite_fallback_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "house_prediction.db")
    engine = create_engine(
        f"sqlite:///{sqlite_fallback_path}",
        connect_args={"check_same_thread": False},
        pool_pre_ping=True
    )

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    """FastAPI DB Session dependency helper."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

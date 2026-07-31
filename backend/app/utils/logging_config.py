import os
import logging
from logging.handlers import RotatingFileHandler
from backend.app.core.config import settings

class DatabaseLogHandler(logging.Handler):
    """Custom logging handler to persist application logs into the SQL database."""
    def __init__(self, level=logging.NOTSET):
        super().__init__(level)

    def emit(self, record):
        # Prevent logging circular loops during DB operations
        if record.name.startswith("sqlalchemy") or "system_logs" in record.getMessage():
            return
        
        try:
            from backend.app.db.session import SessionLocal
            from backend.app.db.models import SystemLog
            
            message = self.format(record)
            db = SessionLocal()
            log_entry = SystemLog(
                level=record.levelname,
                message=message
            )
            db.add(log_entry)
            db.commit()
            db.close()
        except Exception:
            # Ignore logging failures to prevent infinite failures during startup
            pass

def setup_logging():
    """Initializes logging configs with Console, File, and Database outputs."""
    log_format = "%(asctime)s - %(name)s - %(levelname)s - %(message)s"
    formatter = logging.Formatter(log_format)

    # Root logger
    root_logger = logging.getLogger()
    root_logger.setLevel(logging.INFO)

    # 1. Console Stream Handler
    console_handler = logging.StreamHandler()
    console_handler.setFormatter(formatter)
    console_handler.setLevel(logging.INFO)
    root_logger.addHandler(console_handler)

    # 2. Rotating File Handler
    log_file = settings.LOG_FILE_PATH
    os.makedirs(os.path.dirname(log_file), exist_ok=True)
    file_handler = RotatingFileHandler(log_file, maxBytes=10*1024*1024, backupCount=5)
    file_handler.setFormatter(formatter)
    file_handler.setLevel(logging.INFO)
    root_logger.addHandler(file_handler)

    # 3. Database Log Handler
    db_handler = DatabaseLogHandler()
    db_handler.setFormatter(formatter)
    db_handler.setLevel(logging.INFO)
    root_logger.addHandler(db_handler)

    logging.getLogger("uvicorn.access").setLevel(logging.WARNING)
    logging.getLogger("sqlalchemy.engine").setLevel(logging.WARNING)

    logging.info("Logging successfully initialized for Console, File, and Database.")

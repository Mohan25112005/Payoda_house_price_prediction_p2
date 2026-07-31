import logging
import sys
import os

# Ensure the parent directory is in PYTHONPATH so we can import app modules
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from backend.app.ml.trainer import ModelTrainer

def main():
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s - %(levelname)s - %(message)s"
    )
    logger = logging.getLogger(__name__)
    
    logger.info("Initializing model training pipeline...")
    try:
        trainer = ModelTrainer()
        best_name, metrics = trainer.run_training()
        logger.info(f"Training completed successfully! Best model: {best_name}")
        logger.info(f"Metrics: {metrics}")
    except Exception as e:
        logger.error(f"Model training failed: {e}", exc_info=True)

if __name__ == "__main__":
    main()

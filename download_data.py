import os
import urllib.request
import logging

# Configure logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)

# Target directory
DATASET_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "dataset")
os.makedirs(DATASET_DIR, exist_ok=True)

# Candidate URLs for each file
URL_CANDIDATES = {
    "train.csv": [
        "https://raw.githubusercontent.com/lex-ty/house-prices-advanced-regression-techniques/master/train.csv",
        "https://raw.githubusercontent.com/eddiexunyc/DATA605_FINAL/main/Resources/train.csv",
        "https://raw.githubusercontent.com/JayS420/Tabnetdataset/main/train.csv",
        "https://raw.githubusercontent.com/RonBalaban/CUNY-SPS-R/main/train.csv"
    ],
    "test.csv": [
        "https://raw.githubusercontent.com/lex-ty/house-prices-advanced-regression-techniques/master/test.csv",
        "https://raw.githubusercontent.com/eddiexunyc/DATA605_FINAL/main/Resources/test.csv",
        "https://raw.githubusercontent.com/JayS420/Tabnetdataset/main/test.csv",
        "https://raw.githubusercontent.com/RonBalaban/CUNY-SPS-R/main/test.csv"
    ],
    "data_description.txt": [
        "http://jse.amstat.org/v19n3/decock/DataDocumentation.txt",
        "https://raw.githubusercontent.com/snap-stanford/MLAgentBench/main/assets/house-prices/data_description.txt",
        "https://raw.githubusercontent.com/lex-ty/house-prices-advanced-regression-techniques/master/data_description.txt",
        "https://raw.githubusercontent.com/eddiexunyc/DATA605_FINAL/main/Resources/data_description.txt",
        "https://raw.githubusercontent.com/RonBalaban/CUNY-SPS-R/main/data_description.txt"
    ]
}

def download_file(filename, urls):
    dest_path = os.path.join(DATASET_DIR, filename)
    if os.path.exists(dest_path) and os.path.getsize(dest_path) > 0:
        logger.info(f"File {filename} already exists at {dest_path}. Skipping download.")
        return True

    logger.info(f"Downloading {filename}...")
    for url in urls:
        try:
            logger.info(f"Trying to download from: {url}")
            urllib.request.urlretrieve(url, dest_path)
            if os.path.exists(dest_path) and os.path.getsize(dest_path) > 0:
                logger.info(f"Successfully downloaded {filename} to {dest_path}")
                return True
        except Exception as e:
            logger.warning(f"Failed to download {filename} from {url}: {e}")
            if os.path.exists(dest_path):
                os.remove(dest_path) # Clean up partial download
    
    logger.error(f"Failed to download {filename} from all candidate URLs.")
    return False

def main():
    success = True
    for filename, urls in URL_CANDIDATES.items():
        if not download_file(filename, urls):
            success = False
    
    if success:
        logger.info("All dataset files downloaded successfully!")
    else:
        logger.error("Some dataset files could not be downloaded. Please place them in the 'dataset' directory manually.")

if __name__ == "__main__":
    main()

import os
import logging
import numpy as np
import pandas as pd
from fastapi import APIRouter, HTTPException
from backend.app.core.config import settings

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/analytics", tags=["EDA & Analytics"])

def get_train_df():
    path = os.path.join(settings.DATASET_DIR, "train.csv")
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="Dataset train.csv not found.")
    return pd.read_csv(path)

@router.get("/eda")
def get_eda_data():
    """Calculates distributions and correlation analytics for the EDA dashboard page."""
    try:
        df = get_train_df()
        
        # 1. Price Distribution Histogram (15 bins)
        prices = df["SalePrice"].dropna()
        counts, edges = np.histogram(prices, bins=15)
        price_dist = []
        for i in range(len(counts)):
            price_dist.append({
                "bin_range": f"${int(edges[i]/1000)}k - ${int(edges[i+1]/1000)}k",
                "count": int(counts[i])
            })

        # 2. Scatter Plot: GrLivArea vs SalePrice (limit to 300 random samples to optimize frontend rendering)
        df_scatter = df[["GrLivArea", "SalePrice", "OverallQual"]].dropna()
        if len(df_scatter) > 300:
            df_scatter = df_scatter.sample(n=300, random_state=42)
        scatter_data = df_scatter.rename(columns={
            "GrLivArea": "area",
            "SalePrice": "price",
            "OverallQual": "quality"
        }).to_dict(orient="records")

        # 3. Box Plot Data: SalePrice vs OverallQual (Calculates min, q1, median, q3, max)
        box_data = []
        for qual in sorted(df["OverallQual"].unique()):
            qual_prices = df[df["OverallQual"] == qual]["SalePrice"].dropna()
            if len(qual_prices) > 0:
                box_data.append({
                    "quality": int(qual),
                    "min": float(qual_prices.min()),
                    "q1": float(np.percentile(qual_prices, 25)),
                    "median": float(qual_prices.median()),
                    "q3": float(np.percentile(qual_prices, 75)),
                    "max": float(qual_prices.max()),
                    "count": len(qual_prices)
                })

        # 4. Missing Values Analysis
        missing = df.isnull().sum()
        missing = missing[missing > 0].sort_values(ascending=False)
        missing_pct = (missing / len(df)) * 100
        missing_data = []
        for col in missing.index:
            missing_data.append({
                "column": col,
                "missing_count": int(missing[col]),
                "percentage": float(round(missing_pct[col], 2))
            })
            
        # 5. Correlation Matrix for top numerical columns
        top_numerical = ["SalePrice", "GrLivArea", "OverallQual", "GarageCars", "TotalBsmtSF", "FullBath", "YearBuilt", "LotArea"]
        df_corr = df[top_numerical].dropna()
        corr_matrix = df_corr.corr().round(2)
        
        # Flatten correlation matrix for frontend usage (easy to render in grid)
        corr_data = []
        for r_name in corr_matrix.index:
            for c_name in corr_matrix.columns:
                corr_data.append({
                    "x": r_name,
                    "y": c_name,
                    "value": float(corr_matrix.loc[r_name, c_name])
                })

        # 6. Basic stats cards
        stats = {
            "total_records": len(df),
            "avg_price": float(prices.mean()),
            "median_price": float(prices.median()),
            "max_price": float(prices.max()),
            "min_price": float(prices.min()),
            "avg_size_sqft": float(df["GrLivArea"].mean())
        }

        return {
            "stats": stats,
            "price_distribution": price_dist,
            "scatter_area_price": scatter_data,
            "box_quality_price": box_data,
            "missing_values": missing_data[:10], # top 10 missing
            "correlation_matrix": corr_data
        }
    except Exception as e:
        logger.error(f"Failed to generate EDA data: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to fetch EDA data: {str(e)}")

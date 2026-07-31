import pandas as pd
import numpy as np
from sklearn.base import BaseEstimator, TransformerMixin
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler, RobustScaler, OneHotEncoder

class AmesFeatureEngineer(BaseEstimator, TransformerMixin):
    """Custom Scikit-Learn transformer for Ames Housing Feature Engineering."""
    def __init__(self):
        pass

    def fit(self, X, y=None):
        return self

    def transform(self, X):
        # Create copy to prevent modifying original dataframe in-place
        X = pd.DataFrame(X).copy()
        
        # 1. Total Square Footage
        gr_liv = X.get('GrLivArea', 0).fillna(0)
        total_bsmt = X.get('TotalBsmtSF', 0).fillna(0)
        first_flr = X.get('1stFlrSF', 0).fillna(0)
        second_flr = X.get('2ndFlrSF', 0).fillna(0)
        X['TotalSF'] = gr_liv + total_bsmt + first_flr + second_flr

        # 2. Overall Quality & Condition Interaction
        overall_qual = X.get('OverallQual', 5).fillna(5)
        overall_cond = X.get('OverallCond', 5).fillna(5)
        X['OverallQualScore'] = overall_qual * overall_cond

        # 3. House Age (Sold Year - Built Year)
        yr_sold = X.get('YrSold', 2010).fillna(2010)
        yr_built = X.get('YearBuilt', 2000).fillna(2000)
        X['HouseAge'] = yr_sold - yr_built
        X['HouseAge'] = X['HouseAge'].clip(lower=0)

        # 4. Remodeled Age (Sold Year - Remod Year)
        yr_remod = X.get('YearRemodAdd', 2000).fillna(2000)
        X['RemodeledAge'] = yr_sold - yr_remod
        X['RemodeledAge'] = X['RemodeledAge'].clip(lower=0)

        # 5. Total Bathrooms (Full + 0.5*Half)
        full_bath = X.get('FullBath', 0).fillna(0)
        half_bath = X.get('HalfBath', 0).fillna(0)
        bsmt_full_bath = X.get('BsmtFullBath', 0).fillna(0)
        bsmt_half_bath = X.get('BsmtHalfBath', 0).fillna(0)
        X['TotalBathrooms'] = full_bath + (half_bath * 0.5) + bsmt_full_bath + (bsmt_half_bath * 0.5)

        # 6. Total Porch Area
        open_porch = X.get('OpenPorchSF', 0).fillna(0)
        enclosed_porch = X.get('EnclosedPorch', 0).fillna(0)
        three_ssn = X.get('3SsnPorch', 0).fillna(0)
        screen_porch = X.get('ScreenPorch', 0).fillna(0)
        wood_deck = X.get('WoodDeckSF', 0).fillna(0)
        X['TotalPorchArea'] = open_porch + enclosed_porch + three_ssn + screen_porch + wood_deck

        # 7. Total Outdoor Area (Lot Area - 1st Floor SF)
        lot_area = X.get('LotArea', 0).fillna(0)
        first_flr_sf = X.get('1stFlrSF', 0).fillna(0)
        X['TotalOutdoorArea'] = lot_area - first_flr_sf
        X['TotalOutdoorArea'] = X['TotalOutdoorArea'].clip(lower=0)

        return X

def get_preprocessor(numerical_cols, categorical_cols, scaler_type="robust"):
    """
    Creates a scikit-learn ColumnTransformer for preprocessing and scaling.
    Args:
        numerical_cols (list): List of numerical features.
        categorical_cols (list): List of categorical features.
        scaler_type (str): "standard" or "robust".
    Returns:
        ColumnTransformer
    """
    # Select feature scaler
    scaler = RobustScaler() if scaler_type == "robust" else StandardScaler()

    # Numerical feature preprocessing pipeline
    num_pipeline = Pipeline([
        ('imputer', SimpleImputer(strategy='median')),
        ('scaler', scaler)
    ])

    # Categorical feature preprocessing pipeline
    cat_pipeline = Pipeline([
        ('imputer', SimpleImputer(strategy='most_frequent')),
        ('onehot', OneHotEncoder(handle_unknown='ignore', sparse_output=False))
    ])

    # Column transformer
    preprocessor = ColumnTransformer(
        transformers=[
            ('num', num_pipeline, numerical_cols),
            ('cat', cat_pipeline, categorical_cols)
        ],
        remainder='drop'
    )

    return preprocessor

def get_pipeline(numerical_cols, categorical_cols, regressor, scaler_type="robust"):
    """
    Builds the complete modeling pipeline.
    """
    # Combine feature engineering, preprocessing, and the final estimator model
    pipeline = Pipeline([
        ('engineer', AmesFeatureEngineer()),
        ('preprocess', get_preprocessor(numerical_cols, categorical_cols, scaler_type)),
        ('model', regressor)
    ])
    return pipeline

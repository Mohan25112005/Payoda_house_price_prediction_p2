import pytest
import numpy as np
import pandas as pd
from backend.app.ml.pipeline import AmesFeatureEngineer, get_pipeline
from sklearn.linear_model import Ridge

def test_ames_feature_engineer():
    """Tests that the feature engineer properly adds custom columns."""
    # Build sample row
    sample_data = {
        'GrLivArea': [1500],
        'TotalBsmtSF': [1000],
        '1stFlrSF': [900],
        '2ndFlrSF': [600],
        'OverallQual': [8],
        'OverallCond': [5],
        'YearBuilt': [1995],
        'YearRemodAdd': [2000],
        'YrSold': [2008],
        'FullBath': [2],
        'HalfBath': [1],
        'BsmtFullBath': [1],
        'BsmtHalfBath': [0],
        'LotArea': [10000],
        'OpenPorchSF': [50],
        'EnclosedPorch': [0],
        '3SsnPorch': [0],
        'ScreenPorch': [0],
        'WoodDeckSF': [100]
    }
    df = pd.DataFrame(sample_data)
    
    engineer = AmesFeatureEngineer()
    df_transformed = engineer.transform(df)
    
    # Assert columns added
    assert 'TotalSF' in df_transformed.columns
    assert 'OverallQualScore' in df_transformed.columns
    assert 'HouseAge' in df_transformed.columns
    assert 'RemodeledAge' in df_transformed.columns
    assert 'TotalBathrooms' in df_transformed.columns
    assert 'TotalPorchArea' in df_transformed.columns
    assert 'TotalOutdoorArea' in df_transformed.columns
    
    # Assert values
    assert df_transformed['TotalSF'].iloc[0] == 4000 # 1500 + 1000 + 900 + 600
    assert df_transformed['OverallQualScore'].iloc[0] == 40 # 8 * 5
    assert df_transformed['HouseAge'].iloc[0] == 13 # 2008 - 1995
    assert df_transformed['RemodeledAge'].iloc[0] == 8 # 2008 - 2000
    assert df_transformed['TotalBathrooms'].iloc[0] == 3.0 # 2 + 0.5 + 1.0/2 * 0 + 1.0 * 1
    assert df_transformed['TotalPorchArea'].iloc[0] == 150 # 50 + 100
    assert df_transformed['TotalOutdoorArea'].iloc[0] == 9100 # 10000 - 900

def test_pipeline_fit_predict():
    """Tests that the custom preprocessing column routing compiles and predicts."""
    # Build sample dataset
    data = {
        'GrLivArea': [1200, 1800, 1500],
        'TotalBsmtSF': [800, 1200, 900],
        '1stFlrSF': [800, 1000, 900],
        '2ndFlrSF': [400, 800, 600],
        'OverallQual': [6, 8, 7],
        'OverallCond': [5, 6, 5],
        'YearBuilt': [1990, 2005, 1998],
        'YearRemodAdd': [1992, 2006, 1998],
        'YrSold': [2008, 2009, 2007],
        'FullBath': [1, 2, 2],
        'HalfBath': [1, 0, 1],
        'BsmtFullBath': [0, 1, 0],
        'BsmtHalfBath': [1, 0, 0],
        'LotArea': [8000, 12000, 10000],
        'OpenPorchSF': [20, 100, 50],
        'EnclosedPorch': [0, 0, 0],
        '3SsnPorch': [0, 0, 0],
        'ScreenPorch': [0, 0, 0],
        'WoodDeckSF': [0, 200, 100],
        'MSZoning': ['RL', 'RL', 'RM'],
        'Neighborhood': ['CollgCr', 'Veenker', 'CollgCr']
    }
    df = pd.DataFrame(data)
    y = np.array([150000, 250000, 190000])
    
    num_cols = ['GrLivArea', 'TotalBsmtSF', '1stFlrSF', '2ndFlrSF', 'OverallQual', 'OverallCond', 
                'YearBuilt', 'YearRemodAdd', 'YrSold', 'FullBath', 'HalfBath', 'BsmtFullBath', 
                'BsmtHalfBath', 'LotArea', 'OpenPorchSF', 'EnclosedPorch', '3SsnPorch', 
                'ScreenPorch', 'WoodDeckSF']
    cat_cols = ['MSZoning', 'Neighborhood']
    
    # Build and fit pipeline
    pipeline = get_pipeline(num_cols, cat_cols, Ridge(), scaler_type="robust")
    pipeline.fit(df, y)
    
    # Run prediction
    predictions = pipeline.predict(df)
    
    assert len(predictions) == 3
    assert all(p > 0 for p in predictions)

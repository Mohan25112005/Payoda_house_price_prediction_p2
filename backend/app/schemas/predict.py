from pydantic import BaseModel, Field
from datetime import datetime
from typing import List, Dict, Any, Optional

class HousePredictionInput(BaseModel):
    # Numerical features with default median/standard values
    MSSubClass: int = Field(20, description="The building class")
    LotFrontage: float = Field(70.0, description="Linear feet of street connected to property")
    LotArea: float = Field(9000.0, description="Lot size in square feet")
    OverallQual: int = Field(6, ge=1, le=10, description="Overall material and finish quality")
    OverallCond: int = Field(5, ge=1, le=10, description="Overall condition rating")
    YearBuilt: int = Field(1975, description="Original construction date")
    YearRemodAdd: int = Field(1980, description="Remodel date")
    MasVnrArea: float = Field(0.0, description="Masonry veneer area in square feet")
    BsmtFinSF1: float = Field(0.0, description="Type 1 finished square feet")
    BsmtFinSF2: float = Field(0.0, description="Type 2 finished square feet")
    BsmtUnfSF: float = Field(0.0, description="Unfinished square feet of basement area")
    TotalBsmtSF: float = Field(0.0, description="Total square feet of basement area")
    first_flr_sf: float = Field(1000.0, alias="1stFlrSF", description="First Floor square feet")
    second_flr_sf: float = Field(0.0, alias="2ndFlrSF", description="Second floor square feet")
    LowQualFinSF: float = Field(0.0, description="Low quality finished square feet (all floors)")
    GrLivArea: float = Field(1500.0, description="Above grade (ground) living area square feet")
    BsmtFullBath: int = Field(0, description="Basement full bathrooms")
    BsmtHalfBath: int = Field(0, description="Basement half bathrooms")
    FullBath: int = Field(2, description="Full bathrooms above grade")
    HalfBath: int = Field(0, description="Half baths above grade")
    BedroomAbvGr: int = Field(3, description="Number of bedrooms above basement level")
    KitchenAbvGr: int = Field(1, description="Number of kitchens")
    TotRmsAbvGrd: int = Field(6, description="Total rooms above grade (does not include bathrooms)")
    Fireplaces: int = Field(0, description="Number of fireplaces")
    GarageYrBlt: float = Field(1980.0, description="Year garage was built")
    GarageCars: int = Field(2, description="Size of garage in car capacity")
    GarageArea: float = Field(480.0, description="Size of garage in square feet")
    WoodDeckSF: float = Field(0.0, description="Wood deck area in square feet")
    OpenPorchSF: float = Field(0.0, description="Open porch area in square feet")
    EnclosedPorch: float = Field(0.0, description="Enclosed porch area in square feet")
    three_ssn_porch: float = Field(0.0, alias="3SsnPorch", description="Three season porch area in square feet")
    ScreenPorch: float = Field(0.0, description="Screen porch area in square feet")
    PoolArea: float = Field(0.0, description="Pool area in square feet")
    MiscVal: float = Field(0.0, description="Value of miscellaneous feature")
    MoSold: int = Field(6, ge=1, le=12, description="Month Sold")
    YrSold: int = Field(2008, description="Year Sold")

    # Categorical features with default mode values
    MSZoning: str = "RL"
    Street: str = "Pave"
    Alley: str = "NA"
    LotShape: str = "Reg"
    LandContour: str = "Lvl"
    Utilities: str = "AllPub"
    LotConfig: str = "Inside"
    LandSlope: str = "Gtl"
    Neighborhood: str = "CollgCr"
    Condition1: str = "Norm"
    Condition2: str = "Norm"
    BldgType: str = "1Fam"
    HouseStyle: str = "1Story"
    RoofStyle: str = "Gable"
    RoofMatl: str = "CompShg"
    Exterior1st: str = "VinylSd"
    Exterior2nd: str = "VinylSd"
    MasVnrType: str = "None"
    ExterQual: str = "TA"
    ExterCond: str = "TA"
    Foundation: str = "PConc"
    BsmtQual: str = "TA"
    BsmtCond: str = "TA"
    BsmtExposure: str = "No"
    BsmtFinType1: str = "Unf"
    BsmtFinType2: str = "Unf"
    Heating: str = "GasA"
    HeatingQC: str = "TA"
    CentralAir: str = "Y"
    Electrical: str = "SBrkr"
    KitchenQual: str = "TA"
    Functional: str = "Typ"
    FireplaceQu: str = "NA"
    GarageType: str = "Attchd"
    GarageFinish: str = "Unf"
    GarageQual: str = "TA"
    GarageCond: str = "TA"
    PavedDrive: str = "Y"
    PoolQC: str = "NA"
    Fence: str = "NA"
    MiscFeature: str = "NA"
    SaleType: str = "WD"
    SaleCondition: str = "Normal"

    # Allow arbitrary extra fields for dynamic mapping/engineering
    model_config = {
        "populate_by_name": True,
        "json_schema_extra": {
            "example": {
                "GrLivArea": 1800,
                "OverallQual": 7,
                "TotalBsmtSF": 900,
                "FullBath": 2,
                "GarageCars": 2,
                "YearBuilt": 1995,
                "Neighborhood": "CollgCr",
                "MSSubClass": 60
            }
        }
    }

class FeatureContribution(BaseModel):
    feature: str
    raw_value: str
    contribution: float

class PredictionResponse(BaseModel):
    predicted_price: float
    base_value: float
    contributions: List[FeatureContribution]
    prediction_time_ms: float
    model_version: str
    method: str

class PredictionHistoryResponse(BaseModel):
    id: int
    user_id: Optional[int]
    input_features: Dict[str, Any]
    predicted_price: float
    prediction_time_ms: float
    model_version: str
    created_at: datetime

    class Config:
        from_attributes = True

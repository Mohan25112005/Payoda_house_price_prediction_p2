# House Price Prediction System

A production-ready, full-stack Machine Learning web application built to predict residential house selling prices in Ames, Iowa using the Kaggle **House Prices: Advanced Regression Techniques** dataset. 

The system features real-time model retraining across 10+ algorithms, comparative metrics visualization, custom dataset updates, drag-and-drop CSV batch testing (Kaggle submission export), database history logs, JWT authentication, and local explainable AI (SHAP waterfall charts) served on a glossy Glassmorphic React dashboard.

---

## Technical Stack

*   **Frontend**: React.js (Vite), Tailwind CSS (Glassmorphism design), React Router, Axios, Recharts, Framer Motion, React Hook Form.
*   **Backend**: Python 3.10, FastAPI, Scikit-learn, XGBoost, LightGBM, CatBoost, Joblib, SHAP, ReportLab (PDF generation).
*   **Database**: PostgreSQL (Production) / SQLite (Local Fallback).
*   **DevOps**: Docker, Docker Compose, Nginx.

---

## Folder Structure

```
house-price-prediction/
├── backend/                  # FastAPI Application
│   ├── app/
│   │   ├── api/              # API Endpoints (auth, predict, train, admin)
│   │   ├── core/             # Configuration & Security (JWT)
│   │   ├── db/               # Database Session & models
│   │   ├── ml/               # OOP Pipeline, Trainer & SHAP explainer
│   │   ├── schemas/          # Pydantic validation schemas
│   │   ├── utils/            # Multi-channel logger & PDF Report generator
│   │   └── main.py           # FastAPI entrypoint
│   ├── requirements.txt      # Python dependencies
│   └── tests/                # Pytest unit & integration tests
├── frontend/                 # React SPA (Vite + Tailwind)
│   ├── src/
│   │   ├── components/       # Visual Cards, Sidebar, Forms
│   │   ├── context/          # Auth context & Axios setup
│   │   ├── pages/            # Dashboard panels (EDA, Compare, Wizard)
│   │   ├── styles/           # Tailwind configuration
│   │   └── App.jsx
│   ├── package.json
│   └── vite.config.js
├── docker/                   # Docker files & docker-compose configurations
│   ├── backend.Dockerfile
│   ├── frontend.Dockerfile
│   ├── nginx.conf            # Nginx static server config
│   └── docker-compose.yml    # Database, Backend & Frontend orchestrator
├── dataset/                  # Dataset storage (train.csv, test.csv)
├── model/                    # Saved models (best_model.joblib, metrics.json)
├── reports/                  # Generated PDF reports
└── README.md
```

---

## Features Showcase

*   **Premium Glassmorphism Interface**: Tailored styling using blur filters, fine borders, and deep gradients matching modern dark-mode aesthetics.
*   **Interactive SHAP Waterfall Charts**: High-performance local explanations displaying exactly how individual features (e.g. +$24k for overall quality, -$8k for house age) affect the baseline dataset price.
*   **Real-time Log Tailing**: Terminal-style console displaying backend model compilation logs directly in the admin panel using polling.
*   **Automated Model Retraining**: Admins can retrain the ML pipeline in one click. The server tests 10+ regression models in the background and saves the overall best model (lowest RMSE, highest R²).
*   **Kaggle Submission Exporter**: Automatically formats uploaded Kaggle `test.csv` predictions into a compliant `submission.csv` containing only `Id` and `SalePrice` for direct download.
*   **Printable PDF Reports**: Downloads styled PDF summaries for prediction histories, detailing specification tables, pricing charts, and models version metadata.

---

## Quickstart Guide

### Option 1: Docker Compose (Recommended - Production Ready)

The container configuration builds Node.js assets into an Nginx static image and launches it alongside Python FastAPI and a PostgreSQL database.

1.  Open your terminal inside the `docker/` folder:
    ```bash
    cd docker
    ```
2.  Launch the services in detached mode:
    ```bash
    docker-compose up --build -d
    ```
3.  Access the web dashboard in your browser:
    *   **Frontend Client**: [http://localhost](http://localhost) (Port 80)
    *   **FastAPI Swagger Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)

### Option 2: Local Installation (Development Mode)

If running locally without Docker:

#### 1. Setup Backend
1.  Navigate to the project root and create a virtual environment:
    ```bash
    python -m venv venv
    venv\Scripts\activate      # On Windows
    source venv/bin/activate   # On Linux/macOS
    ```
2.  Install Python dependencies:
    ```bash
    pip install -r backend/requirements.txt
    ```
3.  Run the dataset downloader to fetch the Ames csv files:
    ```bash
    python download_data.py
    ```
4.  Start the FastAPI application:
    ```bash
    uvicorn backend.app.main:app --reload
    ```
    *Note: The app defaults to a local SQLite database `backend/app/house_prediction.db` if PostgreSQL is not active.*

#### 2. Setup Frontend
1.  Navigate to the `frontend/` directory:
    ```bash
    cd frontend
    ```
2.  Install packages and launch the Vite development server:
    ```bash
    npm install
    npm run dev
    ```
3.  Access the developer client at [http://localhost:5173](http://localhost:5173).

---

## Getting Started: Bootstrap & Training

1.  **Register Account**: Go to [http://localhost/register](http://localhost/register) and create an account. The **very first registered user** in the system automatically escalates to the **Admin** role.
2.  **Access Admin Panel**: Navigate to the "Admin Panel" in the sidebar.
3.  **Train Models**: Click **"Run Complete ML Trainer"**. The system will download training logs and compile 10+ models. You can monitor the progress inside the black console terminal.
4.  **Ready to Predict**: Once training is complete, the metrics cards in the "Dashboard" and the "Predict Price" forms will become fully active!

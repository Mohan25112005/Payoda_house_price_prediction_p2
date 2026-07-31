import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from backend.app.main import app
from backend.app.db.session import Base, get_db

# Create an in-memory SQLite database specifically for testing
SQLALCHEMY_DATABASE_URL = "sqlite:///./test_database.db"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Override the database dependency in testing
def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db

client = TestClient(app)

@pytest.fixture(scope="module", autouse=True)
def setup_db():
    # Setup test tables
    Base.metadata.create_all(bind=engine)
    yield
    # Clean up test tables
    Base.metadata.drop_all(bind=engine)
    import os
    if os.path.exists("./test_database.db"):
        os.remove("./test_database.db")

def test_root_endpoint():
    """Verifies that the welcome route returns standard metadata."""
    response = client.get("/")
    assert response.status_code == 200
    assert response.json()["status"] == "Running"
    assert "version" in response.json()

def test_health_endpoint():
    """Verifies that the container orchestration health probe is functional."""
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "Healthy"

def test_user_registration_and_login():
    """Verifies user registration, login forms, and me endpoints integration."""
    # 1. Register a test user
    reg_payload = {
        "username": "testuser",
        "email": "testuser@example.com",
        "password": "testpassword",
        "role": "user"
    }
    response_reg = client.post("/api/auth/register", json=reg_payload)
    assert response_reg.status_code == 201
    assert response_reg.json()["username"] == "testuser"
    assert response_reg.json()["role"] == "admin" # The first user registers as admin automatically!

    # 2. Login as the user
    login_payload = {
        "username": "testuser",
        "password": "testpassword"
      }
    response_login = client.post("/api/auth/login", json=login_payload)
    assert response_login.status_code == 200
    assert "access_token" in response_login.json()
    token = response_login.json()["access_token"]

    # 3. Retrieve profile using JWT token
    headers = {"Authorization": f"Bearer {token}"}
    response_me = client.get("/api/auth/me", headers=headers)
    assert response_me.status_code == 200
    assert response_me.json()["username"] == "testuser"
    assert response_me.json()["role"] == "admin"

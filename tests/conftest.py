"""pytest configuration and shared fixtures."""

import os

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, Session
from sqlalchemy.pool import StaticPool

os.environ.setdefault("DATABASE_URL", "sqlite:///:memory:")
os.environ.setdefault("SECRET_KEY", "test-secret-key-for-pytest-only")

from app.database import Base, get_db
from app.main import app
from app import models, auth

# Use in-memory SQLite for tests
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"
engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db

@pytest.fixture(scope="function")
def db():
    """Create a fresh database for each test."""
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    yield db
    db.close()
    Base.metadata.drop_all(bind=engine)

@pytest.fixture
def client():
    """Create a TestClient for API testing."""
    Base.metadata.create_all(bind=engine)
    return TestClient(app)

@pytest.fixture
def admin_user(db: Session):
    """Create an admin user for testing."""
    hashed_pwd = auth.get_password_hash("admin123")
    user = models.User(
        username="admin_user",
        email="admin@test.com",
        hashed_password=hashed_pwd,
        is_admin=True,
        role="admin",
        is_verified=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

@pytest.fixture
def student_user(db: Session):
    """Create a regular student user for testing."""
    hashed_pwd = auth.get_password_hash("student123")
    user = models.User(
        username="student_user",
        email="student@test.com",
        hashed_password=hashed_pwd,
        is_admin=False,
        role="student",
        is_verified=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

@pytest.fixture
def another_student_user(db: Session):
    """Create another student user for testing."""
    hashed_pwd = auth.get_password_hash("student456")
    user = models.User(
        username="another_student",
        email="another@test.com",
        hashed_password=hashed_pwd,
        is_admin=False,
        role="student",
        is_verified=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

@pytest.fixture
def skill(db: Session):
    """Create a test skill."""
    skill = models.Skill(
        name="Test Python Course",
        description="A test course",
        is_free=True,
        price_ngn=0.0,
        price_usd=0.0
    )
    db.add(skill)
    db.commit()
    db.refresh(skill)
    return skill

@pytest.fixture
def enrolled_user(db: Session, student_user: models.User, skill: models.Skill):
    """Create a user enrolled in a skill."""
    access = models.UserSkillAccess(
        user_id=student_user.id,
        skill_id=skill.id,
        active=True
    )
    db.add(access)
    db.commit()
    return student_user

@pytest.fixture
def broadcast(db: Session, skill: models.Skill):
    """Create a test broadcast."""
    broadcast = models.InstructorBroadcast(
        skill_id=skill.id,
        title="Test Broadcast",
        content="This is a test broadcast",
        video_url=None
    )
    db.add(broadcast)
    db.commit()
    db.refresh(broadcast)
    return broadcast

def get_token(client: TestClient, email: str, password: str) -> str:
    """Helper to get JWT token for a user."""
    response = client.post(
        "/login",
        data={"username": email, "password": password}
    )
    if response.status_code == 200:
        return response.json()["access_token"]
    return None


@pytest.fixture
def student_auth_headers(student_user: models.User) -> dict:
    token = auth.create_access_token(data={"sub": student_user.email, "role": student_user.role})
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def admin_auth_headers(admin_user: models.User) -> dict:
    token = auth.create_access_token(data={"sub": admin_user.email, "role": admin_user.role})
    return {"Authorization": f"Bearer {token}"}


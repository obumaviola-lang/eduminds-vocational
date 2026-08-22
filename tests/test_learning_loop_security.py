from jose import jwt
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app import auth, models


def _create_user(
    db: Session,
    *,
    username: str,
    email: str,
    password: str,
    role: str,
    is_admin: bool,
    is_verified: bool = True,
) -> models.User:
    user = models.User(
        username=username,
        email=email,
        hashed_password=auth.get_password_hash(password),
        role=role,
        is_admin=is_admin,
        is_verified=is_verified,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def _login(client: TestClient, username: str, password: str) -> str:
    response = client.post("/login", data={"username": username, "password": password})
    assert response.status_code == 200
    return response.json()["access_token"]


def test_student_forbidden_to_create_course(client: TestClient, db: Session):
    _create_user(
        db,
        username="student_user",
        email="student@test.com",
        password="student123",
        role="student",
        is_admin=False,
    )
    student_token = _login(client, "student_user", "student123")

    response = client.post(
        "/courses",
        json={"name": "Security Basics", "description": "Student should not create this"},
        headers={"Authorization": f"Bearer {student_token}"},
    )

    assert response.status_code == 403


def test_admin_obumaniebisu_can_create_course(client: TestClient, db: Session):
    _create_user(
        db,
        username="obumaniebisu",
        email="obumaniebisu@test.com",
        password="admin123",
        role="admin",
        is_admin=True,
    )
    admin_token = _login(client, "obumaniebisu", "admin123")

    response = client.post(
        "/courses",
        json={
            "name": "Azure Cloud Foundations",
            "description": "Admin-created course",
            "is_free": True,
            "price_ngn": 0,
            "price_usd": 0,
        },
        headers={"Authorization": f"Bearer {admin_token}"},
    )

    assert response.status_code == 201
    payload = response.json()
    assert payload["name"] == "Azure Cloud Foundations"
    assert payload["created_by"] == "obumaniebisu"


def test_login_returns_valid_jwt(client: TestClient, db: Session):
    _create_user(
        db,
        username="jwt_user",
        email="jwt@test.com",
        password="jwt123",
        role="student",
        is_admin=False,
    )

    response = client.post("/login", data={"username": "jwt_user", "password": "jwt123"})

    assert response.status_code == 200
    body = response.json()
    assert body["token_type"] == "bearer"
    assert "access_token" in body

    decoded = jwt.decode(body["access_token"], auth.SECRET_KEY, algorithms=[auth.ALGORITHM])
    assert decoded["username"] == "jwt_user"
    assert decoded["role"] == "student"
    assert decoded["sub"] == "jwt@test.com"
    assert "exp" in decoded

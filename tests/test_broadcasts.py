"""Tests for the broadcast system."""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session
from app import models, auth

@pytest.fixture
def client_fixture(client):
    """Wrapper for client fixture."""
    return client

def get_token_helper(client: TestClient, email: str, password: str) -> str:
    """Helper to get JWT token for a user."""
    response = client.post(
        "/login",
        data={"username": email, "password": password}
    )
    if response.status_code == 200:
        return response.json()["access_token"]
    return None

class TestBroadcastAdminSecurity:
    """Tests for admin-only broadcast creation."""

    def test_admin_can_post_broadcast(self, client: TestClient, admin_user: models.User, skill: models.Skill):
        """Test that an admin user can successfully post a broadcast."""
        token = get_token_helper(client, "admin@test.com", "admin123")
        assert token is not None

        payload = {
            "skill_id": skill.id,
            "title": "Admin Announcement",
            "content": "Welcome to the course!",
            "video_url": None
        }

        response = client.post(
            "/admin/broadcast",
            data={
                "skill_id": str(skill.id),
                "title": "Admin Announcement",
                "content": "Welcome to the course!",
                "video_url": ""
            },
            headers={"Authorization": f"Bearer {token}"}
        )

        # Admin POST redirects or returns form, likely 200 with template
        assert response.status_code in [200, 303, 307]

    def test_student_cannot_post_broadcast(self, client: TestClient, student_user: models.User, skill: models.Skill):
        """Test that a student user cannot post a broadcast."""
        token = get_token_helper(client, "student@test.com", "student123")
        assert token is not None

        response = client.post(
            "/admin/broadcast",
            data={
                "skill_id": str(skill.id),
                "title": "Student Attempt",
                "content": "This should fail",
                "video_url": ""
            },
            headers={"Authorization": f"Bearer {token}"}
        )

        # Should be forbidden (403) or unauthorized (401/307 redirect)
        assert response.status_code in [403, 401, 307]

    def test_unauthenticated_cannot_post_broadcast(self, client: TestClient, skill: models.Skill):
        """Test that unauthenticated users cannot post broadcasts."""
        response = client.post(
            "/admin/broadcast",
            data={
                "skill_id": str(skill.id),
                "title": "No Auth",
                "content": "This should fail",
                "video_url": ""
            }
        )

        # Should be unauthorized or redirect to login
        assert response.status_code in [401, 307, 303]


class TestBroadcastReadStatus:
    """Tests for read-status tracking."""

    def test_mark_broadcast_as_read(self, client: TestClient, db: Session, enrolled_user: models.User, skill: models.Skill, broadcast: models.InstructorBroadcast):
        """Test marking a broadcast as read."""
        token = get_token_helper(client, "student@test.com", "student123")
        assert token is not None

        # Mark as read
        response = client.post(
            f"/api/broadcast/{broadcast.id}/read",
            headers={"Authorization": f"Bearer {token}"}
        )

        assert response.status_code == 200
        data = response.json()
        assert data["status"] in ["read", "already_read"]

    def test_read_status_idempotent(self, client: TestClient, db: Session, enrolled_user: models.User, skill: models.Skill, broadcast: models.InstructorBroadcast):
        """Test that marking read twice is idempotent."""
        token = get_token_helper(client, "student@test.com", "student123")

        # Mark as read first time
        response1 = client.post(
            f"/api/broadcast/{broadcast.id}/read",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert response1.status_code == 200
        assert response1.json()["status"] == "read"

        # Mark as read second time
        response2 = client.post(
            f"/api/broadcast/{broadcast.id}/read",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert response2.status_code == 200
        assert response2.json()["status"] == "already_read"

    def test_unread_only_filter(self, client: TestClient, db: Session, enrolled_user: models.User, skill: models.Skill):
        """Test filtering broadcasts by unread status."""
        # Create two broadcasts
        b1 = models.InstructorBroadcast(
            skill_id=skill.id,
            title="Unread Update",
            content="Not read yet",
            video_url=None
        )
        b2 = models.InstructorBroadcast(
            skill_id=skill.id,
            title="Already Read",
            content="Already seen this",
            video_url=None
        )
        db.add(b1)
        db.add(b2)
        db.commit()
        db.refresh(b1)
        db.refresh(b2)

        # Mark b2 as read
        status = models.BroadcastReadStatus(
            broadcast_id=b2.id,
            user_id=enrolled_user.id
        )
        db.add(status)
        db.commit()

        token = get_token_helper(client, "student@test.com", "student123")

        # Get unread only
        response = client.get(
            "/api/broadcasts?page=1&limit=10&unread_only=true",
            headers={"Authorization": f"Bearer {token}"}
        )

        assert response.status_code == 200
        data = response.json()
        # Should only have b1 in results
        assert len(data["broadcasts"]) == 1
        assert data["broadcasts"][0]["title"] == "Unread Update"
        assert data["broadcasts"][0]["is_read"] is False

    def test_newest_sort_order(self, client: TestClient, db: Session, enrolled_user: models.User, skill: models.Skill):
        """Test that broadcasts are sorted newest first."""
        # Create broadcasts
        b1 = models.InstructorBroadcast(
            skill_id=skill.id,
            title="First",
            content="Old",
            video_url=None
        )
        db.add(b1)
        db.commit()
        db.refresh(b1)

        b2 = models.InstructorBroadcast(
            skill_id=skill.id,
            title="Second",
            content="New",
            video_url=None
        )
        db.add(b2)
        db.commit()
        db.refresh(b2)

        token = get_token_helper(client, "student@test.com", "student123")

        response = client.get(
            "/api/broadcasts?page=1&limit=10&sort_by=newest",
            headers={"Authorization": f"Bearer {token}"}
        )

        assert response.status_code == 200
        data = response.json()
        # b2 should be first (newer)
        assert len(data["broadcasts"]) == 2
        assert data["broadcasts"][0]["title"] == "Second"
        assert data["broadcasts"][1]["title"] == "First"


class TestBroadcastAdminCRUD:
    """Tests for admin broadcast CRUD operations."""

    def test_admin_can_edit_broadcast(self, client: TestClient, db: Session, admin_user: models.User, skill: models.Skill):
        """Test that admin can edit a broadcast."""
        broadcast = models.InstructorBroadcast(
            skill_id=skill.id,
            title="Original Title",
            content="Original Content",
            video_url=None
        )
        db.add(broadcast)
        db.commit()
        db.refresh(broadcast)

        token = get_token_helper(client, "admin@test.com", "admin123")

        response = client.post(
            f"/admin/broadcast/{broadcast.id}/edit",
            data={
                "skill_id": str(skill.id),
                "title": "Updated Title",
                "content": "Updated Content",
                "video_url": ""
            },
            headers={"Authorization": f"Bearer {token}"}
        )

        # Should return 200 or redirect
        assert response.status_code in [200, 303]

    def test_admin_can_delete_broadcast(self, client: TestClient, db: Session, admin_user: models.User, skill: models.Skill):
        """Test that admin can delete a broadcast."""
        broadcast = models.InstructorBroadcast(
            skill_id=skill.id,
            title="To Delete",
            content="This will be deleted",
            video_url=None
        )
        db.add(broadcast)
        db.commit()
        db.refresh(broadcast)

        token = get_token_helper(client, "admin@test.com", "admin123")

        response = client.post(
            f"/admin/broadcast/{broadcast.id}/delete",
            headers={"Authorization": f"Bearer {token}"}
        )

        # Should redirect
        assert response.status_code in [200, 303]

        # Verify it's deleted
        deleted = db.query(models.InstructorBroadcast).filter(
            models.InstructorBroadcast.id == broadcast.id
        ).first()
        assert deleted is None


class TestBroadcastReadRateAnalytics:
    """Tests for broadcast read rate calculation."""

    def test_read_rate_calculation_zero_enrolled(self, client: TestClient, db: Session, admin_user: models.User, skill: models.Skill):
        """Test read rate calculation when no students are enrolled."""
        broadcast = models.InstructorBroadcast(
            skill_id=skill.id,
            title="Test Broadcast",
            content="Test content",
            video_url=None
        )
        db.add(broadcast)
        db.commit()
        db.refresh(broadcast)

        token = get_token_helper(client, "admin@test.com", "admin123")

        response = client.get(
            f"/api/broadcast/{broadcast.id}/analytics",
            headers={"Authorization": f"Bearer {token}"}
        )

        assert response.status_code == 200
        data = response.json()
        assert data["total_enrolled"] == 0
        assert data["total_reads"] == 0
        assert data["read_rate"] == 0

    def test_read_rate_calculation_with_reads(self, client: TestClient, db: Session, admin_user: models.User, 
                                              student_user: models.User, another_student_user: models.User, 
                                              skill: models.Skill):
        """Test read rate calculation with multiple enrolled students and some reads."""
        # Enroll two students
        access1 = models.UserSkillAccess(
            user_id=student_user.id,
            skill_id=skill.id,
            active=True
        )
        access2 = models.UserSkillAccess(
            user_id=another_student_user.id,
            skill_id=skill.id,
            active=True
        )
        db.add(access1)
        db.add(access2)
        db.commit()

        # Create broadcast
        broadcast = models.InstructorBroadcast(
            skill_id=skill.id,
            title="Test Broadcast",
            content="Test content",
            video_url=None
        )
        db.add(broadcast)
        db.commit()
        db.refresh(broadcast)

        # Mark read by only one student
        read_status = models.BroadcastReadStatus(
            broadcast_id=broadcast.id,
            user_id=student_user.id
        )
        db.add(read_status)
        db.commit()

        token = get_token_helper(client, "admin@test.com", "admin123")

        response = client.get(
            f"/api/broadcast/{broadcast.id}/analytics",
            headers={"Authorization": f"Bearer {token}"}
        )

        assert response.status_code == 200
        data = response.json()
        assert data["total_enrolled"] == 2
        assert data["total_reads"] == 1
        assert data["read_rate"] == 50.0

    def test_read_rate_calculation_all_read(self, client: TestClient, db: Session, admin_user: models.User, 
                                            student_user: models.User, another_student_user: models.User, 
                                            skill: models.Skill):
        """Test read rate calculation when all students have read the broadcast."""
        # Enroll two students
        access1 = models.UserSkillAccess(
            user_id=student_user.id,
            skill_id=skill.id,
            active=True
        )
        access2 = models.UserSkillAccess(
            user_id=another_student_user.id,
            skill_id=skill.id,
            active=True
        )
        db.add(access1)
        db.add(access2)
        db.commit()

        # Create broadcast
        broadcast = models.InstructorBroadcast(
            skill_id=skill.id,
            title="Test Broadcast",
            content="Test content",
            video_url=None
        )
        db.add(broadcast)
        db.commit()
        db.refresh(broadcast)

        # Mark read by both students
        read1 = models.BroadcastReadStatus(
            broadcast_id=broadcast.id,
            user_id=student_user.id
        )
        read2 = models.BroadcastReadStatus(
            broadcast_id=broadcast.id,
            user_id=another_student_user.id
        )
        db.add(read1)
        db.add(read2)
        db.commit()

        token = get_token_helper(client, "admin@test.com", "admin123")

        response = client.get(
            f"/api/broadcast/{broadcast.id}/analytics",
            headers={"Authorization": f"Bearer {token}"}
        )

        assert response.status_code == 200
        data = response.json()
        assert data["total_enrolled"] == 2
        assert data["total_reads"] == 2
        assert data["read_rate"] == 100.0

    def test_read_rate_calculation_fractional(self, client: TestClient, db: Session, admin_user: models.User, skill: models.Skill):
        """Test read rate calculation with fractional percentages."""
        # Enroll 3 students
        users = []
        for i in range(3):
            hashed_pwd = auth.get_password_hash(f"password{i}")
            user = models.User(
                username=f"user{i}",
                email=f"user{i}@test.com",
                hashed_password=hashed_pwd,
                is_admin=False,
                role="student"
            )
            db.add(user)
            db.commit()
            db.refresh(user)
            users.append(user)

        # Enroll all in skill
        for user in users:
            access = models.UserSkillAccess(
                user_id=user.id,
                skill_id=skill.id,
                active=True
            )
            db.add(access)
        db.commit()

        # Create broadcast
        broadcast = models.InstructorBroadcast(
            skill_id=skill.id,
            title="Test Broadcast",
            content="Test content",
            video_url=None
        )
        db.add(broadcast)
        db.commit()
        db.refresh(broadcast)

        # Mark read by 1 student (1/3 = 33.333%)
        read_status = models.BroadcastReadStatus(
            broadcast_id=broadcast.id,
            user_id=users[0].id
        )
        db.add(read_status)
        db.commit()

        token = get_token_helper(client, "admin@test.com", "admin123")

        response = client.get(
            f"/api/broadcast/{broadcast.id}/analytics",
            headers={"Authorization": f"Bearer {token}"}
        )

        assert response.status_code == 200
        data = response.json()
        assert data["total_enrolled"] == 3
        assert data["total_reads"] == 1
        # Should be rounded to 1 decimal place
        assert data["read_rate"] == 33.3

        response = client.post(
            "/admin/broadcast",
            data={
                "skill_id": str(skill.id),
                "title": "Admin Announcement",
                "content": "Welcome to the course!",
                "video_url": ""
            },
            headers={"Authorization": f"Bearer {token}"}
        )

        # Admin POST redirects or returns form, likely 200 with template
        assert response.status_code in [200, 303, 307]

    def test_student_cannot_post_broadcast(self, student_user: models.User, skill: models.Skill):
        """Test that a student user cannot post a broadcast."""
        token = get_token("student@test.com", "student123")
        assert token is not None

        response = client.post(
            "/admin/broadcast",
            data={
                "skill_id": str(skill.id),
                "title": "Student Attempt",
                "content": "This should fail",
                "video_url": ""
            },
            headers={"Authorization": f"Bearer {token}"}
        )

        # Should be forbidden (403) or unauthorized (401/307 redirect)
        assert response.status_code in [403, 401, 307]

    def test_unauthenticated_cannot_post_broadcast(self, skill: models.Skill):
        """Test that unauthenticated users cannot post broadcasts."""
        response = client.post(
            "/admin/broadcast",
            data={
                "skill_id": str(skill.id),
                "title": "No Auth",
                "content": "This should fail",
                "video_url": ""
            }
        )

        # Should be unauthorized or redirect to login
        assert response.status_code in [401, 307, 303]


class TestBroadcastReadStatus:
    """Tests for read-status tracking."""

    def test_mark_broadcast_as_read(self, db: Session, enrolled_user: models.User, skill: models.Skill):
        """Test marking a broadcast as read."""
        # Create a broadcast
        broadcast = models.InstructorBroadcast(
            skill_id=skill.id,
            title="Test Update",
            content="Read this!",
            video_url=None
        )
        db.add(broadcast)
        db.commit()
        db.refresh(broadcast)

        token = get_token("student@test.com", "student123")
        assert token is not None

        # Mark as read
        response = client.post(
            f"/api/broadcast/{broadcast.id}/read",
            headers={"Authorization": f"Bearer {token}"}
        )

        assert response.status_code == 200
        data = response.json()
        assert data["status"] in ["read", "already_read"]

    def test_read_status_idempotent(self, db: Session, enrolled_user: models.User, skill: models.Skill):
        """Test that marking read twice is idempotent."""
        broadcast = models.InstructorBroadcast(
            skill_id=skill.id,
            title="Test Update",
            content="Read this!",
            video_url=None
        )
        db.add(broadcast)
        db.commit()
        db.refresh(broadcast)

        token = get_token("student@test.com", "student123")

        # Mark as read first time
        response1 = client.post(
            f"/api/broadcast/{broadcast.id}/read",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert response1.status_code == 200
        assert response1.json()["status"] == "read"

        # Mark as read second time
        response2 = client.post(
            f"/api/broadcast/{broadcast.id}/read",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert response2.status_code == 200
        assert response2.json()["status"] == "already_read"

    def test_unread_only_filter(self, db: Session, enrolled_user: models.User, skill: models.Skill):
        """Test filtering broadcasts by unread status."""
        # Create two broadcasts
        b1 = models.InstructorBroadcast(
            skill_id=skill.id,
            title="Unread Update",
            content="Not read yet",
            video_url=None
        )
        b2 = models.InstructorBroadcast(
            skill_id=skill.id,
            title="Already Read",
            content="Already seen this",
            video_url=None
        )
        db.add(b1)
        db.add(b2)
        db.commit()
        db.refresh(b1)
        db.refresh(b2)

        # Mark b2 as read
        status = models.BroadcastReadStatus(
            broadcast_id=b2.id,
            user_id=enrolled_user.id
        )
        db.add(status)
        db.commit()

        token = get_token("student@test.com", "student123")

        # Get unread only
        response = client.get(
            "/api/broadcasts?page=1&limit=10&unread_only=true",
            headers={"Authorization": f"Bearer {token}"}
        )

        assert response.status_code == 200
        data = response.json()
        # Should only have b1 in results
        assert len(data["broadcasts"]) == 1
        assert data["broadcasts"][0]["title"] == "Unread Update"
        assert data["broadcasts"][0]["is_read"] is False

    def test_newest_sort_order(self, db: Session, enrolled_user: models.User, skill: models.Skill):
        """Test that broadcasts are sorted newest first."""
        # Create broadcasts
        b1 = models.InstructorBroadcast(
            skill_id=skill.id,
            title="First",
            content="Old",
            video_url=None
        )
        db.add(b1)
        db.commit()
        db.refresh(b1)

        b2 = models.InstructorBroadcast(
            skill_id=skill.id,
            title="Second",
            content="New",
            video_url=None
        )
        db.add(b2)
        db.commit()
        db.refresh(b2)

        token = get_token("student@test.com", "student123")

        response = client.get(
            "/api/broadcasts?page=1&limit=10&sort_by=newest",
            headers={"Authorization": f"Bearer {token}"}
        )

        assert response.status_code == 200
        data = response.json()
        # b2 should be first (newer)
        assert len(data["broadcasts"]) == 2
        assert data["broadcasts"][0]["title"] == "Second"
        assert data["broadcasts"][1]["title"] == "First"


class TestBroadcastAdminCRUD:
    """Tests for admin broadcast CRUD operations."""

    def test_admin_can_edit_broadcast(self, db: Session, admin_user: models.User, skill: models.Skill):
        """Test that admin can edit a broadcast."""
        broadcast = models.InstructorBroadcast(
            skill_id=skill.id,
            title="Original Title",
            content="Original Content",
            video_url=None
        )
        db.add(broadcast)
        db.commit()
        db.refresh(broadcast)

        token = get_token("admin@test.com", "admin123")

        response = client.post(
            f"/admin/broadcast/{broadcast.id}/edit",
            data={
                "skill_id": str(skill.id),
                "title": "Updated Title",
                "content": "Updated Content",
                "video_url": ""
            },
            headers={"Authorization": f"Bearer {token}"}
        )

        # Should return 200 or redirect
        assert response.status_code in [200, 303]

    def test_admin_can_delete_broadcast(self, db: Session, admin_user: models.User, skill: models.Skill):
        """Test that admin can delete a broadcast."""
        broadcast = models.InstructorBroadcast(
            skill_id=skill.id,
            title="To Delete",
            content="This will be deleted",
            video_url=None
        )
        db.add(broadcast)
        db.commit()
        db.refresh(broadcast)

        token = get_token("admin@test.com", "admin123")

        response = client.post(
            f"/admin/broadcast/{broadcast.id}/delete",
            headers={"Authorization": f"Bearer {token}"}
        )

        # Should redirect
        assert response.status_code in [200, 303]

        # Verify it's deleted
        deleted = db.query(models.InstructorBroadcast).filter(
            models.InstructorBroadcast.id == broadcast.id
        ).first()
        assert deleted is None

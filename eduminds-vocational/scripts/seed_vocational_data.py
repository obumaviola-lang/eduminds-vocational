#!/usr/bin/env python3
"""
Seed EduMinds database with Bayelsa-focused vocational skill tracks.
Uses get-or-create logic to avoid duplicate entries.
"""

import os
import sys
from pathlib import Path

# Add project root to path so app modules resolve correctly
sys.path.insert(0, str(Path(__file__).parent.parent))

from app.auth import get_password_hash
from app.database import SessionLocal
from app.models import User, VocationalSkill, Skill, UserSkillAccess
from sqlalchemy.orm import Session


VOCATIONAL_TRACKS = [
    {"title": "Solar Power Installation & Maintenance", "category": "Energy"},
    {"title": "Professional Barbing", "category": "Personal Services"},
    {"title": "Tailoring & Fashion Design", "category": "Vocational"},
    {"title": "Professional Catering & Hospitality", "category": "Services"},
    {"title": "Sustainable Aquaculture", "category": "Agriculture"},
    {"title": "Marine Engine Repair", "category": "Technical"},
    {"title": "Welding", "category": "Technical"},
    {"title": "Modern Carpentry & Furniture Joinery", "category": "Vocational"},
    {"title": "Plumbing & Irrigation Systems", "category": "Technical"},
    {"title": "Cosmetology & Hair Design", "category": "Vocational"},
]


def seed_vocational_data(db: Session) -> None:
    """Seed the database with Bayelsa vocational skill tracks."""
    created = 0
    skipped = 0

    for track in VOCATIONAL_TRACKS:
        existing = (
            db.query(VocationalSkill)
            .filter(VocationalSkill.title == track["title"])
            .first()
        )

        if existing:
            print(f"⚠️  Already exists, skipping: '{track['title']}'")
            skipped += 1
        else:
            skill = VocationalSkill(
                title=track["title"],
                category=track["category"],
                bayelsa_focus=True,
            )
            db.add(skill)
            print(f"✓ Created: '{track['title']}' [{track['category']}]")
            created += 1

    db.commit()

    print(f"\n{'='*50}")
    print(f"Seeding complete — {created} created, {skipped} skipped.")
    print(f"Total vocational tracks in DB: {db.query(VocationalSkill).count()}")


ADMIN_EMAIL = "ObumaNi-ebisu@ebimobosu.onmicrosoft.com"


def ensure_admin_user(db: Session) -> None:
    """Create the primary Learning Architect admin if they do not already exist.

    The password is read from the ADMIN_INITIAL_PASSWORD environment variable so
    that no credentials are stored in source code.  Set this variable in the
    Azure Portal (App Service → Configuration → Application settings) before
    running the seed.
    """
    existing = db.query(User).filter(User.email == ADMIN_EMAIL).first()
    if existing:
        print(f"\nℹ️  Admin user already exists: '{ADMIN_EMAIL}' — no changes made.")
        return

    initial_password = os.environ.get("ADMIN_INITIAL_PASSWORD", "").strip()
    if not initial_password:
        print(
            "\n⚠️  ADMIN_INITIAL_PASSWORD environment variable is not set. "
            "Skipping admin user creation."
        )
        return

    admin = User(
        username=ADMIN_EMAIL,
        email=ADMIN_EMAIL,
        hashed_password=get_password_hash(initial_password),
        role="Learning Architect",
        is_admin=True,
    )
    try:
        db.add(admin)
        db.commit()
    except Exception as exc:
        db.rollback()
        print(f"\n❌ Failed to create admin user: {exc}")
        return
    print(f"\n✓ Admin user created: '{ADMIN_EMAIL}' [Learning Architect]")


def enroll_admin_in_all_skills(db: Session) -> None:
    """Ensure the admin user has active UserSkillAccess for every Skill in the database."""
    admin = db.query(User).filter(User.email == ADMIN_EMAIL).first()
    if not admin:
        print(f"\n⚠️  Admin user '{ADMIN_EMAIL}' not found — skipping skill enrollment.")
        return

    skills = db.query(Skill).all()
    if not skills:
        print("\nℹ️  No skills found in the database — skipping admin enrollment.")
        return

    enrolled = 0
    skipped = 0
    for skill in skills:
        existing = (
            db.query(UserSkillAccess)
            .filter(
                UserSkillAccess.user_id == admin.id,
                UserSkillAccess.skill_id == skill.id,
            )
            .first()
        )
        if existing:
            skipped += 1
        else:
            db.add(UserSkillAccess(user_id=admin.id, skill_id=skill.id, active=True))
            enrolled += 1

    db.commit()
    print(f"\n{'='*50}")
    print(f"Admin enrollment complete — {enrolled} enrolled, {skipped} already active.")


if __name__ == "__main__":
    db = SessionLocal()
    try:
        seed_vocational_data(db)
        ensure_admin_user(db)
        enroll_admin_in_all_skills(db)
    finally:
        db.close()
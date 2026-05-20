import os
import logging
from dotenv import load_dotenv

# Load environment variables first before importing database module
load_dotenv()

from sqlalchemy.orm import sessionmaker
from app.database import get_engine
from app import models

logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO)

def seed_skills():
    """Seed the database with core vocational skills"""
    skills = [
        {"name": "Sewing", "description": "Hands-on sewing courses and pattern training", "is_free": True},
        {"name": "Barbing", "description": "Professional barber training and grooming techniques", "is_free": True},
        {"name": "Catering", "description": "Catering and culinary arts vocational training", "is_free": True},
        {"name": "Marine Engine Repair", "description": "Advanced marine engine repair and maintenance", "is_free": False},
        {"name": "Sustainable Aquaculture", "description": "Sustainable aquaculture farming techniques", "is_free": False},
        {"name": "Welding", "description": "Professional welding and metal fabrication", "is_free": False},
    ]

    engine = get_engine()
    SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False)

    with SessionLocal() as db:
        for skill_data in skills:
            existing_skill = db.query(models.Skill).filter(models.Skill.name == skill_data["name"]).first()
            if not existing_skill:
                new_skill = models.Skill(**skill_data)
                db.add(new_skill)
                logger.info(f"✓ Added skill: {skill_data['name']}")
            else:
                logger.info(f"✓ Skill already exists: {skill_data['name']}")

        db.commit()
        logger.info("✓ Skills seeding completed successfully")

if __name__ == "__main__":
    try:
        engine = get_engine()
        logger.info("Database connection established")
        models.Base.metadata.create_all(bind=engine)
        logger.info("Database schema ensured")
        seed_skills()
        print("\n✅ Database seeding completed successfully!")
    except Exception as e:
        logger.error(f"❌ Seeding failed: {e}")
        print(f"\n❌ Database seeding failed: {e}")
        raise
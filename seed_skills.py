import os
import logging
from dotenv import load_dotenv
from sqlalchemy.orm import sessionmaker
from app.database import engine
from app import models

logger = logging.getLogger(__name__)

load_dotenv()

SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False)

def seed_skills():
    skills = [
        {"name": "Sewing", "description": "Hands-on sewing courses and pattern training", "is_free": True},
        {"name": "Barbing", "description": "Professional barber training and grooming techniques", "is_free": True},
        {"name": "Catering", "description": "Catering and culinary arts vocational training", "is_free": True},
    ]

    with SessionLocal() as db:
        for skill_data in skills:
            existing_skill = db.query(models.Skill).filter(models.Skill.name == skill_data["name"]).first()
            if not existing_skill:
                new_skill = models.Skill(**skill_data)
                db.add(new_skill)
                logger.info(f"Added skill: {skill_data['name']}")
            else:
                logger.info(f"Skill already exists: {skill_data['name']}")

        db.commit()

if __name__ == "__main__":
    models.Base.metadata.create_all(bind=engine)
    seed_skills()
    logger.info("Seeding completed")
#!/usr/bin/env python3
"""
Seed EduMinds database with Freemium model skills.
This script demonstrates the freemium pricing model.
"""

import sys
import logging
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables first
load_dotenv()

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from app.database import get_engine
from sqlalchemy.orm import sessionmaker
from app.models import Skill, Base
from sqlalchemy.orm import Session

logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO)

def seed_freemium_skills(db: Session):
    """Seed the database with freemium skills"""
    
    freemium_skills = [
        {
            "name": "Introduction to Sewing",
            "description": "Learn the basics of sewing - completely free! Perfect for beginners.",
            "price_ngn": 0.0,
            "price_usd": 0.0,
            "is_featured": False,
        },
        {
            "name": "Advanced Sewing",
            "description": "Master advanced sewing techniques - after trying our free intro.",
            "price_ngn": 5000.0,
            "price_usd": 12.0,
            "is_featured": True,  # Featured - most expensive skill
        },
        {
            "name": "Professional Barbing",
            "description": "Professional barbing and hair styling techniques.",
            "price_ngn": 4500.0,
            "price_usd": 10.0,
            "is_featured": False,
        },
        {
            "name": "Basic Cooking",
            "description": "Learn fundamental cooking skills - free introductory course.",
            "price_ngn": 0.0,
            "price_usd": 0.0,
            "is_featured": False,
        },
        {
            "name": "Gourmet Cooking",
            "description": "Advanced culinary techniques from professional chefs.",
            "price_ngn": 3500.0,
            "price_usd": 8.0,
            "is_featured": False,
        },
    ]
    
    for skill_data in freemium_skills:
        # Check if skill already exists
        existing = db.query(Skill).filter(Skill.name == skill_data["name"]).first()
        
        if existing:
            print(f"⚠️  Skill '{skill_data['name']}' already exists, updating...")
            existing.description = skill_data["description"]
            existing.price_ngn = skill_data["price_ngn"]
            existing.price_usd = skill_data["price_usd"]
            existing.is_featured = skill_data["is_featured"]
            existing.is_free = (skill_data["price_ngn"] == 0 and skill_data["price_usd"] == 0)
            db.commit()
        else:
            skill = Skill(
                name=skill_data["name"],
                description=skill_data["description"],
                price_ngn=skill_data["price_ngn"],
                price_usd=skill_data["price_usd"],
                is_featured=skill_data["is_featured"],
                is_free=(skill_data["price_ngn"] == 0 and skill_data["price_usd"] == 0),
            )
            db.add(skill)
            print(f"✓ Created skill: {skill_data['name']}")
            
            # Show pricing
            if skill_data["price_ngn"] == 0:
                print(f"  • Status: FREE")
            else:
                print(f"  • Pricing: ₦{skill_data['price_ngn']:,.2f} / ${skill_data['price_usd']:,.2f}")
            
            if skill_data["is_featured"]:
                print(f"  • ⭐ Marked as Featured")
    
    db.commit()
    print("\n✓ Database seeding completed successfully!")
    
    # Display summary
    all_skills = db.query(Skill).all()
    free_count = sum(1 for s in all_skills if s.price_ngn == 0 and s.price_usd == 0)
    paid_count = len(all_skills) - free_count
    featured_count = sum(1 for s in all_skills if s.is_featured)
    
    print(f"\nSummary:")
    print(f"  • Total Skills: {len(all_skills)}")
    print(f"  • Free Skills: {free_count}")
    print(f"  • Paid Skills: {paid_count}")
    print(f"  • Featured Skills: {featured_count}")

if __name__ == "__main__":
    try:
        engine = get_engine()
        logger.info("Database connection established")
        
        # Ensure schema is created
        Base.metadata.create_all(bind=engine)
        logger.info("Database schema ensured")
        
        # Create session
        SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False)
        db = SessionLocal()
        
        try:
            seed_freemium_skills(db)
            print("\n✅ Freemium database seeding completed successfully!")
        finally:
            db.close()
    except Exception as e:
        logger.error(f"❌ Freemium seeding failed: {e}")
        print(f"\n❌ Freemium seeding failed: {e}")
        raise

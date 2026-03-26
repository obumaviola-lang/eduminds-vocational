#!/usr/bin/env python3
"""
EduMinds Price Management Script
Update skill prices without touching the database manually.

Usage:
    python scripts/update_prices.py --skill "Skill Name" --ngn 5000 --usd 10 --featured
    python scripts/update_prices.py --skill "Introduction to Sewing" --ngn 0 --usd 0
    python scripts/update_prices.py --list
    python scripts/update_prices.py --bulk prices.csv
"""

import os
import sys
import argparse
import csv
from pathlib import Path

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from app.database import SessionLocal
from app.models import Skill
from sqlalchemy.orm import Session

def get_session() -> Session:
    """Get database session"""
    return SessionLocal()

def list_skills(db: Session):
    """List all skills with their current prices"""
    skills = db.query(Skill).all()
    if not skills:
        print("No skills found in database.")
        return
    
    print("\n" + "="*80)
    print(f"{'ID':<5} {'Skill Name':<25} {'Price (NGN)':<15} {'Price (USD)':<15} {'Featured':<10}")
    print("="*80)
    
    for skill in skills:
        price_ngn_val = skill.price_ngn if skill.price_ngn is not None else 0
        price_usd_val = skill.price_usd if skill.price_usd is not None else 0
        
        price_ngn = f"₦{price_ngn_val:,.2f}" if price_ngn_val > 0 else "FREE"
        price_usd = f"${price_usd_val:,.2f}" if price_usd_val > 0 else "FREE"
        featured = "✓ Yes" if skill.is_featured else "No"
        print(f"{skill.id:<5} {skill.name:<25} {price_ngn:<15} {price_usd:<15} {featured:<10}")
    
    print("="*80 + "\n")

def update_skill_price(
    db: Session, 
    skill_name: str, 
    price_ngn: float = None, 
    price_usd: float = None, 
    featured: bool = None
):
    """Update a skill's pricing"""
    skill = db.query(Skill).filter(Skill.name.ilike(skill_name)).first()
    
    if not skill:
        print(f"❌ Skill '{skill_name}' not found.")
        return False
    
    changes = []
    
    if price_ngn is not None:
        old_price = skill.price_ngn if skill.price_ngn is not None else 0
        skill.price_ngn = price_ngn
        changes.append(f"Price (NGN): ₦{old_price:,.2f} → ₦{price_ngn:,.2f}")
    
    if price_usd is not None:
        old_price = skill.price_usd if skill.price_usd is not None else 0
        skill.price_usd = price_usd
        changes.append(f"Price (USD): ${old_price:,.2f} → ${price_usd:,.2f}")
    
    if featured is not None:
        old_featured = skill.is_featured if skill.is_featured is not None else False
        skill.is_featured = featured
        changes.append(f"Featured: {old_featured} → {featured}")
    
    if not changes:
        print(f"⚠️  No changes specified for '{skill_name}'.")
        return False
    
    try:
        db.commit()
        print(f"✓ Successfully updated '{skill.name}':")
        for change in changes:
            print(f"  • {change}")
        return True
    except Exception as e:
        db.rollback()
        print(f"❌ Error updating skill: {e}")
        return False

def create_skill(
    db: Session,
    name: str,
    description: str,
    price_ngn: float,
    price_usd: float,
    featured: bool = False
):
    """Create a new skill"""
    existing = db.query(Skill).filter(Skill.name.ilike(name)).first()
    if existing:
        print(f"⚠️  Skill '{name}' already exists.")
        return False
    
    try:
        skill = Skill(
            name=name,
            description=description,
            price_ngn=price_ngn,
            price_usd=price_usd,
            is_featured=featured,
            is_free=(price_ngn == 0 and price_usd == 0)
        )
        db.add(skill)
        db.commit()
        print(f"✓ Created skill: {name}")
        print(f"  • Price: ₦{price_ngn:,.2f} / ${price_usd:,.2f}")
        if featured:
            print(f"  • Marked as Featured")
        return True
    except Exception as e:
        db.rollback()
        print(f"❌ Error creating skill: {e}")
        return False

def bulk_update_from_csv(db: Session, csv_file: str):
    """Update multiple skills from CSV file"""
    if not os.path.exists(csv_file):
        print(f"❌ CSV file not found: {csv_file}")
        return
    
    try:
        with open(csv_file, 'r') as f:
            reader = csv.DictReader(f)
            if not reader.fieldnames:
                print("❌ CSV file is empty or invalid")
                return
            
            success_count = 0
            for row in reader:
                skill_name = row.get('skill_name', '').strip()
                if not skill_name:
                    continue
                
                price_ngn = float(row.get('price_ngn', 0))
                price_usd = float(row.get('price_usd', 0))
                featured = row.get('featured', 'false').lower() == 'true'
                
                if update_skill_price(db, skill_name, price_ngn, price_usd, featured):
                    success_count += 1
            
            print(f"\n✓ Bulk update completed: {success_count} skills updated")
    except Exception as e:
        print(f"❌ Error reading CSV file: {e}")

def main():
    parser = argparse.ArgumentParser(
        description="EduMinds Price Management - Update skill prices easily",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  python scripts/update_prices.py --list
  python scripts/update_prices.py --skill "Barbing" --ngn 5000 --usd 10 --featured
  python scripts/update_prices.py --skill "Introduction to Sewing" --ngn 0 --usd 0
  python scripts/update_prices.py --create "New Skill" --desc "Learn something new" --ngn 3000 --usd 6
  python scripts/update_prices.py --bulk prices.csv
        """
    )
    
    parser.add_argument('--list', action='store_true', help='List all skills with current prices')
    parser.add_argument('--skill', type=str, help='Skill name to update')
    parser.add_argument('--ngn', type=float, help='Price in Nigerian Naira')
    parser.add_argument('--usd', type=float, help='Price in US Dollars')
    parser.add_argument('--featured', action='store_true', help='Mark skill as featured')
    parser.add_argument('--remove-featured', action='store_true', help='Remove featured status')
    parser.add_argument('--create', type=str, help='Create new skill with this name')
    parser.add_argument('--desc', type=str, help='Description for new skill')
    parser.add_argument('--bulk', type=str, help='Update prices from CSV file (columns: skill_name, price_ngn, price_usd, featured)')
    
    args = parser.parse_args()
    
    db = get_session()
    
    try:
        if args.list:
            list_skills(db)
        elif args.bulk:
            bulk_update_from_csv(db, args.bulk)
        elif args.create:
            if not args.desc or args.ngn is None or args.usd is None:
                print("❌ Error: --create requires --desc, --ngn, and --usd")
                sys.exit(1)
            create_skill(db, args.create, args.desc, args.ngn, args.usd, args.featured)
        elif args.skill:
            featured = None
            if args.featured:
                featured = True
            elif args.remove_featured:
                featured = False
            
            if args.ngn is None and args.usd is None and featured is None:
                print("❌ Error: No price or featured status specified")
                parser.print_help()
                sys.exit(1)
            
            update_skill_price(db, args.skill, args.ngn, args.usd, featured)
        else:
            parser.print_help()
            print("\n💡 Tip: Use --list to see all skills in the database")
    finally:
        db.close()

if __name__ == "__main__":
    main()

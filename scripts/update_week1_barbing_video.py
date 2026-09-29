"""Script to update Barbing Week 1 video URL to https://youtu.be/F7GSD9liPm8 (embed: https://www.youtube.com/embed/F7GSD9liPm8).
Directly updates SQLite / PostgreSQL records.
"""

import sys
import os
import sqlite3

# Add root directory to sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.database import get_session, get_engine, upgrade_database_schema
from app.models import VideoChapter, VocationalSkill
from app.services.video_transcoder import extract_youtube_video_id, normalize_youtube_embed_url


def update_database_via_sqlalchemy():
    raw_url = "https://youtu.be/Cn0gMCt5814"
    video_id = extract_youtube_video_id(raw_url)
    embed_url = normalize_youtube_embed_url(raw_url)
    
    print(f"[*] Target Raw YouTube URL: {raw_url}")
    print(f"[*] Extracted Video ID:     {video_id}")
    print(f"[*] Normalized Embed URL:    {embed_url}")

    # Ensure engine and schema are ready
    try:
        engine = get_engine()
        upgrade_database_schema(engine)
    except Exception as e:
        print(f"[!] Warning during schema upgrade: {e}")

    session = get_session()
    try:
        # Find Barbing skill IDs in vocational_skills
        barbing_skills = session.query(VocationalSkill).filter(
            (VocationalSkill.category.ilike("%barbing%")) |
            (VocationalSkill.title.ilike("%barbing%")) |
            (VocationalSkill.id == 1)
        ).all()
        barbing_ids = [s.id for s in barbing_skills] if barbing_skills else [1]
        print(f"[*] Resolved Barbing VocationalSkill IDs: {barbing_ids}")

        # Find matching Barbing Week 1 chapters
        chapters = session.query(VideoChapter).filter(
            (VideoChapter.vocational_skill_id.in_(barbing_ids)) &
            (VideoChapter.week_number == 1)
        ).all()

        updated_count = 0
        for ch in chapters:
            ch.video_url = embed_url
            ch.youtube_url = raw_url
            ch.embed_url = embed_url
            ch.stream_url = embed_url
            if not ch.title or "Week 1" in ch.title or "Sanitation" in ch.title:
                ch.title = "Week 1: Sanitation, Sterilization, and Tool Safety"
            session.add(ch)
            updated_count += 1
            print(f"[+] Updated VideoChapter ID {ch.id}: Skill {ch.vocational_skill_id}, Week {ch.week_number} -> {embed_url}")

        if updated_count == 0:
            print("[*] No existing Barbing Week 1 chapter found. Creating one now...")
            new_chapter = VideoChapter(
                vocational_skill_id=1,
                title="Week 1: Sanitation, Sterilization, and Tool Safety",
                description="Professional sterilization procedures, barbacide chemistry, and tool safety guidelines.",
                start_time=0.0,
                week_number=1,
                video_url=embed_url,
                youtube_url=raw_url,
                embed_url=embed_url,
                stream_url=embed_url,
                duration_seconds=900.0,
                order_index=1,
                sop="All metal clipper blades and shears must be immersed in hospital-grade bactericidal solution for at least 10 minutes between clients.",
            )
            session.add(new_chapter)
            print(f"[+] Created new Barbing Week 1 VideoChapter with embed URL: {embed_url}")

        session.commit()
        print(f"[SUCCESS] SQLAlchemy database update completed successfully! ({updated_count} record(s) updated).")
    except Exception as e:
        session.rollback()
        print(f"[ERROR] SQLAlchemy database update failed: {e}")
    finally:
        session.close()


def update_local_sqlite_files():
    raw_url = "https://youtu.be/Cn0gMCt5814"
    embed_url = "https://www.youtube.com/embed/Cn0gMCt5814"
    
    db_paths = [
        os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "eduminds_fallback.db")),
        os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "sql_app.db")),
    ]

    for db_path in db_paths:
        if not os.path.exists(db_path):
            continue
        print(f"[*] Updating direct SQLite database file: {db_path}")
        try:
            conn = sqlite3.connect(db_path)
            cur = conn.cursor()
            
            # Check if columns exist
            cur.execute("PRAGMA table_info(video_chapters)")
            cols = [row[1] for row in cur.fetchall()]
            if cols:
                if "youtube_url" not in cols:
                    cur.execute("ALTER TABLE video_chapters ADD COLUMN youtube_url VARCHAR(1000)")
                if "embed_url" not in cols:
                    cur.execute("ALTER TABLE video_chapters ADD COLUMN embed_url VARCHAR(1000)")
                
                cur.execute("""
                    UPDATE video_chapters
                    SET video_url = ?, stream_url = ?, youtube_url = ?, embed_url = ?
                    WHERE week_number = 1 OR video_url LIKE '%Iq-vWZB9InY%' OR video_url LIKE '%F7GSD9liPm8%'
                """, (embed_url, embed_url, raw_url, embed_url))
                
                rows_updated = cur.rowcount
                conn.commit()
                print(f"[+] Updated {rows_updated} row(s) in {os.path.basename(db_path)}")
            conn.close()
        except Exception as e:
            print(f"[!] Error updating SQLite {db_path}: {e}")


if __name__ == "__main__":
    print("=== Step 1: Direct SQLite File Patching ===")
    update_local_sqlite_files()
    print("\n=== Step 2: SQLAlchemy Database Session Update ===")
    update_database_via_sqlalchemy()

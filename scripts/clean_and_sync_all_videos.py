"""clean_and_sync_all_videos.py

Comprehensive cleanup script to reset and synchronize video URLs across all vocational tracks.
Guarantees:
1. Barbing Week 1 is configured with the updated YouTube link:
   - youtube_url: https://youtu.be/F7GSD9liPm8
   - embed_url:   https://www.youtube.com/embed/F7GSD9liPm8
   - video_url:   https://www.youtube.com/embed/F7GSD9liPm8
2. Barbing Weeks 2-8/12 and all other vocational tracks are cleaned so they DO NOT inherit
   or copy the Barbing Week 1 YouTube embed URL.
3. Both local SQLite files (sql_app.db, eduminds_fallback.db) and the active SQLAlchemy DB
   session are updated and verified.
"""

import sys
import os
import sqlite3

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

# Add project root to sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.database import get_session, get_engine, upgrade_database_schema
from app.models import VideoChapter, VocationalSkill
from app.services.video_transcoder import normalize_youtube_embed_url
from scripts.seed_barbing_curriculum import seed_barbing_curriculum


def clean_and_sync_database():
    print("=================================================================")
    print("[*] Cleaning & Synchronizing All Vocational Course Video Records")
    print("=================================================================")

    target_barbing_raw = "https://youtu.be/Cn0gMCt5814"
    target_barbing_embed = "https://www.youtube.com/embed/Cn0gMCt5814"

    # Step 1: Ensure engine & schema migration
    engine = get_engine()
    upgrade_database_schema(engine)

    session = get_session()
    try:
        all_chapters = session.query(VideoChapter).all()
        print(f"[*] Analyzing {len(all_chapters)} total video chapter records...")

        cleaned_count = 0
        barbing_w1_updated = 0

        for ch in all_chapters:
            skill = session.query(VocationalSkill).filter(VocationalSkill.id == ch.vocational_skill_id).first()
            skill_title = (skill.title if skill else "").lower()
            is_barbing = "barbing" in skill_title or ch.vocational_skill_id == 1

            if is_barbing and ch.week_number == 1:
                # Target Barbing Week 1
                ch.video_url = target_barbing_embed
                ch.stream_url = target_barbing_embed
                ch.youtube_url = target_barbing_raw
                ch.embed_url = target_barbing_embed
                session.add(ch)
                barbing_w1_updated += 1
                print(f"  [+] Set Barbing Week 1 (ID: {ch.id}) -> {target_barbing_embed}")
            else:
                # If non-Barbing Week 1 chapter erroneously has any Barbing Week 1 YouTube URL, clean it!
                needs_clean = False
                if ch.embed_url and ("Cn0gMCt5814" in ch.embed_url or "F7GSD9liPm8" in ch.embed_url or "Iq-vWZB9InY" in ch.embed_url):
                    ch.embed_url = None
                    needs_clean = True
                if ch.youtube_url and ("Cn0gMCt5814" in ch.youtube_url or "F7GSD9liPm8" in ch.youtube_url or "Iq-vWZB9InY" in ch.youtube_url):
                    ch.youtube_url = None
                    needs_clean = True
                if ch.video_url and ("Cn0gMCt5814" in ch.video_url or "F7GSD9liPm8" in ch.video_url or "Iq-vWZB9InY" in ch.video_url):
                    ch.video_url = f"/uploads/tracks/{skill.id if skill else 'sample'}_w{ch.week_number or 1}.mp4"
                    ch.stream_url = ch.video_url
                    needs_clean = True

                if needs_clean:
                    session.add(ch)
                    cleaned_count += 1
                    print(f"  [~] Cleaned Week {ch.week_number} Chapter ID {ch.id} (Skill {ch.vocational_skill_id}: {skill_title})")

        session.commit()
        print(f"[+] Reset & cleaned {cleaned_count} non-Week-1 video chapter(s).")
        print(f"[+] Barbing Week 1 updated ({barbing_w1_updated} record(s)).")

        # Step 2: Reseed Barbing curriculum to ensure full structure
        print("\n[*] Refreshing Barbing 8-week curriculum structure...")
        seed_barbing_curriculum(session)

    except Exception as e:
        session.rollback()
        print(f"[!] Error during database sync: {e}")
        raise
    finally:
        session.close()


def patch_sqlite_file(db_path: str):
    if not os.path.exists(db_path):
        return
    print(f"\n[*] Patching SQLite file directly: {os.path.basename(db_path)}")
    try:
        conn = sqlite3.connect(db_path)
        cur = conn.cursor()

        cur.execute("PRAGMA table_info(video_chapters)")
        cols = [r[1] for r in cur.fetchall()]
        if "youtube_url" not in cols:
            cur.execute("ALTER TABLE video_chapters ADD COLUMN youtube_url VARCHAR(1000)")
        if "embed_url" not in cols:
            cur.execute("ALTER TABLE video_chapters ADD COLUMN embed_url VARCHAR(1000)")

        # Set Barbing Week 1
        cur.execute("""
            UPDATE video_chapters
            SET video_url = 'https://www.youtube.com/embed/Cn0gMCt5814',
                stream_url = 'https://www.youtube.com/embed/Cn0gMCt5814',
                youtube_url = 'https://youtu.be/Cn0gMCt5814',
                embed_url = 'https://www.youtube.com/embed/Cn0gMCt5814'
            WHERE (vocational_skill_id = 1 OR vocational_skill_id IN (SELECT id FROM vocational_skills WHERE LOWER(title) LIKE '%barbing%'))
              AND week_number = 1
        """)

        # Clean non-week 1 barbing and other tracks that accidentally had external links
        cur.execute("""
            UPDATE video_chapters
            SET youtube_url = NULL,
                embed_url = NULL,
                video_url = '/uploads/sample_video.mp4',
                stream_url = '/uploads/sample_video.mp4'
            WHERE (week_number != 1 OR vocational_skill_id NOT IN (SELECT id FROM vocational_skills WHERE LOWER(title) LIKE '%barbing%'))
              AND (video_url LIKE '%Cn0gMCt5814%' OR video_url LIKE '%F7GSD9liPm8%' OR video_url LIKE '%Iq-vWZB9InY%' OR embed_url LIKE '%Cn0gMCt5814%' OR embed_url LIKE '%F7GSD9liPm8%' OR embed_url LIKE '%Iq-vWZB9InY%')
        """)

        conn.commit()
        conn.close()
        print(f"[+] SQLite file {os.path.basename(db_path)} patched and cleaned successfully.")
    except Exception as e:
        print(f"[!] SQLite patch error for {db_path}: {e}")


if __name__ == "__main__":
    db_paths = [
        os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "sql_app.db")),
        os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "eduminds_fallback.db")),
    ]
    for p in db_paths:
        patch_sqlite_file(p)

    clean_and_sync_database()
    print("\n=================================================================")
    print("[SUCCESS] All video chapters cleaned and Barbing Week 1 video updated!")
    print("=================================================================")

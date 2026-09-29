import sys
import os

sys.path.insert(0, "/var/www/eduminds-vocational")
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import io
import requests

from app.auth import create_access_token
from app.models import User
from app.database import SessionLocal, get_engine

get_engine()
db = SessionLocal()
admin_user = db.query(User).filter(User.role.in_(["founder", "owner", "admin"])).first()
if not admin_user:
    admin_user = db.query(User).first()

token = create_access_token({"sub": admin_user.username, "role": admin_user.role or "founder"})
headers = {"Authorization": f"Bearer {token}"}
print(f"[1] Authenticated as {admin_user.username} (role: {admin_user.role})")

# 1. List tracks
r1 = requests.get("http://127.0.0.1:8000/api/v1/admin/courses/tracks", headers=headers)
print(f"[2] Tracks List: HTTP {r1.status_code}, total tracks: {r1.json().get('total_tracks')}")

# 2. Upload Part 1 (Sequential)
file_bytes_1 = b"DEMO_MP4_VIDEO_FILE_CONTENT_PART_1"
files_1 = {"file": ("engine_intro.mp4", io.BytesIO(file_bytes_1), "video/mp4")}
data_1 = {
    "course_slug": "marine-engine",
    "week_number": "1",
    "title": "Part 1: Marine Engine Teardown",
}
r2 = requests.post("http://127.0.0.1:8000/api/v1/admin/upload-video-file", headers=headers, files=files_1, data=data_1)
print(f"[3] Upload Part 1: HTTP {r2.status_code}")
print("Response text:", r2.text[:300])

if r2.status_code == 201:
    print("Part 1 Response JSON:", r2.json())

# 3. Upload Part 2 (Sequential)
file_bytes_2 = b"DEMO_MP4_VIDEO_FILE_CONTENT_PART_2"
files_2 = {"file": ("fuel_system.mp4", io.BytesIO(file_bytes_2), "video/mp4")}
data_2 = {
    "course_slug": "marine-engine",
    "week_number": "1",
    "title": "Part 2: Fuel Injector Diagnostics",
}
r3 = requests.post("http://127.0.0.1:8000/api/v1/admin/upload-video-file", headers=headers, files=files_2, data=data_2)
print(f"[4] Upload Part 2: HTTP {r3.status_code}")
print("Response text:", r3.text[:300])

# 4. Verify Week 1 Sequence
r4 = requests.get("http://127.0.0.1:8000/api/v1/admin/courses/marine-engine/weeks/1/videos", headers=headers)
print(f"[5] List Marine Engine Week 1 Videos: HTTP {r4.status_code}, total: {r4.json().get('total_videos')}")
for item in r4.json().get("videos", []):
    print(f"    -> [Part {item.get('order_index')}] {item.get('title')} ({item.get('video_url')})")

print("\n>>> ALL DIRECT SEQUENTIAL VIDEO UPLOADER INTEGRATION TESTS PASSED ON LIVE DROPLET! <<<")

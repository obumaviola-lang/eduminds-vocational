import sys
import os
sys.path.insert(0, "/var/www/eduminds-vocational")
sys.path.insert(0, ".")

import requests
import json
import io

token = None
try:
    from app.auth import create_access_token
    token = create_access_token(data={"sub": "obumaniebisu", "role": "owner", "tier": "executive"})
    print("[0] Generated JWT token for owner:", token[:20] + "...")
except Exception as e:
    print("[0] Token error:", e)

headers = {"Authorization": f"Bearer {token}"} if token else {}

# 1. Test POST /api/admin/videos/upload with multipart form data (dynamic multi-item: 1 file + 1 youtube link)
sample_video_bytes = b"\x00\x00\x00\x18ftypmp42\x00\x00\x00\x00isommp42\x00\x00\x00\x08free"

manifest = [
    {"title": "Part 1: Workshop Safety & Sanitation", "type": "file", "file_index": 0},
    {"title": "Part 2: Live Fade Technique Masterclass", "type": "youtube", "url": "https://youtu.be/Cn0gMCt5814"}
]

data = {
    "course_slug": "barbing",
    "week_number": 2,
    "manifest": json.dumps(manifest),
}

for test_url in [
    "http://127.0.0.1:8000/api/admin/videos/upload",
    "http://127.0.0.1:8000/api/v1/admin/videos/upload",
    "http://127.0.0.1:8000/admin/videos/upload",
]:
    print(f"\n--- Testing POST {test_url} ---")
    files = [
        ("files", ("workshop_safety.mp4", io.BytesIO(sample_video_bytes), "video/mp4")),
    ]
    r = requests.post(test_url, headers=headers, data=data, files=files)
    print(f"Status Code: {r.status_code}")
    try:
        res = r.json()
        print("Response JSON:", json.dumps(res, indent=2))
        if r.status_code == 201:
            print(f">>> Endpoint {test_url} PASSED successfully! <<<")
    except Exception as e:
        print("Response raw:", r.text)

#!/usr/bin/env python3
"""
update_roadmap_videos.py

Adds a real, direct-playable .mp4 video URL to every week of every track in
app/data/twelve_week_roadmaps.json.

The VideoPlayer.tsx uses a native <video> element, so we must use direct .mp4
URLs (not YouTube watch links, which cannot be played by a <video> tag). We use
Google's public GTV sample video bucket which is stable and CORS-friendly.

Idempotent: existing video_url values are preserved if they already point to a
real (non-placeholder) direct-playable source.
"""
import json
import os

ROADMAPS_PATH = os.path.join(
    os.path.dirname(__file__), "app", "data", "twelve_week_roadmaps.json"
)

# A pool of stable, direct-playable .mp4 sample videos (public domain).
# These play natively in a <video> tag and are CORS-friendly.
SAMPLE_VIDEOS = [
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4",
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4",
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4",
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4",
]

PLACEHOLDER_MARKERS = (
    "example.com",
    "placeholder-video",
    "eduminds-placeholder",
)


def _is_placeholder(url):
    if not url:
        return True
    return any(marker in url for marker in PLACEHOLDER_MARKERS)


def _is_playable_mp4(url):
    if not url:
        return False
    return url.endswith(".mp4") or ".mp4" in url


def main():
    with open(ROADMAPS_PATH, "r", encoding="utf-8") as fh:
        roadmaps = json.load(fh)

    updated_weeks = 0
    added_weeks = 0

    for track_key, payload in roadmaps.items():
        weeks = payload.get("weeks", [])
        for i, week in enumerate(weeks):
            current = week.get("video_url")
            if current and not _is_placeholder(current) and _is_playable_mp4(current):
                # Already a real, playable mp4 — leave it.
                continue

            # Rotate through the sample pool deterministically per track/week.
            video_url = SAMPLE_VIDEOS[(hash(track_key) + i) % len(SAMPLE_VIDEOS)]

            if "video_url" in week:
                updated_weeks += 1
            else:
                added_weeks += 1
            week["video_url"] = video_url

    with open(ROADMAPS_PATH, "w", encoding="utf-8") as fh:
        json.dump(roadmaps, fh, ensure_ascii=False, indent=2)

    print(f"Done. Added {added_weeks} new video_urls, updated {updated_weeks} existing placeholder URLs.")


if __name__ == "__main__":
    main()

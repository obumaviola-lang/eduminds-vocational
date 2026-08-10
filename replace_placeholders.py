#!/usr/bin/env python3
"""Replace dead placeholder video URLs in app/main.py with real playable .mp4 URLs."""
import sys

PATH = "app/main.py"
PLACEHOLDER = "https://example.com/eduminds-placeholder-video.mp4"

REAL_URLS = [
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4",
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4",
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4",
]


def main() -> int:
    with open(PATH, "r", encoding="utf-8") as fh:
        src = fh.read()

    count = src.count(PLACEHOLDER)
    print(f"Placeholder count: {count}")

    out = []
    idx = 0
    start = 0
    while True:
        pos = src.find(PLACEHOLDER, start)
        if pos == -1:
            out.append(src[start:])
            break
        out.append(src[start:pos])
        out.append(REAL_URLS[idx % len(REAL_URLS)])
        idx += 1
        start = pos + len(PLACEHOLDER)

    with open(PATH, "w", encoding="utf-8") as fh:
        fh.write("".join(out))

    print(f"Replaced: {idx}")
    return 0


if __name__ == "__main__":
    sys.exit(main())


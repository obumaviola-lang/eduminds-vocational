#!/usr/bin/env python3
"""Check video_url values in app/main.py _CLASSROOM_SEED."""
import re

src = open("app/main.py", encoding="utf-8").read()

# Find all video_url values
matches = re.findall(r'video_url["\']?\s*:\s*["\']([^"\']+)["\']', src)
print(f"Total video_url entries found: {len(matches)}")
for i, m in enumerate(matches[:20]):
    print(f"  [{i}] {m}")

# Check for placeholder
placeholder = "https://example.com/eduminds-placeholder-video.mp4"
count = src.count(placeholder)
print(f"\nPlaceholder count: {count}")

# Check for any example.com URLs
example_count = src.count("example.com")
print(f"Occurrences of 'example.com': {example_count}")

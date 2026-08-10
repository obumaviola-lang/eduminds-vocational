#!/usr/bin/env python3
"""Update barbing Week 7 in app/data/twelve_week_roadmaps.json with the real
tutorial video URL, chapter markers, offline Markdown reading material, and a
richer Bayelsa industry insight. Idempotent — safe to run repeatedly."""

import json
import os

_PATH = os.path.join("app", "data", "twelve_week_roadmaps.json")

VIDEO_URL = "https://www.youtube.com/watch?v=TFOutBiXvFI"

READING_MATERIAL = (
    "## Week 7: Precision Framing, Edge-Ups & Fading Mechanics\n\n"
    "### Core Concepts\n"
    "A signature haircut is defined by three disciplines: **precision framing** "
    "(the architecture that shapes the hairline), **edge-ups** (crisp, deliberate "
    "lines that frame the face), and **fading mechanics** (smooth, graduated "
    "transitions between guard lengths). Mastering these turns a good barber into "
    "a trusted one.\n\n"
    "### The Four-Step Technique\n"
    "1. **Area Prep & Holding Agent Application (00:00)** — Sanitise the workspace, "
    "disinfect tools, and brush the hair into its natural direction. Apply a light "
    "finishing or holding agent so the hair stays put while you define the outline.\n"
    "2. **Center U-Outline Trimmer Technique (00:26)** — Use a trimmer to map the "
    "front hairline in a soft **U-shape**. Start at the centre, then extend evenly "
    "to both corners. Keep the trimmer blade flat and your elbow steady for symmetry.\n"
    "3. **Vertical Bar & Eyeball Alignment (00:54)** — Establish the **vertical bars** "
    "at the temples and sides by aligning them with the client's eyebrows. Use the "
    "eyeball as your reference point so both sides mirror perfectly.\n"
    "4. **Crisp Razor Finish & Final Look (02:14)** — With a straight razor (or "
    "honing blade), knock down stray hairs for a clean, sharp finish. Wipe away "
    "clippings, apply toner/balm, and present the final look in the mirror.\n\n"
    "### Fade Blending Checklist\n"
    "- Guard progression is even (no harsh 'steps')\n"
    "- Lever opened/closed smoothly across the transition zone\n"
    "- Both temple bars sit at equal height\n"
    "- Outline is symmetrical left-to-right\n"
    "- No strays left on the neckline or around the ears\n\n"
    "### Bayelsa Industry Insight \U0001F1F3\U0001F1EC\n"
    "Signature fades and sharp line-ups are the most requested services in Yenagoa "
    "barbershops and differentiate top barbers, justifying premium pricing. "
    "Clients who see a clean centre U-outline and balanced vertical bars on their "
    "first visit become loyal, repeat customers — steady daily cash flow follows."
)

CHAPTER_MARKERS = [
    {
        "title": "Area Prep & Holding Agent Application",
        "start_time": 0,
        "technical_segment": "Prep",
        "checklist_items": [
            {"text": "Workspace and tools sanitised", "order_index": 0},
            {"text": "Hair brushed to natural direction", "order_index": 1},
            {"text": "Holding agent applied evenly", "order_index": 2},
        ],
    },
    {
        "title": "Center U-Outline Trimmer Technique",
        "start_time": 26,
        "technical_segment": "Center U-Outline",
        "checklist_items": [
            {"text": "Front hairline mapped in soft U shape", "order_index": 0},
            {"text": "Centre started, extended evenly both sides", "order_index": 1},
            {"text": "Trimmer blade flat, elbow steady", "order_index": 2},
        ],
    },
    {
        "title": "Vertical Bar & Eyeball Alignment",
        "start_time": 54,
        "technical_segment": "Vertical Bar Alignment",
        "checklist_items": [
            {"text": "Temple vertical bars aligned to eyebrows", "order_index": 0},
            {"text": "Both sides mirror evenly", "order_index": 1},
            {"text": "Eyeball used as reference point", "order_index": 2},
        ],
    },
    {
        "title": "Crisp Razor Finish & Final Look",
        "start_time": 134,
        "technical_segment": "Razor Finish",
        "checklist_items": [
            {"text": "Stray hairs removed with razor", "order_index": 0},
            {"text": "Clippings wiped away", "order_index": 1},
            {"text": "Toner/balm applied, final look presented", "order_index": 2},
        ],
    },
]

BAYELSA_INSIGHT = (
    "Signature fades and sharp line-ups differentiate top barbers and justify "
    "premium pricing in Yenagoa. The centre U-outline and balanced vertical bars "
    "shown in the tutorial are exactly the techniques local clients evaluate on "
    "their first visit — practising them builds repeat patronage and referrals."
)


def main() -> None:
    with open(_PATH, "r", encoding="utf-8") as fh:
        data = json.load(fh)

    barbing = data.get("barbing")
    if not barbing:
        raise SystemExit("barbing key not found in roadmap JSON")

    week7 = None
    for week in barbing.get("weeks", []):
        if int(week.get("week")) == 7:
            week7 = week
            break
    if not week7:
        raise SystemExit("Week 7 not found in barbing roadmap")

    week7["video_url"] = VIDEO_URL
    week7["reading_material"] = READING_MATERIAL
    week7["chapter_markers"] = CHAPTER_MARKERS
    week7["bayelsa_insight"] = BAYELSA_INSIGHT

    with open(_PATH, "w", encoding="utf-8") as fh:
        json.dump(data, fh, ensure_ascii=False)

    print("Updated barbing Week 7 with video URL, reading material, chapter markers & Bayelsa insight.")


if __name__ == "__main__":
    main()

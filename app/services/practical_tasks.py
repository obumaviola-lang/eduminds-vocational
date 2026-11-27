"""
app/services/practical_tasks.py

Reusable Track & Week Practical Assessment configuration map for all EduMinds
vocational courses (starting at week_number >= 2).

Keyed by canonical ``course_slug`` and ``week_number`` with:
  - ``task_title``
  - ``task_instructions``
  - ``proof_guidance``

Provides explicit configurations for:
  - ``barbing-modern-grooming``
  - ``marine-engine-repair``
  - ``sustainable-aquaculture``
  - ``welding``
plus automatic fallback defaults for any additional or future course track.
"""

from __future__ import annotations

import re
from typing import Any, Dict, List

MIN_PRACTICAL_WEEK = 2

# Canonical slug display metadata
TRACK_DISPLAY_NAMES: Dict[str, str] = {
    "barbing-modern-grooming": "Barbing & Modern Grooming",
    "marine-engine-repair": "Marine Engine Repair",
    "sustainable-aquaculture": "Sustainable Aquaculture",
    "welding": "Welding & Fabrication",
}

# Alias map so legacy or UI slugs/titles resolve consistently to canonical slugs
COURSE_SLUG_ALIASES: Dict[str, str] = {
    # Barbing & Modern Grooming
    "barbing-modern-grooming": "barbing-modern-grooming",
    "barbing": "barbing-modern-grooming",
    "barbering": "barbing-modern-grooming",
    "modern-grooming": "barbing-modern-grooming",
    "barbing-grooming": "barbing-modern-grooming",
    "professional-barbing": "barbing-modern-grooming",
    "professional-barbing-modern-grooming": "barbing-modern-grooming",
    # Marine Engine Repair
    "marine-engine-repair": "marine-engine-repair",
    "marine-engine": "marine-engine-repair",
    "marine-engine-maintenance": "marine-engine-repair",
    "marine": "marine-engine-repair",
    "outboard-mechanics": "marine-engine-repair",
    "marine-engine-repair-outboard-mechanics": "marine-engine-repair",
    # Sustainable Aquaculture
    "sustainable-aquaculture": "sustainable-aquaculture",
    "aquaculture": "sustainable-aquaculture",
    "aquaculture-fish-farming": "sustainable-aquaculture",
    "sustainable-aquaculture-fish-farming": "sustainable-aquaculture",
    "fish-farming": "sustainable-aquaculture",
    # Welding
    "welding": "welding",
    "welding-fabrication": "welding",
    "welding-metal-fabrication": "welding",
    "welding-industrial-fabrication": "welding",
    "fabrication": "welding",
}

# Reusable Practical Assessment configuration map keyed by course_slug -> week_number (>= 2)
PRACTICAL_TASK_CONFIG: Dict[str, Dict[int, Dict[str, str]]] = {
    "barbing-modern-grooming": {
        2: {
            "task_title": "Cranial Topography, 4C Curl Prep & Clipper Guard Control",
            "task_instructions": (
                "Perform a pre-service scalp inspection, map the parietal ridge and occipital bone, "
                "stretch 4C hair evenly with an Afro pick, and establish a symmetrical baseline guideline "
                "with controlled C-scoop wrist motion."
            ),
            "proof_guidance": (
                "Upload a clear well-lit photo collage or 30–60s video link showing: (1) frontal hairline "
                "and left/right temporal baseline symmetry, (2) rear occipital guideline curve, and "
                "(3) sanitized, oiled clippers and guards laid out at your workstation."
            ),
        },
        3: {
            "task_title": "Zero-Gap Blade Calibration & Skin-Safe Trimmer Verification",
            "task_instructions": (
                "Calibrate your detailer/trimmer blade to a safe 0.3mm–0.5mm setback behind the stationary "
                "guard plate, tighten torque screws evenly, oil the teeth, and complete a forearm skin-drag check."
            ),
            "proof_guidance": (
                "Submit a close-up photo or short video showing parallel blade alignment, the safe setback "
                "gap, and a clean irritation-free outline test."
            ),
        },
        4: {
            "task_title": "Seamless Low/Mid Drop Fade & Guard Stepping Execution",
            "task_instructions": (
                "Execute a complete 0mm-to-6mm drop fade using lever-open/half/closed transitions and "
                "sequential guard stepping with zero harsh weight lines around the temporal and occipital zones."
            ),
            "proof_guidance": (
                "Provide 3 clear angles (left profile, right profile, rear occipital drop) or a slow 360° "
                "walk-around clip in bright natural lighting."
            ),
        },
        5: {
            "task_title": "Scissor-Over-Comb Crown Blending & Texture Leveling",
            "task_instructions": (
                "Level and blend the crown transition using a 45° comb ascent, still-thumb shear control, "
                "and a consistent traveling guide to create a balanced silhouette."
            ),
            "proof_guidance": (
                "Submit a 30–60s clip showing your still-thumb shear technique plus front and side photos "
                "of the finished crown silhouette."
            ),
        },
        6: {
            "task_title": "30-Degree Straight Razor Line-Up & Sharps Disposal Protocol",
            "task_instructions": (
                "Execute a crisp center-out frontal hairline and 90° temple bars using a fresh single-edge "
                "blade at a 30° angle with taut skin stretching, then safely dispose of the used blade in a sharps box."
            ),
            "proof_guidance": (
                "Share sharp close-up photos of the frontal hairline, both temple bars, and the sealed sharps "
                "disposal container after service."
            ),
        },
    },
    "marine-engine-repair": {
        2: {
            "task_title": "Outboard Lower Unit Inspection, Gear Oil Check & Compression Baseline",
            "task_instructions": (
                "Safely isolate the outboard ignition lanyard, drain and inspect lower-unit gear lube for "
                "water emulsification or metal shavings, and record cylinder-by-cylinder compression gauge readings."
            ),
            "proof_guidance": (
                "Submit a clear photo or 30–60s video showing the compression gauge dial readings for each "
                "cylinder, the drained gear oil sample in a clean container, and your written tolerance log."
            ),
        },
        3: {
            "task_title": "Water Pump Impeller Tear-Down & Cooling Passage Flush",
            "task_instructions": (
                "Drop the lower unit, inspect the impeller vanes, wear plate, and housing cup for heat scoring, "
                "reinstall with correct drive-key orientation and rotational vane set, and verify tell-tale water flow."
            ),
            "proof_guidance": (
                "Provide before/after photos of the impeller housing and vanes plus a short clip of steady "
                "cooling water discharge from the tell-tale port."
            ),
        },
        4: {
            "task_title": "Carburetor Disassembly, Jet Cleaning & Float Height Calibration",
            "task_instructions": (
                "Disassemble the carburetor bowl, clean main and pilot jets with compressed air (no wire "
                "reaming), set float height to factory specification, and synchronize throttle linkage."
            ),
            "proof_guidance": (
                "Upload photos of the organized disassembled carburetor components, float height measurement, "
                "and a short idle/throttle-response video after reassembly."
            ),
        },
        5: {
            "task_title": "CDI Ignition Spark Testing & Stator/Trigger Resistance Diagnostics",
            "task_instructions": (
                "Measure stator charge coil, pulser/trigger coil, and ignition coil primary/secondary resistance "
                "using a digital multimeter and verify strong blue spark jump across an adjustable spark tester."
            ),
            "proof_guidance": (
                "Submit photos of your multimeter resistance readings alongside your diagnostic chart and a "
                "short video of the spark gap test."
            ),
        },
    },
    "sustainable-aquaculture": {
        2: {
            "task_title": "Pond Water Quality Testing (pH, Dissolved Oxygen & Ammonia) & Remediation Log",
            "task_instructions": (
                "Collect morning and late-afternoon water samples from your pond or tank at mid-depth, measure "
                "pH, dissolved oxygen (DO), temperature, and total ammonia nitrogen (TAN), and document corrective "
                "aeration or water-exchange actions."
            ),
            "proof_guidance": (
                "Upload clear photos of your test kit color readings or digital meter display, water clarity/"
                "Secchi check, and a completed water-quality parameter log sheet."
            ),
        },
        3: {
            "task_title": "Fingerling Grading, Stocking Density Calculation & Biosecurity Setup",
            "task_instructions": (
                "Weigh a representative fish sample to calculate average body weight, verify safe stocking density "
                "for your pond volume, and prepare a disinfected footbath and net-sanitation station."
            ),
            "proof_guidance": (
                "Share photos of your weighing scale reading, stocking-density calculation sheet, and active "
                "biosecurity footbath/equipment dip station."
            ),
        },
        4: {
            "task_title": "Feed Ration Calibration, FCR Tracking & Feeding Response Observation",
            "task_instructions": (
                "Compute daily feed weight as a percentage of total biomass, select appropriate pellet size, "
                "broadcast feed evenly while observing vigor, and calculate your weekly Feed Conversion Ratio (FCR)."
            ),
            "proof_guidance": (
                "Submit a photo of weighed feed rations, a 30s video of active surface feeding response, and "
                "your biomass/FCR calculation log."
            ),
        },
        5: {
            "task_title": "Pond Drainage Hygiene, Liming & Plankton Bloom Conditioning",
            "task_instructions": (
                "Inspect pond embankments and inlet/outlet screens, apply agricultural lime at the calculated rate "
                "for acidic Bayelsa soil/water conditions, and verify healthy green phytoplankton turbidity."
            ),
            "proof_guidance": (
                "Provide photos of screened inlet/outlet pipes, lime application log, and post-conditioning "
                "water color/transparency check."
            ),
        },
    },
    "welding": {
        2: {
            "task_title": "SMAW Arc Striking, Amperage Setup & Flat Position Stringer Beads",
            "task_instructions": (
                "Don full welding PPE (auto-darkening helmet, leather gloves, apron, boots), prepare clean "
                "mild-steel plate, select appropriate E6013/E7018 amperage, and run three parallel flat-position "
                "stringer beads with consistent travel speed and arc length."
            ),
            "proof_guidance": (
                "Upload sharp close-up photos of your slag-free wire-brushed weld beads (top view + end profile) "
                "alongside a photo of your welding machine amperage setting and PPE setup."
            ),
        },
        3: {
            "task_title": "90-Degree T-Joint Tack Fit-Up & Horizontal Fillet Weld (2F)",
            "task_instructions": (
                "Square two mild-steel plates into a 90° T-joint using proper tack welds, maintain a 45° work "
                "angle and 10°–15° drag angle, and deposit a uniform fillet weld free of undercut or slag inclusions."
            ),
            "proof_guidance": (
                "Submit clear photos of the tacked joint alignment, cleaned fillet weld face, and a fillet gauge "
                "or ruler check showing equal leg lengths."
            ),
        },
        4: {
            "task_title": "Butt-Joint Root Gap Preparation & Full-Penetration Pass",
            "task_instructions": (
                "Bevel and fit up a mild-steel butt joint with consistent root opening and landing, execute a "
                "full-penetration root pass followed by a clean cap pass, and visually inspect both root and face."
            ),
            "proof_guidance": (
                "Upload close-up photos of the prepared bevel fit-up, back-side root penetration profile, and "
                "finished wire-brushed cap bead."
            ),
        },
        5: {
            "task_title": "Vertical-Up (3F) Weave Control & Visual NDT Defect Audit",
            "task_instructions": (
                "Execute a vertical-up fillet weld using controlled Z-weave pauses at the toes to prevent "
                "centerline crowning, then perform a visual weld inspection documenting any porosity or undercut."
            ),
            "proof_guidance": (
                "Share clear photos of the cleaned vertical-up weld face and toes plus your written self-audit "
                "checklist."
            ),
        },
    },
}


def normalize_course_slug(raw_slug: str | None) -> str:
    """Normalize a course slug or display title to a canonical EduMinds course_slug."""
    cleaned = re.sub(r"[^a-z0-9]+", "-", (raw_slug or "").strip().lower()).strip("-")
    if not cleaned:
        return "general-vocational"

    if cleaned in COURSE_SLUG_ALIASES:
        return COURSE_SLUG_ALIASES[cleaned]

    # Substring heuristics for known tracks passed as full titles
    if "barb" in cleaned or "groom" in cleaned:
        return "barbing-modern-grooming"
    if "marine" in cleaned or "outboard" in cleaned:
        return "marine-engine-repair"
    if "aqua" in cleaned or "fish" in cleaned:
        return "sustainable-aquaculture"
    if "weld" in cleaned or "fabricat" in cleaned:
        return "welding"

    return cleaned


def format_course_title(course_slug: str) -> str:
    canonical = normalize_course_slug(course_slug)
    if canonical in TRACK_DISPLAY_NAMES:
        return TRACK_DISPLAY_NAMES[canonical]
    return canonical.replace("-", " ").title()


def get_practical_task_config(course_slug: str, week_number: int) -> Dict[str, Any]:
    """Return task_title, task_instructions, and proof_guidance for (course_slug, week_number).

    Supports week_number >= 2 and guarantees sensible fallback defaults for any
    new or unconfigured course track or week number.
    """
    if week_number < MIN_PRACTICAL_WEEK:
        raise ValueError(f"Practical assessments start at week {MIN_PRACTICAL_WEEK} (got week {week_number}).")

    canonical_slug = normalize_course_slug(course_slug)
    track_label = format_course_title(canonical_slug)
    track_weeks = PRACTICAL_TASK_CONFIG.get(canonical_slug, {})
    configured = track_weeks.get(week_number)

    if configured:
        return {
            "course_slug": canonical_slug,
            "course_title": track_label,
            "week_number": week_number,
            "task_title": configured["task_title"],
            "task_instructions": configured["task_instructions"],
            "proof_guidance": configured["proof_guidance"],
            "is_fallback": False,
        }

    # Fallback default for any new track or unconfigured week >= 2
    return {
        "course_slug": canonical_slug,
        "course_title": track_label,
        "week_number": week_number,
        "task_title": f"Week {week_number} Applied Practical Assessment — {track_label}",
        "task_instructions": (
            f"Complete the core Week {week_number} hands-on workshop exercise for {track_label}. "
            "Follow all trade safety protocols, prepare your tools and workspace to industry standard, "
            "and document each key execution milestone from setup to final inspection."
        ),
        "proof_guidance": (
            f"Upload a clear photo or share a direct link (image, PDF work log, or 30–60s video) showing "
            f"your completed Week {week_number} {track_label} practical work, workstation/tool setup, "
            "and final quality check."
        ),
        "is_fallback": True,
    }


def list_all_practical_task_configs() -> List[Dict[str, Any]]:
    """Return all explicitly configured track/week practical task entries."""
    items: List[Dict[str, Any]] = []
    for slug, weeks_map in PRACTICAL_TASK_CONFIG.items():
        for week_num in sorted(weeks_map.keys()):
            items.append(get_practical_task_config(slug, week_num))
    return items

#!/usr/bin/env python3
"""
seed_12week_tracks.py

Seeds core vocational tracks and injects their 12-week curriculum matrices into
DB-backed tables with localized Bayelsa insights.

Usage:
    python scripts/seed_12week_tracks.py
"""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from app.database import SessionLocal, get_engine
from app.models import (  # noqa: E402
    CurriculumInsight,
    CurriculumMatrix,
    CurriculumMatrixWeek,
    VocationalSkill,
)

# ---------------------------------------------------------------------------
# Complete 12-week curriculum matrix (localized for Bayelsa, Nigeria)
# ---------------------------------------------------------------------------
CURRICULUM_MATRIX = {
    "marine": {
        "title": "Marine Engine Repair",
        "category": "Technical",
        "keywords": ["marine", "engine"],
        "weeks": [
            {"week_number": 1,  "module_title": "Two-Stroke Powerhead Systems",        "objectives": "Calibrating core compression ratios and crankcase timing values.",                                                        "delta_insight": "Mitigating mechanical scoring caused by riverbed silt suspended in the lower Nun River channels."},
            {"week_number": 2,  "module_title": "Fuel Delivery & Carburetion",         "objectives": "Needle-valve adjustments, float bowl calibration, and venture throat vent cleaning loops.",                              "delta_insight": "Remediation protocols for clearing particulate residue commonly found in locally sourced transit fuels."},
            {"week_number": 3,  "module_title": "Recoil & Starter Mechanics",          "objectives": "Torsion spring replacement, pawl engagement alignment, and fly-wheel puller workflows.",                                 "delta_insight": "Treating pull-cord channels with anti-saline marine grease to survive regional humidity."},
            {"week_number": 4,  "module_title": "Reed Valve Assemblies",               "objectives": "Petal clearance metrics, seating inspections, and multi-stage intake manifold gaskets.",                                "delta_insight": "Maintaining tight tolerances to prevent high-humidity air leaks from leaning out the combustion mix."},
            {"week_number": 5,  "module_title": "Midsection & Exhaust Extruders",      "objectives": "Exhaust housing configurations, upper mount dampers, and swivel bracket pivots.",                                       "delta_insight": "Pre-treating structural hinges against brackish water oxidation profiles."},
            {"week_number": 6,  "module_title": "Electrical Stators & Charging Coils", "objectives": "Using multimeters to troubleshoot charging coils, CDI boxes, and spark plug configurations.",                          "delta_insight": "Clearing invasive water hyacinth root debris from water-pump intake impellers to stop cooling failures."},
            {"week_number": 7,  "module_title": "Cooling Impellers & Thermostats",     "objectives": "Replacing rubber water pump impellers, checking bypass valves, and flushing salt scale.",                               "delta_insight": "Implementing mandatory freshwater flush routines at local boat landings to clear cooling lines."},
            {"week_number": 8,  "module_title": "Lower Unit Gearbox Diagnostics",      "objectives": "Forward/neutral/reverse dog-clutch configurations, shim metrics, and pressure testing seals.",                          "delta_insight": "Restoring prop shafts bent by hidden sandbars and submerged mangrove roots during low tide."},
            {"week_number": 9,  "module_title": "Propeller Pitch & Hydrodynamics",     "objectives": "Thru-hub exhaust configurations, shear pin replacements, and pitch angle torque calculations.",                         "delta_insight": "Optimizing prop pitch for heavily loaded passenger timber-boats operating across shallow creeks."},
            {"week_number": 10, "module_title": "Four-Stroke Valve Trains",            "objectives": "Overhead camshaft tracking, valve clearance adjustments, and oil sump circulation pumps.",                              "delta_insight": "Detecting internal water condensation patterns common in high-humidity coastal operations."},
            {"week_number": 11, "module_title": "Outboard Rigging & Transom Mounts",   "objectives": "Dual-engine syncing, mechanical steering cable lubrication, and tilt/trim linkages.",                                   "delta_insight": "Proper transom clamping on local hand-carved fiberglass transit hulls to prevent stress cracks."},
            {"week_number": 12, "module_title": "Powerhead Overhaul Capstone",         "objectives": "Complete engine teardown, cylinder honing, piston ring matching, and running diagnostics.",                             "delta_insight": "Operational workspace scaling models for setting up repair bays at the Yenagoa Marine Jetty."},
        ],
    },
    "aquaculture": {
        "title": "Sustainable Aquaculture",
        "category": "Agriculture",
        "keywords": ["aquaculture", "fish"],
        "weeks": [
            {"week_number": 1,  "module_title": "Earthen Pond Layout & Design",        "objectives": "Calculating earthen dike slopes, installing water distribution channels, and checking underlying soil density frameworks.", "delta_insight": "Dosing agricultural lime (CaCO3) to neutralize low-pH runoff from acidic mangrove swamp soils."},
            {"week_number": 2,  "module_title": "Tarpaulin & Tank Facility Setup",     "objectives": "Galvanized pipe framing, liner durability tolerances, and central drain assembly loops.",                                "delta_insight": "Constructing high-density tank configurations within constrained residential footprints in Yenagoa."},
            {"week_number": 3,  "module_title": "Water Inflow Filtration",             "objectives": "Settle basin mechanics, screen mesh sizing, and gravity-fed sand filter layouts.",                                       "delta_insight": "Preventing predatory catfish fries from infiltrating pond systems from open river intakes."},
            {"week_number": 4,  "module_title": "Biological Filtration Design",        "objectives": "Nitrosomonas/Nitrobacter colonization tracking, media surface configurations, and aeration loops.",                     "delta_insight": "Balancing high bio-loads during warm weather spells to prevent sudden system crashes."},
            {"week_number": 5,  "module_title": "Broodstock Management",               "objectives": "Sex identification markers, maturity indices, and holding tank conditioning protocols.",                                 "delta_insight": "Butressing genetic stock integrity by sourcing pure-strain Clarias gariepinus to counter regional inbreeding issues."},
            {"week_number": 6,  "module_title": "Hatchery Titration & Spawning",       "objectives": "Pituitary extract injection metrics, artificial incubation parameters, and egg management.",                            "delta_insight": "Building elevated perimeter dikes to protect valuable hatchery assets from seasonal Nun River flood stages."},
            {"week_number": 7,  "module_title": "Larval Rearing & Live Feed",          "objectives": "Artemia hatching configurations, zooplankton culture basins, and early weaning workflows.",                             "delta_insight": "Utilizing shaded thatch overhead structures to shield shallow nursery tanks from scorching midday heat."},
            {"week_number": 8,  "module_title": "Fingerling Sorting & Grading",        "objectives": "Using mechanical grading trays to separate sizes and tracking mortality variables.",                                     "delta_insight": "Minimizing inventory losses through aggressive sorting schedules matched to local growth rates."},
            {"week_number": 9,  "module_title": "Feed Formulation & Chemistry",        "objectives": "Crude protein calculations, pellet stability metrics, and alternative ingredient checking.",                            "delta_insight": "Leveraging regional palm-kernel cake and local fishmeal options to lower operating costs."},
            {"week_number": 10, "module_title": "Disease Diagnostics & Treatment",     "objectives": "Checking for columnaris, dynamic gill rot infestations, and salt bath treatments.",                                     "delta_insight": "Utilizing low-salinity tidal changes as natural parasite control cycles."},
            {"week_number": 11, "module_title": "Biomass Monitoring & Sampling",       "objectives": "Catch-net sampling metrics, feed conversion ratio (FCR) tracking, and carrying capacity caps.",                         "delta_insight": "Adjusting daily feed volumes downward during low-oxygen, overcast rainy periods."},
            {"week_number": 12, "module_title": "Harvest & Cold Chain Logistics",      "objectives": "Purging setups, ice-slurry processing, sorting metrics, and transport packing.",                                        "delta_insight": "Building direct logistics pipelines to reach commercial fish buying networks at Swali Market."},
        ],
    },
    "welding": {
        "title": "Welding & Fabrication",
        "category": "Technical",
        "keywords": ["weld"],
        "weeks": [
            {"week_number": 1,  "module_title": "SMAW Setup & Safety",                 "objectives": "Amperage configurations, duty cycle parameters, and electrical grounding safety loops.",                                "delta_insight": "Preheating heavy steel plates to drive off high coastal humidity and eliminate weld porosity."},
            {"week_number": 2,  "module_title": "Electrode Selection Matrix",          "objectives": "Matching properties for E6010 deep-penetration rods and E7018 low-hydrogen fills.",                                     "delta_insight": "Storing low-hydrogen electrodes in portable ovens to stop moisture absorption in humid environments."},
            {"week_number": 3,  "module_title": "Joint Preparation Profiles",          "objectives": "Beveling plate edges, setting root gaps, and land thickness measurements.",                                             "delta_insight": "Chemical rust conversion steps for steel plates exposed to salty coastal air."},
            {"week_number": 4,  "module_title": "Fillet & Groove Welding (1G/2G)",    "objectives": "Bead tracking, travel angle tracking, and slag removal sequences.",                                                     "delta_insight": "Keeping a consistent arc length to prevent undercut defects on high-stress marine framing joints."},
            {"week_number": 5,  "module_title": "Vertical & Overhead Welding (3G/4G)","objectives": "Puddle control workflows, weave techniques, and heat management loops.",                                               "delta_insight": "Secure scaffolding staging configurations over open marshland and water terrains."},
            {"week_number": 6,  "module_title": "5G/6G Pressure Pipe Fittings",       "objectives": "Preparing complex V-groove joints, root passes, hot passes, and cover caps.",                                           "delta_insight": "Specialized root pass techniques for pipeline infrastructure traversing remote swamp conditions."},
            {"week_number": 7,  "module_title": "GMAW (MIG/MAG) Parameters",          "objectives": "Wire feed speed settings, shielding gas blends (Ar/CO2), and gun orientations.",                                       "delta_insight": "Setting up portable wind tents to protect shielding gas envelopes when welding outdoors on riverbanks."},
            {"week_number": 8,  "module_title": "FCAW (Flux-Cored Arc) Systems",      "objectives": "Inner-shield vs. dual-shield configurations, slag tracking, and deposition rate metrics.",                              "delta_insight": "Deploying high-deposition flux-core rods to efficiently reinforce thick barge deck structures."},
            {"week_number": 9,  "module_title": "Oxy-Fuel & Plasma Arc Cutting",      "objectives": "Gas pressure settings, tip selection matrix, piercing methods, and bevel cutting.",                                     "delta_insight": "Safely cutting and prepping damaged scrap steel plates from old marine vessels for reuse."},
            {"week_number": 10, "module_title": "Non-Destructive Testing (NDT)",      "objectives": "Liquid penetrant inspections, magnetic particle checking, and ultrasonic test prep.",                                    "delta_insight": "Visual indicators needed to pass standard inspections for local oil and gas support assets."},
            {"week_number": 11, "module_title": "Aluminum & Marine Metallurgy",       "objectives": "TIG setup variables, high-frequency oxide cleaning, and distortion control profiles.",                                   "delta_insight": "Advanced welding techniques for thin, marine-grade aluminum passenger hulls."},
            {"week_number": 12, "module_title": "Industrial Fabrication Blueprinting","objectives": "Interpreting structural drawings, calculating material takeoffs, and project execution.",                               "delta_insight": "Business models for establishing localized fabrication yards to service transport barges."},
        ],
    },
}


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _resolve_skill(db, roadmap_key: str, config: dict) -> VocationalSkill:
    """Return or create the VocationalSkill row for this track."""
    exact = db.query(VocationalSkill).filter(VocationalSkill.title == config["title"]).first()
    if exact:
        exact.category = config["category"]
        exact.bayelsa_focus = True
        return exact

    for keyword in config["keywords"]:
        partial = (
            db.query(VocationalSkill)
            .filter(VocationalSkill.title.ilike(f"%{keyword}%"))
            .first()
        )
        if partial:
            partial.category = config["category"]
            partial.bayelsa_focus = True
            return partial

    created = VocationalSkill(
        title=config["title"],
        category=config["category"],
        bayelsa_focus=True,
    )
    db.add(created)
    db.flush()
    print(f"+ Created track: '{created.title}'")
    return created


def _upsert_matrix(db, skill: VocationalSkill, roadmap_key: str, config: dict) -> None:
    """
    UPSERT a CurriculumMatrix and its CurriculumMatrixWeek rows.

    Field mapping (source -> DB column):
        week_number  -> CurriculumMatrixWeek.week_number
        module_title -> CurriculumMatrixWeek.title
        objectives   -> CurriculumMatrixWeek.objectives_json  (JSON string)
        delta_insight-> CurriculumMatrixWeek.bayelsa_insight
    """
    weeks_data = config["weeks"]

    matrix = (
        db.query(CurriculumMatrix)
        .filter(
            CurriculumMatrix.vocational_skill_id == skill.id,
            CurriculumMatrix.roadmap_key == roadmap_key,
        )
        .first()
    )

    if not matrix:
        matrix = CurriculumMatrix(
            vocational_skill_id=skill.id,
            roadmap_key=roadmap_key,
            track_title=skill.title,
            total_weeks=len(weeks_data),
            localized_region="Bayelsa",
        )
        db.add(matrix)
        db.flush()
        print(f"+ Created curriculum matrix: '{skill.title}' ({roadmap_key})")
    else:
        matrix.track_title = skill.title
        matrix.total_weeks = len(weeks_data)
        print(f"\u21bb Updated curriculum matrix: '{skill.title}' ({roadmap_key})")

    existing_weeks: dict[int, CurriculumMatrixWeek] = {
        w.week_number: w for w in matrix.weeks
    }
    created_weeks = 0
    updated_weeks = 0

    for entry in weeks_data:
        wn = entry["week_number"]
        row = existing_weeks.get(wn)
        if not row:
            row = CurriculumMatrixWeek(matrix_id=matrix.id, week_number=wn)
            db.add(row)
            created_weeks += 1
        else:
            updated_weeks += 1

        # Canonical field mapping
        row.title = entry["module_title"]
        row.objectives_json = json.dumps(entry["objectives"], ensure_ascii=False)
        row.activities_json = "[]"   # not in this dataset; default to empty array
        row.resource = ""            # not in this dataset; default to empty string
        row.bayelsa_insight = entry["delta_insight"]

    print(f"   weeks: {created_weeks} inserted, {updated_weeks} updated")


# ---------------------------------------------------------------------------
# Main entry point
# ---------------------------------------------------------------------------

def seed() -> None:
    get_engine()   # binds SessionLocal to the configured DB engine
    db = SessionLocal()
    try:
        for roadmap_key, config in CURRICULUM_MATRIX.items():
            skill = _resolve_skill(db, roadmap_key, config)
            _upsert_matrix(db, skill, roadmap_key, config)

        db.commit()
        print("\nDone: 12-week curriculum matrices fully injected into the database.")
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed()

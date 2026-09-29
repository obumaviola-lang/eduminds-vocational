#!/usr/bin/env python3
"""
seed_barbing_curriculum.py

Official Database Seeding Script for the 8-Week Professional Barbing & Grooming
Curriculum — Specially Tailored for Bayelsa State, Nigeria (EduMinds Vocational).

Includes comprehensive reading materials, Standard Operating Procedures (SOPs),
technical diagram URLs, practical verification checklists, realistic Naira (₦)
pricing menus, and localized Bayelsa regulatory/environmental standards.

Usage:
    python scripts/seed_barbing_curriculum.py
    or
    python -m scripts.seed_barbing_curriculum
"""

import json
import os
import sys
from pathlib import Path

# Add project root to sys.path
PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

from app.database import SessionLocal, get_engine
from app.models import (
    VocationalSkill,
    VideoChapter,
    ChecklistItem,
    CurriculumMatrix,
    CurriculumMatrixWeek,
)

# ---------------------------------------------------------------------------
# Bayelsa-Tailored 8-Week Professional Barbing & Grooming Curriculum
# ---------------------------------------------------------------------------
BARBING_8_WEEK_CURRICULUM = [
    {
        "week": 1,
        "title": "Sanitation, Sterilization, and Tool Safety",
        "diagram_url": "/diagrams/barbing/week_1_sanitation.svg",
        "core_topics": "Hospital-grade disinfection, clipper maintenance, blade sanitation, and workstation safety protocols.",
        "sop": "All metal tools must be immersed in a registered bactericidal solution for at least 10 minutes between clients. Inspect cutting edges for wear before starting any service.",
        "objectives": [
            "Explain hospital-grade disinfection, bactericidal immersion, and workstation safety protocols compliant with Bayelsa State environmental health standards.",
            "Demonstrate proper clipper disassembly, hair removal, blade alignment, and 5-point lubrication tailored for high-humidity coastal climates.",
            "Execute infection control standards, protective client draping, and biohazard sharps disposal routines in commercial shop environments.",
        ],
        "activities": [
            "Workstation sanitation inspection and hospital-grade chemical immersion lab.",
            "Clipper blade mechanical brushing, alignment check, and 5-point oiling practical.",
            "Single-use blade loading and OSHA sharps safety disposal procedure.",
        ],
        "resource": "Bayelsa Barbershop Sanitation & Tool Longevity Standard Manual",
        "bayelsa_insight": "In high-humidity coastal zones like Yenagoa, Swali, and Tombia Junction, moisture in the air accelerates rust and dulling on carbon-steel clipper blades. Mandatory 5-point lubrication after chemical immersion and storage on dry magnetic racks prevent expensive blade replacements.",
        "reading_material": (
            "## Week 1: Sanitation, Sterilization, and Tool Safety\n\n"
            "### Core Topics\n"
            "Hospital-grade disinfection, clipper maintenance, blade sanitation, and workstation safety protocols.\n\n"
            "### Core Learning Objectives\n"
            "1. Master EPA-registered hospital-grade disinfectant immersion protocols for non-porous barbering tools compliant with Bayelsa State Ministry of Health standards.\n"
            "2. Perform proper mechanical hair clearance, blade alignment, and 5-point clipper blade lubrication to counter humid riverine oxidation.\n"
            "3. Execute mandatory infection control routines, disposable client neck draping, and puncture-proof sharps disposal.\n\n"
            "### Standard Operating Procedure (SOP)\n"
            "> **Mandatory Standard:** All metal tools must be immersed in a registered bactericidal solution for at least "
            "10 minutes between clients. Inspect cutting edges for wear before starting any service.\n\n"
            "### Technical Instructions & Step-by-Step Methodology\n"
            "1. **Mechanical Cleaning:** Power off electrical clippers. Use a stiff nylon bristle brush to thoroughly sweep "
            "away all cut hair clippings and organic debris trapped between the stationary and moving blade teeth.\n"
            "2. **10-Minute Chemical Submersion:** Submerge detachable blades, shears, and plastic guard attachments completely into a "
            "fresh hospital-grade bactericidal, virucidal, and fungicidal solution tank for a minimum of 10 continuous contact minutes.\n"
            "3. **Drying & Blade Inspection:** Remove tools using sanitized tongs. Wipe completely dry with a clean microfiber towel. "
            "Inspect tooth alignment under task lighting for chips, corrosion, or tooth overlap that could pinch or cut client skin.\n"
            "4. **5-Point Lubrication:** Apply exactly 5 drops of professional clipper oil: 1 drop on the outer left guide rail, "
            "1 drop on the outer right guide rail, and 3 evenly spaced drops across the moving cutting teeth. Run the clipper motor for "
            "10 seconds to distribute the protective lubricant film evenly across the friction bed.\n"
            "5. **Biohazard Sharps Disposal:** Dispose of all single-use straight razor blades directly into a puncture-resistant "
            "OSHA-compliant sharps container immediately after one client. Never reuse straight razor blades.\n\n"
            "### Bayelsa & Niger Delta Industry Insight 🇳🇬\n"
            "Barbershops across Yenagoa, Swali Market, and Tombia Junction are trusted community hubs. Clients in Bayelsa place heavy "
            "value on hygiene; visibly sterilizing tools and deploying fresh disposable neck strips builds instant client trust and commands "
            "a 30% service premium over informal roadside cutting corners."
        ),
        "checklist": [
            "Properly clean and submerge clipper blades in disinfectant solution.",
            "Oil and align professional clipper blades for optimal friction reduction.",
        ],
        "video_url": "https://youtu.be/Cn0gMCt5814",
        "youtube_url": "https://youtu.be/Cn0gMCt5814",
        "embed_url": "https://www.youtube.com/embed/Cn0gMCt5814",
        "duration_seconds": 600.0,
    },
    {
        "week": 2,
        "title": "Head Anatomy, Hair Types, and Client Consultation",
        "diagram_url": "/diagrams/barbing/week_2_head_anatomy.svg",
        "core_topics": "Cranial bone structure, hair grain, density, texture analysis, and effective client communication techniques.",
        "sop": "Always drape the client correctly before conducting tactile scalp evaluations. Document growth whorls to prevent uneven tapering.",
        "objectives": [
            "Identify cranial reference landmarks including the Apex, Parietal Ridge, Occipital Bone, and Temporal Recessions.",
            "Analyze Type 4 (4A, 4B, 4C) tightly coiled hair density, grain direction, and growth whorl dynamics prevalent in the Niger Delta.",
            "Conduct structured client consultations confirming desired fade baselines, top texture, and hairline goals.",
        ],
        "activities": [
            "Cranial landmark palpation and head-shape analysis exercise.",
            "Hair grain mapping, cowlick identification, and density assessment.",
            "Pre-cut client consultation roleplay and styling goal agreement sheet.",
        ],
        "resource": "Cranial Anatomy, Hair Morphology & Client Consultation Guide",
        "bayelsa_insight": "Double crowns, uneven occipital bones, and distinct swirl patterns are common across clientele in Yenagoa; pre-cut tactile scalp mapping prevents uneven weight lines, accidental balding over bumps, and unruly cowlick puffing.",
        "reading_material": (
            "## Week 2: Head Anatomy, Hair Types, and Client Consultation\n\n"
            "### Core Topics\n"
            "Cranial bone structure, hair grain, density, texture analysis, and effective client communication techniques.\n\n"
            "### Core Learning Objectives\n"
            "1. Map cranial reference planes including the Apex, Parietal Ridge, Occipital Bone, and Temporal Recessions.\n"
            "2. Analyze hair porosity, density, and follicle curl patterns across Types 1 through 4C tightly coiled afro-textured hair.\n"
            "3. Conduct structured 3-stage client consultations and document hair growth whorls before cutting.\n\n"
            "### Standard Operating Procedure (SOP)\n"
            "> **Mandatory Standard:** Always drape the client correctly before conducting tactile scalp evaluations. "
            "Document growth whorls to prevent uneven tapering.\n\n"
            "### Technical Instructions & Step-by-Step Methodology\n"
            "1. **Sanitary Client Draping:** Wrap a fresh disposable neck strip snugly around the client's neck before fastening "
            "the cape. Ensure zero direct contact between client skin and the reusable cape collar.\n"
            "2. **Cranial Landmark Palpation:** Use fingertips to locate the Occipital Bone (determines where low vs. mid fades drop around the nape), "
            "the Parietal Ridge (the widest curvature where clipper blending meets top length), and the Crown/Apex.\n"
            "3. **Hair Grain & Scalp Inspection:** Part the hair in 4 quadrants. Examine growth vectors, whorls, cowlicks, and "
            "skin condition (checking for folliculitis keloidalis nuchae, sensitive moles, or abrasions).\n"
            "4. **Style Confirmation:** Confirm the client's desired baseline (Low, Mid, or High fade), top wave length, hairline sharpness, "
            "and beard blend preference before making the first cut.\n\n"
            "### Bayelsa & Niger Delta Industry Insight 🇳🇬\n"
            "Thorough 2-minute pre-cut consultations prevent 95% of customer complaints in Yenagoa salons. Taking time to palpate the head "
            "shape and agree on exact guard lengths demonstrates master professionalism that turns first-time walk-ins into life-long repeat clients."
        ),
        "checklist": [
            "Perform a detailed scalp analysis and texture evaluation.",
            "Identify head curves including occipital bone, parietal ridge, and crown.",
            "Execute a pre-cut consultation form confirming client styling goals.",
        ],
        "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
        "duration_seconds": 720.0,
    },
    {
        "week": 3,
        "title": "Clipper Handling, Guards, and Basic Tapering",
        "diagram_url": "/diagrams/barbing/week_3_clipper_tapering.svg",
        "core_topics": "Ergonomics, wrist movement, guard sizes (No. 0 to 8), and the mechanics of lever-open and lever-closed blending.",
        "sop": "Use a scooping motion when moving away from the head surface to avoid creating harsh tracking lines during tapering.",
        "objectives": [
            "Master ergonomic clipper grip, wrist mechanics, and smooth C-scoop motion dynamics.",
            "Execute standard guard progression from Guard #0 (0.5mm) through Guard #4 (13mm) with open/closed lever calibration.",
            "Demonstrate clean neckline and temple tapers with consistent blade angle relative to cranial curves.",
        ],
        "activities": [
            "C-scoop wrist motion muscle memory drill on mannequin.",
            "Neckline taper execution using Guard #0 to #2 progression.",
            "Lever-open and lever-closed blending practical.",
        ],
        "resource": "Precision Clipper Handling, Guard Progression & Taper Dynamics Manual",
        "bayelsa_insight": "Classic neckline and temple tapers paired with low-cut waves are the most requested daily haircut across civil service offices, banks, and businesses in Yenagoa; mastering fast, clean 15-minute tapers guarantees consistent daily cash flow.",
        "reading_material": (
            "## Week 3: Clipper Handling, Guards, and Basic Tapering\n\n"
            "### Core Topics\n"
            "Ergonomics, wrist movement, guard sizes (No. 0 to 8), and the mechanics of lever-open and lever-closed blending.\n\n"
            "### Core Learning Objectives\n"
            "1. Master clipper balance, ergonomic grip, and fluid C-scoop wrist motion dynamics.\n"
            "2. Execute standard guard progression transitions from Guard #0 (0.5mm) through Guard #4 (13mm).\n"
            "3. Create clean, balanced neckline and temple tapers without creating harsh demarcation ridges.\n\n"
            "### Standard Operating Procedure (SOP)\n"
            "> **Mandatory Standard:** Use a scooping motion when moving away from the head surface to avoid creating "
            "harsh tracking lines during tapering.\n\n"
            "### Technical Instructions & Step-by-Step Methodology\n"
            "1. **Clipper Guard Hierarchy:** Guard #0 Closed (0.5mm), Guard #0 Open (1.2mm), Guard #1 (3mm), Guard #2 (6mm), "
            "Guard #3 (10mm), Guard #4 (13mm). The lever adds approximately 0.5mm to 0.7mm when opened.\n"
            "2. **C-Scoop Motion Dynamics:** Place the flat heel of the clipper blade gently on the scalp. Drive the clipper "
            "upward against the hair grain for 0.75 inches, then smoothly arc your wrist outward away from the head.\n"
            "3. **Neckline Taper Progression:** Start with Guard #1 Closed at the base of the hairline, scoop out at the "
            "nape line. Step down to Guard #0 Open, then Guard #0 Closed to feather the bottom edge into smooth skin.\n"
            "4. **Tracking Line Prevention:** Never push the clipper blade straight into the skull curvature. The outward C-scoop "
            "feathers the cut ends seamlessly into the longer length above.\n\n"
            "### Bayelsa & Niger Delta Industry Insight 🇳🇬\n"
            "Mastering clipper balance and consistent blade angles reduces operator wrist fatigue during high-volume Saturday rushes in "
            "commercial shops along Mbiama-Yenagoa Road and Kpansia Market."
        ),
        "checklist": [
            "Execute a clean neckline taper using a standard guard progression.",
            "Maintain consistent clipper blade angle relative to the cranial curve.",
        ],
        "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
        "duration_seconds": 780.0,
    },
    {
        "week": 4,
        "title": "The Fade Technique (Low, Mid, High)",
        "diagram_url": "/diagrams/barbing/week_4_fade_technique.svg",
        "core_topics": "Establishing baseline guidelines, debulking, skin fading mechanics, and seamless grey-line removal.",
        "sop": "Establish the initial bald guideline carefully using a trimmer before transitioning to foil shavers for clean skin exposure.",
        "objectives": [
            "Differentiate Low, Mid, and High skin fade guidelines based on client skull contour and bone structure.",
            "Clear bald baselines cleanly with zero-gap trimmers and hypoallergenic foil shavers down to 0.0mm skin.",
            "Apply 20° corner-blending and lever half-open micro-adjustments to eliminate transition shadows.",
        ],
        "activities": [
            "Setting symmetrical bald guidelines on mannequin heads.",
            "Foil shaver clearing and bald line soft-blending drill.",
            "Mid-skin fade execution with corner-blade spot erasing.",
        ],
        "resource": "The Master Skin Fade: Low, Mid & High Architectural Blueprint",
        "bayelsa_insight": "Skin fades command ₦4,000 to ₦6,000 in contemporary Yenagoa lounges. Eliminating harsh grey demarcation lines through 20° corner-blending is the decisive metric clients use to judge master-barber competence.",
        "reading_material": (
            "## Week 4: The Fade Technique (Low, Mid, High)\n\n"
            "### Core Topics\n"
            "Establishing baseline guidelines, debulking, skin fading mechanics, and seamless grey-line removal.\n\n"
            "### Core Learning Objectives\n"
            "1. Differentiate and execute Low, Mid, and High skin fade baseline placements based on cranial contours.\n"
            "2. Clear bald guidelines with zero-gap trimmers and hypoallergenic foil shavers down to 0.0mm skin.\n"
            "3. Utilize open-to-closed lever micro-adjustments and 20° corner-blending to erase transition shadows.\n\n"
            "### Standard Operating Procedure (SOP)\n"
            "> **Mandatory Standard:** Establish the initial bald guideline carefully using a trimmer before transitioning "
            "to foil shavers for clean skin exposure.\n\n"
            "### Technical Instructions & Step-by-Step Methodology\n"
            "1. **Debulk the Canvas:** Use Guard #2 to clear bulk hair around the parietal ridge for complete guideline visibility.\n"
            "2. **Set the Bald Guideline:** Carve the primary bald line with an outliner trimmer. Low Fade: 0.5 inches above ear; "
            "Mid Fade: 1.0 inch above ear; High Fade: near temple recession. Shave below with foil shavers, stopping 0.25 inches "
            "below the trimmer line to prevent hard ridges.\n"
            "3. **Transition Zone Creation:** Open the clipper lever (Guard #0 Open). Create a 0.5-inch band upward from the bald line. "
            "Move the lever to halfway, flicking at the bottom line to erase the baseline demarcation.\n"
            "4. **Corner-Blending Shadow Erasing:** Tilt the clipper on a 20° axis so only the outer 3 to 4 teeth engage the hair. "
            "Spot-blend remaining dark shadows without cutting into surrounding lighter areas.\n\n"
            "### Bayelsa & Niger Delta Industry Insight 🇳🇬\n"
            "Youth and executive clients in Bayelsa demand razor-sharp skin fades with zero visible lines of transition. Mastering "
            "foil shaver techniques allows barbers to offer true bald fades without irritating sensitive neck skin in tropical heat."
        ),
        "checklist": [
            "Complete a balanced mid-skin fade with zero visible lines of demarcation.",
            "Use corner-blending techniques to erase transition shadows.",
        ],
        "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
        "duration_seconds": 840.0,
    },
    {
        "week": 5,
        "title": "Scissor-Over-Comb and Top Texturizing",
        "diagram_url": "/diagrams/barbing/week_5_scissor_texturizing.svg",
        "core_topics": "Scissor grip, finger positioning, scissor-over-comb technique, thinning shears, and texturizing for volume.",
        "sop": "Keep the comb stationary and move the shears smoothly parallel to the comb spine to ensure uniform length.",
        "objectives": [
            "Maintain correct shear ergonomics with still ring-finger stability and independent thumb movement.",
            "Execute scissor-over-comb blending across the parietal transition zone with stationary comb spine alignment.",
            "Perform vertical 45° point-cutting and thinning shear texturizing to remove internal weight without losing length.",
        ],
        "activities": [
            "Scissor grip and continuous parallel stroke exercise.",
            "Scissor-over-comb transition blending on mannequin parietal ridge.",
            "Vertical 90° elevation point-cutting and volume texturizing practical.",
        ],
        "resource": "Professional Shear Ergonomics, Scissor-Over-Comb & Texturizing Manual",
        "bayelsa_insight": "Mastering shear-over-comb blending allows barbers in Yenagoa to blend afro-tapers seamlessly into sponge twists, locs, and textured crops, eliminating the boxy round look caused by clippers alone.",
        "reading_material": (
            "## Week 5: Scissor-Over-Comb and Top Texturizing\n\n"
            "### Core Topics\n"
            "Scissor grip, finger positioning, scissor-over-comb technique, thinning shears, and texturizing for volume.\n\n"
            "### Core Learning Objectives\n"
            "1. Maintain ergonomic shear grip with stationary ring finger and independent thumb actuation.\n"
            "2. Execute scissor-over-comb blending across the parietal transition ridge with stationary comb alignment.\n"
            "3. Perform vertical point-cutting and thinning shear texturizing to relieve bulk without removing overall length.\n\n"
            "### Standard Operating Procedure (SOP)\n"
            "> **Mandatory Standard:** Keep the comb stationary and move the shears smoothly parallel to the comb spine "
            "to ensure uniform length.\n\n"
            "### Technical Instructions & Step-by-Step Methodology\n"
            "1. **Ergonomic Shear Control:** Insert the tip of your ring finger into the still ring and rest your pinky on the tang. "
            "Insert only the thumb tip into the moving ring. Keep fingers relaxed and never cut past the second knuckle.\n"
            "2. **Stationary Comb Principle:** Insert the cutting comb upward against hair growth on the parietal ridge. Angle the comb "
            "outward at 45°. Hold the comb completely still while the shears make smooth, parallel cutting passes along the spine.\n"
            "3. **Step-by-Step Elevation:** Open the shears, advance the comb upward by 0.5 inches, and execute the next cut.\n"
            "4. **Vertical Point-Cutting:** Elevate top hair sections at 90° from the scalp. Angle shear tips at 45° into the hair ends, "
            "snipping small notches to relieve dense bulk and create soft, dynamic texture.\n\n"
            "### Bayelsa & Niger Delta Industry Insight 🇳🇬\n"
            "Proper shear texturizing allows cuts to grow out gracefully over 3 to 4 weeks, creating long-term client loyalty among professionals "
            "across Yenagoa."
        ),
        "checklist": [
            "Level and shape top hair using finger-shear and comb synchronization.",
            "Execute vertical point-cutting to relieve bulk without altering length.",
        ],
        "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
        "duration_seconds": 750.0,
    },
    {
        "week": 6,
        "title": "Line-Ups, Edging, and Razor Shaving",
        "diagram_url": "/diagrams/barbing/week_6_lineup_razor.svg",
        "core_topics": "Trimmer handling, sharp line creation (c-cups, temples, hairline), hot towel prep, lathering, and straight razor safety.",
        "sop": "Always maintain skin tension with your non-dominant hand during straight razor work. Dispose of used blades in a designated sharps container immediately.",
        "objectives": [
            "Carve crisp, symmetrical frontal horizontal baselines, 90° temple junctions, and curved C-cup arches.",
            "Execute hot towel facial steaming, lubricating gel application, and straight razor safety preparation.",
            "Perform smooth facial shaving with strict 30° blade angle and non-dominant thumb skin stretching.",
        ],
        "activities": [
            "Forehead center-out hairline alignment drill.",
            "Hot towel prep and shaving lather application practical.",
            "Straight razor balloon shave and live facial shaving execution.",
        ],
        "resource": "Precision Hairline Geometry, Hot Towel Prep & Straight Razor Shaving Protocol",
        "bayelsa_insight": "Never push back a client's natural hairline to create temporary sharpness. In hot and humid Niger Delta weather, pushed-back hairlines result in unsightly dark stubble shadows within 48 hours and trigger painful ingrown bumps.",
        "reading_material": (
            "## Week 6: Line-Ups, Edging, and Razor Shaving\n\n"
            "### Core Topics\n"
            "Trimmer handling, sharp line creation (c-cups, temples, hairline), hot towel prep, lathering, and straight razor safety.\n\n"
            "### Core Learning Objectives\n"
            "1. Carve symmetrical frontal horizontal baselines, 90° temple junctions, and curved C-cup arches.\n"
            "2. Prepare skin with hot towel softening and moisturizing shaving lather.\n"
            "3. Execute safe straight razor detailing at a strict 30° blade angle with 3-point skin tension stretching.\n\n"
            "### Standard Operating Procedure (SOP)\n"
            "> **Mandatory Standard:** Always maintain skin tension with your non-dominant hand during straight razor work. "
            "Dispose of used blades in a designated sharps container immediately.\n\n"
            "### Technical Instructions & Step-by-Step Methodology\n"
            "1. **Forehead Center-Out Geometry:** Start edging at the exact center point of the forehead. Work outwards towards the "
            "left temple, then from center to right temple, maintaining a level horizontal baseline.\n"
            "2. **90° Temple Angles & C-Cups:** Form a crisp vertical line down the temple meeting the horizontal line at 90°. "
            "Use the blade corner to carve a clean, natural C-cup arc behind the temple notch without encroaching into the hairline.\n"
            "3. **Hot Towel & Lubrication:** Apply a moist warm towel for 90 seconds to soften the hair cuticle, followed by clear "
            "shaving gel.\n"
            "4. **30° Straight Razor Technique:** Load a fresh single-use blade in front of the client. Stretch skin taut with your "
            "non-dominant thumb 1 inch behind the blade path. Glide the blade at a 30° angle with short, controlled strokes.\n\n"
            "### Bayelsa & Niger Delta Industry Insight 🇳🇬\n"
            "A master hot-towel straight razor service elevates a standard haircut into a luxury VIP grooming experience, allowing barbers "
            "to charge ₦7,000 to ₦12,000 for executive beard sculpting in Yenagoa."
        ),
        "checklist": [
            "Outline a crisp, symmetrical hairline and temple c-cups.",
            "Execute a safe, smooth facial shave with a fresh straight razor blade.",
        ],
        "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
        "duration_seconds": 800.0,
    },
    {
        "week": 7,
        "title": "Advanced Styling, Textures, and Finishing",
        "diagram_url": "/diagrams/barbing/week_7_advanced_styling.svg",
        "core_topics": "Blow-drying techniques, directional airflow, pomades, clays, sprays, and temporary enhancements.",
        "sop": "Emulsify hair products thoroughly between palms before applying from root to tip to prevent clumping.",
        "objectives": [
            "Direct 45° thermal blow-drying airflow with concentrator nozzles to build root volume and structure.",
            "Emulsify and apply pomades, matte clays, sea salt sprays, and curl sponges matched to hair texture.",
            "Apply temporary hairline enhancement fibers and airbrush tint safely with 24-hour patch test protocols.",
        ],
        "activities": [
            "Thermal blow-dry root lifting and cool-shot locking practical.",
            "Product emulsification and uniform application drill.",
            "Airbrush enhancement card alignment and finishing spray application.",
        ],
        "resource": "Advanced Thermal Styling, Product Emulsification & Cosmetic Finishing Guide",
        "bayelsa_insight": "Beard care treatments (shea/argan oils), curl sponge definition, and keratin fiber enhancements allow barbers in Yenagoa to double ticket sizes through profitable add-on finishing services.",
        "reading_material": (
            "## Week 7: Advanced Styling, Textures, and Finishing\n\n"
            "### Core Topics\n"
            "Blow-drying techniques, directional airflow, pomades, clays, sprays, and temporary enhancements.\n\n"
            "### Core Learning Objectives\n"
            "1. Utilize concentrator nozzles and 45° directional thermal airflow to build root volume and structure.\n"
            "2. Emulsify and apply pomades, matte clays, sea salt sprays, and curl sponges according to hair texture.\n"
            "3. Apply temporary hairline enhancements and airbrush tint fibers safely with 24-hour patch test protocols.\n\n"
            "### Standard Operating Procedure (SOP)\n"
            "> **Mandatory Standard:** Emulsify hair products thoroughly between palms before applying from root to tip "
            "to prevent clumping.\n\n"
            "### Technical Instructions & Step-by-Step Methodology\n"
            "1. **Directional Thermal Airflow:** Attach a concentrator nozzle to the blow dryer. Direct warm air at a 45° angle "
            "along the cuticle shaft while lifting roots with a vent brush. Finish with a 10-second cool-shot blast to lock the style.\n"
            "2. **Product Emulsification Matrix:** Place a dime-sized amount of pomade or matte clay in the palm. Vigorously rub "
            "palms together for 10 seconds until warm and translucent. Distribute evenly through hair from root to tip.\n"
            "3. **Texture Styling:** Use a wide-tooth comb or curl sponge in circular motions to define afro coils or textured crops.\n"
            "4. **Enhancement Application:** Hold enhancement template firmly against hairline. Spray light, misted coats of airbrush "
            "fibers 4 inches away to enhance sharpness without staining the skin.\n\n"
            "### Bayelsa & Niger Delta Industry Insight 🇳🇬\n"
            "Offering professional grooming retail products (organic beard butter, wave pomade, matte clay) gives barbers steady retail revenue "
            "alongside haircut service fees."
        ),
        "checklist": [
            "Style a modern textured crop or pompadour using thermal blow-drying.",
            "Apply finishing products evenly without weighing down fine hair.",
        ],
        "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4",
        "duration_seconds": 690.0,
    },
    {
        "week": 8,
        "title": "Shop Management, Hygiene Compliance, and Business Ethics",
        "diagram_url": "/diagrams/barbing/week_8_shop_management.svg",
        "core_topics": "Pricing strategies, client retention, workspace organization, and professional etiquette in local enterprises.",
        "sop": "Maintain transparent pricing and uphold professional hygiene compliance to build long-term customer trust and repeat patronage.",
        "objectives": [
            "Implement daily opening, turnaround, and closing sanitation audit checklists compliant with Bayelsa State environmental guidelines.",
            "Structure transparent tiered service pricing menus in Nigerian Naira (₦2,500 standard cuts to ₦10,000 VIP suites).",
            "Maintain digital client record cards tracking guard sizes, style history, and sensitivities to secure >80% customer retention.",
        ],
        "activities": [
            "Barbershop station daily sanitation audit log completion.",
            "Tiered service menu and profit margin calculation sheet in Naira.",
            "Digital client record card profile setup and retention strategy draft.",
        ],
        "resource": "Bayelsa Barbershop Enterprise Operations, Pricing Strategy & Retention Systems",
        "bayelsa_insight": "Maintaining immaculate hygiene standards, solar/generator backup for continuous clipping during power outages, punctual appointment booking, and transparent upfront pricing builds enduring community trust and guarantees over 80% repeat clientele across Bayelsa.",
        "reading_material": (
            "## Week 8: Shop Management, Hygiene Compliance, and Business Ethics\n\n"
            "### Core Topics\n"
            "Pricing strategies, client retention, workspace organization, and professional etiquette in local enterprises.\n\n"
            "### Core Learning Objectives\n"
            "1. Establish opening, turnaround, and closing sanitation audit routines compliant with Bayelsa State environmental standards.\n"
            "2. Structure transparent tiered service menus in Nigerian Naira from standard cuts (₦2,500) to VIP executive suites (₦10,000).\n"
            "3. Implement digital client record cards and professional retention workflows to maintain >80% repeat clientele.\n\n"
            "### Standard Operating Procedure (SOP)\n"
            "> **Mandatory Standard:** Maintain transparent pricing and uphold professional hygiene compliance to build "
            "long-term customer trust and repeat patronage.\n\n"
            "### Official Bayelsa State Barbershop Service Menu & Pricing Matrix (₦ NGN)\n"
            "| Service Category | Price Range (₦ NGN) | Inclusions & Details |\n"
            "| :--- | :--- | :--- |\n"
            "| **Standard Adult Cut & Taper** | ₦2,500 – ₦3,500 | Taper/Fade, crisp hairline outline, spirit aftershave antiseptic, talc wipe. |\n"
            "| **Modern Skin Fade & Texture** | ₦4,000 – ₦5,000 | Low/Mid/High skin fade, foil shaver finish, sponge twist or texturizing. |\n"
            "| **Executive VIP Grooming Suite** | ₦7,000 – ₦12,000 | Haircut, warm towel facial steam, straight razor beard sculpting, argan oil, styling. |\n"
            "| **Student / Junior Haircut** | ₦1,500 – ₦2,000 | Tailored for secondary school and tertiary students (NDU / FUO corridors). |\n"
            "| **Hair Dye / Fiber Enhancement** | ₦3,000 – ₦5,000 | Beard darkening, airbrush hairline lock, semi-permanent wave color. |\n"
            "| **VIP Home / Hotel Call Service** | ₦15,000 – ₦25,000 | Mobile grooming station delivery across Yenagoa metropolis. |\n\n"
            "### Daily Station Turnaround & Hygiene Routine (Bayelsa Compliance)\n"
            "1. **Morning Opening (8:00 AM):** Mix fresh chemical disinfectant jar (Barbicide solution), clean station mirrors, test inverter/generator backup.\n"
            "2. **Between Every Client (2 mins):** Sweep cut hair immediately, spray leather chair with surface disinfectant, immerse clipper blades & combs.\n"
            "3. **Evening Close (7:00 PM):** Deep clean clippers, apply 5-point oiling, empty sharps container if 3/4 full, sign municipal sanitation log.\n\n"
            "### Client Retention & Digital Service Cards\n"
            "Maintain a digital record card for regular clients tracking guard numbers used (e.g. '#1.5 mid fade, natural hairline'), "
            "preferred styling products, scalp sensitivities, and birthdays. In Bayelsa's commercial hubs, professional hygiene and punctuality "
            "drive over 80% repeat clientele."
        ),
        "checklist": [
            "Build a comprehensive service pricing menu and daily sanitation checklist.",
            "Draft a client record card for tracking service history and preferences.",
        ],
        "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4",
        "duration_seconds": 900.0,
    },
]


def seed_barbing_curriculum(db) -> None:
    """Seed the 8-week Professional Barbing & Grooming curriculum into all DB tables."""
    print("=" * 70)
    print("EduMinds Vocational - Seeding Official 8-Week Professional Barbing Curriculum")
    print("Localized for Bayelsa State, Nigeria")
    print("=" * 70)

    # 1. Resolve or create the Professional Barbing track
    skill = (
        db.query(VocationalSkill)
        .filter(VocationalSkill.title.ilike("%barb%"))
        .first()
    )

    if not skill:
        skill = VocationalSkill(
            title="Professional Barbing",
            category="Personal Services",
            bayelsa_focus=True,
        )
        db.add(skill)
        db.flush()
        print(f"[+] Created VocationalSkill track: '{skill.title}' (ID: {skill.id})")
    else:
        skill.bayelsa_focus = True
        print(f"[OK] Found VocationalSkill track: '{skill.title}' (ID: {skill.id})")

    # 2. Clean up previous VideoChapter records to ensure exact 8-week alignment
    existing_chapters = (
        db.query(VideoChapter)
        .filter(VideoChapter.vocational_skill_id == skill.id)
        .all()
    )
    if existing_chapters:
        print(f"[INFO] Cleaning up {len(existing_chapters)} previous chapter records for skill {skill.id}...")
        for ch in existing_chapters:
            db.delete(ch)
        db.flush()

    # 3. Upsert CurriculumMatrix & CurriculumMatrixWeek rows
    matrix = (
        db.query(CurriculumMatrix)
        .filter(
            CurriculumMatrix.vocational_skill_id == skill.id,
            CurriculumMatrix.roadmap_key == "barbing",
        )
        .first()
    )
    if not matrix:
        matrix = CurriculumMatrix(
            vocational_skill_id=skill.id,
            roadmap_key="barbing",
            track_title="Professional Barbing",
            total_weeks=8,
            localized_region="Bayelsa",
        )
        db.add(matrix)
        db.flush()
    else:
        matrix.total_weeks = 8
        matrix.localized_region = "Bayelsa"
        matrix.weeks.clear()
        db.flush()

    for data in BARBING_8_WEEK_CURRICULUM:
        week_row = CurriculumMatrixWeek(
            matrix_id=matrix.id,
            week_number=data["week"],
            title=data["title"],
            objectives_json=json.dumps(data["objectives"]),
            activities_json=json.dumps(data["activities"]),
            resource=data["resource"],
            bayelsa_insight=data["bayelsa_insight"],
        )
        db.add(week_row)

    # 4. Insert all 8 VideoChapters with complete reading material, SOP, diagram URL & checklists
    inserted_chapters = []
    total_checklists = 0

    for idx, data in enumerate(BARBING_8_WEEK_CURRICULUM):
        week_num = data["week"]
        title = data["title"]
        sop = data["sop"]
        reading_material = data["reading_material"]
        diagram_url = data["diagram_url"]
        video_url = data["video_url"]
        duration = data["duration_seconds"]

        chapter = VideoChapter(
            vocational_skill_id=skill.id,
            title=title,
            week_number=week_num,
            video_url=video_url,
            stream_url=video_url,
            youtube_url=data.get("youtube_url") or ("https://youtu.be/Cn0gMCt5814" if week_num == 1 else None),
            embed_url=data.get("embed_url") or ("https://www.youtube.com/embed/Cn0gMCt5814" if week_num == 1 else None),
            thumbnail_url=f"/static/thumbnails/barbing_w{week_num}.jpg",
            duration_seconds=duration,
            reading_material=reading_material,
            sop=sop,
            diagram_url=diagram_url,
            start_time=0.0,
            order_index=idx,
        )
        db.add(chapter)
        db.flush()

        for c_idx, check_text in enumerate(data["checklist"]):
            item = ChecklistItem(
                chapter_id=chapter.id,
                text=check_text,
                order_index=c_idx,
            )
            db.add(item)
            total_checklists += 1

        inserted_chapters.append(chapter)
        print(f"  + [Week {week_num}] {title} | Diagram: {diagram_url} | {len(data['checklist'])} checklists")

    db.commit()

    print("-" * 70)
    print(f" Successfully seeded {len(inserted_chapters)} weeks and {total_checklists} checklist items with Bayelsa context!")
    print("=" * 70)


def main():
    get_engine()
    db = SessionLocal()
    try:
        seed_barbing_curriculum(db)
    finally:
        db.close()

    # Also sync eduminds_fallback.db if present
    fallback_path = os.path.abspath(os.path.join(PROJECT_ROOT, "eduminds_fallback.db"))
    if os.path.exists(fallback_path):
        try:
            from sqlalchemy import create_engine
            from sqlalchemy.orm import sessionmaker
            from app.database import upgrade_database_schema
            fallback_engine = create_engine(f"sqlite:///{fallback_path.replace(os.sep, '/')}", connect_args={"check_same_thread": False})
            upgrade_database_schema(fallback_engine)
            FallbackSession = sessionmaker(bind=fallback_engine)
            f_db = FallbackSession()
            try:
                print("\n" + "=" * 70)
                print("Seeding Fallback Database: eduminds_fallback.db")
                print("=" * 70)
                seed_barbing_curriculum(f_db)
            finally:
                f_db.close()
        except Exception as exc:
            print(f"[WARN] Could not seed fallback database: {exc}")


if __name__ == "__main__":
    main()

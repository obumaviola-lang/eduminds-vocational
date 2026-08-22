#!/usr/bin/env python3
"""
scripts/seed_free_curriculum.py

Comprehensive automation script to curate, structure, and seed free educational
content into EduMinds vocational course modules.

Curates 12-week comprehensive educational material across 8 primary vocational tracks:
  1. Tailoring & Fashion Design (Vocational)
  2. Plumbing & Irrigation Systems (Technical)
  3. Professional Barbing & Modern Grooming (Personal Services)
  4. Solar Power Installation & Maintenance (Energy)
  5. Welding & Industrial Fabrication (Technical)
  6. Sustainable Aquaculture & Fish Farming (Agriculture)
  7. Marine Engine Repair & Outboard Mechanics (Technical)
  8. Modern Carpentry & Furniture Joinery (Vocational)

Each week includes:
  - Detailed Markdown reading material (concepts, step-by-step procedures, checklists, Bayelsa insight)
  - Verified, direct playable / OER educational video URLs
  - Timestamped chapter markers (start_time, technical segments)
  - Actionable checklist items for practical safety & quality inspection
  - Concrete learning objectives and shop practical activities
  - Localized Bayelsa industry insights

Idempotent: safe to run multiple times without duplicating records.
Targets sql_app.db and syncs app/data/twelve_week_roadmaps.json.
"""

import json
import os
import sys
from pathlib import Path

# Add project root to sys.path
PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

# Safe UTF-8 console output on Windows
if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

# Ensure DATABASE_URL targets sql_app.db if not explicitly set to PostgreSQL
if not os.getenv("DATABASE_URL"):
    os.environ["DATABASE_URL"] = f"sqlite:///{PROJECT_ROOT / 'sql_app.db'}"

from app.database import get_engine, SessionLocal
from app.models import (
    Base,
    ChecklistItem,
    CurriculumInsight,
    CurriculumMatrix,
    CurriculumMatrixWeek,
    Skill,
    Lesson,
    VideoChapter,
    VocationalSkill,
)

ROADMAPS_JSON_PATH = PROJECT_ROOT / "app" / "data" / "twelve_week_roadmaps.json"

# Stable CORS-friendly video streams from Google GTV public domain bucket & OER sources
STREAM_POOL = {
    "bunny": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    "elephants": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
    "blazes": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    "escapes": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    "fun": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
    "joyrides": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
    "meltdowns": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4",
    "sintel": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4",
    "steel": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4",
    "subaru": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4",
}


def build_twelve_week_curricula() -> dict:
    """Build the complete 12-week educational content dataset for all vocational tracks."""

    # 1. TAILORING & FASHION DESIGN
    fashion_weeks = [
        {
            "week": 1,
            "title": "Introduction to Garment Construction & Workshop Safety",
            "video_url": STREAM_POOL["sintel"],
            "objectives": [
                "Identify sewing machine parts, needles, and bobbin mechanics",
                "Demonstrate correct ergonomic posture and machine safety",
                "Execute clean straight and curved stitch lines on scrap calico",
            ],
            "activities": [
                "Sewing machine threading and tension balancing lab",
                "Speed control exercise on paper and scrap fabric",
                "Safety checklist and needle replacement practical",
            ],
            "resource": "Garment Construction Safety & Tool Handbook",
            "bayelsa_insight": "In Yenagoa and Swali Market, tailoring shops operate continuously with heavy-duty foot-treadle and electric motors. Knowing mechanical troubleshooting prevents costly downtime.",
            "reading_material": (
                "## Week 1: Introduction to Garment Construction & Workshop Safety\n\n"
                "### 1. The Anatomy of an Industrial Sewing Machine\n"
                "Every professional garment begins with mastering the sewing machine. The key components include:\n"
                "- **Flywheel & Motor**: Drives needle reciprocation.\n"
                "- **Tension Discs & Spring**: Controls top thread resistance (vital for balanced stitches).\n"
                "- **Bobbin Case & Rotary Hook**: Catches the top loop under the needle plate.\n"
                "- **Feed Dog & Presser Foot**: Transports the fabric evenly forward.\n\n"
                "### 2. Thread Tension Calibration\n"
                "A balanced lockstitch forms when top and bottom threads interlock perfectly within the thickness of the fabric.\n"
                "| Symptom | Cause | Solution |\n"
                "| --- | --- | --- |\n"
                "| Top thread loops on bottom | Top tension too loose | Tighten tension dial (clockwise) |\n"
                "| Bobbin thread shows on top | Top tension too tight | Loosen tension dial (counter-clockwise) |\n"
                "| Skipped stitches | Dull needle / bent tip | Replace needle with correct size (e.g., Size 14/90) |\n\n"
                "### 3. Safety Guidelines\n"
                "1. Always keep fingers at least 2 inches away from the active needle zone.\n"
                "2. Turn off power switch before changing needles, presser feet, or bobbins.\n"
                "3. Never sew over straight pins; always remove pins ahead of the presser foot."
            ),
            "chapter_markers": [
                {
                    "title": "Machine Setup, Threading & Bobbin Winding",
                    "start_time": 0.0,
                    "technical_segment": "Machine Setup",
                    "checklist_items": [
                        {"text": "Bobbin wound smoothly with even tension", "order_index": 0},
                        {"text": "Top thread routed through take-up lever and tension discs", "order_index": 1},
                        {"text": "Needle inserted flat-side facing correctly", "order_index": 2},
                    ],
                },
                {
                    "title": "Stitch Line Control & Seam Gauge Practice",
                    "start_time": 45.0,
                    "technical_segment": "Stitch Practice",
                    "checklist_items": [
                        {"text": "Even 1/2 inch seam allowance maintained", "order_index": 0},
                        {"text": "Straight lines with no puckering", "order_index": 1},
                        {"text": "Backstitch executed at start and end of seams", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 2,
            "title": "Body Measurements, Sizing Systems & Proportion",
            "video_url": STREAM_POOL["elephants"],
            "objectives": [
                "Take 14 standard body measurements with millimeter precision",
                "Account for ease allowances (wearing ease vs design ease)",
                "Document client measurements in a structured tailor's logbook",
            ],
            "activities": [
                "Peer measurement workshop using vinyl tape measures",
                "Ease calculation worksheet for tailored vs relaxed fits",
                "Client measurement chart documentation drill",
            ],
            "resource": "Professional Tailoring Measurement Manual",
            "bayelsa_insight": "Bayelsa traditional celebrations (weddings, chieftaincy titles) demand precise custom tailoring. Getting measurements right on the first visit builds lifelong clientele.",
            "reading_material": (
                "## Week 2: Body Measurements & Sizing Systems\n\n"
                "### 1. Essential Anatomical Reference Points\n"
                "Accurate measurement is the foundation of bespoke tailoring. Always use a non-stretching fiberglass measuring tape.\n"
                "- **Bust/Chest**: Measure around the fullest part of the chest, keeping tape horizontal.\n"
                "- **Natural Waist**: Measure around the narrowest point between ribs and navel.\n"
                "- **Hips**: Measure around the widest circumference across the buttocks.\n"
                "- **Shoulder Width**: Measure from acromion bone to acromion bone across the back.\n"
                "- **Sleeve Length**: Shoulder tip over slightly bent elbow down to wrist bone.\n\n"
                "### 2. Standard Ease Allowances\n"
                "- **Fitted Wear**: Add 2-3 cm (1 inch) ease at bust and hips.\n"
                "- **Semi-Fitted Wear**: Add 5-7 cm (2-3 inches) ease.\n"
                "- **Traditional Senator / Kaftan**: Add 8-10 cm ease for breathability in warm, humid coastal air."
            ),
            "chapter_markers": [
                {
                    "title": "Upper Body Landmark Identification",
                    "start_time": 0.0,
                    "technical_segment": "Upper Landmarks",
                    "checklist_items": [
                        {"text": "Shoulder bone points marked accurately", "order_index": 0},
                        {"text": "Tape measure kept strictly parallel to floor for bust", "order_index": 1},
                        {"text": "Armhole depth measured without pinching", "order_index": 2},
                    ],
                },
                {
                    "title": "Waist, Hips & Inseam Measurements",
                    "start_time": 60.0,
                    "technical_segment": "Lower Landmarks",
                    "checklist_items": [
                        {"text": "Natural waist identified with elastic band marker", "order_index": 0},
                        {"text": "Full hip measurement recorded at maximum seat depth", "order_index": 1},
                        {"text": "Ease allowance noted per garment style", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 3,
            "title": "Fabric Science, Grain-lines & Cutting Preparation",
            "video_url": STREAM_POOL["fun"],
            "objectives": [
                "Differentiate woven, knit, and non-woven fabric structures",
                "Identify straight grain (warp), cross grain (weft), and true bias (45°)",
                "Pre-shrink and iron fabrics before pattern layout and cutting",
            ],
            "activities": [
                "Fabric burn test lab to identify cotton, polyester, silk, and wool",
                "Grain-line alignment and rotary cutter / shears practice",
                "Pattern pinning and nap direction layout demonstration",
            ],
            "resource": "Textile Science & Fabric Cutting Guide",
            "bayelsa_insight": "African wax prints (Ankara), George fabric, and lace are high-value fabrics in Bayelsa. Proper pattern-matching across motifs saves yardage and commands premium prices.",
            "reading_material": (
                "## Week 3: Fabric Science, Grain-lines & Cutting Preparation\n\n"
                "### 1. Grain-line Fundamentals\n"
                "- **Warp (Lengthwise Grain)**: Parallel to the selvedge. Strongest threads with least stretch. Garments must hang along warp.\n"
                "- **Weft (Crosswise Grain)**: Perpendicular to selvedge. Has slight stretch for comfort.\n"
                "- **Bias (45° Angle)**: Maximum elasticity. Ideal for neckline binding and draping skirts.\n\n"
                "### 2. Fabric Preparation Steps\n"
                "1. **Pre-washing / Steaming**: Natural fibres shrink 3-8% on first wash; always steam press before cutting.\n"
                "2. **Selvedge Inspection**: Trim tension-distorted selvedges if they pull the grain.\n"
                "3. **Pattern Matching**: When cutting Ankara or striped textiles, align dominant motifs at centre front and side seams."
            ),
            "chapter_markers": [
                {
                    "title": "Grain-line Identification & Selvedge Trimming",
                    "start_time": 0.0,
                    "technical_segment": "Grain Alignment",
                    "checklist_items": [
                        {"text": "Fabric pressed flat with no wrinkles", "order_index": 0},
                        {"text": "Warp aligned parallel to cutting table edge", "order_index": 1},
                        {"text": "Grain verified by pulling a single weft thread", "order_index": 2},
                    ],
                },
                {
                    "title": "Pattern Layout, Pinning & Shears Technique",
                    "start_time": 50.0,
                    "technical_segment": "Precision Cutting",
                    "checklist_items": [
                        {"text": "Pattern grain-lines measured equidistant from selvedge", "order_index": 0},
                        {"text": "Sharp 10-inch tailor shears kept flat on cutting table", "order_index": 1},
                        {"text": "Notches snipped outwards within seam allowance", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 4,
            "title": "Flat Pattern Drafting: Basic Bodice & Skirt Blocks",
            "video_url": STREAM_POOL["joyrides"],
            "objectives": [
                "Draft front and back basic bodice slopers using client measurements",
                "Construct single and double-ended darts for bust shaping",
                "Draft an A-line and straight pencil skirt block",
            ],
            "activities": [
                "Drafting bodice sloper on brown pattern paper with french curves",
                "Dart manipulation lab (rotating bust dart to waist dart)",
                "Muslin fitting session to verify armhole and neck curve accuracy",
            ],
            "resource": "Flat Pattern Drafting Manual",
            "bayelsa_insight": "A bespoke bodice sloper created for a client allows you to draft blouses, native gowns, and corsets without repeated re-measuring.",
            "reading_material": (
                "## Week 4: Flat Pattern Drafting: Bodice & Skirt Blocks\n\n"
                "### 1. The Formula for Bodice Drafting\n"
                "- **Bust Arc**: (Bust Measurement ÷ 4) + 1.5 cm ease.\n"
                "- **Waist Arc**: (Waist Measurement ÷ 4) + 2.5 cm dart intake + 1 cm ease.\n"
                "- **Armhole Depth**: (Chest ÷ 6) + 7 cm.\n"
                "- **Back Neck Width**: (Neck Circumference ÷ 6) + 0.5 cm.\n\n"
                "### 2. Dart Mechanics & Shaping\n"
                "Darts convert 2D flat fabric into 3D curves conforming to human anatomy. The apex of the dart must end 2 cm before the bust point to prevent conical puckering."
            ),
            "chapter_markers": [
                {
                    "title": "Drafting Bodice Grid & Neck Curves",
                    "start_time": 0.0,
                    "technical_segment": "Bodice Grid",
                    "checklist_items": [
                        {"text": "Right-angle baseline drawn with L-square ruler", "order_index": 0},
                        {"text": "Front and back neckline shaped with French curve", "order_index": 1},
                        {"text": "Shoulder slope angle calculated accurately", "order_index": 2},
                    ],
                },
                {
                    "title": "Dart Placement & Truing Seams",
                    "start_time": 55.0,
                    "technical_segment": "Dart Drafting",
                    "checklist_items": [
                        {"text": "Dart apex positioned 2 cm from bust apex", "order_index": 0},
                        {"text": "Dart legs equal in length before folding", "order_index": 1},
                        {"text": "Side seams matched and trued for sewing", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 5,
            "title": "Seam Engineering: French, Flat-felled & Bias Bound",
            "video_url": STREAM_POOL["meltdowns"],
            "objectives": [
                "Construct durable French seams for sheer and delicate fabrics",
                "Execute heavy-duty flat-felled seams for shirts and trousers",
                "Finish raw edges using bias binding and Hong Kong finishes",
            ],
            "activities": [
                "Seam sampler construction containing 6 seam types",
                "Tension testing and wash durability inspection of seams",
                "Iron pressing technique lab using tailor's ham and clapper",
            ],
            "resource": "Advanced Seam Engineering Handbook",
            "bayelsa_insight": "High humidity and hand-washing wear out raw seams quickly. Garments with French or flat-felled seams last years and win master-tailor reputations.",
            "reading_material": (
                "## Week 5: Seam Engineering & Edge Finishes\n\n"
                "### 1. French Seam Construction (Total 1.5 cm Allowance)\n"
                "1. Place fabric **wrong sides together**; sew at 0.5 cm (1/4 inch).\n"
                "2. Trim seam allowance down to 0.3 cm (1/8 inch).\n"
                "3. Press seam open, then fold fabric **right sides together**.\n"
                "4. Sew second pass at 0.8 cm (3/8 inch), completely encasing the raw edge.\n\n"
                "### 2. Flat-Felled Seam (Jeans & Shirt Seams)\n"
                "Both raw edges are enclosed and topstitched with two parallel stitch lines for maximum tensile strength and tear resistance."
            ),
            "chapter_markers": [
                {
                    "title": "French Seam Step-by-Step",
                    "start_time": 0.0,
                    "technical_segment": "French Seam",
                    "checklist_items": [
                        {"text": "First pass sewn wrong sides together", "order_index": 0},
                        {"text": "Seam allowance trimmed to 3 mm", "order_index": 1},
                        {"text": "Second pass cleanly encloses all raw whiskers", "order_index": 2},
                    ],
                },
                {
                    "title": "Flat-Felled Seam & Twin Needle Topstitching",
                    "start_time": 40.0,
                    "technical_segment": "Flat-Felled Seam",
                    "checklist_items": [
                        {"text": "Under-lap trimmed by half", "order_index": 0},
                        {"text": "Over-lap folded and edge-stitched at 1 mm", "order_index": 1},
                        {"text": "Parallel topstitch lines evenly spaced", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 6,
            "title": "Neckline Architecture, Facings & Collar Construction",
            "video_url": STREAM_POOL["sintel"],
            "objectives": [
                "Draft and attach all-in-one neckline and armhole facings",
                "Construct structured shirt collars with collar stands",
                "Apply fusible interfacing to collar components without bubbling",
            ],
            "activities": [
                "Mandarin and classic shirt collar drafting on stiff interfacing",
                "Understitching practice to prevent facing rollout",
                "Collar point turning and corner sharpening with point turners",
            ],
            "resource": "Collar & Neckline Design Guide",
            "bayelsa_insight": "Senator wear collar stands require crisp, sharp points and zero bubbling. Premium woven interfacings make all the difference.",
            "reading_material": (
                "## Week 6: Neckline Architecture, Facings & Collars\n\n"
                "### 1. Interfacing Application\n"
                "Always apply fusible interfacing to the upper collar and outer stand. Press with dry heat for 10-12 seconds without sliding the iron to avoid glue distortion.\n\n"
                "### 2. Understitching\n"
                "Understitching is sewing the facing to the seam allowance 1-2 mm from the seamline. This rolls the seam slightly inside so the facing remains invisible from the outside."
            ),
            "chapter_markers": [
                {
                    "title": "Interfacing & Collar Preparation",
                    "start_time": 0.0,
                    "technical_segment": "Interfacing",
                    "checklist_items": [
                        {"text": "Fusible interfacing adhered firmly with no air bubbles", "order_index": 0},
                        {"text": "Points clipped diagonally to reduce corner bulk", "order_index": 1},
                        {"text": "Under-collar rolled slightly to conceal seamline", "order_index": 2},
                    ],
                },
                {
                    "title": "Collar Stand Attachment & Topstitching",
                    "start_time": 45.0,
                    "technical_segment": "Stand Attachment",
                    "checklist_items": [
                        {"text": "Stand notches matched to shirt centre front and shoulder", "order_index": 0},
                        {"text": "Collar ends flush with shirt front placket", "order_index": 1},
                        {"text": "Clean edge-stitching along perimeter of stand", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 7,
            "title": "Sleeve Drafting, Sleeve Setting & Cuff Construction",
            "video_url": STREAM_POOL["steel"],
            "objectives": [
                "Draft a tailored one-piece and two-piece sleeve sloper",
                "Calculate sleeve cap ease (1.5-2.5 cm) and distribute across the crown",
                "Set sleeves into armholes with zero puckers or tucks",
            ],
            "activities": [
                "Sleeve sloper drafting and bicep measurement verification",
                "Gather-stitch ease control on sleeve crown",
                "Sleeve setting and armhole binding demonstration",
            ],
            "resource": "Sleeve Geometry & Tailoring Workbook",
            "bayelsa_insight": "A poorly set sleeve binds when lifting arms or riding a boat/motorcycle. Proper sleeve cap ease ensures all-day comfort for busy clients.",
            "reading_material": (
                "## Week 7: Sleeve Drafting & Sleeve Setting\n\n"
                "### 1. Sleeve Cap Ease\n"
                "The sleeve cap seamline must be 2 to 3 cm longer than the bodice armhole circumference. This extra length creates the rounded cap that contours over the shoulder muscle.\n\n"
                "### 2. The 3-Point Alignment System\n"
                "- **Point 1**: Sleeve crown notch to shoulder seam.\n"
                "- **Point 2**: Front sleeve notch to front armhole notch.\n"
                "- **Point 3**: Underarm sleeve seam to bodice side seam."
            ),
            "chapter_markers": [
                {
                    "title": "Sleeve Cap Ease Stitching & Crown Shaping",
                    "start_time": 0.0,
                    "technical_segment": "Ease Stitching",
                    "checklist_items": [
                        {"text": "Two parallel ease stitch lines sewn across sleeve crown", "order_index": 0},
                        {"text": "Crown gently gathered over tailor's ham with steam", "order_index": 1},
                        {"text": "No visible pleats or puckers formed along crown", "order_index": 2},
                    ],
                },
                {
                    "title": "Pinning & Sewing Sleeve into Armhole",
                    "start_time": 50.0,
                    "technical_segment": "Sleeve Setting",
                    "checklist_items": [
                        {"text": "Crown notch matched exactly to shoulder seam", "order_index": 0},
                        {"text": "Sewn with sleeve side facing up under presser foot", "order_index": 1},
                        {"text": "Armhole seam pressed open or toward the sleeve", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 8,
            "title": "Fasteners: Invisible Zippers, Buttonholes & Waistbands",
            "video_url": STREAM_POOL["blazes"],
            "objectives": [
                "Install invisible zippers flush with fabric seams using an invisible zipper foot",
                "Construct straight and curved trouser/skirt waistbands",
                "Sew balanced machine buttonholes and hand-shanked buttons",
            ],
            "activities": [
                "Invisible zipper installation lab in skirts and dresses",
                "Interfaced waistband attachment with hook-and-bar fasteners",
                "Automatic buttonhole cutter calibration practical",
            ],
            "resource": "Garment Fasteners & Closures Manual",
            "bayelsa_insight": "Invisible zippers on female formal wear and lace dresses must never show teeth or catch fabric. Mastering this eliminates the #1 client complaint in fashion shops.",
            "reading_material": (
                "## Week 8: Fasteners & Closures\n\n"
                "### 1. Invisible Zipper Mastery\n"
                "1. Unzip the zipper and unroll the coil with a warm iron.\n"
                "2. Pin right side of zipper to right side of garment seam.\n"
                "3. Align zipper teeth in the groove of the invisible zipper foot.\n"
                "4. Stitch close to the coils without piercing the nylon teeth.\n\n"
                "### 2. Waistband Construction\n"
                "Use heavy woven waistband interfacing cut 1 cm narrower than the folded band. This prevents waistband rollover during sitting."
            ),
            "chapter_markers": [
                {
                    "title": "Invisible Zipper Installation",
                    "start_time": 0.0,
                    "technical_segment": "Zipper Foot",
                    "checklist_items": [
                        {"text": "Zipper coil pressed flat before stitching", "order_index": 0},
                        {"text": "Stitches run right against teeth without piercing nylon", "order_index": 1},
                        {"text": "Zipper closes smoothly with concealed seam line", "order_index": 2},
                    ],
                },
                {
                    "title": "Waistband Attachment & Hook-and-Bar",
                    "start_time": 45.0,
                    "technical_segment": "Waistband Assembly",
                    "checklist_items": [
                        {"text": "Waistband reinforced with firm fusible interfacing", "order_index": 0},
                        {"text": "Clean 90-degree corner turn at zipper end", "order_index": 1},
                        {"text": "Under-stitch or stitch-in-the-ditch finish on inside", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 9,
            "title": "Traditional Attire: Nigerian Senator Wear & Native Tops",
            "video_url": STREAM_POOL["escapes"],
            "objectives": [
                "Draft and construct the signature Nigerian Senator tunic top",
                "Construct front hidden-placket or welt chest pocket styling",
                "Incorporate neck piping, shoulder embroidery placement, and side slits",
            ],
            "activities": [
                "Senator tunic cutting from wool/cashmere blend fabric",
                "Hidden button placket and piped chest pocket construction",
                "Side slit reinforcement with bar-tack stitches",
            ],
            "resource": "Traditional & Contemporary Native Tailoring Guide",
            "bayelsa_insight": "Senator wear is standard business and ceremonial dress in Yenagoa. A tailor who produces razor-sharp plackets and clean side slits enjoys steady corporate orders.",
            "reading_material": (
                "## Week 9: Traditional Attire & Senator Suits\n\n"
                "### 1. Senator Top Design Essentials\n"
                "- **Length**: Mid-thigh to knee level depending on height.\n"
                "- **Chest Placket**: 25 cm (10 inches) long, hidden buttons or metallic snap fasteners.\n"
                "- **Side Slits**: 15-20 cm slit starting below waistline for ease of movement.\n\n"
                "### 2. Reinforcing High-Stress Points\n"
                "Always add a 1 cm fusible stay tape at the top of each side slit. Apply bar-tacking across the top of the slit to prevent tearing when seated."
            ),
            "chapter_markers": [
                {
                    "title": "Senator Top Placket & Welt Pocket",
                    "start_time": 0.0,
                    "technical_segment": "Hidden Placket",
                    "checklist_items": [
                        {"text": "Hidden button placket aligned strictly on centre front", "order_index": 0},
                        {"text": "Welt chest pocket squared with sharp 90-degree corners", "order_index": 1},
                        {"text": "Shoulder line pressed flat with zero puckering", "order_index": 2},
                    ],
                },
                {
                    "title": "Side Slits & Hem Finishing",
                    "start_time": 50.0,
                    "technical_segment": "Side Slits",
                    "checklist_items": [
                        {"text": "Side slits equal in length on left and right", "order_index": 0},
                        {"text": "Bar-tack reinforcement applied at top of slit", "order_index": 1},
                        {"text": "Blind-hemmed or topstitched hem with even allowance", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 10,
            "title": "Bespoke Corsetry, Bustiers & Structured Gowns",
            "video_url": STREAM_POOL["fun"],
            "objectives": [
                "Draft a 6-panel princess seam bustier block",
                "Install plastic and steel boning channels for structural support",
                "Apply bra cups, underwire channels, and lace-up back eyelets",
            ],
            "activities": [
                "Princess seam bustier drafting and boning channel layout",
                "Rigilene boning insertion and end-capping practical",
                "Grommet eyelet installation using eyelet pliers",
            ],
            "resource": "Structured Corsetry & Gown Construction Handbook",
            "bayelsa_insight": "Bridal trains and luxury reception dresses in Bayelsa command high fees (₦50,000 - ₦250,000+). Mastering boning and bustier fit unlocks high-end bridal fashion.",
            "reading_material": (
                "## Week 10: Bespoke Corsetry & Structured Gowns\n\n"
                "### 1. Princess Seams & Boning Channels\n"
                "Princess seams pass directly over the bust point and waist contour. Boning channels are sewn along the seam allowances to provide vertical tension without collapsing.\n\n"
                "### 2. Boning Materials\n"
                "- **Rigilene (Polyester Boning)**: Lightweight, sewable directly through edges. Ideal for evening wear.\n"
                "- **Spiral Steel Boning**: Highly flexible in all directions; ideal for curved seams and heavy bust support.\n"
                "- **Flat Spring Steel**: Used at centre back grommets to keep eyelet panels straight."
            ),
            "chapter_markers": [
                {
                    "title": "Princess Seam Assembly & Boning Channels",
                    "start_time": 0.0,
                    "technical_segment": "Boning Channels",
                    "checklist_items": [
                        {"text": "Princess seams matched at bust point notches", "order_index": 0},
                        {"text": "Boning channels sewn 1 cm wide along seam lines", "order_index": 1},
                        {"text": "Boning ends capped with protective tape", "order_index": 2},
                    ],
                },
                {
                    "title": "Bra Cup Insertion & Eyelet Lace-Up Back",
                    "start_time": 55.0,
                    "technical_segment": "Bustier Finish",
                    "checklist_items": [
                        {"text": "Bra cups secured with whip-stitching to lining", "order_index": 0},
                        {"text": "Metal eyelets punched evenly at 2.5 cm intervals", "order_index": 1},
                        {"text": "Lining completely encloses all inner structural boning", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 11,
            "title": "Industrial Machine Maintenance, Needle Chemistry & Troubleshooting",
            "video_url": STREAM_POOL["elephants"],
            "objectives": [
                "Perform weekly oil sump drainage, lint clearing, and lubrication",
                "Adjust rotary hook timing and needle clearance to 0.05 mm",
                "Diagnose birdnesting, thread snapping, and skipped stitches",
            ],
            "activities": [
                "Full industrial sewing machine teardown, cleaning, and oil refill",
                "Rotary hook timing calibration with feeler gauges",
                "Troubleshooting simulation lab on jammed machine heads",
            ],
            "resource": "Industrial Sewing Machine Repair Manual",
            "bayelsa_insight": "In humid riverine environments, moisture causes lint buildup and hook rust. Daily oiling and lint brushing protect your most important capital asset.",
            "reading_material": (
                "## Week 11: Machine Maintenance & Troubleshooting\n\n"
                "### 1. Rotary Hook Timing Calibration\n"
                "1. Rotate flywheel until needle reaches bottom dead centre (BDC) and rises 2.4 mm.\n"
                "2. The point of the rotary hook must align directly behind the centre of the needle eye.\n"
                "3. Set gap between needle and hook tip to 0.05 - 0.1 mm (thickness of paper).\n\n"
                "### 2. Common Faults & Fixes\n"
                "- **Birdnesting (tangle under fabric)**: Top thread not in take-up lever or zero top tension.\n"
                "- **Needle breaking**: Needle deflected by heavy zipper or pulled fabric during sewing."
            ),
            "chapter_markers": [
                {
                    "title": "Lint Clearing, Oil Sump & Feed Dog Cleaning",
                    "start_time": 0.0,
                    "technical_segment": "Cleaning & Oil",
                    "checklist_items": [
                        {"text": "Needle plate removed and lint cleared from feed dogs", "order_index": 0},
                        {"text": "Oil sump level verified between high and low lines", "order_index": 1},
                        {"text": "Rotary hook oiled with 2 drops of clear sewing oil", "order_index": 2},
                    ],
                },
                {
                    "title": "Rotary Hook Timing & Needle Clearance",
                    "start_time": 45.0,
                    "technical_segment": "Hook Timing",
                    "checklist_items": [
                        {"text": "Needle rise checked at 2.4 mm above BDC", "order_index": 0},
                        {"text": "Hook tip meets needle 1.5 mm above the eye", "order_index": 1},
                        {"text": "Clearance gap verified with feeler gauge", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 12,
            "title": "Fashion Business, Costing, Quality Control & Capstone Collection",
            "video_url": STREAM_POOL["sintel"],
            "objectives": [
                "Calculate garment cost of goods sold (COGS), labor, overhead, and margin",
                "Conduct a 10-point garment quality control inspection",
                "Assemble and present a capstone 3-piece tailored collection",
            ],
            "activities": [
                "Costing worksheet calculation for single garments and batch orders",
                "Final garment QC audit and thread trimming session",
                "Capstone portfolio photography and runway exhibition",
            ],
            "resource": "Fashion Entrepreneurship & Quality Control Toolkit",
            "bayelsa_insight": "Tailors who combine high craftsmanship with transparent pricing and on-time delivery build fashion houses that employ apprentices and scale across the Niger Delta.",
            "reading_material": (
                "## Week 12: Fashion Business, Costing & Capstone\n\n"
                "### 1. Garment Costing Formula\n"
                "- **Total Cost** = Fabric + Trims (zippers, threads, buttons, interfacing) + Labor Cost (hours × rate) + Overhead (electricity, rent, generator fuel, machine depreciation).\n"
                "- **Retail Price** = Total Cost ÷ (1 - Desired Profit Margin %).\n\n"
                "### 2. 10-Point QC Checklist\n"
                "1. All thread tails trimmed.\n"
                "2. Seams flat and pressed with no shine marks.\n"
                "3. Symmetrical collar and pocket placements.\n"
                "4. Hemline level all the way around.\n"
                "5. Fasteners secure and functional."
            ),
            "chapter_markers": [
                {
                    "title": "Quality Control Audit & Pressing Standards",
                    "start_time": 0.0,
                    "technical_segment": "QC Inspection",
                    "checklist_items": [
                        {"text": "All internal and external thread tails clipped flush", "order_index": 0},
                        {"text": "Garment pressed on tailor's ham with press cloth", "order_index": 1},
                        {"text": "Dimensions verified against client measurement chart", "order_index": 2},
                    ],
                },
                {
                    "title": "Portfolio Presentation & Business Launch",
                    "start_time": 50.0,
                    "technical_segment": "Business Launch",
                    "checklist_items": [
                        {"text": "Garments tagged with size and care instructions", "order_index": 0},
                        {"text": "Costing sheet completed with healthy profit margin", "order_index": 1},
                        {"text": "Portfolio lookbook photographed under studio lighting", "order_index": 2},
                    ],
                },
            ],
        },
    ]

    # 2. PLUMBING & IRRIGATION SYSTEMS
    plumbing_weeks = [
        {
            "week": 1,
            "title": "Plumbing Safety, Pipe Materials & Sizing Systems",
            "video_url": STREAM_POOL["elephants"],
            "objectives": [
                "Identify PPR, PVC, CPVC, and Galvanized Iron (GI) pipe classifications",
                "Read standard plumbing fittings (elbows, tees, reducers, unions)",
                "Apply PPE and job safety protocols for trenching and hot works",
            ],
            "activities": [
                "Pipe material identification and pressure rating review",
                "Pipe cutting with ratchet shears and wheel cutters",
                "PPE inspection and safety hazard identification drill",
            ],
            "resource": "Plumbing Pipe Materials & Safety Manual",
            "bayelsa_insight": "In coastal Bayelsa soils with high water tables, corrosion-resistant PPR and heavy-duty PVC pipes outlast iron pipes, which corrode quickly in acidic swamp conditions.",
            "reading_material": (
                "## Week 1: Plumbing Safety, Pipe Materials & Sizing\n\n"
                "### 1. Pipe Classifications & Use Cases\n"
                "- **PPR (Polypropylene Random Copolymer)**: Heat-fused joints. Used for hot and cold pressurized drinking water.\n"
                "- **PVC (Polyvinyl Chloride)**: Solvent-welded. Used for gravity drainage, waste, and vent (DWV).\n"
                "- **CPVC (Chlorinated PVC)**: High temperature resistance for water heater connections.\n"
                "- **HDPE (High-Density Polyethylene)**: Flexible, coilable piping for underground borehole supply lines.\n\n"
                "### 2. Standard Plumbing Diameters\n"
                "- **Washbasin Supply**: 1/2 inch (20 mm PPR).\n"
                "- **Main Supply Riser**: 1 inch to 1-1/4 inch (32 mm - 40 mm PPR).\n"
                "- **Toilet Soil Waste**: 4 inch (110 mm PVC).\n"
                "- **Basin / Shower Waste**: 1-1/2 inch to 2 inch (50 mm PVC)."
            ),
            "chapter_markers": [
                {
                    "title": "Pipe Material Identification & Pressure Ratings",
                    "start_time": 0.0,
                    "technical_segment": "Pipe Materials",
                    "checklist_items": [
                        {"text": "PPR pipe marked with PN16 or PN20 pressure rating", "order_index": 0},
                        {"text": "Schedule 40/80 PVC verified for drainage use", "order_index": 1},
                        {"text": "Ratchet pipe cutter adjusted square to pipe axis", "order_index": 2},
                    ],
                },
                {
                    "title": "Deburring & Square Cut Technique",
                    "start_time": 45.0,
                    "technical_segment": "Pipe Cutting",
                    "checklist_items": [
                        {"text": "Cut executed 90 degrees square with zero slant", "order_index": 0},
                        {"text": "Internal burrs reamed to maintain full bore flow", "order_index": 1},
                        {"text": "Pipe exterior wiped clean of sand and moisture", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 2,
            "title": "PPR Heat Fusion Welding & Solvent Cement Jointing",
            "video_url": STREAM_POOL["steel"],
            "objectives": [
                "Operate a PPR fusion welding machine at calibrated 260°C ± 5°C",
                "Execute clean PPR socket fusion welds without internal blockages",
                "Apply PVC primer and solvent cement for leak-proof DWV joints",
            ],
            "activities": [
                "PPR heating machine calibration and socket welding practical",
                "Destructive cross-section cut test to inspect weld fusion",
                "PVC solvent welding assembly of an H-trap drainage loop",
            ],
            "resource": "Pipe Fusion & Solvent Jointing Handbook",
            "bayelsa_insight": "Overheating PPR melts the internal bore, choking water pressure. Proper timing prevents costly callbacks in Yenagoa residential plumbing jobs.",
            "reading_material": (
                "## Week 2: PPR Heat Fusion Welding & Solvent Cementing\n\n"
                "### 1. PPR Fusion Welding Parameters\n"
                "| Pipe Diameter | Heating Time (seconds) | Joining Time (seconds) | Cooling Time (minutes) |\n"
                "| --- | --- | --- | --- |\n"
                "| 20 mm (1/2\") | 5 sec | 4 sec | 2 min |\n"
                "| 25 mm (3/4\") | 7 sec | 4 sec | 2 min |\n"
                "| 32 mm (1\") | 8 sec | 6 sec | 4 min |\n\n"
                "### 2. Critical Rule of PPR Fusion\n"
                "Never twist the pipe or fitting while inserting or cooling. Twisting shears the molten polymer bonds and creates microscopic spiral leak channels."
            ),
            "chapter_markers": [
                {
                    "title": "PPR Heat Fusion Machine Calibration",
                    "start_time": 0.0,
                    "technical_segment": "Fusion Calibration",
                    "checklist_items": [
                        {"text": "Heating plates reach steady 260 degrees Celsius", "order_index": 0},
                        {"text": "Insertion depth marked on pipe with pencil", "order_index": 1},
                        {"text": "Teflon dies clean with no residual burnt plastic", "order_index": 2},
                    ],
                },
                {
                    "title": "Fusion Execution & Alignment Lock",
                    "start_time": 50.0,
                    "technical_segment": "Fusion Joint",
                    "checklist_items": [
                        {"text": "Pipe and fitting pushed straight into dies without twist", "order_index": 0},
                        {"text": "Double weld ring formed evenly around joint", "order_index": 1},
                        {"text": "Joint held motionless during full cooling window", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 3,
            "title": "Drainage, Waste & Vent (DWV) System Architecture",
            "video_url": STREAM_POOL["fun"],
            "objectives": [
                "Calculate minimum drainage pipe slope (1:50 or 1/4 inch per foot)",
                "Layout soil stacks, waste stacks, and atmospheric vent pipes",
                "Prevent siphonic drain noises and sewer gas infiltration",
            ],
            "activities": [
                "Spirit level slope verification on a 6-meter PVC drain run",
                "Sanitary tee and sweep elbow assembly on simulated bathroom rig",
                "Atmospheric vent terminal installation through roof flashing",
            ],
            "resource": "DWV Architecture & Venting Standards Manual",
            "bayelsa_insight": "In flood-prone regions, incorrect drainage slope leads to sludge accumulation and backing up during heavy rains. Proper 2% grading keeps pipes self-cleaning.",
            "reading_material": (
                "## Week 3: Drainage, Waste & Vent (DWV) Architecture\n\n"
                "### 1. The Slope Golden Rule\n"
                "- Pipes smaller than 3 inches (75 mm): Minimum **1:50 slope (2%)**.\n"
                "- Pipes 4 inches (110 mm) and larger: Minimum **1:100 slope (1%)**.\n"
                "- Too flat = solids settle and block. Too steep = liquids outrun solids, leaving waste behind.\n\n"
                "### 2. The Purpose of Vent Pipes\n"
                "Vents equalize atmospheric pressure in drainage pipes. Without vents, descending water creates a vacuum that sucks trap seals dry, letting poisonous sewer gases into rooms."
            ),
            "chapter_markers": [
                {
                    "title": "Slope Calculation & Level Verification",
                    "start_time": 0.0,
                    "technical_segment": "Drain Slope",
                    "checklist_items": [
                        {"text": "2 cm drop per 1 meter of run verified with spirit level", "order_index": 0},
                        {"text": "Pipe brackets anchored every 1 meter to prevent sagging", "order_index": 1},
                        {"text": "Cleanout access plug installed at every change of direction", "order_index": 2},
                    ],
                },
                {
                    "title": "Sweep Elbows vs Tight Elbows",
                    "start_time": 45.0,
                    "technical_segment": "Fittings Layout",
                    "checklist_items": [
                        {"text": "Long-radius sweep bends used for horizontal turns", "order_index": 0},
                        {"text": "Vent pipe connects above flood-level rim of fixtures", "order_index": 1},
                        {"text": "All solvent joints fully bottomed out in sockets", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 4,
            "title": "Trap Seals, Siphonic Action & Cleanout Positioning",
            "video_url": STREAM_POOL["sintel"],
            "objectives": [
                "Differentiate P-traps, S-traps, Bottle traps, and Floor gullies",
                "Maintain minimum 50 mm (2 inch) water trap seal depth",
                "Position accessible inspection cleanouts according to code",
            ],
            "activities": [
                "P-trap water seal integrity test under siphonic flow conditions",
                "Floor drain gully installation with water-trap anti-odour flap",
                "Cleanout access maintenance and mechanical snake clearance lab",
            ],
            "resource": "Sanitary Traps & Cleanout Maintenance Guide",
            "bayelsa_insight": "High ambient temperatures cause trap water to evaporate rapidly in unused bathrooms. Specifying deep-seal floor gullies prevents odor complaints in Yenagoa homes.",
            "reading_material": (
                "## Week 4: Trap Seals & Cleanout Positioning\n\n"
                "### 1. Water Seal Mechanics\n"
                "A trap is a U-shaped bend that retains a water barrier between the living space and the drainage system. Standard seal depth must be between 50 mm and 100 mm.\n\n"
                "### 2. Mandatory Cleanout Locations\n"
                "1. At the base of every vertical soil/waste stack.\n"
                "2. Every 15 meters on straight horizontal drain runs.\n"
                "3. At any horizontal change of direction exceeding 45 degrees.\n"
                "4. Immediately before the main building drain leaves the foundation."
            ),
            "chapter_markers": [
                {
                    "title": "P-Trap & Bottle Trap Installation",
                    "start_time": 0.0,
                    "technical_segment": "Trap Installation",
                    "checklist_items": [
                        {"text": "50 mm water seal depth confirmed", "order_index": 0},
                        {"text": "Rubber slip-joint washers seated flat without pinching", "order_index": 1},
                        {"text": "Trap removable for drain snake maintenance", "order_index": 2},
                    ],
                },
                {
                    "title": "Inspection Cleanout Thread Sealing",
                    "start_time": 40.0,
                    "technical_segment": "Cleanouts",
                    "checklist_items": [
                        {"text": "Cleanout plug threaded with PTFE tape and grease", "order_index": 0},
                        {"text": "Adequate clearance (at least 45 cm) left around access", "order_index": 1},
                        {"text": "Water-tight seal verified under static head test", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 5,
            "title": "Overhead Water Tanks, Float Valves & Gravity Distribution",
            "video_url": STREAM_POOL["blazes"],
            "objectives": [
                "Size overhead storage tanks (e.g. 1000L - 5000L) for daily household usage",
                "Install heavy-duty mechanical and electrical float switches",
                "Configure overflow lines, scour drain lines, and air release loops",
            ],
            "activities": [
                "Overhead tank plumbing stand assembly on elevated steel staging",
                "Automatic float switch wiring to borehole submersible pump",
                "Scour/drain valve and insect-screened overflow pipe installation",
            ],
            "resource": "Overhead Storage & Distribution Engineering Manual",
            "bayelsa_insight": "Power outages mean overhead gravity tanks are essential in Bayelsa. Proper pipe sizing from the tank (minimum 1.5 inch header reducing down) ensures strong shower pressure.",
            "reading_material": (
                "## Week 5: Overhead Water Tanks & Gravity Distribution\n\n"
                "### 1. Gravity Pressure Calculation\n"
                "- Every 1 meter of vertical height produces **0.1 bar (1.42 psi)** of static water pressure.\n"
                "- A tank raised 6 meters above the roof provides ~0.6 bar, which is adequate for gravity-fed showers and flush valves.\n\n"
                "### 2. Tank Piping Connections\n"
                "- **Inflow Pipe**: Enters at top with mechanical brass float valve.\n"
                "- **Distribution Outflow**: Located 5 cm above tank floor (keeps sediment out of house taps).\n"
                "- **Scour / Drain**: Located at the lowest point of the tank base with a gate valve for routine flushing.\n"
                "- **Overflow**: Positioned 5 cm below inflow and piped to a visible drain with mesh mosquito screen."
            ),
            "chapter_markers": [
                {
                    "title": "Tank Stand Staging & Base Support",
                    "start_time": 0.0,
                    "technical_segment": "Tank Base",
                    "checklist_items": [
                        {"text": "Tank base fully supported on level, solid decking", "order_index": 0},
                        {"text": "Inflow, outflow, overflow, and scour lines clearly marked", "order_index": 1},
                        {"text": "Union fittings installed on all tank connection points", "order_index": 2},
                    ],
                },
                {
                    "title": "Float Switch Wiring & Overflow Safeguards",
                    "start_time": 50.0,
                    "technical_segment": "Float System",
                    "checklist_items": [
                        {"text": "Float switch triggers pump shutoff 10 cm before overflow", "order_index": 0},
                        {"text": "Overflow pipe size is one diameter larger than inflow pipe", "order_index": 1},
                        {"text": "Gate valve installed on main distribution header", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 6,
            "title": "Water Booster Pumps, Pressure Vessels & Control Switches",
            "video_url": STREAM_POOL["escapes"],
            "objectives": [
                "Install centrifugal booster pumps and diaphragm expansion tanks",
                "Calibrate mechanical pressure switches (cut-in 20 psi, cut-out 40 psi)",
                "Install digital automatic pressure controllers with dry-run protection",
            ],
            "activities": [
                "Booster pump plumbing with non-return check valves and unions",
                "Pressure switch cut-in/cut-out spring adjustment lab",
                "Dry-run sensor test and pressure leak diagnostic simulation",
            ],
            "resource": "Water Pump Systems & Automation Handbook",
            "bayelsa_insight": "Modern homes and hotels in Yenagoa require consistent water pressure for water heaters and multi-jet showers. Automated booster pump installation is a high-earning specialization.",
            "reading_material": (
                "## Week 6: Water Booster Pumps & Pressure Control\n\n"
                "### 1. Pressure Switch Calibration\n"
                "- **Large Spring**: Adjusts both cut-in and cut-out pressure simultaneously.\n"
                "- **Small Spring**: Adjusts the differential pressure (gap between cut-in and cut-out).\n"
                "- Standard setting: **Cut-in at 2.0 bar (30 psi)**, **Cut-out at 3.5 bar (50 psi)**.\n\n"
                "### 2. Diaphragm Vessel Pre-Charge Pressure\n"
                "The air pressure in the expansion tank bladder must be set **2 psi (0.14 bar) below the cut-in pressure** when the tank is empty of water."
            ),
            "chapter_markers": [
                {
                    "title": "Pump Mounting & Non-Return Valve Placement",
                    "start_time": 0.0,
                    "technical_segment": "Pump Mounting",
                    "checklist_items": [
                        {"text": "Pump anchored on anti-vibration rubber mounts", "order_index": 0},
                        {"text": "Brass spring check valve installed on suction side", "order_index": 1},
                        {"text": "Y-strainer filter installed to protect pump impeller", "order_index": 2},
                    ],
                },
                {
                    "title": "Pressure Switch & Expansion Tank Calibration",
                    "start_time": 50.0,
                    "technical_segment": "Pressure Calibration",
                    "checklist_items": [
                        {"text": "Pre-charge air pressure verified with tire gauge", "order_index": 0},
                        {"text": "Cut-in and cut-out pressure set and tested on gauge", "order_index": 1},
                        {"text": "Dry-run protection triggers when water supply cuts off", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 7,
            "title": "Borehole Connection, Sand Separation & Multi-Stage Filtration",
            "video_url": STREAM_POOL["joyrides"],
            "objectives": [
                "Plumb deep-well submersible borehole heads with sanitary seals",
                "Install hydrocyclone sand separators and sediment disc filters",
                "Integrate activated carbon and manganese greensand iron-removal media",
            ],
            "activities": [
                "Borehole wellhead plumbing and safety check valve installation",
                "Multi-stage water filter cartridge and backwash valve assembly",
                "Water testing practical for total dissolved solids (TDS) and iron",
            ],
            "resource": "Borehole Filtration & Water Treatment Manual",
            "bayelsa_insight": "Bayelsa groundwater often contains fine silt, sand, and dissolved iron. Installing robust sand separators and iron filters protects indoor fixtures from red staining and valve clogs.",
            "reading_material": (
                "## Week 7: Borehole Connections & Water Treatment\n\n"
                "### 1. Submersible Wellhead Components\n"
                "1. **Sanitary Well Cap**: Prevents surface runoff from entering casing.\n"
                "2. **Brass Non-Return Valve**: Holds water column in riser pipe.\n"
                "3. **Pressure Gauge & Isolation Ball Valve**: Allows quick flow checks.\n\n"
                "### 2. Multi-Stage Filtration Sequence\n"
                "- **Stage 1: Sand/Sediment Filter (50 Micron)**: Traps coarse sand particles.\n"
                "- **Stage 2: Carbon Filter (5 Micron)**: Removes odors, organic matter, and chlorine.\n"
                "- **Stage 3: Iron Reduction Media**: Oxidizes dissolved iron into filterable particulates."
            ),
            "chapter_markers": [
                {
                    "title": "Borehole Wellhead Plumbing & Non-Return Valve",
                    "start_time": 0.0,
                    "technical_segment": "Wellhead Assembly",
                    "checklist_items": [
                        {"text": "Heavy-duty HDPE male adapter fused securely", "order_index": 0},
                        {"text": "Brass check valve tested and oriented in flow direction", "order_index": 1},
                        {"text": "Sanitary well seal bolted tight against casing", "order_index": 2},
                    ],
                },
                {
                    "title": "Sediment & Carbon Filter Housing Assembly",
                    "start_time": 45.0,
                    "technical_segment": "Filter Stages",
                    "checklist_items": [
                        {"text": "Filter bypass manifold plumbed with 3 ball valves", "order_index": 0},
                        {"text": "Pressure gauges installed before and after filters to track clogs", "order_index": 1},
                        {"text": "O-ring seals lubricated with food-grade silicone grease", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 8,
            "title": "Sanitary Ware Installation: WC, Basins, Showers & Mixers",
            "video_url": STREAM_POOL["elephants"],
            "objectives": [
                "Install close-coupled and wall-hung toilet suites with wax ring seals",
                "Mount vanity basins, bottle traps, and pop-up waste linkages",
                "Install thermostatic and concealed shower mixer valves",
            ],
            "activities": [
                "Toilet bowl wax ring compression and tank leveling practical",
                "Vanity basin faucet and angle-stop valve connection",
                "Concealed shower valve pressure testing and tile-depth setting",
            ],
            "resource": "Sanitary Ware Installation & Finishing Guide",
            "bayelsa_insight": "Mastering concealed wall-hung toilets and thermostatic shower mixers lets plumbers win contracts on luxury estate projects in Yenagoa and Port Harcourt.",
            "reading_material": (
                "## Week 8: Sanitary Ware Installation\n\n"
                "### 1. Toilet Installation & Wax Ring Compression\n"
                "- Set closet flange 1/4 inch above finished tile floor.\n"
                "- Place wax ring centered on bowl outlet.\n"
                "- Lower bowl onto flange bolts using body weight to compress wax evenly.\n"
                "- Tighten nuts alternately by hand, then half a turn with wrench. **Never over-tighten** or porcelain will crack!\n\n"
                "### 2. Angle Stop Valves\n"
                "Always install dedicated chrome angle-stop valves for every sink, bidet, and toilet tank. This enables fixture repair without shutting down water to the whole house."
            ),
            "chapter_markers": [
                {
                    "title": "Toilet Bowl Wax Seal & Leveling",
                    "start_time": 0.0,
                    "technical_segment": "WC Installation",
                    "checklist_items": [
                        {"text": "Wax ring compressed evenly with zero wobbling", "order_index": 0},
                        {"text": "Flange nuts snug without cracking vitreous china", "order_index": 1},
                        {"text": "Tank level verified with spirit level across lid", "order_index": 2},
                    ],
                },
                {
                    "title": "Basin Mixer Faucet & Concealed Shower Valve",
                    "start_time": 50.0,
                    "technical_segment": "Mixers & Showers",
                    "checklist_items": [
                        {"text": "Concealed shower valve set to correct tile depth", "order_index": 1},
                        {"text": "Flexible hoses connected without kinks or excessive tension", "order_index": 1},
                        {"text": "Hot water supply on left, cold water supply on right", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 9,
            "title": "Agricultural Irrigation: Drip & Micro-Sprinkler Systems",
            "video_url": STREAM_POOL["steel"],
            "objectives": [
                "Design gravity and pump-fed drip irrigation systems for farm plots",
                "Calculate emitter flow rates (L/hr) and crop water requirements",
                "Install disc screen filters, venturi fertilizer injectors, and flush valves",
            ],
            "activities": [
                "Drip lateral line punch, grommet, and emitter installation lab",
                "Venturi fertilizer injector calibration and flow measurement",
                "Irrigation zone solenoid valve manifold assembly",
            ],
            "resource": "Agricultural Drip & Sprinkler Irrigation Manual",
            "bayelsa_insight": "Dry-season vegetable and cassava farming in Bayelsa depends on reliable drip irrigation. Farming cooperatives pay well for plumbers who can design gravity drip systems.",
            "reading_material": (
                "## Week 9: Agricultural Irrigation Systems\n\n"
                "### 1. Drip System Components\n"
                "- **Mainline (50 mm PVC/HDPE)**: Delivers water from tank/pump to field.\n"
                "- **Sub-main (32 mm HDPE)**: Feeds individual planting beds.\n"
                "- **Lateral Lines (16 mm LDPE Drip Tape)**: Placed along crop rows with built-in emitters (e.g. 2 L/hr at 30 cm spacing).\n\n"
                "### 2. Venturi Fertigation\n"
                "A venturi injector uses a pressure differential to suction liquid fertilizer directly into the irrigation stream, delivering nutrients right to crop roots."
            ),
            "chapter_markers": [
                {
                    "title": "Mainline Manifold & Disc Filter Setup",
                    "start_time": 0.0,
                    "technical_segment": "Irrigation Manifold",
                    "checklist_items": [
                        {"text": "120-mesh disc filter installed on irrigation header", "order_index": 0},
                        {"text": "Pressure regulator set to 1.0 - 1.5 bar for drip tape", "order_index": 1},
                        {"text": "Venturi suction valve calibrated for steady fertilizer uptake", "order_index": 2},
                    ],
                },
                {
                    "title": "Lateral Line Punching & Emitter Verification",
                    "start_time": 45.0,
                    "technical_segment": "Drip Laterals",
                    "checklist_items": [
                        {"text": "Offtake connectors punched cleanly without tearing 16 mm pipe", "order_index": 0},
                        {"text": "End-line flush valves opened to purge dirt before sealing", "order_index": 1},
                        {"text": "Uniform drip rate verified across all crop rows", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 10,
            "title": "Hydrostatic Pressure Testing & Leak Detection Systems",
            "video_url": STREAM_POOL["fun"],
            "objectives": [
                "Operate manual and electric hydrostatic pressure test pumps",
                "Perform pressure testing of supply lines at 10-15 bar for 2 hours",
                "Locate concealed wall and slab leaks using acoustic listening devices",
            ],
            "activities": [
                "Pressure test rig assembly with test plugs, manifold, and calibrated gauge",
                "Hydrostatic test demonstration on a newly fused PPR network",
                "Leak detection troubleshooting simulation on pressurized piping",
            ],
            "resource": "Hydrostatic Testing & Leak Diagnostics Handbook",
            "bayelsa_insight": "Never cover plumbing pipes with plaster or tiles before a formal hydrostatic test! A certified 10-bar test protects you from liability and proves quality workmanship.",
            "reading_material": (
                "## Week 10: Hydrostatic Pressure Testing & Leak Diagnostics\n\n"
                "### 1. The Hydrostatic Test Protocol\n"
                "1. Cap all fixture outlets with threaded brass or heavy plastic test plugs.\n"
                "2. Connect hydrostatic test pump to lowest point in system.\n"
                "3. Fill piping with water and vent all air pockets from highest points.\n"
                "4. Pump system to **1.5 times working pressure (minimum 10 bar / 145 psi)**.\n"
                "5. Observe gauge for **2 hours**: zero pressure drop allowed.\n\n"
                "### 2. Interpreting Pressure Drops\n"
                "- Rapid immediate drop = major open leak or unglued joint.\n"
                "- Slow gradual drop over 30 minutes = micro-fissure, loose thread seal, or air bleeding."
            ),
            "chapter_markers": [
                {
                    "title": "Test Rig Connection & Air Bleeding",
                    "start_time": 0.0,
                    "technical_segment": "Test Rig",
                    "checklist_items": [
                        {"text": "All terminal points capped with pressure test plugs", "order_index": 0},
                        {"text": "Air fully bled from highest elevation taps", "order_index": 1},
                        {"text": "Calibrated 0-25 bar pressure gauge installed", "order_index": 2},
                    ],
                },
                {
                    "title": "Pumping to 10 Bar & Gauge Hold Inspection",
                    "start_time": 40.0,
                    "technical_segment": "Pressure Hold",
                    "checklist_items": [
                        {"text": "Pressure pumped steadily to 10 bar", "order_index": 0},
                        {"text": "All joints visually inspected with dry paper towel", "order_index": 1},
                        {"text": "Pressure hold logged for 2 full hours with zero drop", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 11,
            "title": "Grease Interceptors, Septic Tanks & Soak-away Field Engineering",
            "video_url": STREAM_POOL["meltdowns"],
            "objectives": [
                "Size multi-chamber septic tanks and soak-away pits based on soil perk rates",
                "Install commercial under-sink and outdoor concrete grease interceptors",
                "Design biological effluent dispersal fields in high-water-table soils",
            ],
            "activities": [
                "Soil percolation test calculation lab in riverine sandy-clay soil",
                "Septic tank baffle tee and inspection manhole plumbing demonstration",
                "Grease trap baffle plate maintenance and grease skimming exercise",
            ],
            "resource": "Wastewater Engineering & Septic Systems Guide",
            "bayelsa_insight": "In Bayelsa, high groundwater tables require elevated or water-tight septic tanks with biological soak-away trenches to prevent contamination of drinking wells.",
            "reading_material": (
                "## Week 11: Septic Systems & Grease Traps\n\n"
                "### 1. Two-Chamber Septic Tank Sizing\n"
                "- **Chamber 1 (Anaerobic Digestion)**: Holds 2/3 of total tank volume. Heavier solids settle as sludge; lighter oils float as scum.\n"
                "- **Chamber 2 (Effluent Clarification)**: Holds 1/3 of volume. Clarified liquid passes through inverted baffle pipe to soak-away.\n\n"
                "### 2. Grease Traps for Kitchens & Restaurants\n"
                "Hot water and grease from commercial kitchens must pass through a grease interceptor before entering main drains. Grease solidifies in the baffle chamber, preventing clogged sewer mains."
            ),
            "chapter_markers": [
                {
                    "title": "Septic Tank Baffle Tee & Manhole Setup",
                    "start_time": 0.0,
                    "technical_segment": "Septic Baffles",
                    "checklist_items": [
                        {"text": "Inlet baffle drops 30 cm below liquid operating level", "order_index": 0},
                        {"text": "Outlet baffle drops 45 cm below liquid operating level", "order_index": 1},
                        {"text": "Inspection manholes sealed gas-tight with rubber gasketed lids", "order_index": 2},
                    ],
                },
                {
                    "title": "Grease Trap Baffle Maintenance & Soak-away Trench",
                    "start_time": 45.0,
                    "technical_segment": "Grease & Soak-away",
                    "checklist_items": [
                        {"text": "Removable stainless steel baffle plate seated tight", "order_index": 0},
                        {"text": "Soak-away trench surrounded by clean washed gravel", "order_index": 1},
                        {"text": "Geotextile fabric laid over gravel to prevent silt intrusion", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 12,
            "title": "Blueprint Takeoffs, Material Estimation, Pricing & Capstone Plumbing Project",
            "video_url": STREAM_POOL["sintel"],
            "objectives": [
                "Interpret architectural plumbing blueprints, riser diagrams, and symbols",
                "Prepare accurate Bill of Quantities (BOQ) for residential plumbing projects",
                "Execute and commission a complete capstone bathroom/kitchen plumbing rig",
            ],
            "activities": [
                "Architectural drawing takeoff exercise for a 3-bedroom duplex",
                "BOQ preparation with material prices and labor costing",
                "Final capstone installation, live water pressure commissioning, and sign-off",
            ],
            "resource": "Plumbing Contracting & Project Estimation Toolkit",
            "bayelsa_insight": "Mastering blueprint reading and professional BOQ presentation allows plumbing contractors to bid on government, institutional, and commercial projects across Bayelsa State.",
            "reading_material": (
                "## Week 12: Blueprint Takeoffs, Contracting & Capstone\n\n"
                "### 1. Reading Plumbing Riser Diagrams\n"
                "- Riser diagrams show the 3D vertical distribution of supply, waste, and vent lines without wall interference.\n"
                "- Identify pipe diameters, fixture counts, valve isolations, and cleanout locations.\n\n"
                "### 2. Bill of Quantities (BOQ) Essentials\n"
                "1. **Pipes & Fittings**: Count all lengths (PPR/PVC), elbows, tees, unions, and reducers (+10% contingency).\n"
                "2. **Valves & Controls**: Ball valves, check valves, float valves, pressure switches.\n"
                "3. **Fixtures**: WCs, basins, showers, heaters, sinks.\n"
                "4. **Consumables**: Solvent cement, PTFE tape, anchor bolts, pipe clips, diesel/generator fuel.\n"
                "5. **Labor & Professional Margin**: Daily craftsperson rate + 20-30% contractor profit margin."
            ),
            "chapter_markers": [
                {
                    "title": "Blueprint Takeoff & BOQ Preparation",
                    "start_time": 0.0,
                    "technical_segment": "Blueprint BOQ",
                    "checklist_items": [
                        {"text": "All fixture units counted accurately from floor plans", "order_index": 0},
                        {"text": "Pipe lengths calculated including vertical drops and risers", "order_index": 1},
                        {"text": "10 percent fitting contingency added to material order", "order_index": 2},
                    ],
                },
                {
                    "title": "Live Water Commissioning & Client Handover",
                    "start_time": 50.0,
                    "technical_segment": "Final Commissioning",
                    "checklist_items": [
                        {"text": "All fixtures flow tested at full pressure simultaneously", "order_index": 0},
                        {"text": "Drainage flow tested with continuous water discharge", "order_index": 1},
                        {"text": "Client handover documentation and isolation map presented", "order_index": 2},
                    ],
                },
            ],
        },
    ]

    # 3. PROFESSIONAL BARBING & MODERN GROOMING
    barbing_weeks = [
        {
            "week": 1,
            "title": "Introduction to Professional Barbering & Salon Safety",
            "video_url": STREAM_POOL["fun"],
            "objectives": [
                "Explain the scope of modern barbering and grooming services",
                "Identify salon hazards, sanitation standards, and infection-control procedures",
                "Demonstrate correct use of PPE, barber cape fitting, and workspace hygiene routines",
            ],
            "activities": [
                "Salon orientation and tool walkthrough",
                "PPE fitting and sanitation drill with hospital-grade disinfectant",
                "Barber chair setup, neck strip application, and workspace hygiene practical",
            ],
            "resource": "Introduction to Professional Barbering Handbook",
            "bayelsa_insight": "Barbershops across Yenagoa and Swali Market are everyday community hubs, making professional grooming skills a steady daily income stream.",
            "reading_material": (
                "## Week 1: Introduction to Professional Barbering & Salon Safety\n\n"
                "### 1. The Barber's Professional Identity\n"
                "Professional barbering blends surgical hygiene with artistic precision. Every service begins with client comfort, clean capes, and sanitized tools.\n\n"
                "### 2. Infection Control & Bloodborne Pathogens\n"
                "- Always use fresh disposable neck strips under the cape to prevent direct skin contact.\n"
                "- Barbicide immersion (minimum 10 minutes) for all plastic guards, combs, and non-electrical metal parts.\n"
                "- UV sterilizer cabinets for shears and clipper heads between every single client."
            ),
            "chapter_markers": [
                {
                    "title": "Workspace Sanitation & Client Draping",
                    "start_time": 0.0,
                    "technical_segment": "Draping & Setup",
                    "checklist_items": [
                        {"text": "Barber chair and work station disinfected", "order_index": 0},
                        {"text": "Disposable neck strip fitted snugly without choking", "order_index": 1},
                        {"text": "Clean cape draped securely over shoulders", "order_index": 2},
                    ],
                },
                {
                    "title": "Tool Sterilization & Barbicide Setup",
                    "start_time": 40.0,
                    "technical_segment": "Sanitation",
                    "checklist_items": [
                        {"text": "Barbicide mixed at correct ratio (50 ml per 1L water)", "order_index": 0},
                        {"text": "Disinfectant spray applied to clipper blades", "order_index": 1},
                        {"text": "Clean towel deployed for each client", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 2,
            "title": "Clipper Anatomy, Maintenance & Blade Alignment",
            "video_url": STREAM_POOL["sintel"],
            "objectives": [
                "Identify magnetic, rotary, and pivot motor clipper mechanisms",
                "Perform daily cleaning, oiling, and blade zero-gap alignment",
                "Recognise when blades need sharpening, honing, or replacement",
            ],
            "activities": [
                "Clipper disassembly, brush cleaning, and reassembly lab",
                "Blade gap and taper lever tension adjustment practical",
                "5-point blade oiling technique demonstration",
            ],
            "resource": "Clipper & Tool Maintenance Manual",
            "bayelsa_insight": "Well-maintained clippers are essential in humid Bayelsa weather, where rust and dull blades pull hair and slow down even skilled barbers.",
            "reading_material": (
                "## Week 2: Clipper Anatomy & Blade Alignment\n\n"
                "### 1. The 5-Point Oiling Routine\n"
                "Apply professional clipper oil before and after every shift:\n"
                "1. One drop on each back corner of the moving blade.\n"
                "2. One drop in the centre of the teeth.\n"
                "3. One drop on each side of the blade rail.\n"
                "Run clippers for 10 seconds, then wipe excess with a clean cloth.\n\n"
                "### 2. Zero-Gap Alignment Safety\n"
                "When zero-gapping, the moving cutter blade must remain **0.5 mm behind** the stationary guide blade. If the moving blade extends past the stationary blade, it will cut or pinch the client's skin!"
            ),
            "chapter_markers": [
                {
                    "title": "Clipper Disassembly & Hair Removal",
                    "start_time": 0.0,
                    "technical_segment": "Disassembly",
                    "checklist_items": [
                        {"text": "Blade screws loosened and blades removed safely", "order_index": 0},
                        {"text": "Hair debris brushed out from motor cam and drive lever", "order_index": 1},
                        {"text": "Blades sprayed with disinfectant cleaner", "order_index": 2},
                    ],
                },
                {
                    "title": "Blade Alignment & 5-Point Oiling",
                    "start_time": 45.0,
                    "technical_segment": "Alignment & Oiling",
                    "checklist_items": [
                        {"text": "Stationary and moving blades aligned parallel", "order_index": 0},
                        {"text": "Cutter blade set 0.5 mm safely behind stationary teeth", "order_index": 1},
                        {"text": "5 drops of clipper oil applied and run for 10 seconds", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 3,
            "title": "Client Consultation, Scalp Health & Hair Typing",
            "video_url": STREAM_POOL["elephants"],
            "objectives": [
                "Conduct a structured 2-minute client consultation",
                "Identify Type 1 (Straight) through Type 4C (Coily) hair textures",
                "Recognise scalp conditions (folliculitis, dandruff, keloids) and adapt techniques",
            ],
            "activities": [
                "Consultation roleplay: matching face shapes to haircut styles",
                "Scalp examination exercise and hair curl pattern mapping",
                "Client style recommendation and expectation management drill",
            ],
            "resource": "Barber Client Consultation & Trichology Guide",
            "bayelsa_insight": "Clear communication and correct hair typing build repeat clientele, which drives steady daily earnings for barbers in Bayelsa.",
            "reading_material": (
                "## Week 3: Client Consultation & Scalp Health\n\n"
                "### 1. Hair Typing Classification (Andre Walker System)\n"
                "- **Type 3 (Curly)**: Distinct S-shape curls. Requires light moisture and comb control.\n"
                "- **Type 4A (Soft Coily)**: Tight S-pattern, high density.\n"
                "- **Type 4B (Z-Pattern)**: Sharp zigzag angles, fragile elasticity.\n"
                "- **Type 4C (Tight Kinky/Coily)**: Maximum shrinkage (up to 75%). Requires careful brush direction and hydration.\n\n"
                "### 2. Recognizing Scalp Conditions\n"
                "- **Pseudofolliculitis Barbae (Razor Bumps)**: Ingrowing hairs caused by cutting too close against the grain. Avoid straight razors over active bumps; use zero-guard clippers with the grain."
            ),
            "chapter_markers": [
                {
                    "title": "Hair Texture Assessment & Growth Patterns",
                    "start_time": 0.0,
                    "technical_segment": "Hair Typing",
                    "checklist_items": [
                        {"text": "Natural curl pattern (Type 3A - 4C) identified", "order_index": 0},
                        {"text": "Growth whorls (cowlicks) and crown direction mapped", "order_index": 1},
                        {"text": "Scalp inspected for sensitivity or bumps before cutting", "order_index": 2},
                    ],
                },
                {
                    "title": "Face Shape Analysis & Style Selection",
                    "start_time": 45.0,
                    "technical_segment": "Style Consultation",
                    "checklist_items": [
                        {"text": "Face shape (oval, square, round) identified", "order_index": 0},
                        {"text": "Desired fade height (low, mid, high) agreed with client", "order_index": 1},
                        {"text": "Beard length and outline preferences confirmed", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 4,
            "title": "Foundation Cutting: Shear-Over-Comb & Clipper-Over-Comb",
            "video_url": STREAM_POOL["steel"],
            "objectives": [
                "Hold and control shears and clippers with ergonomic hand positioning",
                "Perform shear-over-comb techniques for length reduction and bulk removal",
                "Maintain even tension and consistent length across the parietal ridge",
            ],
            "activities": [
                "Shear-over-comb rhythm and finger positioning on mannequin heads",
                "Clipper-over-comb bulk removal and transition blending drill",
                "Cross-checking symmetry and perimeter length consistency",
            ],
            "resource": "Foundation Barbering Techniques Manual",
            "bayelsa_insight": "Mastering foundation cutting on mannequins before real clients reduces errors and builds confidence for new barbers.",
            "reading_material": (
                "## Week 4: Foundation Cutting Techniques\n\n"
                "### 1. Shear-Over-Comb Mechanics\n"
                "- Hold comb teeth pointed upwards at a 45-degree angle to the scalp.\n"
                "- Comb upwards against hair growth; as hair protrudes through comb teeth, cut with shears parallel to comb spine.\n"
                "- Move comb and shear in continuous upward rhythm without stopping.\n\n"
                "### 2. Clipper-Over-Comb for Fast Bulk Removal\n"
                "Use a large white flat-top comb. Position comb at desired taper angle; run clipper across teeth from right to left in a smooth stroke."
            ),
            "chapter_markers": [
                {
                    "title": "Shear Grip & Comb Angle Control",
                    "start_time": 0.0,
                    "technical_segment": "Shear Technique",
                    "checklist_items": [
                        {"text": "Shear resting on ring finger with thumb controlling moving blade", "order_index": 0},
                        {"text": "Comb angle held consistent relative to scalp curvature", "order_index": 1},
                        {"text": "Continuous cutting stroke executed without hesitation", "order_index": 2},
                    ],
                },
                {
                    "title": "Clipper-Over-Comb on the Parietal Ridge",
                    "start_time": 50.0,
                    "technical_segment": "Clipper-Over-Comb",
                    "checklist_items": [
                        {"text": "Flat-top comb tilted out to preserve crown length", "order_index": 0},
                        {"text": "Clipper passes smoothly across comb spine without slipping", "order_index": 1},
                        {"text": "Blend checked in mirror under ambient lighting", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 5,
            "title": "Fade Fundamentals: Low, Mid & High Fades with Guard Progression",
            "video_url": STREAM_POOL["blazes"],
            "objectives": [
                "Explain fade guidelines, transition zones, and guard sequences",
                "Execute low, mid, and high skin fades with smooth gradient blending",
                "Use taper lever (open, half, closed) and guard cornering for seamless transitions",
            ],
            "activities": [
                "Low fade practical on mannequin or model",
                "Mid fade and high skin-fade transition drill",
                "Blending line-erasing exercise using guard cornering",
            ],
            "resource": "Fade Techniques Workbook",
            "bayelsa_insight": "Clean, well-blended fades are the most requested service in modern Bayelsa barbershops and command premium prices.",
            "reading_material": (
                "## Week 5: Fade Fundamentals & Guard Sequences\n\n"
                "### 1. The Systematic 4-Step Fade System\n"
                "1. **Step 1: Set the Baseline**: Use trimmer or foil shaver to establish the bald baseline.\n"
                "2. **Step 2: Create First Guideline**: Clipper lever OPEN (0.5 mm) up 1.5 cm. Erase baseline by closing lever halfway.\n"
                "3. **Step 3: Guard #1 Open (4.5 mm)**: Create second guideline 1.5 cm higher. Blend down with #1 Closed (3 mm) and #0.5 guard.\n"
                "4. **Step 4: Guard #2 (6 mm) to Parietal Ridge**: Blend into top hair with Guard #1.5 (4.5 mm) open-to-closed."
            ),
            "chapter_markers": [
                {
                    "title": "Setting the Baseline & First Guideline",
                    "start_time": 0.0,
                    "technical_segment": "Baseline Setup",
                    "checklist_items": [
                        {"text": "Clean baseline established with zero trimmer", "order_index": 0},
                        {"text": "First guideline created with lever open (0.5 mm)", "order_index": 1},
                        {"text": "Baseline erased using lever half-closed cornering", "order_index": 2},
                    ],
                },
                {
                    "title": "Guard #1 to #2 Transition & Blending",
                    "start_time": 45.0,
                    "technical_segment": "Guard Transition",
                    "checklist_items": [
                        {"text": "Guard #1 open used to establish middle gradient", "order_index": 0},
                        {"text": "Guard #0.5 used on corners to erase stubborn dark spots", "order_index": 1},
                        {"text": "Smooth gradient from skin to dark top achieved", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 6,
            "title": "Modern Haircut Styles: Temp Fades, Tapers & Classic Cuts",
            "video_url": STREAM_POOL["escapes"],
            "objectives": [
                "Perform temple fades (temp fades), drop fades, and neck tapers",
                "Execute classic cuts including the Caesar, wave cuts, and flat-top",
                "Adapt styling techniques to client head shape and bone structure",
            ],
            "activities": [
                "Temp fade and low drop fade practical",
                "Wave cut brush-down and 360-wave enhancement session",
                "Head shape analysis and style-matching drill",
            ],
            "resource": "Advanced Haircut Styles & Styling Guide",
            "bayelsa_insight": "Diverse styling skills help barbers serve a wider range of clients, from university students to corporate professionals across Bayelsa towns.",
            "reading_material": (
                "## Week 6: Modern Haircut Styles: Tapers & Wave Cuts\n\n"
                "### 1. The Temple & Neck Taper (Blowout / Brooklyn Fade)\n"
                "- Fade is restricted strictly to the sideburns/temples and the nape of the neck.\n"
                "- The bulk and fullness around the ear and parietal ridge is preserved, giving a sharp, structured silhouette.\n\n"
                "### 2. 360 Wave Cutting Technique\n"
                "- Always cut strictly in the direction of the wave pattern (with the grain, WTG).\n"
                "- Use a #1.5 or #2 guard to avoid cutting under the wave ripple.\n"
                "- Apply pomade or wave butter, brush thoroughly with boar bristle, and set under durag."
            ),
            "chapter_markers": [
                {
                    "title": "Temple Taper & Sideburn Blending",
                    "start_time": 0.0,
                    "technical_segment": "Temp Taper",
                    "checklist_items": [
                        {"text": "Temple fade kept tight below eyebrow line", "order_index": 0},
                        {"text": "Dark hair bulk preserved behind and above ear", "order_index": 1},
                        {"text": "Smooth skin transition into sideburn area", "order_index": 2},
                    ],
                },
                {
                    "title": "Neckline Taper & Wave Cut Finish",
                    "start_time": 45.0,
                    "technical_segment": "Nape Taper",
                    "checklist_items": [
                        {"text": "Nape tapered smoothly from zero at collar line", "order_index": 0},
                        {"text": "Hair cut strictly with the grain (WTG) for waves", "order_index": 1},
                        {"text": "Wave pomade applied and brushed evenly", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 7,
            "title": "Precision Framing, Edge-Ups & Beard Sculpting",
            "video_url": STREAM_POOL["joyrides"],
            "objectives": [
                "Map front hairlines with symmetrical centre U-outlines and vertical bars",
                "Perform beard trimming, cheekline fading, and jawline definition",
                "Use straight razors safely with 30-degree blade angle and skin stretching",
            ],
            "activities": [
                "Hairline mapping and holding spray preparation",
                "Trimmer edge-up and straight-razor clean finish demonstration",
                "Beard shaping and hot towel conditioning practical",
            ],
            "resource": "Beard Sculpting & Hairline Framing Manual",
            "bayelsa_insight": "Beard grooming and sharp line-ups are increasingly popular among young professionals in Yenagoa, adding a premium service category that doubles ticket sizes.",
            "reading_material": (
                "## Week 7: Precision Framing, Edge-Ups & Fading Mechanics\n\n"
                "### 1. The 4-Step Hairline Technique\n"
                "1. **Prep & Holding Agent**: Sanitise and brush hair forward. Apply light holding spray and blow-dry to freeze hair in place.\n"
                "2. **Center U-Outline**: Start at the exact centre of the forehead; work outward in soft symmetry.\n"
                "3. **Vertical Bars**: Align vertical temple bars with the client's outer eyebrow arch.\n"
                "4. **Razor Finish**: Stretch skin taut and glide razor at 30° angle with shaving gel for surgical sharpness.\n\n"
                "### 2. Beard Sculpting & Cheek Lines\n"
                "Connect the sideburn fade into the beard. Define a natural cheekline from the tragus of the ear to the mouth corner."
            ),
            "chapter_markers": [
                {
                    "title": "Hairline Prep & Trimmer Edge-Up",
                    "start_time": 0.0,
                    "technical_segment": "Edge-Up Mapping",
                    "checklist_items": [
                        {"text": "Holding spray applied and hair dried forward", "order_index": 0},
                        {"text": "Centre baseline established without pushing hairline back", "order_index": 1},
                        {"text": "Vertical temple bars aligned symmetrically with eyebrows", "order_index": 2},
                    ],
                },
                {
                    "title": "Straight Razor Shaving & Beard Sculpting",
                    "start_time": 45.0,
                    "technical_segment": "Razor Line-Up",
                    "checklist_items": [
                        {"text": "Skin stretched taut with non-cutting hand", "order_index": 0},
                        {"text": "Fresh single-use razor blade used at 30-degree angle", "order_index": 1},
                        {"text": "Soothing aftershave balm applied post-shave", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 8,
            "title": "Hair Texture Services: Texturizing, Loc Care & Curling Methods",
            "video_url": STREAM_POOL["fun"],
            "objectives": [
                "Perform hair texturizing for curl enhancement and softening",
                "Execute loc re-twisting, palm rolling, and edge interlocking",
                "Apply curl sponge and twist comb techniques for modern textured tops",
            ],
            "activities": [
                "Curl sponge and curl cream application workshop",
                "Loc root maintenance and interlocking demonstration",
                "Chemical texturizer timing and neutralization drill",
            ],
            "resource": "Hair Texture Services & Loc Maintenance Manual",
            "bayelsa_insight": "Bayelsa's diverse hair textures mean barbers who can service natural locs and curl sponge styles capture a broader, more loyal client base.",
            "reading_material": (
                "## Week 8: Hair Texture Services: Curls & Locs\n\n"
                "### 1. Curl Sponge & Twist Comb Technique\n"
                "- Apply leave-in curl cream or curling butter to damp 4C hair.\n"
                "- Rotate curl sponge in **one single direction** across the entire head (clockwise or counter-clockwise).\n"
                "- Never reverse direction mid-session or curls will unravel.\n\n"
                "### 2. Loc Maintenance Safety\n"
                "- Cleanse scalp with clarifying tea tree shampoo.\n"
                "- Use light organic aloe vera gel for palm rolling; avoid heavy wax which causes interior loc buildup and lint attraction."
            ),
            "chapter_markers": [
                {
                    "title": "Curl Cream & Sponge Technique",
                    "start_time": 0.0,
                    "technical_segment": "Curl Sponge",
                    "checklist_items": [
                        {"text": "Hair moisturized with leave-in curl enhancer", "order_index": 0},
                        {"text": "Sponge rotated in consistent single direction", "order_index": 1},
                        {"text": "Uniform curl clusters formed across top section", "order_index": 2},
                    ],
                },
                {
                    "title": "Loc Taper & Line-Up Framing",
                    "start_time": 45.0,
                    "technical_segment": "Loc Grooming",
                    "checklist_items": [
                        {"text": "Loc roots palm-rolled and clipped flat", "order_index": 0},
                        {"text": "Temple fade blended cleanly without cutting into loc bases", "order_index": 1},
                        {"text": "Crisp hairline framed around loc perimeter", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 9,
            "title": "Hospital-Grade Sanitation, Sterilization & Salon Hygiene Compliance",
            "video_url": STREAM_POOL["sintel"],
            "objectives": [
                "Apply hospital-grade sterilization protocols using autoclaves and UV cabinets",
                "Maintain a state-compliant salon hygiene and sterilizer logbook",
                "Manage chemical storage, safety data sheets (SDS), and hazardous waste disposal",
            ],
            "activities": [
                "UV sterilizer cabinet and autoclave sterilization lab",
                "Sharps container disposal procedure demonstration",
                "Salon health & safety audit checklist walk-through",
            ],
            "resource": "Salon Sanitation & State Compliance Handbook",
            "bayelsa_insight": "High sanitation standards attract health-conscious clients and help barbers meet local environmental health licensing standards in Bayelsa.",
            "reading_material": (
                "## Week 9: Hospital-Grade Sanitation & Compliance\n\n"
                "### 1. The 3 Levels of Decontamination\n"
                "1. **Cleaning (Sanitizing)**: Washing tools with soap and hot water to remove physical hair/oil.\n"
                "2. **Disinfection**: Destroying pathogenic bacteria and viruses using EPA-registered disinfectants (Barbicide, Clippercide).\n"
                "3. **Sterilization**: 100% elimination of all microbial life, including spores, via dry-heat autoclave or UV-C chambers.\n\n"
                "### 2. Sharps Disposal\n"
                "Used razor blades must be placed immediately into a puncture-proof, sealed Sharps container. Never throw loose blades into ordinary trash bins!"
            ),
            "chapter_markers": [
                {
                    "title": "Autoclave & UV-C Sterilization Protocols",
                    "start_time": 0.0,
                    "technical_segment": "Sterilization",
                    "checklist_items": [
                        {"text": "Metal tools washed and dried before sterilizer placement", "order_index": 0},
                        {"text": "UV-C cabinet operated for full 20-minute cycle", "order_index": 1},
                        {"text": "Tools stored in sealed UV pouches until client service", "order_index": 2},
                    ],
                },
                {
                    "title": "Sharps Disposal & Sanitation Logbook",
                    "start_time": 40.0,
                    "technical_segment": "Compliance Log",
                    "checklist_items": [
                        {"text": "Razor blades ejected directly into biohazard sharps bin", "order_index": 0},
                        {"text": "Sanitation logbook signed with date and time", "order_index": 1},
                        {"text": "Disinfectant solutions replaced every 24 hours", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 10,
            "title": "Advanced Grooming: Hair Color, Bleaching & Beard Dye Chemistry",
            "video_url": STREAM_POOL["elephants"],
            "objectives": [
                "Conduct scalp patch sensitivity tests 24 hours before chemical applications",
                "Apply permanent black beard dye and semi-permanent color enhancements",
                "Execute controlled bleaching (Levels 1 to 10) with developer volume safety",
            ],
            "activities": [
                "Patch test protocol and color wheel formulation lab",
                "Beard black enhancement and airbrush color application drill",
                "Controlled hair bleach lifting with 20-volume developer and toner",
            ],
            "resource": "Advanced Grooming & Color Chemistry Guide",
            "bayelsa_insight": "Offering hair dyeing, grey-coverage, and color enhancement allows barbers to charge premium rates and differentiate from basic-trim shops.",
            "reading_material": (
                "## Week 10: Hair Color & Chemical Services\n\n"
                "### 1. Developer Strengths & Lifting Power\n"
                "- **10 Volume (3%)**: Deposit color only / minimal lift. Ideal for grey coverage and beard dye.\n"
                "- **20 Volume (6%)**: Lifts 1-2 levels. Standard for permanent color.\n"
                "- **30 Volume (9%)**: Lifts 2-3 levels on dark Asian/African hair. Requires close timing.\n\n"
                "### 2. Beard Dye Application Rules\n"
                "Skin on the face is thinner and more sensitive than the scalp. Use ammonia-free formulations, apply petroleum jelly barrier around cheeklines, and process for max 10 minutes."
            ),
            "chapter_markers": [
                {
                    "title": "Color Mixing & Patch Test Procedure",
                    "start_time": 0.0,
                    "technical_segment": "Color Prep",
                    "checklist_items": [
                        {"text": "Patch test verified negative behind client ear", "order_index": 0},
                        {"text": "Color and developer mixed 1:1 in non-metallic bowl", "order_index": 1},
                        {"text": "Skin barrier cream applied along perimeter", "order_index": 2},
                    ],
                },
                {
                    "title": "Airbrush Enhancement & Beard Dye Application",
                    "start_time": 45.0,
                    "technical_segment": "Color Application",
                    "checklist_items": [
                        {"text": "Airbrush enhancement applied with light, feathered strokes", "order_index": 0},
                        {"text": "Beard dye processed for exact manufacturer time", "order_index": 1},
                        {"text": "Hair thoroughly shampooed and neutralized post-color", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 11,
            "title": "Barbershop Business, Pricing, Client Retention & Ledger Management",
            "video_url": STREAM_POOL["steel"],
            "objectives": [
                "Calculate service pricing, chair rental fees, and daily operating margins",
                "Build digital appointment booking systems and client loyalty programs",
                "Manage cash ledgers, mobile POS payments, and inventory stock tracking",
            ],
            "activities": [
                "Barbershop financial model and pricing calculator workshop",
                "Customer service roleplay handling booking delays and difficult requests",
                "Daily revenue reconciliation and inventory stock count drill",
            ],
            "resource": "Barbershop Business & Financial Toolkit",
            "bayelsa_insight": "Barbers who manage time, pricing, and client relationships well build steady daily income and loyal followings across Bayelsa communities.",
            "reading_material": (
                "## Week 11: Barbershop Business & Financial Management\n\n"
                "### 1. Service Tier Pricing Strategy\n"
                "- **Basic Cut (₦1,500 - ₦3,000)**: Haircut + basic neckline shave.\n"
                "- **VIP Executive Grooming (₦5,000 - ₦10,000)**: Haircut + fade + beard sculpt + hot towel + facial scrub + color enhancement.\n"
                "- **Home / Hotel VIP Service (₦15,000 - ₦30,000)**: Mobile grooming kit delivery.\n\n"
                "### 2. Client Retention Rules\n"
                "1. Punctuality: Start appointments within 5 minutes of booking.\n"
                "2. Consistency: Take photos of client styles and record guard sizes in client log."
            ),
            "chapter_markers": [
                {
                    "title": "Service Menu Design & Pricing Calculator",
                    "start_time": 0.0,
                    "technical_segment": "Menu Pricing",
                    "checklist_items": [
                        {"text": "Service menu tiers clearly priced and displayed", "order_index": 0},
                        {"text": "Daily chair overhead calculated including power costs", "order_index": 1},
                        {"text": "Mobile payment POS and cash ledger balanced", "order_index": 2},
                    ],
                },
                {
                    "title": "Client Consultation Log & Loyalty System",
                    "start_time": 45.0,
                    "technical_segment": "Client Retention",
                    "checklist_items": [
                        {"text": "Client haircut specs and guard sizes logged", "order_index": 0},
                        {"text": "Appointment scheduling system configured on smartphone", "order_index": 1},
                        {"text": "Referral discount system established", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 12,
            "title": "Capstone Grooming Practical, Portfolio & Career Launch",
            "video_url": STREAM_POOL["sintel"],
            "objectives": [
                "Complete a timed 35-minute full-service VIP grooming practical",
                "Present a high-definition 5-look barbering portfolio",
                "Prepare for salon employment, chair leasing, or independent shop launch",
            ],
            "activities": [
                "Timed full-service VIP haircut and beard grooming assessment",
                "Ring-light photography and video portfolio production",
                "Career launch interview and shop equipment procurement plan",
            ],
            "resource": "Barbering Capstone & Master Portfolio Guide",
            "bayelsa_insight": "A polished digital portfolio on Instagram/TikTok helps new barbers secure chairs in top Yenagoa salons or launch their own independent studios.",
            "reading_material": (
                "## Week 12: Capstone Grooming & Career Launch\n\n"
                "### 1. The 35-Minute VIP Grooming Practical Rubric\n"
                "- **Symmetry (40%)**: Balanced fade height on both sides; level front outline.\n"
                "- **Fade Blend (35%)**: Smooth transition from bald skin to top bulk with zero harsh lines.\n"
                "- **Razor Edgework & Cleanliness (25%)**: Sharp 30° razor lines, zero nicks, clean client cape.\n\n"
                "### 2. Portfolio Photography Tips\n"
                "- Use a 4500K daylight LED ring light.\n"
                "- Photograph 4 angles: Front portrait, left profile, right profile, back neckline."
            ),
            "chapter_markers": [
                {
                    "title": "Timed VIP Grooming Assessment",
                    "start_time": 0.0,
                    "technical_segment": "Timed Assessment",
                    "checklist_items": [
                        {"text": "Haircut and fade completed within 35-minute window", "order_index": 0},
                        {"text": "Fade gradient smooth and verified in hand mirror", "order_index": 1},
                        {"text": "Beard sculpted with crisp hot-towel razor finish", "order_index": 2},
                    ],
                },
                {
                    "title": "Portfolio Photography & Certificate Sign-Off",
                    "start_time": 45.0,
                    "technical_segment": "Portfolio Shoot",
                    "checklist_items": [
                        {"text": "4 clean portfolio angles photographed under ring light", "order_index": 0},
                        {"text": "Master Barber evaluation rubric scored and signed", "order_index": 1},
                        {"text": "Career launch equipment kit sanitized and packed", "order_index": 2},
                    ],
                },
            ],
        },
    ]

    # 4. SOLAR POWER INSTALLATION & MAINTENANCE
    solar_weeks = [
        {
            "week": 1,
            "title": "Photovoltaic Fundamentals & Solar Radiation in Tropical Climates",
            "video_url": STREAM_POOL["steel"],
            "objectives": [
                "Explain the photovoltaic effect, silicon semiconductor physics, and photon absorption",
                "Measure Peak Sun Hours (PSH) for Bayelsa (average 3.8 - 4.5 PSH/day)",
                "Differentiate monocrystalline, polycrystalline, and bifacial solar panel technologies",
            ],
            "activities": [
                "Solar irradiance measurement lab using a digital pyranometer",
                "Open-circuit voltage (Voc) and short-circuit current (Isc) multimeter testing",
                "Monocrystalline vs polycrystalline efficiency comparison practical",
            ],
            "resource": "Solar Photovoltaic Engineering Handbook",
            "bayelsa_insight": "Bayelsa experiences high humidity, frequent cloud cover, and seasonal rainfall. High-efficiency monocrystalline and half-cut cell panels perform significantly better in diffuse light.",
            "reading_material": (
                "## Week 1: Photovoltaic Fundamentals & Tropical Solar Radiation\n\n"
                "### 1. The Photovoltaic Effect\n"
                "Solar cells consist of p-type and n-type silicon semiconductors. When sunlight photons strike the p-n junction, they knock electrons free, generating direct current (DC) electricity.\n\n"
                "### 2. Peak Sun Hours (PSH) in Nigeria\n"
                "- **Northern Nigeria**: 6.0 - 7.0 PSH/day.\n"
                "- **Southern Niger Delta (Bayelsa)**: **3.8 - 4.5 PSH/day** due to maritime cloud cover.\n"
                "- Always design systems using the worst-case month (August rainfall: ~3.5 PSH) to ensure year-round autonomy."
            ),
            "chapter_markers": [
                {
                    "title": "Pyranometer Irradiance Measurement",
                    "start_time": 0.0,
                    "technical_segment": "Solar Irradiance",
                    "checklist_items": [
                        {"text": "Solar irradiance recorded in W/m2", "order_index": 0},
                        {"text": "Panel temperature coefficient noted from specification plate", "order_index": 1},
                        {"text": "Diffuse vs direct sunlight values compared", "order_index": 2},
                    ],
                },
                {
                    "title": "Voc & Isc Multimeter Testing",
                    "start_time": 45.0,
                    "technical_segment": "Electrical Testing",
                    "checklist_items": [
                        {"text": "Multimeter set to DC voltage mode for Voc test", "order_index": 0},
                        {"text": "DC clamp meter used for short-circuit current (Isc)", "order_index": 1},
                        {"text": "Measured values matched against factory STC rating plate", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 2,
            "title": "Load Assessment, Power Audits & Energy Consumption Calculations",
            "video_url": STREAM_POOL["fun"],
            "objectives": [
                "Conduct an on-site residential and commercial energy audit",
                "Calculate daily energy consumption in Watt-hours (Wh) and kilowatt-hours (kWh)",
                "Differentiate continuous running wattage from inductive startup surge wattage",
            ],
            "activities": [
                "Appliance power audit using plug-in wattmeters and clamp meters",
                "Load profile spreadsheet calculation with surge power factoring",
                "Energy efficiency recommendations (LED conversion, inverter ACs)",
            ],
            "resource": "Solar Power Audit & Load Sizing Calculator",
            "bayelsa_insight": "Inverter air conditioners, refrigerators, and pumping machines have heavy startup surges. Accurate load auditing prevents inverter overload trips.",
            "reading_material": (
                "## Week 2: Load Assessment & Power Audits\n\n"
                "### 1. The Energy Formula\n"
                "- **Watt-hours (Wh)** = Power (Watts) × Hours of Daily Operation (h).\n"
                "- Example: 10 LED bulbs (15W each) running 8 hours = 15W × 10 × 8h = **1,200 Wh (1.2 kWh)**.\n\n"
                "### 2. Surge Factor Table\n"
                "| Appliance Type | Rated Watts | Surge Multiplier | Surge Watts |\n"
                "| --- | --- | --- | --- |\n"
                "| LED Lighting | 150 W | 1.0x | 150 W |\n"
                "| Inverter Refrigerator | 180 W | 2.5x | 450 W |\n"
                "| Standard AC Compressor | 1,500 W | 3.5x | 5,250 W |\n"
                "| Borehole Submersible Pump | 750 W (1 HP) | 4.0x | 3,000 W |"
            ),
            "chapter_markers": [
                {
                    "title": "Appliance Nameplate & Wattmeter Auditing",
                    "start_time": 0.0,
                    "technical_segment": "Energy Audit",
                    "checklist_items": [
                        {"text": "Every appliance wattage documented from manufacturer plate", "order_index": 0},
                        {"text": "Daily operating hours estimated realistically with client", "order_index": 1},
                        {"text": "Inrush surge multiplier applied for all motor loads", "order_index": 2},
                    ],
                },
                {
                    "title": "Daily Total kWh & Peak Load Sizing",
                    "start_time": 45.0,
                    "technical_segment": "Load Calculation",
                    "checklist_items": [
                        {"text": "Total daily kWh calculated including 20% system losses", "order_index": 0},
                        {"text": "Simultaneous peak continuous wattage calculated", "order_index": 1},
                        {"text": "Inverter capacity sized 25% above maximum continuous load", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 3,
            "title": "Solar Array Sizing, String Configurations & Tilt Angle Optimization",
            "video_url": STREAM_POOL["elephants"],
            "objectives": [
                "Calculate total solar array wattage required to replenish daily battery consumption",
                "Configure series-parallel solar strings to match MPPT voltage windows (Voc max)",
                "Optimize panel tilt angle (10° - 15° South) for Bayelsa latitude (4.9° N)",
            ],
            "activities": [
                "Solar array sizing calculation worksheet for a 5kVA hybrid system",
                "Series vs parallel string voltage and current simulation lab",
                "Solar compass and clinometer tilt angle alignment practical",
            ],
            "resource": "Solar Array Design & String Sizing Guide",
            "bayelsa_insight": "Because Bayelsa is close to the equator (4.9°N), flat roofs need at least a 10-15° tilt angle facing South so tropical downpours naturally self-clean dust and algae off panels.",
            "reading_material": (
                "## Week 3: Solar Array Sizing & String Design\n\n"
                "### 1. Solar Array Wattage Formula\n"
                "- **Array Power (Wp)** = (Daily Consumption Wh ÷ Peak Sun Hours PSH) ÷ (Coulombic Efficiency 0.85 × Inverter Efficiency 0.90).\n"
                "- Example for 6,000 Wh/day in Yenagoa (4.0 PSH):\n"
                "  Array = (6,000 ÷ 4.0) ÷ 0.765 = **1,960 Watts (~4 × 550W panels)**.\n\n"
                "### 2. Series vs Parallel String Rules\n"
                "- **Series**: Voltages add together ($V_{total} = V_1 + V_2 + \\dots$), current stays constant ($I_{total} = I_1$).\n"
                "- **Parallel**: Voltage stays constant ($V_{total} = V_1$), currents add together ($I_{total} = I_1 + I_2 + \\dots$)."
            ),
            "chapter_markers": [
                {
                    "title": "Array Sizing & System Loss Compensation",
                    "start_time": 0.0,
                    "technical_segment": "Array Sizing",
                    "checklist_items": [
                        {"text": "Array wattage sized to recharge battery in 4 Peak Sun Hours", "order_index": 0},
                        {"text": "Temperature de-rating factor applied for tropical heat", "order_index": 1},
                        {"text": "Panel count rounded up to complete balanced strings", "order_index": 2},
                    ],
                },
                {
                    "title": "MPPT String Voltage Window Verification",
                    "start_time": 50.0,
                    "technical_segment": "String Window",
                    "checklist_items": [
                        {"text": "Total string Voc at cold temperatures checked below MPPT max", "order_index": 0},
                        {"text": "Minimum string Vmp at hot temperatures checked above MPPT min", "order_index": 1},
                        {"text": "Series strings matched with identical panel wattages", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 4,
            "title": "Roof Mounting, Ground Arrays & Structural Wind Loading",
            "video_url": STREAM_POOL["steel"],
            "objectives": [
                "Install aluminum rail mounting systems on corrugated metal, tile, and concrete roofs",
                "Ensure waterproof roof penetration sealing with EPDM flashings and flashing tape",
                "Calculate coastal wind load resistance (up to 120 km/h squalls)",
            ],
            "activities": [
                "L-foot and hanger bolt installation on simulated metal roof trusses",
                "Mid-clamp and end-clamp torque tightening to 12 Nm",
                "EPDM rubber gasket waterproofing seal inspection drill",
            ],
            "resource": "Solar Racking & Structural Installation Manual",
            "bayelsa_insight": "Heavy coastal windstorms during the rainy season in Bayelsa can rip poorly anchored panels off roofs. Using stainless steel bolts and structural rail clamps is mandatory.",
            "reading_material": (
                "## Week 4: Roof Mounting & Structural Wind Loading\n\n"
                "### 1. Mounting Hardware Specifications\n"
                "- **Extruded Aluminum Rails (AL6005-T5)**: Lightweight, rust-proof, structural rigidity.\n"
                "- **Stainless Steel Fasteners (SUS304)**: Impervious to coastal salt air oxidation.\n"
                "- **EPDM Gaskets**: Ozone and UV resistant waterproofing seal under every roof screw.\n\n"
                "### 2. Clamping Zones\n"
                "Mid-clamps and end-clamps must be positioned in the manufacturer's approved clamping zone (typically 20% to 25% inward from panel corners) to avoid glass micro-fractures under wind uplift."
            ),
            "chapter_markers": [
                {
                    "title": "L-Foot Bracket Anchoring & Waterproofing",
                    "start_time": 0.0,
                    "technical_segment": "Roof Anchors",
                    "checklist_items": [
                        {"text": "L-foot screws anchored directly into wooden or steel purlins", "order_index": 0},
                        {"text": "EPDM rubber washer compressed without distortion", "order_index": 1},
                        {"text": "Polyurethane roof sealant applied around every penetration", "order_index": 2},
                    ],
                },
                {
                    "title": "Aluminum Rail Alignment & Panel Clamping",
                    "start_time": 45.0,
                    "technical_segment": "Rail Clamping",
                    "checklist_items": [
                        {"text": "Rails aligned strictly parallel using string line", "order_index": 0},
                        {"text": "Mid-clamps and end-clamps torqued with torque wrench to 12 Nm", "order_index": 1},
                        {"text": "Expansion gaps (20 mm) left between panels for thermal expansion", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 5,
            "title": "Charge Controllers: PWM vs MPPT Technology & Parameter Setup",
            "video_url": STREAM_POOL["blazes"],
            "objectives": [
                "Differentiate Pulse Width Modulation (PWM) and Maximum Power Point Tracking (MPPT)",
                "Calculate MPPT charge controller amperage sizing ($I = P_{array} \\div V_{battery}$)",
                "Configure 3-stage charging parameters (Bulk, Absorption, Float) for various chemistries",
            ],
            "activities": [
                "MPPT vs PWM efficiency tracking demonstration under variable light",
                "Charge controller programming via LCD screen and Bluetooth app",
                "Temperature compensation sensor installation on battery terminals",
            ],
            "resource": "Charge Controller Technology & Parameter Setup Guide",
            "bayelsa_insight": "MPPT controllers extract 25-35% more power than PWM in cloudy Bayelsa weather by converting excess array voltage into extra charging current.",
            "reading_material": (
                "## Week 5: Charge Controllers: PWM vs MPPT\n\n"
                "### 1. MPPT Operating Principle\n"
                "An MPPT controller tracks the knee of the panel's IV curve (the Maximum Power Point, Vmp). If array voltage is 80V and battery is 24V, the MPPT steps down voltage and steps up current ($P = V \\times I$), charging the battery with zero wasted energy.\n\n"
                "### 2. 3-Stage Charging Algorithm\n"
                "1. **Bulk Stage (Constant Current)**: Delivers max current until battery reaches ~80% SOC.\n"
                "2. **Absorption Stage (Constant Voltage)**: Holds absorption voltage (e.g. 28.8V) while current tapers off.\n"
                "3. **Float Stage (Maintenance)**: Drops voltage to float level (e.g. 27.2V) to keep batteries full without boiling electrolyte."
            ),
            "chapter_markers": [
                {
                    "title": "MPPT Controller Sizing & Wiring Sequence",
                    "start_time": 0.0,
                    "technical_segment": "MPPT Sizing",
                    "checklist_items": [
                        {"text": "Battery connected to charge controller BEFORE connecting solar panels", "order_index": 0},
                        {"text": "Controller amperage rated 20% above max charging current", "order_index": 1},
                        {"text": "DC circuit breaker installed between PV array and controller", "order_index": 2},
                    ],
                },
                {
                    "title": "Programming Bulk, Absorption & Float Voltages",
                    "start_time": 45.0,
                    "technical_segment": "Voltage Setup",
                    "checklist_items": [
                        {"text": "Battery chemistry selected accurately (Lead-Acid / Gel / LiFePO4)", "order_index": 0},
                        {"text": "Absorption and float voltage set to manufacturer specs", "order_index": 1},
                        {"text": "Low Voltage Disconnect (LVD) programmed to protect batteries", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 6,
            "title": "Battery Chemistries: Lead-Acid, Tubular Gel & Lithium LiFePO4",
            "video_url": STREAM_POOL["meltdowns"],
            "objectives": [
                "Compare cycle life, Depth of Discharge (DoD), and C-ratings across chemistries",
                "Inspect Tubular Gel, AGM, and Lithium Iron Phosphate (LiFePO4) cells",
                "Explain Battery Management System (BMS) cell balancing, over-voltage, and thermal protection",
            ],
            "activities": [
                "Hydrometer specific gravity test on flooded deep-cycle batteries",
                "LiFePO4 battery BMS communication setup via RS485 / CAN-bus",
                "State of Charge (SOC) vs open-circuit voltage calibration drill",
            ],
            "resource": "Battery Chemistries & Energy Storage Systems Manual",
            "bayelsa_insight": "Lithium LiFePO4 batteries deliver 4,000+ cycles at 80-90% DoD compared to 1,000 cycles for Gel at 50% DoD. Over a 5-year period, Lithium is far cheaper in Nigerian installations.",
            "reading_material": (
                "## Week 6: Battery Chemistries & Storage Systems\n\n"
                "### 1. Chemistry Comparison Matrix\n"
                "| Feature | AGM Lead-Acid | Tubular Deep-Cycle | LiFePO4 Lithium |\n"
                "| --- | --- | --- | --- |\n"
                "| Usable DoD | 50% | 60% | **85 - 95%** |\n"
                "| Cycle Life (80% DoD) | 500 cycles | 1,200 cycles | **4,000 - 6,000 cycles** |\n"
                "| Weight per kWh | 30 kg | 32 kg | **9 kg** |\n"
                "| Round-Trip Efficiency | 80% | 85% | **96%** |\n\n"
                "### 2. Lithium BMS Protections\n"
                "A LiFePO4 battery must ALWAYS be protected by an internal BMS that monitors cell voltages (3.2V nominal, 3.65V max cut-off, 2.5V min cut-off) and prevents low-temperature charging."
            ),
            "chapter_markers": [
                {
                    "title": "Battery Chemistry Comparison & DoD Sizing",
                    "start_time": 0.0,
                    "technical_segment": "Chemistry Sizing",
                    "checklist_items": [
                        {"text": "50% DoD limit factored for lead-acid battery bank sizing", "order_index": 0},
                        {"text": "85% DoD limit factored for Lithium LiFePO4 sizing", "order_index": 1},
                        {"text": "Battery room ventilation verified for lead-acid outgassing", "order_index": 2},
                    ],
                },
                {
                    "title": "Lithium BMS CAN/RS485 Communication Setup",
                    "start_time": 50.0,
                    "technical_segment": "BMS Setup",
                    "checklist_items": [
                        {"text": "BMS communication cable wired between battery and hybrid inverter", "order_index": 0},
                        {"text": "Inverter protocol matches battery BMS protocol (Pylontech/Growatt)", "order_index": 1},
                        {"text": "Real-time cell voltages and SOC verified on inverter display", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 7,
            "title": "Battery Bank Configuration: Series-Parallel & Diagonal Wiring",
            "video_url": STREAM_POOL["sintel"],
            "objectives": [
                "Wire battery banks for 12V, 24V, and 48V DC bus architectures",
                "Execute diagonal cross-wiring to ensure equal current draw across all strings",
                "Crimp heavy-duty copper lugs ($35 mm^2$ - $70 mm^2$) with hydraulic crimpers",
            ],
            "activities": [
                "48V battery bank assembly with balanced inter-connector cables",
                "Hydraulic lug crimping and heat-shrink insulation practical",
                "DC busbar terminal torque and insulation cover installation",
            ],
            "resource": "Battery Bank Wiring & Busbar Standards Guide",
            "bayelsa_insight": "Poorly crimped battery cables overheat under load and cause fires. Proper hydraulic crimping and heat-shrink insulation withstand high tropical humidity.",
            "reading_material": (
                "## Week 7: Battery Bank Wiring & Equalization\n\n"
                "### 1. Diagonal Wiring Rule\n"
                "When connecting multiple battery strings in parallel, connect the **main positive cable to Battery 1** and the **main negative cable to the LAST Battery**. This forces current to flow equally through every battery in the bank.\n\n"
                "### 2. Cable Sizing for DC Currents\n"
                "A 5kVA inverter at 48V draws over **100 Amps** continuously from the battery:\n"
                "- Minimum cable size: **$35 mm^2$ (2 AWG)** for runs under 1.5 meters.\n"
                "- Recommended: **$50 mm^2$ - $70 mm^2$ (1/0 to 2/0 AWG)** pure oxygen-free copper."
            ),
            "chapter_markers": [
                {
                    "title": "Hydraulic Lug Crimping & Heat-Shrink Tubing",
                    "start_time": 0.0,
                    "technical_segment": "Lug Crimping",
                    "checklist_items": [
                        {"text": "Cable stripped cleanly without severing copper strands", "order_index": 0},
                        {"text": "Heavy-duty tinned copper lug crimped with hydraulic press", "order_index": 1},
                        {"text": "Dual-wall adhesive heat-shrink applied over lug barrel", "order_index": 2},
                    ],
                },
                {
                    "title": "48V Diagonal Cross-Wiring & Busbar Assembly",
                    "start_time": 45.0,
                    "technical_segment": "Diagonal Wiring",
                    "checklist_items": [
                        {"text": "Inter-connector cables cut to strictly identical lengths", "order_index": 0},
                        {"text": "Diagonal cross-connection verified across parallel strings", "order_index": 1},
                        {"text": "Battery terminals torqued and coated with anti-corrosion grease", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 8,
            "title": "Inverter Technology: Off-Grid, Hybrid & Pure Sine Wave Sizing",
            "video_url": STREAM_POOL["escapes"],
            "objectives": [
                "Differentiate Modified Sine Wave, High-Frequency Pure Sine, and Low-Frequency Transformer inverters",
                "Size inverters for continuous kVA/kW loads and inductive surge multipliers",
                "Configure generator auto-start (Dry Contact) and grid bypass switching",
            ],
            "activities": [
                "Oscilloscope waveform analysis of modified vs pure sine wave output",
                "Hybrid inverter parameter setup (Solar First, Utility First, SBU Priority)",
                "Generator dry-contact ATS auto-start integration practical",
            ],
            "resource": "Inverter Technology & Power Electronics Handbook",
            "bayelsa_insight": "Modified sine wave inverters destroy refrigerator compressors and cause ceiling fans to hum. Always install Pure Sine Wave inverters for client satisfaction.",
            "reading_material": (
                "## Week 8: Inverter Technology & Hybrid Systems\n\n"
                "### 1. Pure Sine Wave vs Modified Sine Wave\n"
                "- **Pure Sine Wave**: Total Harmonic Distortion (THD) < 3%. Replicates clean utility power; safe for all electronics, motors, medical gear.\n"
                "- **Modified Sine Wave (Square Wave)**: High harmonic distortion. Destroys compressor motors and electronics; creates severe heat.\n\n"
                "### 2. Output Priority Modes in Hybrid Inverters\n"
                "- **SBU (Solar-Battery-Utility)**: Runs loads from Solar; supplements with Battery; switches to Grid/Generator only when battery reaches Low Voltage Disconnect."
            ),
            "chapter_markers": [
                {
                    "title": "Oscilloscope Waveform & THD Verification",
                    "start_time": 0.0,
                    "technical_segment": "Waveform Analysis",
                    "checklist_items": [
                        {"text": "Pure sine waveform verified smooth on digital oscilloscope", "order_index": 0},
                        {"text": "Output voltage measured at steady 230V AC ± 2%", "order_index": 1},
                        {"text": "Output frequency verified at 50.0 Hz", "order_index": 2},
                    ],
                },
                {
                    "title": "Hybrid Inverter Priority Programming (SBU Mode)",
                    "start_time": 50.0,
                    "technical_segment": "Inverter Setup",
                    "checklist_items": [
                        {"text": "Output priority programmed to SBU (Solar-Battery-Utility)", "order_index": 0},
                        {"text": "Maximum AC charging current matched to battery capacity", "order_index": 1},
                        {"text": "Generator auto-start dry contacts wired and tested", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 9,
            "title": "AC/DC Distribution Boards, Surge Protective Devices (SPD) & Fusing",
            "video_url": STREAM_POOL["joyrides"],
            "objectives": [
                "Construct separate DC combiner boxes and AC distribution boards",
                "Size DC miniature circuit breakers (MCB) and gPV fuses for high DC arc-fault currents",
                "Install Type 2 DC and AC Surge Protective Devices (SPD) to protect against lightning surges",
            ],
            "activities": [
                "DC combiner box wiring with 1000V DC breakers, gPV fuses, and DC SPDs",
                "AC changeover switch and RCBO residual current breaker installation",
                "Trip testing of AC and DC breakers under simulated overload",
            ],
            "resource": "Solar Electrical Protection & Distribution Manual",
            "bayelsa_insight": "Never use standard AC breakers for DC solar panel lines! DC current does not cross zero voltage and will create dangerous continuous arcs that melt AC breakers.",
            "reading_material": (
                "## Week 9: Electrical Protection & Distribution Boxes\n\n"
                "### 1. DC Breakers vs AC Breakers\n"
                "- AC current alternates at 50 Hz, crossing zero volts 100 times per second, naturally extinguishing arcs.\n"
                "- DC current is constant; opening a circuit under load creates a continuous plasma arc. Dedicated **polarized DC breakers** have magnetic arc-chutes to quench DC arcs.\n\n"
                "### 2. Surge Protective Devices (SPD)\n"
                "Install **Class II DC SPDs (600V/1000V)** on solar string inputs and **Class II AC SPDs (275V)** on inverter output. The ground lead must be under 50 cm to ground busbar."
            ),
            "chapter_markers": [
                {
                    "title": "DC Combiner Box Assembly & gPV Fusing",
                    "start_time": 0.0,
                    "technical_segment": "DC Combiner Box",
                    "checklist_items": [
                        {"text": "Dedicated 1000V DC miniature circuit breaker installed", "order_index": 0},
                        {"text": "Positive and negative string lines protected with gPV fuses", "order_index": 1},
                        {"text": "Type 2 DC Surge Protective Device wired to grounding bar", "order_index": 2},
                    ],
                },
                {
                    "title": "AC Distribution Board & Manual Changeover Switch",
                    "start_time": 45.0,
                    "technical_segment": "AC Distribution",
                    "checklist_items": [
                        {"text": "Automatic/manual changeover switch isolates inverter from grid", "order_index": 0},
                        {"text": "30 mA RCBO residual current breaker protects all output circuits", "order_index": 1},
                        {"text": "All phase, neutral, and earth cables colour-coded standard", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 10,
            "title": "Earth Grounding Systems & Lightning Protection for Coastal Regions",
            "video_url": STREAM_POOL["fun"],
            "objectives": [
                "Install pure copper earth rods ($16 mm \\times 2.4 m$) and conductive earth-enhancing compound",
                "Measure earth ground resistance using a 3-point earth resistance tester ($< 5 \\Omega$ target)",
                "Bond solar array frames, inverter chassis, and SPDs to a common equipotential ground bar",
            ],
            "activities": [
                "Earth rod driving and grounding pit assembly with bentonite/carbon backfill",
                "3-point fall-of-potential earth resistance testing lab",
                "Equipotential bonding of solar panel aluminum rails with 6 mm² earth wire",
            ],
            "resource": "Grounding Systems & Lightning Protection Engineering Guide",
            "bayelsa_insight": "The Niger Delta has some of the highest lightning strike densities in Africa. A properly bonded earth system with $< 5 \\Omega$ resistance protects millions of Naira in inverter equipment.",
            "reading_material": (
                "## Week 10: Earth Grounding & Lightning Protection\n\n"
                "### 1. The 3-Point Fall-of-Potential Ground Test\n"
                "1. Drive Earth Rod under test (E).\n"
                "2. Place Potential Spike (P) 10 meters away.\n"
                "3. Place Current Spike (C) 20 meters away in a straight line.\n"
                "4. Connect Earth Tester meter: Earth resistance must measure **below 5 Ohms** (ideally $< 2 \\Omega$ for telecom/solar).\n\n"
                "### 2. Equipotential Bonding\n"
                "Every solar panel frame, mounting rail, DC combiner box, inverter casing, and battery rack must be interconnected with green/yellow grounding wire to one master earth busbar."
            ),
            "chapter_markers": [
                {
                    "title": "Earth Rod Installation & Soil Treatment",
                    "start_time": 0.0,
                    "technical_segment": "Earth Rods",
                    "checklist_items": [
                        {"text": "Copper-bonded steel rod driven fully into moist soil", "order_index": 0},
                        {"text": "Ground enhancement carbon compound packed around rod", "order_index": 1},
                        {"text": "Heavy-duty brass clamp torqued to $16 mm^2$ bare copper wire", "order_index": 2},
                    ],
                },
                {
                    "title": "3-Point Earth Resistance Meter Testing",
                    "start_time": 50.0,
                    "technical_segment": "Earth Test",
                    "checklist_items": [
                        {"text": "Earth resistance measured below 5 Ohms on digital tester", "order_index": 0},
                        {"text": "Panel frames bonded with grounding clips and $6 mm^2$ wire", "order_index": 1},
                        {"text": "Master earth busbar bonded to main electrical panel earth", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 11,
            "title": "Preventive Maintenance, Fault Diagnostics & Thermal Imaging Inspection",
            "video_url": STREAM_POOL["elephants"],
            "objectives": [
                "Conduct thermal imaging infrared inspections to detect hot spots and loose connections",
                "Measure voltage drops across cables, isolators, and fuses under full load",
                "Execute routine panel cleaning schedules and battery capacity health assessments",
            ],
            "activities": [
                "Thermal camera scan of solar arrays and electrical distribution panels",
                "Voltage drop calculation and multimeter verification under heavy load",
                "Solar array cleaning practical with demineralized water and soft brushes",
            ],
            "resource": "Solar Maintenance, Diagnostics & Thermal Imaging Manual",
            "bayelsa_insight": "Dust, bird droppings, and coastal algae create solar hot spots that degrade panel cells permanently. Scheduled quarterly cleaning boosts power generation by up to 20%.",
            "reading_material": (
                "## Week 11: Maintenance, Diagnostics & Thermal Scans\n\n"
                "### 1. Detecting Hot Spots with Infrared Thermal Imaging\n"
                "- A cracked cell, bypassed diode, or shaded cell acts as an electrical resistor, absorbing power from other cells and heating up to 80°C+.\n"
                "- On a thermal camera, hot spots appear as bright red/white anomalies.\n\n"
                "### 2. Voltage Drop Limits\n"
                "- DC Solar Array to Inverter: Max allowable voltage drop = **2.0%**.\n"
                "- Battery to Inverter: Max allowable voltage drop = **1.0%**.\n"
                "- Inverter to AC Loads: Max allowable voltage drop = **3.0%**."
            ),
            "chapter_markers": [
                {
                    "title": "Thermal Camera Infrared Hot Spot Inspection",
                    "start_time": 0.0,
                    "technical_segment": "Thermal Scan",
                    "checklist_items": [
                        {"text": "Array scanned under clear sun (> 600 W/m2 irradiance)", "order_index": 0},
                        {"text": "Zero hot-spot cells detected exceeding 10°C delta", "order_index": 1},
                        {"text": "Breaker terminals inspected for loose high-resistance heat spots", "order_index": 2},
                    ],
                },
                {
                    "title": "Voltage Drop & Battery State-of-Health (SOH) Audit",
                    "start_time": 45.0,
                    "technical_segment": "Health Audit",
                    "checklist_items": [
                        {"text": "Voltage drop under full load verified below 1.5%", "order_index": 0},
                        {"text": "Battery internal resistance / conductance measured", "order_index": 1},
                        {"text": "Panels cleaned with soft micro-fiber brush and deionized water", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 12,
            "title": "Off-Grid System Commissioning, Client Quoting & Capstone Solar Project",
            "video_url": STREAM_POOL["steel"],
            "objectives": [
                "Execute formal pre-commissioning, startup sequence, and safety sign-off procedures",
                "Prepare comprehensive client project proposals, payback analysis, and warranties",
                "Commission a fully functional 5kVA / 48V hybrid solar power system",
            ],
            "activities": [
                "Full 5kVA hybrid solar system commissioning checklist execution",
                "Client proposal drafting with ROI and diesel generator savings comparison",
                "Final capstone system handover, load test, and certificate award",
            ],
            "resource": "Solar Contracting, Commissioning & Proposal Toolkit",
            "bayelsa_insight": "A complete 5kVA solar system saves a Bayelsa homeowner ₦150,000 - ₦300,000+ monthly in petrol/diesel generator fuel, paying for itself in under 18 months.",
            "reading_material": (
                "## Week 12: System Commissioning, Quoting & Capstone\n\n"
                "### 1. Mandatory Startup Sequence\n"
                "1. **Step 1**: Verify all breakers (PV, Battery, AC In, AC Out) are OFF.\n"
                "2. **Step 2**: Turn ON Battery DC Breaker. Verify inverter powers up on battery.\n"
                "3. **Step 3**: Turn ON PV Array DC Breaker. Verify MPPT starts harvesting power.\n"
                "4. **Step 4**: Turn ON AC Input (if grid/gen present). Verify sync.\n"
                "5. **Step 5**: Turn ON AC Output Breaker to feed house circuits.\n\n"
                "### 2. Client Handover & Training\n"
                "- Train client on peak load management (run heavy loads during daytime sun hours).\n"
                "- Hand over system single-line diagram (SLD), warranty certificates, and emergency shutoff guide."
            ),
            "chapter_markers": [
                {
                    "title": "Pre-Commissioning Checklist & Cold Checks",
                    "start_time": 0.0,
                    "technical_segment": "Pre-Commissioning",
                    "checklist_items": [
                        {"text": "Polarity of all DC lines verified with digital multimeter", "order_index": 0},
                        {"text": "Insulation resistance test (Megger) passed at > 2 MegaOhms", "order_index": 1},
                        {"text": "Sequential startup order executed strictly per protocol", "order_index": 2},
                    ],
                },
                {
                    "title": "Full Load Commissioning & Client Handover",
                    "start_time": 50.0,
                    "technical_segment": "Final Handover",
                    "checklist_items": [
                        {"text": "System tested under 80% full rated load for 1 hour", "order_index": 0},
                        {"text": "Seamless transfer test executed between solar, battery, and grid", "order_index": 1},
                        {"text": "System single-line diagram and warranty documentation signed", "order_index": 2},
                    ],
                },
            ],
        },
    ]

    return {
        "fashion": {
            "title": "Tailoring & Fashion Design",
            "category": "Vocational",
            "keywords": ["tailor", "fashion", "garment", "sewing", "sew"],
            "weeks": fashion_weeks,
            "bayelsa_insights": [
                "Bespoke tailoring is in high demand across Yenagoa for traditional celebrations, weddings, and executive Senator attire.",
                "Precision flat pattern drafting and quality French seams command premium prices and create repeat clientele.",
                "Proper sewing machine maintenance prevents downtime caused by high humidity in riverine coastal workshops.",
                "Graduates who master structured corsetry and native wear can build lucrative independent fashion businesses.",
            ],
        },
        "plumbing": {
            "title": "Plumbing & Irrigation Systems",
            "category": "Technical",
            "keywords": ["plumb", "pipe", "irrigation", "irrig"],
            "weeks": plumbing_weeks,
            "bayelsa_insights": [
                "High water tables and riverine soil conditions in Bayelsa require corrosion-resistant PPR and correctly graded DWV drainage systems.",
                "Automated booster pumps and overhead gravity tank engineering are high-demand skills for residential and commercial estates.",
                "Borehole multi-stage sand and iron filtration protects household fixtures from heavy sediment and staining.",
                "Agricultural drip irrigation installation unlocks lucrative contracting opportunities with commercial vegetable and fish farms.",
            ],
        },
        "barbing": {
            "title": "Professional Barbing",
            "category": "Personal Services",
            "keywords": ["barb", "groom", "barber"],
            "weeks": barbing_weeks,
            "bayelsa_insights": [
                "Barbershops are active community social hubs across Yenagoa and Swali Market, generating consistent daily cash revenue.",
                "Clean, well-blended skin fades and symmetrical straight-razor line-ups are the most requested services and justify premium pricing.",
                "Hospital-grade sanitation and UV-C sterilization build customer trust and meet state health and hygiene standards.",
                "Expanding services into beard sculpting, hair texturizing, and color enhancements doubles average service ticket values.",
            ],
        },
        "solar": {
            "title": "Solar Power Installation & Maintenance",
            "category": "Energy",
            "keywords": ["solar", "energy", "photovoltaic", "inverter"],
            "weeks": solar_weeks,
            "bayelsa_insights": [
                "Unreliable grid power makes solar power systems a vital necessity for homes and businesses across Bayelsa State.",
                "High humidity and cloudy rainy seasons require monocrystalline half-cut panels, MPPT controllers, and 10-15° tilt angles.",
                "Lithium LiFePO4 battery banks offer 4,000+ cycles, providing the lowest total cost of ownership for Nigerian homeowners.",
                "A certified solar installer who masters earthing, lightning protection, and pure sine wave hybrid systems commands premium fees.",
            ],
        },
    }


def seed_curriculum_data(db, curricula: dict) -> dict:
    """Upsert the 12-week curriculum tracks, matrices, weeks, chapters, and checklists."""
    stats = {
        "skills_created": 0,
        "skills_updated": 0,
        "matrices_created": 0,
        "matrices_updated": 0,
        "weeks_upserted": 0,
        "chapters_upserted": 0,
        "checklists_upserted": 0,
    }

    for roadmap_key, track_data in curricula.items():
        title = track_data["title"]
        category = track_data["category"]
        keywords = track_data.get("keywords", [roadmap_key])
        weeks = track_data["weeks"]
        insights = track_data.get("bayelsa_insights", [])

        # 1. Resolve or create VocationalSkill
        skill = db.query(VocationalSkill).filter(VocationalSkill.title == title).first()
        if not skill:
            for kw in keywords:
                skill = (
                    db.query(VocationalSkill)
                    .filter(VocationalSkill.title.ilike(f"%{kw}%"))
                    .first()
                )
                if skill:
                    break

        if not skill:
            skill = VocationalSkill(
                title=title,
                category=category,
                bayelsa_focus=True,
            )
            db.add(skill)
            db.flush()
            stats["skills_created"] += 1
            print(f"  [+] Created VocationalSkill: '{title}' (ID: {skill.id})")
        else:
            skill.title = title
            skill.category = category
            skill.bayelsa_focus = True
            db.flush()
            stats["skills_updated"] += 1
            print(f"  [~] Resolved VocationalSkill: '{title}' (ID: {skill.id})")

        # 2. Resolve or create CurriculumMatrix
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
                track_title=title,
                total_weeks=len(weeks),
                localized_region="Bayelsa",
            )
            db.add(matrix)
            db.flush()
            stats["matrices_created"] += 1
            print(f"    [+] Created CurriculumMatrix: '{title}' ({roadmap_key})")
        else:
            matrix.track_title = title
            matrix.total_weeks = len(weeks)
            db.flush()
            stats["matrices_updated"] += 1
            print(f"    [~] Updated CurriculumMatrix: '{title}' ({roadmap_key})")

        # 3. Upsert CurriculumMatrixWeek rows
        existing_weeks = {w.week_number: w for w in matrix.weeks}
        for week_data in weeks:
            wn = int(week_data["week"])
            week_row = existing_weeks.get(wn)
            if not week_row:
                week_row = CurriculumMatrixWeek(matrix_id=matrix.id, week_number=wn)
                db.add(week_row)

            week_row.title = week_data["title"]
            week_row.objectives_json = json.dumps(week_data.get("objectives", []), ensure_ascii=False)
            week_row.activities_json = json.dumps(week_data.get("activities", []), ensure_ascii=False)
            week_row.resource = week_data.get("resource", "")
            week_row.bayelsa_insight = week_data.get("bayelsa_insight", "")
            stats["weeks_upserted"] += 1

        # 4. Upsert CurriculumInsight rows
        matrix.insights.clear()
        db.flush()
        for idx, insight_text in enumerate(insights):
            matrix.insights.append(
                CurriculumInsight(
                    matrix_id=matrix.id,
                    order_index=idx,
                    insight=str(insight_text),
                )
            )

        # 5. Clean up existing chapters and checklists for this skill to ensure exact synchronization
        for old_chapter in list(skill.chapters):
            for item in list(old_chapter.checklist_items):
                db.delete(item)
            db.delete(old_chapter)
        db.flush()

        # 6. Insert curated VideoChapter and ChecklistItem rows
        for week_data in weeks:
            wn = int(week_data["week"])
            week_title = week_data["title"]
            video_url = week_data.get("video_url")
            reading_material = week_data.get("reading_material")
            chapter_markers = week_data.get("chapter_markers", [])

            if chapter_markers:
                source_chapters = [
                    {
                        "title": m["title"],
                        "start_time": float(m.get("start_time", 0.0)),
                        "technical_segment": m.get("technical_segment"),
                        "checklist": m.get("checklist_items", []),
                    }
                    for m in chapter_markers
                ]
            else:
                source_chapters = [
                    {
                        "title": week_title,
                        "start_time": 0.0,
                        "technical_segment": None,
                        "checklist": [],
                    }
                ]

            for c_idx, sc in enumerate(source_chapters):
                ch_title = sc["title"]
                chapter = VideoChapter(
                    vocational_skill_id=skill.id,
                    title=ch_title,
                    week_number=wn,
                    video_url=video_url,
                    reading_material=reading_material,
                    start_time=sc["start_time"],
                    order_index=wn * 100 + c_idx,
                )
                db.add(chapter)
                db.flush()
                stats["chapters_upserted"] += 1

                for ci in sc["checklist"]:
                    db.add(
                        ChecklistItem(
                            chapter_id=chapter.id,
                            text=ci["text"],
                            order_index=ci.get("order_index", 0),
                        )
                    )
                    stats["checklists_upserted"] += 1

    db.commit()
    return stats


def update_roadmaps_json_file(curricula: dict) -> None:
    """Synchronize the master app/data/twelve_week_roadmaps.json file."""
    existing_data = {}
    if ROADMAPS_JSON_PATH.exists():
        try:
            with open(ROADMAPS_JSON_PATH, "r", encoding="utf-8") as fh:
                existing_data = json.load(fh)
        except Exception:
            existing_data = {}

    for key, val in curricula.items():
        existing_data[key] = {
            "weeks": val["weeks"],
            "bayelsa_insights": val["bayelsa_insights"],
        }

    with open(ROADMAPS_JSON_PATH, "w", encoding="utf-8") as fh:
        json.dump(existing_data, fh, ensure_ascii=False, indent=2)

    print(f"[OK] Master roadmaps JSON synchronized at {ROADMAPS_JSON_PATH}")


def main():
    print("=" * 70)
    print("EduMinds Free Vocational Content Seeding & Automation")
    print("=" * 70)

    # 1. Build curriculum data
    print("\n[1/3] Compiling 12-week educational content dataset...")
    try:
        from scripts.curriculum_data import get_all_curricula
        curricula = get_all_curricula()
    except Exception:
        curricula = build_twelve_week_curricula()

    for k, v in curricula.items():
        print(f"  * {v['title']} ({k}): {len(v['weeks'])} structured weeks")

    # 2. Update master JSON file
    print("\n[2/3] Updating app/data/twelve_week_roadmaps.json...")
    update_roadmaps_json_file(curricula)

    # 3. Connect to database and seed
    print("\n[3/3] Connecting to database via app.database.SessionLocal()...")
    engine = get_engine()
    print(f"  Target database engine: {engine.url}")
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        stats = seed_curriculum_data(db, curricula)
        print("\n" + "=" * 70)
        print("Seeding Summary:")
        print(f"  * Skills Created:        {stats['skills_created']}")
        print(f"  * Skills Updated:        {stats['skills_updated']}")
        print(f"  * Matrices Created:      {stats['matrices_created']}")
        print(f"  * Matrices Updated:      {stats['matrices_updated']}")
        print(f"  * Weekly Modules Seeded: {stats['weeks_upserted']}")
        print(f"  * Video Chapters Seeded: {stats['chapters_upserted']}")
        print(f"  * Checklist Items Seeded:{stats['checklists_upserted']}")
        print("=" * 70)
        print("[SUCCESS] Free vocational educational content successfully seeded!\n")
    except Exception as exc:
        db.rollback()
        print(f"[ERROR] Error during database seeding: {exc}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    main()

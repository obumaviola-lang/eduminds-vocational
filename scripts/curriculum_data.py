#!/usr/bin/env python3
"""
scripts/curriculum_data.py

Master educational content dataset for EduMinds vocational learning platform.
Curates 12 weeks of high-quality, practical learning material for 8 vocational tracks:
  1. fashion     - Tailoring & Fashion Design
  2. plumbing    - Plumbing & Irrigation Systems
  3. barbing     - Professional Barbing
  4. solar       - Solar Power Installation & Maintenance
  5. welding     - Welding & Industrial Fabrication
  6. aquaculture - Sustainable Aquaculture
  7. marine      - Marine Engine Repair
  8. carpentry   - Modern Carpentry & Furniture Joinery
"""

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


def get_all_curricula() -> dict:
    """Return dictionary of all 8 vocational curricula."""
    from scripts.seed_free_curriculum import build_twelve_week_curricula
    base = build_twelve_week_curricula()

    # 5. WELDING & INDUSTRIAL FABRICATION
    welding_weeks = [
        {
            "week": 1,
            "title": "Shielded Metal Arc Welding (SMAW) Setup & Shop Safety",
            "video_url": STREAM_POOL["fun"],
            "objectives": [
                "Configure SMAW welding inverter amperage and duty cycle parameters",
                "Apply welding PPE: auto-darkening helmet (Shade 10-12), leather spats, and gloves",
                "Demonstrate correct electrical grounding clamp placement to eliminate arc blow",
            ],
            "activities": [
                "Welding workstation setup, ventilation, and fire extinguisher inspection",
                "Ground clamp positioning and workpiece cable resistance check",
                "Striking an arc: scratch-start and tapping techniques on carbon steel plate",
            ],
            "resource": "SMAW Setup & Industrial Welding Safety Handbook",
            "bayelsa_insight": "Welding in tropical, humid riverine workshops requires dry electrode storage and proper grounding to prevent electrical shock and weld porosity.",
            "reading_material": (
                "## Week 1: Shielded Metal Arc Welding (SMAW) Setup & Safety\n\n"
                "### 1. SMAW Operating Principle\n"
                "SMAW (Stick Welding) creates an electric arc between a flux-covered consumable electrode and the base metal. The heat (approx. 3,500°C - 4,000°C) melts the base metal and core wire, while the burning flux produces a shielding gas envelope and protective slag layer.\n\n"
                "### 2. Electrical Polarity Settings\n"
                "- **DCEP (Reverse Polarity)**: Electrode positive, work clamp negative. Produces deep penetration; standard for structural steel.\n"
                "- **DCEN (Straight Polarity)**: Electrode negative, work clamp positive. Faster melt rate, shallow penetration; used for thin sheet metal.\n\n"
                "### 3. Essential Safety Rules\n"
                "1. Always inspect welding leads for cracked insulation before powering up.\n"
                "2. Ensure floor is completely dry before striking an arc in swamp or jetty locations.\n"
                "3. Never look at an unshielded arc; UV radiation causes severe corneal flash burns."
            ),
            "chapter_markers": [
                {
                    "title": "Inverter Setup & Amperage Dial Calibration",
                    "start_time": 0.0,
                    "technical_segment": "Inverter Setup",
                    "checklist_items": [
                        {"text": "Amperage calibrated according to electrode diameter (30A per 1mm)", "order_index": 0},
                        {"text": "Ground clamp attached to clean bare metal surface", "order_index": 1},
                        {"text": "Auto-darkening helmet shade set to DIN 11", "order_index": 2},
                    ],
                },
                {
                    "title": "Arc Striking & Puddle Maintenance",
                    "start_time": 45.0,
                    "technical_segment": "Arc Striking",
                    "checklist_items": [
                        {"text": "Arc struck cleanly without freezing electrode to plate", "order_index": 0},
                        {"text": "Arc length maintained equal to core wire diameter (2.5-3.2 mm)", "order_index": 1},
                        {"text": "Travel angle maintained at 15 degrees drag angle", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 2,
            "title": "Electrode Selection Matrix: E6010, E6013 & E7018 Low-Hydrogen",
            "video_url": STREAM_POOL["steel"],
            "objectives": [
                "Decode AWS electrode classification numbers (e.g. E7018-H4R)",
                "Match cellulosic (E6010), rutile (E6013), and low-hydrogen (E7018) rods to applications",
                "Operate portable rod holding ovens at 120°C to prevent hydrogen embrittlement",
            ],
            "activities": [
                "Electrode identification and flux coating moisture inspection",
                "Rod oven temperature calibration and low-hydrogen storage protocol",
                "Fillet weld comparison using E6013 vs E7018 on heavy steel plate",
            ],
            "resource": "AWS Electrode Selection & Metallurgy Manual",
            "bayelsa_insight": "In Bayelsa's maritime climate (85%+ relative humidity), E7018 low-hydrogen electrodes must be stored in heated rod ovens; moist flux causes hydrogen cracking in marine structural welds.",
            "reading_material": (
                "## Week 2: Electrode Selection & Metallurgy\n\n"
                "### 1. Decoding the AWS Number (E7018)\n"
                "- **E**: Electrode.\n"
                "- **70**: Minimum Tensile Strength (70,000 psi / 480 MPa).\n"
                "- **1**: Welding Position (1 = All Positions, 2 = Flat/Horizontal only).\n"
                "- **8**: Coating & Current Type (Iron powder, low-hydrogen, DCEP/AC).\n\n"
                "### 2. Common Electrode Uses\n"
                "- **E6010 / E6011**: Cellulosic coating, aggressive forceful arc, deep penetration. Ideal for root passes on dirty or rusted pipeline steel.\n"
                "- **E6013**: Rutile coating, soft smooth arc, shallow penetration, easy slag removal. Ideal for light structural framing and thin sheet metal.\n"
                "- **E7018**: Low-hydrogen iron powder. Superior ductility and crack resistance. Mandatory for structural building columns, pressure piping, and barge hulls."
            ),
            "chapter_markers": [
                {
                    "title": "Electrode Classification & Characteristics",
                    "start_time": 0.0,
                    "technical_segment": "Electrode Types",
                    "checklist_items": [
                        {"text": "Electrode classification matched to structural base metal", "order_index": 0},
                        {"text": "E7018 rods removed from holding oven at > 100 degrees C", "order_index": 1},
                        {"text": "No cracked or missing flux coating along electrode barrel", "order_index": 2},
                    ],
                },
                {
                    "title": "Slag Removal & Bead Appearance",
                    "start_time": 45.0,
                    "technical_segment": "Bead Comparison",
                    "checklist_items": [
                        {"text": "Slag chipped cleanly with chipping hammer and wire brush", "order_index": 0},
                        {"text": "Uniform bead ripples with zero cold lap", "order_index": 1},
                        {"text": "Weld bead width approximately 2 to 3 times rod diameter", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 3,
            "title": "Joint Preparation, Beveling & Root Gap Tolerances",
            "video_url": STREAM_POOL["blazes"],
            "objectives": [
                "Prepare Butt, Lap, Tee, Corner, and Edge joint configurations",
                "Grind single-V and double-V bevels ($30^\\circ - 37.5^\\circ$) with 2 mm root face and root gap",
                "Apply tack welding sequences to control thermal expansion and angular distortion",
            ],
            "activities": [
                "Plate bevel grinding using 7-inch angle grinders and bevel gauges",
                "Root gap fit-up using calibrated 2.5 mm spacing wires",
                "Bridge tacking and penetration verification practical",
            ],
            "resource": "Welding Joint Design & Fit-up Engineering Guide",
            "bayelsa_insight": "Proper beveling and root gap alignment prevent lack-of-penetration defects, which are the #1 cause of failed weld x-rays on oil & gas support vessels in Bayelsa.",
            "reading_material": (
                "## Week 3: Joint Preparation & Beveling\n\n"
                "### 1. The Anatomy of a V-Groove Butt Joint\n"
                "- **Bevel Angle**: 30° to 37.5° on each plate (Total 60° - 75° included angle).\n"
                "- **Root Face (Land)**: 1.5 mm to 2.5 mm flat edge at bottom of bevel.\n"
                "- **Root Gap**: 2.0 mm to 3.2 mm spacing between plates (allows full root penetration).\n\n"
                "### 2. Tack Welding Protocols\n"
                "- Tacks should be 15-20 mm long and feather-ground on both ends with a 1/8-inch grinding disc so the main pass fuses seamlessly into the tack."
            ),
            "chapter_markers": [
                {
                    "title": "Bevel Grinding & Angle Verification",
                    "start_time": 0.0,
                    "technical_segment": "Beveling",
                    "checklist_items": [
                        {"text": "30-degree bevel angle verified with welding fillet gauge", "order_index": 0},
                        {"text": "2 mm root face ground even along full joint length", "order_index": 1},
                        {"text": "Rust, paint, and mill scale ground clean 25 mm back from joint", "order_index": 2},
                    ],
                },
                {
                    "title": "Fit-Up, Spacing & Feather Tacking",
                    "start_time": 50.0,
                    "technical_segment": "Fit-Up Tacking",
                    "checklist_items": [
                        {"text": "Root gap verified uniform across entire joint length", "order_index": 0},
                        {"text": "Bridge tacks placed at both ends and centre", "order_index": 1},
                        {"text": "Tack ends feather-ground for seamless root pass tie-in", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 4,
            "title": "Flat & Horizontal Fillet/Groove Welding (1G / 2G)",
            "video_url": STREAM_POOL["sintel"],
            "objectives": [
                "Execute multi-pass flat groove welds (1G) with complete root fusion",
                "Perform horizontal fillet welds (2F/2G) controlling puddle sag and undercut",
                "Execute stringer and weave bead techniques with consistent travel speed",
            ],
            "activities": [
                "1G multi-pass plate welding with E6010 root and E7018 cap",
                "2F horizontal tee-joint welding with 3-pass fillet stack",
                "Guided bend test sample extraction and bend die inspection",
            ],
            "resource": "1G/2G Structural Welding Practical Manual",
            "bayelsa_insight": "Mastering 1G and 2G positions is the prerequisite for all shipyard fabrication work at the Yenagoa Marine Jetty and Swali fabrication yards.",
            "reading_material": (
                "## Week 4: 1G & 2G Position Welding\n\n"
                "### 1. 1G Flat Position Mechanics\n"
                "- Puddle is naturally supported by gravity.\n"
                "- Maintain a **10° to 15° drag angle** in the direction of travel.\n"
                "- Keep arc tight to prevent molten slag from outrunning the puddle.\n\n"
                "### 2. 2F / 2G Horizontal Technique\n"
                "- Angle electrode **45° between plates, angled 5° to 10° upward** into the vertical wall to counteract gravity sag.\n"
                "- Use stringer beads rather than wide weaves to prevent undercut on the top plate edge."
            ),
            "chapter_markers": [
                {
                    "title": "1G Multi-Pass Root, Hot Pass & Cap",
                    "start_time": 0.0,
                    "technical_segment": "1G Welding",
                    "checklist_items": [
                        {"text": "Root pass achieves full penetration keyhole", "order_index": 0},
                        {"text": "Slag removed completely between passes with wire wheel", "order_index": 1},
                        {"text": "Cap pass reinforcement between 1.5 mm and 3.0 mm height", "order_index": 2},
                    ],
                },
                {
                    "title": "2F Horizontal Fillet Stacking",
                    "start_time": 45.0,
                    "technical_segment": "2F Fillet",
                    "checklist_items": [
                        {"text": "Upward 5-degree rod angle prevents lower bead sag", "order_index": 0},
                        {"text": "Leg lengths equal on both vertical and horizontal plates", "order_index": 1},
                        {"text": "Zero undercut along top toe of weld", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 5,
            "title": "Vertical-Up & Overhead Welding Techniques (3G / 4G)",
            "video_url": STREAM_POOL["elephants"],
            "objectives": [
                "Execute vertical-up (3G) uphill welding using triangular, zig-zag, and inverted-V weave patterns",
                "Control puddle freezing and prevent sagging/drips in overhead (4G) positions",
                "Adjust amperage downwards by 10-15% for out-of-position puddle control",
            ],
            "activities": [
                "3G vertical-up plate welding with E7018 electrode",
                "4G overhead butt joint welding with tight arc management",
                "Visual inspection and face/root bend testing on 3G test coupons",
            ],
            "resource": "3G/4G Out-of-Position Welding Handbook",
            "bayelsa_insight": "In barge repairs and offshore platforms, 80% of welds are out-of-position (vertical and overhead). Certified 3G/4G welders command top industrial daily rates.",
            "reading_material": (
                "## Week 5: Vertical-Up (3G) & Overhead (4G) Welding\n\n"
                "### 1. Vertical-Up (3G) Uphill Weave Pattern\n"
                "- Drop amperage 10-15% below flat position settings (e.g., 90A for 3.2 mm E7018).\n"
                "- Use an inverted-V or side-to-side zig-zag weave.\n"
                "- **Pause at the side walls (1 second)** to fill the toes and prevent undercut; **move quickly across the centre** to prevent high-crowned convex beads.\n\n"
                "### 2. Overhead (4G) Golden Rule\n"
                "Keep the shortest arc possible (almost touching the flux coating). Short arc voltage minimizes droplet transfer distance, using surface tension to pull metal into the joint against gravity."
            ),
            "chapter_markers": [
                {
                    "title": "3G Vertical-Up Shelf Building & Side Pause",
                    "start_time": 0.0,
                    "technical_segment": "Vertical-Up",
                    "checklist_items": [
                        {"text": "Solid shelf established at base of joint", "order_index": 0},
                        {"text": "Side pause executed to eliminate edge undercut", "order_index": 1},
                        {"text": "Flat, uniform bead contour achieved without dripping", "order_index": 2},
                    ],
                },
                {
                    "title": "4G Overhead Tight Arc & Safety Positioning",
                    "start_time": 50.0,
                    "technical_segment": "Overhead",
                    "checklist_items": [
                        {"text": "Leather spats and hood positioned to deflect falling sparks", "order_index": 0},
                        {"text": "Extremely tight arc length (< 2 mm) held consistently", "order_index": 1},
                        {"text": "Stringer bead sequence completed with zero slag traps", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 6,
            "title": "Pressure Pipe Welding Fundamentals: 5G & 6G Positions",
            "video_url": STREAM_POOL["escapes"],
            "objectives": [
                "Fit and weld carbon steel pressure pipes in 5G (fixed horizontal) and 6G (45° incline) positions",
                "Execute keyhole root passes with E6010 and low-hydrogen hot/fill passes with E7018",
                "Maintain continuous transition across overhead, vertical, and flat zones of the pipe circumference",
            ],
            "activities": [
                "Schedule 40 / 80 pipe beveling and root gap alignment with spacing bridge",
                "5G fixed-pipe root pass execution with keyhole tracking",
                "6G inclined pipe coupon welding and radiographic test preparation",
            ],
            "resource": "ASME Section IX Pipe Welding Guide",
            "bayelsa_insight": "6G pipe certification is the gold standard for pipeline and oil facility fabrication in the Niger Delta, opening career opportunities with major energy contractors.",
            "reading_material": (
                "## Week 6: Pressure Pipe Welding: 5G & 6G Positions\n\n"
                "### 1. The Pipe Quadrant Strategy (5G Position)\n"
                "When welding a fixed horizontal pipe (5G), the weld starts at the **6 o'clock bottom (overhead)**, transitions through the **3 o'clock / 9 o'clock sides (vertical-up)**, and finishes at the **12 o'clock top (flat)**.\n\n"
                "### 2. Keyhole Root Pass Control\n"
                "- Use a 3.2 mm E6010 rod pushed firmly into the root gap with DCEP.\n"
                "- Watch the keyhole opening (size of a coin edge) at all times.\n"
                "- If keyhole gets too large, drop rod angle and whip forward slightly to let puddle cool."
            ),
            "chapter_markers": [
                {
                    "title": "Pipe Beveling, Hi-Lo Fit-Up & Tacking",
                    "start_time": 0.0,
                    "technical_segment": "Pipe Fit-Up",
                    "checklist_items": [
                        {"text": "Hi-Lo misalignment checked under 1.5 mm around circumference", "order_index": 0},
                        {"text": "4 bridge tacks placed at 12, 3, 6, and 9 o'clock positions", "order_index": 1},
                        {"text": "Tack ends feathered with 1/8-inch grinding disc", "order_index": 2},
                    ],
                },
                {
                    "title": "5G Keyhole Root Pass from 6 to 12 O'Clock",
                    "start_time": 50.0,
                    "technical_segment": "5G Root Pass",
                    "checklist_items": [
                        {"text": "Keyhole maintained without blowing through", "order_index": 0},
                        {"text": "Internal root reinforcement measured at 1.5 - 2.5 mm", "order_index": 1},
                        {"text": "Complete tie-in achieved at 12 o'clock top stop", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 7,
            "title": "Gas Metal Arc Welding (GMAW / MIG) Setup & Shielding Gases",
            "video_url": STREAM_POOL["joyrides"],
            "objectives": [
                "Setup GMAW/MIG wire feed speed, voltage parameters, and drive roll tension",
                "Select shielding gas mixtures: 100% $CO_2$ vs 75/25 Argon/$CO_2$ (C25)",
                "Execute short-circuit, globular, and spray transfer modes on structural steel",
            ],
            "activities": [
                "MIG welder wire drive roll, contact tip, and gas flow meter (15-20 L/min) calibration",
                "Short-circuit transfer fillet welding on 6 mm plate",
                "Spray transfer demo on 12 mm plate with 90/10 Argon/$CO_2$",
            ],
            "resource": "GMAW (MIG/MAG) Operation & Shielding Gas Manual",
            "bayelsa_insight": "In riverbank fabrication yards, wind tents are mandatory for MIG welding; a 5 km/h breeze blows away shielding gas, causing severe internal weld porosity.",
            "reading_material": (
                "## Week 7: GMAW (MIG/MAG) Welding Setup\n\n"
                "### 1. Shielding Gas Selection\n"
                "- **75% Argon / 25% $CO_2$ (C25)**: Industry standard for mild steel. Produces smooth arc, low spatter, clean bead profile.\n"
                "- **100% $CO_2$**: Deep penetration, economical gas cost, higher spatter levels.\n"
                "- **100% Argon / Tri-Mix**: Required for aluminum and stainless steel.\n\n"
                "### 2. Voltage vs Wire Feed Speed Relationship\n"
                "- Wire Feed Speed (WFS) directly controls **Amperage / Current**.\n"
                "- Voltage dial directly controls **Arc Length & Bead Width**."
            ),
            "chapter_markers": [
                {
                    "title": "Wire Feeder Setup, Drive Rolls & Tip Sizing",
                    "start_time": 0.0,
                    "technical_segment": "MIG Feeder Setup",
                    "checklist_items": [
                        {"text": "V-groove drive rolls installed for solid steel wire (ER70S-6)", "order_index": 0},
                        {"text": "Contact tip size matched strictly to wire diameter (0.8 / 1.0 mm)", "order_index": 1},
                        {"text": "Shielding gas flow rate set to 15-18 L/min on dual-gauge regulator", "order_index": 2},
                    ],
                },
                {
                    "title": "Short-Circuit Bead Control & Gun Angle",
                    "start_time": 45.0,
                    "technical_segment": "MIG Bead Practice",
                    "checklist_items": [
                        {"text": "Crisp 'frying bacon' sizzle sound verified", "order_index": 0},
                        {"text": "Stickout maintained at 10-12 mm from contact tip to puddle", "order_index": 1},
                        {"text": "Gun push angle held at 10 to 15 degrees", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 8,
            "title": "Flux-Cored Arc Welding (FCAW) for Heavy Marine Steel & Barge Decks",
            "video_url": STREAM_POOL["fun"],
            "objectives": [
                "Differentiate self-shielded (FCAW-S) and gas-shielded dual-shield (FCAW-G) processes",
                "Setup knurled drive rolls and DCEN/DCEP polarity for high-deposition flux-cored wires",
                "Execute multi-pass heavy deck plate welds with deposition rates exceeding 5 kg/hr",
            ],
            "activities": [
                "Knurled drive roll conversion and FCAW-S wire feeding lab",
                "Heavy-plate 12 mm butt joint welding with dual-shield wire (E71T-1)",
                "Slag self-peeling inspection and deposition rate measurement",
            ],
            "resource": "FCAW Marine Structural Welding Guide",
            "bayelsa_insight": "Self-shielded flux-core (FCAW-S) is the preferred method for outdoor barge and jetty repairs in Bayelsa because wind does not blow away the internal powder shielding.",
            "reading_material": (
                "## Week 8: Flux-Cored Arc Welding (FCAW)\n\n"
                "### 1. Dual-Shield (FCAW-G) vs Self-Shielded (FCAW-S)\n"
                "- **FCAW-G (Dual Shield)**: Uses flux-cored wire PLUS external $CO_2$ shielding gas. Exceptional deposition rate (up to 7 kg/hr) and radiographic quality.\n"
                "- **FCAW-S (Innershield)**: No gas bottle needed. Flux ingredients produce full atmospheric protection; perfect for outdoor windy riverbank repairs.\n\n"
                "### 2. Knurled Drive Rolls\n"
                "Flux-core wire is a hollow tube filled with powder. Always use **knurled (toothed) drive rolls** with light tension to prevent crushing the hollow wire."
            ),
            "chapter_markers": [
                {
                    "title": "Knurled Drive Rolls & FCAW Gun Setup",
                    "start_time": 0.0,
                    "technical_segment": "FCAW Setup",
                    "checklist_items": [
                        {"text": "Knurled drive rolls installed with light tension", "order_index": 0},
                        {"text": "Correct polarity set (DCEN for self-shielded, DCEP for dual-shield)", "order_index": 1},
                        {"text": "Stickout maintained at 20-25 mm for electrical preheating", "order_index": 2},
                    ],
                },
                {
                    "title": "Heavy-Plate Multi-Pass Welds & Slag Peeling",
                    "start_time": 50.0,
                    "technical_segment": "FCAW Multi-Pass",
                    "checklist_items": [
                        {"text": "High deposition rate with minimal spatter achieved", "order_index": 0},
                        {"text": "Slag peels self-detaching from cooling bead", "order_index": 1},
                        {"text": "Zero porosity on multi-layer interpass tie-ins", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 9,
            "title": "Oxy-Fuel & Plasma Arc Cutting Methods",
            "video_url": STREAM_POOL["steel"],
            "objectives": [
                "Setup oxygen and acetylene/propane gas cylinders, flashback arrestors, and regulators",
                "Operate CNC and manual plasma arc cutters on carbon steel, stainless, and aluminum",
                "Execute clean 90° and beveled plate cuts with minimal dross/slag formation",
            ],
            "activities": [
                "Oxy-fuel leak testing with soapy water and pressure regulator setup",
                "Manual oxy-acetylene plate cutting and piercing practical on 16 mm steel",
                "Air plasma torch cutting on 10 mm marine aluminum plate",
            ],
            "resource": "Thermal Cutting & Gas Safety Engineering Manual",
            "bayelsa_insight": "Salvaging and prepping thick marine scrap steel plates from decommissioned barges is a major source of affordable raw materials for Bayelsa fabricators.",
            "reading_material": (
                "## Week 9: Oxy-Fuel & Plasma Arc Cutting\n\n"
                "### 1. Oxy-Fuel Operating Chemistry\n"
                "- Steel is preheated with fuel gas to **kindling temperature (870°C - cherry red)**.\n"
                "- High-pressure pure Oxygen stream is triggered; the iron oxidizes rapidly (burns), and the velocity blow-torch expels molten iron oxide slag.\n\n"
                "### 2. Mandatory Flashback Arrestors\n"
                "Install UL-listed **flashback arrestors on both the torch handle and the regulator outlets**. Flashback arrestors contain stainless steel sintered filters that extinguish flames and internal check valves that stop reverse gas flow."
            ),
            "chapter_markers": [
                {
                    "title": "Gas Cylinder Setup & Flashback Arrestor Check",
                    "start_time": 0.0,
                    "technical_segment": "Gas Safety",
                    "checklist_items": [
                        {"text": "Cylinders chained upright with safety caps", "order_index": 0},
                        {"text": "Flashback arrestors fitted to both torch and regulators", "order_index": 1},
                        {"text": "Acetylene pressure set strictly under 15 psi (1.0 bar)", "order_index": 2},
                    ],
                },
                {
                    "title": "Preheating, Piercing & Clean Drag Line Cutting",
                    "start_time": 45.0,
                    "technical_segment": "Cutting Execution",
                    "checklist_items": [
                        {"text": "Neutral preheat flame established without smoking", "order_index": 0},
                        {"text": "Piercing initiated with torch angled to prevent nozzle pop", "order_index": 1},
                        {"text": "Vertical drag lines with clean bottom slag release", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 10,
            "title": "Weld Quality Inspection & Non-Destructive Testing (NDT)",
            "video_url": STREAM_POOL["blazes"],
            "objectives": [
                "Conduct visual inspection (VT) according to AWS D1.1 structural welding code",
                "Perform Liquid Penetrant Testing (PT / Dye-Pen) to detect surface micro-cracks",
                "Explain Magnetic Particle (MT), Ultrasonic (UT), and Radiographic (RT) test methods",
            ],
            "activities": [
                "Visual inspection audit using bridge cam gauges to measure fillet throat and leg size",
                "3-part Dye Penetrant inspection (Cleaner, Penetrant, Developer) on welded coupons",
                "Weld defect remediation: gouging out cracks and re-welding repair procedure",
            ],
            "resource": "Weld Inspection & Non-Destructive Testing Guide",
            "bayelsa_insight": "Passing NDT inspections (Dye-Pen and X-ray) is mandatory for structural fabrication contracts with oil terminals and marine transit operators in the Niger Delta.",
            "reading_material": (
                "## Week 10: Weld Inspection & Non-Destructive Testing (NDT)\n\n"
                "### 1. The 3-Step Liquid Dye Penetrant (PT) Procedure\n"
                "1. **Cleaner/Degreaser**: Spray surface clean of all oil, slag, and moisture; wipe dry.\n"
                "2. **Red Dye Penetrant**: Apply penetrant; allow **dwell time of 15-20 minutes** for capillary action to draw dye into micro-cracks.\n"
                "3. **Wipe Clean & Apply White Developer**: Spray developer powder. Red dye bleeds out of cracks onto white background, revealing exact defect size and location."
            ),
            "chapter_markers": [
                {
                    "title": "Visual Inspection & Bridge Cam Gauge Measurement",
                    "start_time": 0.0,
                    "technical_segment": "Visual Inspection",
                    "checklist_items": [
                        {"text": "Weld throat and leg dimensions measured with bridge cam gauge", "order_index": 0},
                        {"text": "Zero porosity, cracks, or arc strikes on base metal", "order_index": 1},
                        {"text": "Undercut depth verified within code limit (< 1.0 mm)", "order_index": 2},
                    ],
                },
                {
                    "title": "Dye Penetrant Testing (PT) Execution",
                    "start_time": 45.0,
                    "technical_segment": "Dye-Pen Test",
                    "checklist_items": [
                        {"text": "Surface degreased and dried completely", "order_index": 0},
                        {"text": "Penetrant dwell time observed for full 15 minutes", "order_index": 1},
                        {"text": "Developer sprayed and inspected under white light", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 11,
            "title": "Marine Metallurgy, Aluminum TIG (GTAW) & Corrosion Control",
            "video_url": STREAM_POOL["meltdowns"],
            "objectives": [
                "Setup AC High-Frequency TIG (GTAW) welding for 5083/6061 marine-grade aluminum",
                "Clean aluminum oxide layer using AC balance and dedicated stainless steel brushes",
                "Install zinc and aluminum sacrificial anodes for galvanic corrosion protection",
            ],
            "activities": [
                "TIG inverter AC balance and high-frequency arc stabilization setup",
                "Pure argon gas flow and 100% tungsten electrode (Lanthanated/Zirconiated) balling",
                "Aluminum lap and butt joint welding on 4 mm marine plate",
            ],
            "resource": "Marine Aluminum TIG Welding & Corrosion Handbook",
            "bayelsa_insight": "High-speed passenger speedboats and patrol boats across Bayelsa waterways use marine-grade aluminum hulls. Aluminum TIG repair is a premium, high-income trade.",
            "reading_material": (
                "## Week 11: Marine Metallurgy & Aluminum TIG Welding\n\n"
                "### 1. Aluminum Oxide Challenge\n"
                "- Aluminum melts at **660°C**, but the refractory surface Aluminum Oxide ($Al_2O_3$) melts at **2,072°C**.\n"
                "- **AC (Alternating Current) TIG** solves this: The positive half-cycle cleans the oxide layer via electron bombardment (cathodic cleaning); the negative half-cycle penetrates and melts the aluminum.\n\n"
                "### 2. Galvanic Corrosion in Riverine Waters\n"
                "When dissimilar metals (steel, copper, aluminum) touch in brackish salt water, galvanic current corrodes the less noble metal. Always bolt **zinc or aluminum sacrificial anodes** to hulls to absorb corrosion."
            ),
            "chapter_markers": [
                {
                    "title": "TIG Inverter AC Balance & Tungsten Prep",
                    "start_time": 0.0,
                    "technical_segment": "TIG Aluminum Setup",
                    "checklist_items": [
                        {"text": "AC balance set to 70% penetration / 30% cleaning", "order_index": 0},
                        {"text": "Dedicated stainless brush used (never shared with steel)", "order_index": 1},
                        {"text": "100% Pure Argon shielding gas set at 12-15 L/min", "order_index": 2},
                    ],
                },
                {
                    "title": "Aluminum Puddle Initiation & Filler Rod Dipping",
                    "start_time": 50.0,
                    "technical_segment": "TIG Bead Execution",
                    "checklist_items": [
                        {"text": "Shiny mirror puddle formed before adding filler rod", "order_index": 0},
                        {"text": "ER5356 marine filler wire dipped rhythmically into puddle edge", "order_index": 1},
                        {"text": "Post-flow gas timer set to 8 seconds to protect cooling crater", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 12,
            "title": "Fabrication Blueprinting, Structural Takeoffs & Capstone Project",
            "video_url": STREAM_POOL["sintel"],
            "objectives": [
                "Interpret AWS welding symbols, welding procedure specifications (WPS), and structural drawings",
                "Calculate Bill of Materials (BOM), steel tonnage, consumable usage, and labor hours",
                "Fabricate, inspect, and certify a complete capstone structural assembly",
            ],
            "activities": [
                "Structural drawing takeoff exercise for a steel canopy frame / transit barge ramp",
                "WPS documentation and welding procedure qualification review",
                "Capstone fabrication assembly, dimensional inspection, and final NDT sign-off",
            ],
            "resource": "Industrial Fabrication Project Management & Capstone Guide",
            "bayelsa_insight": "Fabricators who can read engineering drawings, prepare accurate material takeoffs, and pass certified weld inspections can successfully run commercial fabrication yards across Bayelsa.",
            "reading_material": (
                "## Week 12: Blueprinting, Project Estimation & Capstone\n\n"
                "### 1. Interpreting AWS Welding Symbols\n"
                "- **Reference Line**: The horizontal anchor of the symbol.\n"
                "- **Arrow Side**: Symbols below reference line = weld on arrow side.\n"
                "- **Other Side**: Symbols above reference line = weld on opposite side.\n"
                "- **Tail**: Holds specification, process (e.g. SMAW), or electrode type (e.g. E7018).\n\n"
                "### 2. Capstone Project Rubric\n"
                "1. **Dimensional Accuracy (30%)**: All angles ± 0.5°, overall length ± 2 mm.\n"
                "2. **Weld Quality (40%)**: 100% Visual Inspection pass, zero cracks on Dye-Pen.\n"
                "3. **Fit-Up & Surface Finish (30%)**: Slag cleared, spatter removed, painted with zinc-chromate primer."
            ),
            "chapter_markers": [
                {
                    "title": "Blueprint Interpretation & Material Takeoffs",
                    "start_time": 0.0,
                    "technical_segment": "Blueprint BOM",
                    "checklist_items": [
                        {"text": "All welding symbols on drawing identified accurately", "order_index": 0},
                        {"text": "Steel profile cutting list and tonnage calculated", "order_index": 1},
                        {"text": "Electrode and shielding gas volume estimated with 15% margin", "order_index": 2},
                    ],
                },
                {
                    "title": "Capstone Assembly, Inspection & Primer Coating",
                    "start_time": 50.0,
                    "technical_segment": "Final Capstone",
                    "checklist_items": [
                        {"text": "Assembly squared with diagonal measurements within 2 mm", "order_index": 0},
                        {"text": "All welds passed 100% visual inspection and dye-pen testing", "order_index": 1},
                        {"text": "Zinc-rich marine primer applied over clean blasted metal", "order_index": 2},
                    ],
                },
            ],
        },
    ]

    base["welding"] = {
        "title": "Welding & Fabrication",
        "category": "Technical",
        "keywords": ["weld", "welding", "fabrication", "smaw", "mig", "tig"],
        "weeks": welding_weeks,
        "bayelsa_insights": [
            "Industrial welding and marine fabrication are cornerstone industries in Bayelsa, servicing river transit barges, pipelines, and offshore oil infrastructure.",
            "Proper low-hydrogen electrode storage in heated ovens prevents costly weld cracking in high-humidity Niger Delta environments.",
            "6G pipe welding and aluminum TIG repair certifications command the highest daily contract rates across regional fabrication yards.",
            "Mastering blueprint takeoffs and NDT quality standards allows fabricators to transition into profitable independent workshop owners.",
        ],
    }

    # 6. SUSTAINABLE AQUACULTURE & FISH FARMING
    aquaculture_weeks = [
        {
            "week": 1,
            "title": "Earthen & Tarpaulin Pond Design, Siting & Dike Construction",
            "video_url": STREAM_POOL["joyrides"],
            "objectives": [
                "Evaluate soil clay content (minimum 25-30% clay) for water retention",
                "Construct earthen dikes with 2:1 slope ratio and monks/overflow spillways",
                "Assemble heavy-duty reinforced tarpaulin and galvanized frame tank systems",
            ],
            "activities": [
                "Soil texture ribbon test and percolation rate assessment",
                "Tarpaulin frame assembly and central drain plumbing practical",
                "Agricultural lime (CaCO3) dosing calculation to neutralize acidic mangrove soils",
            ],
            "resource": "Aquaculture Pond Construction & Engineering Guide",
            "bayelsa_insight": "Acidic mangrove swamp soils (cat clays) in Bayelsa require generous agricultural liming (1,500 - 2,000 kg/ha) to raise pond soil pH and release natural nutrients.",
            "reading_material": (
                "## Week 1: Pond Design, Siting & Construction\n\n"
                "### 1. Siting Criteria for Aquaculture\n"
                "- **Water Availability**: Year-round clean, uncontaminated water source (borehole, stream, or river).\n"
                "- **Soil Quality**: Soil must contain at least 25-30% clay. Sandy soils leak water continuously, requiring expensive plastic liners.\n"
                "- **Topography**: Gently sloping land (1-2%) allows gravity drainage without expensive pumping costs.\n\n"
                "### 2. Neutralizing Acid Sulfate Soils\n"
                "In the Niger Delta, dried mangrove soils oxidize to form sulfuric acid ($pH < 4.5$). Apply **Agricultural Lime ($CaCO_3$) at 200 g/$m^2$** over the pond floor before filling with water to buffer pH."
            ),
            "chapter_markers": [
                {
                    "title": "Soil Ribbon Test & Site Topography",
                    "start_time": 0.0,
                    "technical_segment": "Soil Testing",
                    "checklist_items": [
                        {"text": "Soil forms unbroken 5 cm ribbon indicating high clay content", "order_index": 0},
                        {"text": "Pond sited above seasonal maximum flood watermark", "order_index": 1},
                        {"text": "Agricultural lime spread evenly across dry pond bottom", "order_index": 2},
                    ],
                },
                {
                    "title": "Central Drain & Overflow Standpipe Assembly",
                    "start_time": 45.0,
                    "technical_segment": "Drainage Setup",
                    "checklist_items": [
                        {"text": "Central bottom drain plumbed with PVC swivel elbow", "order_index": 0},
                        {"text": "Overflow standpipe fitted with wire mesh fish guard", "order_index": 1},
                        {"text": "Tarpaulin liner inspected for puncture-free water retention", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 2,
            "title": "Water Chemistry & Quality Management (pH, DO, NH3 & Temperature)",
            "video_url": STREAM_POOL["fun"],
            "objectives": [
                "Measure dissolved oxygen (DO > 5.0 mg/L), pH (6.5 - 8.5), and total ammonia (< 0.05 mg/L)",
                "Operate digital multiparameter water quality probes and optical DO meters",
                "Apply emergency aeration and water exchange protocols during sudden hypoxia events",
            ],
            "activities": [
                "Water testing lab using digital pH meters, DO probes, and titration reagent kits",
                "Ammonia/Nitrite/Nitrate nitrogen cycle calibration exercise",
                "Paddlewheel and venturi aerator deployment demonstration",
            ],
            "resource": "Aquaculture Water Chemistry & Quality Testing Handbook",
            "bayelsa_insight": "Warm water holds less dissolved oxygen. During hot, overcast afternoons in Yenagoa, oxygen levels plummet rapidly, making mechanical aeration vital for high stocking densities.",
            "reading_material": (
                "## Week 2: Water Chemistry & Quality Management\n\n"
                "### 1. Critical Water Quality Parameters for African Catfish\n"
                "| Parameter | Optimal Range | Lethal Limit | Corrective Action |\n"
                "| --- | --- | --- | --- |\n"
                "| Dissolved Oxygen (DO) | **5.0 - 8.0 mg/L** | < 2.0 mg/L | Run paddlewheel/blower aeration |\n"
                "| pH | **6.5 - 8.5** | < 4.5 or > 9.5 | Dose lime (raise) or exchange water (lower) |\n"
                "| Total Ammonia (TAN) | **< 0.05 mg/L** | > 0.5 mg/L | 30% immediate water exchange, stop feeding |\n"
                "| Water Temperature | **26°C - 30°C** | < 18°C or > 35°C | Provide shading thatch, adjust water depth |\n\n"
                "### 2. The Nitrogen Cycle in Ponds\n"
                "Fish excrete toxic **Un-ionized Ammonia ($NH_3$)** -> *Nitrosomonas* bacteria convert it to toxic **Nitrite ($NO_2^-$)** -> *Nitrobacter* bacteria convert it to harmless **Nitrate ($NO_3^-$)**."
            ),
            "chapter_markers": [
                {
                    "title": "Digital Probe Calibration & DO Measurement",
                    "start_time": 0.0,
                    "technical_segment": "Probe Calibration",
                    "checklist_items": [
                        {"text": "pH probe calibrated with pH 4.0 and 7.0 buffer solutions", "order_index": 0},
                        {"text": "Dissolved oxygen measured above 5.0 mg/L in early morning", "order_index": 1},
                        {"text": "Temperature recorded between 26 and 30 degrees Celsius", "order_index": 2},
                    ],
                },
                {
                    "title": "Ammonia Testing & Aerator Operation",
                    "start_time": 45.0,
                    "technical_segment": "Ammonia Remediation",
                    "checklist_items": [
                        {"text": "Un-ionized ammonia tested below 0.05 mg/L threshold", "order_index": 0},
                        {"text": "Paddlewheel aerator running during critical 2 AM - 6 AM window", "order_index": 1},
                        {"text": "Partial water exchange initiated if nitrogen levels spike", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 3,
            "title": "Biological Filtration & Recirculating Aquaculture Systems (RAS)",
            "video_url": STREAM_POOL["elephants"],
            "objectives": [
                "Design moving bed biofilm reactors (MBBR) and static submerged biofilters",
                "Calculate biofilter surface area requirements ($m^2$) per kilogram of daily feed",
                "Integrate swirl separators, mechanical drum filters, and UV sterilization lamps",
            ],
            "activities": [
                "K1/K3 bio-media maturation and biofilm colonization practical",
                "Swirl sediment trap and gravity-fed sand filter assembly",
                "Submersible air-lift pump and venturi injection loop demonstration",
            ],
            "resource": "Recirculating Aquaculture Systems (RAS) Engineering Manual",
            "bayelsa_insight": "In urban Yenagoa where land and water space are constrained, RAS and high-density tarpaulin tanks allow fish farmers to harvest 5 tons of catfish from a residential backyard.",
            "reading_material": (
                "## Week 3: Biological Filtration & RAS Technology\n\n"
                "### 1. Sizing Biofilter Media (MBBR)\n"
                "- 1 kg of 40% protein fish feed produces approximately **40 grams of Total Ammonia Nitrogen (TAN)**.\n"
                "- 1 $m^3$ of K1 bio-media provides **800 $m^2$ of protected specific surface area** for nitrifying bacteria.\n"
                "- Nitrifying bacteria consume ~0.5g TAN per $m^2$ per day at 28°C.\n"
                "- Therefore, **100 Litres of K1 media can process up to 1 kg of feed daily**.\n\n"
                "### 2. Mechanical Filtration Sequence\n"
                "Always place the mechanical filter (swirl separator or screen) **BEFORE** the biofilter. If solid fish waste enters the biofilter, heterotrophic bacteria will out-compete nitrifying bacteria and crash the system."
            ),
            "chapter_markers": [
                {
                    "title": "Swirl Separator & Solid Waste Removal",
                    "start_time": 0.0,
                    "technical_segment": "Mechanical Filter",
                    "checklist_items": [
                        {"text": "Swirl vortex removes settleable solid feces", "order_index": 0},
                        {"text": "Bottom purge valve flushed daily to remove sludge", "order_index": 1},
                        {"text": "Effluent water flows clear into biological chamber", "order_index": 2},
                    ],
                },
                {
                    "title": "MBBR Bio-Media Aeration & Nitrification",
                    "start_time": 50.0,
                    "technical_segment": "Biofilter Aeration",
                    "checklist_items": [
                        {"text": "K1 bio-media actively tumbling in full fluidised motion", "order_index": 0},
                        {"text": "Brown biofilm coating visible on internal media ribs", "order_index": 1},
                        {"text": "Alkalinity (bicarbonate) buffered to maintain pH > 7.2", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 4,
            "title": "African Catfish (Clarias gariepinus) Broodstock Selection & Conditioning",
            "video_url": STREAM_POOL["steel"],
            "objectives": [
                "Identify high-performing female and male Clarias gariepinus broodstock",
                "Assess egg maturity via cannula sampling and microscopic germinal vesicle checks",
                "Formulate high-protein (45% CP) conditioning diets enriched with Vitamin E and C",
            ],
            "activities": [
                "Broodstock sexing and anatomical examination (genital papilla inspection)",
                "Cannulation biopsy and egg diameter measurement (> 1.0 mm olive green eggs)",
                "Broodstock conditioning tank maintenance and hormone readiness staging",
            ],
            "resource": "Catfish Broodstock Management & Conditioning Handbook",
            "bayelsa_insight": "Sourcing pure-strain Clarias gariepinus broodstock from wild Niger River creeks prevents the inbreeding depression and slow growth rates that plague neglected hatcheries.",
            "reading_material": (
                "## Week 4: Broodstock Selection & Conditioning\n\n"
                "### 1. Selecting the Ideal Female Spawner\n"
                "- **Weight**: 1.5 kg to 3.0 kg (optimum egg quality and handling size).\n"
                "- **Abdomen**: Soft, swollen, and reddish around the genital pore.\n"
                "- **Egg Cannula Biopsy**: Insert sterile plastic catheter into genital opening; withdraw eggs. Mature eggs are **uniform olive green or brown, non-sticky, with diameter > 1.0 mm**.\n\n"
                "### 2. Selecting the Male\n"
                "- Look for an elongated, pointed, reddish-tipped genital papilla.\n"
                "- Male should be active, uninjured, and at least 12 months old for viable milt."
            ),
            "chapter_markers": [
                {
                    "title": "Broodstock Sexing & Physical Inspection",
                    "start_time": 0.0,
                    "technical_segment": "Sexing & Selection",
                    "checklist_items": [
                        {"text": "Female abdomen soft, distended with reddish vent", "order_index": 0},
                        {"text": "Male elongated genital papilla inspected for pink coloration", "order_index": 1},
                        {"text": "Fish weighed accurately on digital scale", "order_index": 2},
                    ],
                },
                {
                    "title": "Egg Cannulation & Maturity Grading",
                    "start_time": 45.0,
                    "technical_segment": "Egg Biopsy",
                    "checklist_items": [
                        {"text": "Cannula tube inserted smoothly without internal trauma", "order_index": 0},
                        {"text": "Sampled eggs are spherical, olive green, and uniform size", "order_index": 1},
                        {"text": "Selected spawners transferred to separate quiet holding tanks", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 5,
            "title": "Induced Spawning, Hormonal Injection & Artificial Stripping",
            "video_url": STREAM_POOL["sintel"],
            "objectives": [
                "Calculate Ovaprim / synthetic GnRHa hormone dosage ($0.5 ml/kg$ female, $0.25 ml/kg$ male)",
                "Administer intramuscular injections at 45° angle under the dorsal fin",
                "Determine latency period based on water temperature (10-12 hours at 28°C)",
            ],
            "activities": [
                "Hormone dosage calculation and sterile syringe preparation lab",
                "Intramuscular injection demonstration with towel restraint",
                "Male sacrifice, testes dissection, and saline milt solution preparation",
            ],
            "resource": "Induced Spawning & Artificial Insemination Manual",
            "bayelsa_insight": "Accurately tracking water temperature during the latency period is crucial. In Bayelsa's 28°C water, stripping exactly 10.5 hours post-injection yields 95%+ fertilization rates.",
            "reading_material": (
                "## Week 5: Induced Spawning & Hormone Induction\n\n"
                "### 1. Hormone Dosage Calculations\n"
                "- **Ovaprim (s-GnRHa + Domperidone)**: **0.5 ml per 1.0 kg female bodyweight**.\n"
                "- **Male Dosage**: 0.25 ml per 1.0 kg (or skip injection if testes are ripe).\n"
                "- Example: A 2.4 kg female receives $2.4 \\times 0.5 = \\mathbf{1.2\\text{ ml}}$ Ovaprim.\n\n"
                "### 2. Latency Period (Time from Injection to Stripping)\n"
                "$$\\text{Latency (hours)} \\approx \\frac{280}{\\text{Water Temperature (}^\\circ\\text{C)}}$$\n"
                "- At **26°C**: ~12 hours.\n"
                "- At **28°C**: **10 to 10.5 hours**.\n"
                "- At **30°C**: ~8.5 hours."
            ),
            "chapter_markers": [
                {
                    "title": "Hormone Dosage Calculation & Injection",
                    "start_time": 0.0,
                    "technical_segment": "Hormone Injection",
                    "checklist_items": [
                        {"text": "Ovaprim volume measured accurately in 1 ml tuberculin syringe", "order_index": 0},
                        {"text": "Needle inserted at 45-degree angle under dorsal fin into muscle", "order_index": 1},
                        {"text": "Injection site massaged gently to distribute hormone", "order_index": 2},
                    ],
                },
                {
                    "title": "Male Testes Extraction & Milt Solution",
                    "start_time": 45.0,
                    "technical_segment": "Milt Preparation",
                    "checklist_items": [
                        {"text": "Male humanely euthanized and white lobed testes dissected", "order_index": 0},
                        {"text": "Testes cut and milt squeezed into 0.9% sterile saline solution", "order_index": 1},
                        {"text": "Milt solution kept cool on crushed ice pack", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 6,
            "title": "Hatchery Operations, Egg Fertilization & Incubation on Kakaban Mats",
            "video_url": STREAM_POOL["blazes"],
            "objectives": [
                "Strip mature female eggs into a dry, clean plastic bowl",
                "Fertilize eggs with milt solution and activate sperm with clean water",
                "Spread adhesive fertilized eggs in a single layer on submerged kakaban mesh mats",
            ],
            "activities": [
                "Gentle manual stripping of eggs with moist towel restraint",
                "Dry fertilization technique using chicken feather for gentle mixing",
                "Incubation tray setup with continuous gentle aeration and flow-through",
            ],
            "resource": "Hatchery Egg Incubation & Larval Management Guide",
            "bayelsa_insight": "Never let eggs clump in multi-layers on incubation mats! Clumped eggs suffocate from lack of oxygen and develop fungal blooms (*Saprolegnia*) that destroy entire spawns.",
            "reading_material": (
                "## Week 6: Fertilization & Hatchery Operations\n\n"
                "### 1. The Dry Fertilization Method\n"
                "1. Strip golden-green eggs into an **absolutely dry bowl** (water prematurely closes the egg micropyle).\n"
                "2. Pour milt solution over eggs immediately.\n"
                "3. Mix gently for 60 seconds with a sterile bird feather.\n"
                "4. Add an equal volume of clean water to activate sperm motility (sperm remains active for only 90 seconds).\n\n"
                "### 2. Spreading on Kakaban Mesh\n"
                "Spread eggs evenly in a single monolayer across submerged kakaban netting. Keep incubation water at **27°C - 29°C** with gentle aeration. Eggs hatch in **20 to 24 hours**."
            ),
            "chapter_markers": [
                {
                    "title": "Egg Stripping & Dry Fertilization",
                    "start_time": 0.0,
                    "technical_segment": "Fertilization",
                    "checklist_items": [
                        {"text": "Eggs stripped smoothly without blood contamination", "order_index": 0},
                        {"text": "Milt mixed gently with feather in completely dry bowl", "order_index": 1},
                        {"text": "Clean water added to trigger rapid sperm activation", "order_index": 2},
                    ],
                },
                {
                    "title": "Kakaban Mat Spreading & Incubation Setup",
                    "start_time": 50.0,
                    "technical_segment": "Incubation Setup",
                    "checklist_items": [
                        {"text": "Eggs spread in uniform single monolayer across kakaban mesh", "order_index": 0},
                        {"text": "Gentle aeration bubblers placed under incubation frames", "order_index": 1},
                        {"text": "Unfertilized white opaque eggs siphoned out after 12 hours", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 7,
            "title": "Larval Rearing, Yolk Sac Absorption & Artemia Live Feed Weaning",
            "video_url": STREAM_POOL["escapes"],
            "objectives": [
                "Manage yolk sac absorption period (Day 1 to Day 3 post-hatch)",
                "Decapsulate and hatch brine shrimp (Artemia cysts) at 25 ppt salinity",
                "Execute the 4-times-daily live feed weaning schedule for early hatchlings",
            ],
            "activities": [
                "Hatchling siphoning and eggshell debris separation practical",
                "Artemia conical hatching bottle setup with continuous vigorous aeration",
                "Live Artemia nauplii feeding and microscopic belly-fullness check",
            ],
            "resource": "Larval Nutrition & Artemia Hatching Manual",
            "bayelsa_insight": "Feeding live, nutritious Artemia nauplii during Days 4-10 instead of dry powder boosts larval survival rates from 30% to over 85% in Niger Delta hatcheries.",
            "reading_material": (
                "## Week 7: Larval Rearing & Artemia Nutrition\n\n"
                "### 1. Post-Hatch Timeline\n"
                "- **Days 1 - 3 (Yolk Sac Stage)**: Larvae do NOT eat. They absorb endogenous yolk nutrients. Keep tanks dim and pristine.\n"
                "- **Day 4 (First Feeding / Exogenous Feed)**: Yolk is fully absorbed. Larvae search for microscopic live prey. Begin feeding **freshly hatched Artemia nauplii**.\n\n"
                "### 2. Artemia Hatching Protocol\n"
                "- **Salinity**: 25 - 30 ppt (30 g non-iodized sea salt per 1 L water).\n"
                "- **pH**: 8.0 - 8.5 (add pinch of sodium bicarbonate).\n"
                "- **Aeration**: Vigorous bottom bubbling in transparent cone-bottom bottle for **20-24 hours at 28°C** under continuous light."
            ),
            "chapter_markers": [
                {
                    "title": "Shell Removal & Tank Siphoning",
                    "start_time": 0.0,
                    "technical_segment": "Debris Siphoning",
                    "checklist_items": [
                        {"text": "Eggshells and dead larvae siphoned using 5 mm silicone tubing", "order_index": 0},
                        {"text": "Water flow maintained at gentle continuous exchange", "order_index": 1},
                        {"text": "Yolk sac absorption verified under magnifying glass", "order_index": 2},
                    ],
                },
                {
                    "title": "Artemia Hatching & First Feed Delivery",
                    "start_time": 45.0,
                    "technical_segment": "Live Feed",
                    "checklist_items": [
                        {"text": "Artemia hatched with 90%+ hatch rate in saline cone", "order_index": 0},
                        {"text": "Live orange nauplii harvested and fed 4 times daily", "order_index": 1},
                        {"text": "Orange swollen bellies confirmed across 95%+ of fry", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 8,
            "title": "Fingerling Sorting, Mechanical Grading & Cannibalism Prevention",
            "video_url": STREAM_POOL["joyrides"],
            "objectives": [
                "Identify shooter (cannibal) fingerlings and size disparity triggers",
                "Operate floating mechanical grading trays (sizes 2 mm, 3 mm, 4 mm, 6 mm)",
                "Implement strict weekly size grading schedules to maximize biomass survival",
            ],
            "activities": [
                "Mechanical grading tray sorting practical across 4 size batches",
                "Cannibal shooter removal demonstration",
                "Fingerling density optimization in nursery holding tanks",
            ],
            "resource": "Fingerling Sorting & Nursery Production Guide",
            "bayelsa_insight": "African catfish are aggressive carnivores. If you fail to grade fingerlings every 5 days in weeks 3-6, fast-growing 'shooters' will eat up to 50% of your smaller stock.",
            "reading_material": (
                "## Week 8: Fingerling Sorting & Cannibalism Control\n\n"
                "### 1. The Cannibalism Hazard\n"
                "Catfish have large mouths and aggressive predatory instincts. A fingerling just 20% larger can swallow a smaller sibling head-first, choking or consuming it.\n\n"
                "### 2. Systematic Grading Schedule\n"
                "- **Week 2 to Week 4**: Grade every **4 to 5 days**.\n"
                "- **Week 5 to Week 8**: Grade every **7 days**.\n"
                "- Use floating stainless steel bar grading boxes. Immerse box in water; small fish swim through the bars, while larger fish remain trapped for transfer to separate tanks."
            ),
            "chapter_markers": [
                {
                    "title": "Shooter Identification & Size Separation",
                    "start_time": 0.0,
                    "technical_segment": "Shooter Removal",
                    "checklist_items": [
                        {"text": "Abnormally large 'shooter' fish hand-netted immediately", "order_index": 0},
                        {"text": "Water temperature equalized between sorting tubs and destination tanks", "order_index": 1},
                        {"text": "Stress coat / salt added to sorting tubs to protect slime coat", "order_index": 2},
                    ],
                },
                {
                    "title": "Mechanical Grading Box Operation",
                    "start_time": 45.0,
                    "technical_segment": "Mechanical Sorting",
                    "checklist_items": [
                        {"text": "Bar grader floated gently without crowding fish", "order_index": 0},
                        {"text": "Uniform size batches created (Fries, Fingerlings, Post-Fingerlings)", "order_index": 1},
                        {"text": "Sorted batches stocked at recommended densities", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 9,
            "title": "Feed Formulation, Crude Protein Sizing & Local Alternative Ingredients",
            "video_url": STREAM_POOL["fun"],
            "objectives": [
                "Calculate feed Crude Protein (CP) requirements across growth stages (45% fry -> 32% finisher)",
                "Formulate balanced rations using Pearson Square with local ingredients (fishmeal, soybean, palm kernel cake)",
                "Operate single-screw floating pellet extruders and feed drying systems",
            ],
            "activities": [
                "Pearson Square feed formulation calculation lab",
                "Local ingredient milling, mixing, binding (cassava starch), and extrusion",
                "Water stability testing of extruded floating pellets (minimum 15 minutes float)",
            ],
            "resource": "Fish Feed Formulation & Local Ingredient Manual",
            "bayelsa_insight": "Feed represents 70% of total fish farming costs. Formulating high-protein feeds using locally sourced Bayelsa fishmeal, soybean meal, and palm kernel cake boosts profit margins by 40%.",
            "reading_material": (
                "## Week 9: Feed Formulation & Nutrition\n\n"
                "### 1. Protein Requirements by Growth Stage\n"
                "- **Hatchery Fry (0.1g - 1g)**: **45% - 50% Crude Protein (CP)** (0.5 mm - 0.8 mm micropellets).\n"
                "- **Fingerlings (1g - 10g)**: **42% - 45% CP** (1.5 mm - 2 mm pellets).\n"
                "- **Juveniles (10g - 100g)**: **38% - 40% CP** (3 mm - 4 mm pellets).\n"
                "- **Grow-out / Finisher (100g - 1kg+)**: **32% - 35% CP** (6 mm - 9 mm pellets).\n\n"
                "### 2. Pearson Square Formulation Example\n"
                "To blend Local Fishmeal (60% CP) with Maize Bran (10% CP) to produce a 40% CP feed:\n"
                "- Fishmeal parts = $40 - 10 = \\mathbf{30\\text{ parts}}$\n"
                "- Maize parts = $60 - 40 = \\mathbf{20\\text{ parts}}$\n"
                "- Ratio = 30/50 (60% Fishmeal) + 20/50 (40% Maize Bran)."
            ),
            "chapter_markers": [
                {
                    "title": "Pearson Square Formulation Lab",
                    "start_time": 0.0,
                    "technical_segment": "Pearson Square",
                    "checklist_items": [
                        {"text": "Crude protein percentages verified for all raw ingredients", "order_index": 0},
                        {"text": "Vitamin premix, lysine, and methionine balanced in formula", "order_index": 1},
                        {"text": "Cassava starch binder mixed at 5% for water stability", "order_index": 2},
                    ],
                },
                {
                    "title": "Extruder Operation & Pellet Float Testing",
                    "start_time": 50.0,
                    "technical_segment": "Extrusion",
                    "checklist_items": [
                        {"text": "Extruder barrel heated to expand starch and create buoyancy", "order_index": 0},
                        {"text": "Pellets float on water surface for at least 15 minutes", "order_index": 1},
                        {"text": "Pellets sun-dried or oven-dried to < 10% moisture for storage", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 10,
            "title": "Fish Pathology, Disease Diagnostics, Biosecurity & Salt Bath Treatments",
            "video_url": STREAM_POOL["meltdowns"],
            "objectives": [
                "Identify clinical signs of Columnaris, Aeromonas bacterial septicemia, and Trichodina parasites",
                "Administer therapeutic non-iodized sea salt baths (15 - 20 g/L for 10-minute dip)",
                "Implement strict hatchery and farm biosecurity protocols (footbaths, net disinfection)",
            ],
            "activities": [
                "Microscopic skin scrape and gill clip wet-mount examination for protozoans",
                "Salt bath and potassium permanganate (KMnO4) dipping treatment practical",
                "Farm quarantine and net sterilization station setup",
            ],
            "resource": "Catfish Disease Diagnostics & Biosecurity Handbook",
            "bayelsa_insight": "Routine salt baths (5g/L preventive in tanks, 20g/L dip for treatment) effectively kill external protozoan parasites in Bayelsa without using expensive antibiotics.",
            "reading_material": (
                "## Week 10: Fish Diseases & Biosecurity\n\n"
                "### 1. Common Catfish Diseases\n"
                "- **Columnaris (Cotton Mouth / Saddleback)**: Greyish-white patches around mouth and dorsal fin. Caused by poor water quality and handling stress.\n"
                "- **Aeromonas Septicemia (Red Spot / Dropsy)**: Swollen abdomen, hemorrhages on skin and fins. Caused by organic pollution.\n"
                "- **Trichodina / Costia (Protozoan Parasites)**: Excessive slime secretion, flashing against tank sides, lethargy.\n\n"
                "### 2. The Universal Salt Dip Treatment\n"
                "Dissolve **20 grams of non-iodized rock salt per 1 Litre of clean water** in a treatment tub. Dip affected fish for **5 to 10 minutes** under close observation. If fish rolls on its side, return to freshwater immediately."
            ),
            "chapter_markers": [
                {
                    "title": "Clinical Disease Identification & Gill Scrapes",
                    "start_time": 0.0,
                    "technical_segment": "Disease Diagnostics",
                    "checklist_items": [
                        {"text": "Fish skin and fins inspected for lesions, ulcers, or fin rot", "order_index": 0},
                        {"text": "Gill color checked (healthy bright cherry red vs pale brown)", "order_index": 1},
                        {"text": "Microscopic slide verified for mobile Trichodina parasites", "order_index": 2},
                    ],
                },
                {
                    "title": "Therapeutic Salt Bath & Disinfection Protocol",
                    "start_time": 45.0,
                    "technical_segment": "Salt Treatment",
                    "checklist_items": [
                        {"text": "20 g/L salt bath prepared in separate treatment tub", "order_index": 0},
                        {"text": "Fish dipped for 10 minutes with aeration", "order_index": 1},
                        {"text": "Hand nets and sampling gear soaked in disinfectant solution", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 11,
            "title": "Biomass Sampling, Feed Conversion Ratio (FCR) & Growth Tracking",
            "video_url": STREAM_POOL["sintel"],
            "objectives": [
                "Conduct random sample weigh-ins to determine average body weight (ABW) and total biomass",
                "Calculate Feed Conversion Ratio ($FCR = \\text{Total Feed Given} \\div \\text{Weight Gained}$)",
                "Adjust daily feeding rates (3% to 5% of total biomass) according to temperature and growth",
            ],
            "activities": [
                "Random cast-net sampling and batch weighing of 50 fish",
                "FCR calculation worksheet and feeding table adjustment exercise",
                "Growth chart tracking comparing actual vs benchmark growth curves",
            ],
            "resource": "Biomass Monitoring & FCR Optimization Toolkit",
            "bayelsa_insight": "A top aquaculture operator in Bayelsa targets an FCR of 1.0 - 1.2. Lowering FCR from 1.5 to 1.1 saves hundreds of thousands of Naira in feed costs per harvest cycle.",
            "reading_material": (
                "## Week 11: Biomass Sampling & FCR Calculations\n\n"
                "### 1. Biomass Calculation Formula\n"
                "- **Average Body Weight (ABW)** = Total Sample Weight (kg) ÷ Number of Sampled Fish.\n"
                "- **Total Pond Biomass** = ABW × Total Estimated Fish Count in Pond.\n"
                "- **Daily Feed Ration** = Total Biomass × Feeding Rate % (e.g. 3% for juveniles).\n\n"
                "### 2. The Feed Conversion Ratio (FCR)\n"
                "$$FCR = \\frac{\\text{Total Feed Fed (kg)}}{\\text{Total Weight Gained by Fish (kg)}}$$\n"
                "- **Excellent FCR**: 1.0 to 1.1 (1.1 kg feed yields 1 kg fish).\n"
                "- **Poor FCR**: > 1.6 (indicates overfeeding, poor feed quality, or feed sinking into sludge unconsumed)."
            ),
            "chapter_markers": [
                {
                    "title": "Sample Weighing & Average Body Weight",
                    "start_time": 0.0,
                    "technical_segment": "Biomass Sampling",
                    "checklist_items": [
                        {"text": "Random sample of 30-50 fish weighed on digital hanging scale", "order_index": 0},
                        {"text": "Average body weight (ABW) calculated accurately", "order_index": 1},
                        {"text": "Total pond biomass updated in farm management record", "order_index": 2},
                    ],
                },
                {
                    "title": "FCR Calculation & Feed Ration Adjustment",
                    "start_time": 45.0,
                    "technical_segment": "FCR Analysis",
                    "checklist_items": [
                        {"text": "FCR calculated for previous 14-day feeding cycle", "order_index": 0},
                        {"text": "Daily feed weight adjusted based on current biomass", "order_index": 1},
                        {"text": "Feeding split into morning (8 AM) and evening (6 PM) sessions", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 12,
            "title": "Harvesting, Ice-Slurry Cold Chain, Farm Economics & Market Offtake",
            "video_url": STREAM_POOL["steel"],
            "objectives": [
                "Execute stress-free pond de-watering and harvesting operations",
                "Implement ice-slurry humane chilling (1:1 ice-to-water ratio) for cold-chain transport",
                "Structure direct commercial offtake contracts with wholesale buyers at Swali and Yenagoa markets",
            ],
            "activities": [
                "Pond draining and harvest seine-netting practical",
                "Ice-slurry fish preservation and transport packing demonstration",
                "Farm business budget, profit margin calculation, and sales contract presentation",
            ],
            "resource": "Aquaculture Harvesting, Cold Chain & Farm Business Manual",
            "bayelsa_insight": "Selling live fish directly to upscale restaurants and market offtakers in Yenagoa commands 20-30% higher margins than selling through middlemen at farm gate.",
            "reading_material": (
                "## Week 12: Harvest, Cold Chain & Commercial Marketing\n\n"
                "### 1. Pre-Harvest Preparation\n"
                "- **Depuration (Purging)**: Stop feeding fish **24 to 48 hours before harvest**. This empties the gut, prevents water fouling in transport, and eliminates any muddy off-flavors.\n"
                "- **Harvest Time**: Harvest during the cool early morning (5:30 AM - 7:30 AM) to minimize thermal stress.\n\n"
                "### 2. Humane Ice-Slurry Cold Chain\n"
                "For non-live sales, plunge fish immediately into an **ice-slurry (50% crushed ice + 50% clean water at 0°C - 2°C)**. This humanely stuns the fish in seconds and stops bacterial decomposition, preserving pristine freshness for retail buyers."
            ),
            "chapter_markers": [
                {
                    "title": "Pond Purging & Early Morning Seine Harvest",
                    "start_time": 0.0,
                    "technical_segment": "Harvesting",
                    "checklist_items": [
                        {"text": "Feeding stopped 24 hours prior to harvest for gut purge", "order_index": 0},
                        {"text": "Pond drained slowly to 30 cm depth", "order_index": 1},
                        {"text": "Knotless seine net used to prevent skin abrasions", "order_index": 2},
                    ],
                },
                {
                    "title": "Ice-Slurry Preservation & Market Batch Weighing",
                    "start_time": 50.0,
                    "technical_segment": "Cold Chain & Sales",
                    "checklist_items": [
                        {"text": "Fish chilled in 0°C ice-slurry immediately upon harvest", "order_index": 0},
                        {"text": "Graded into 1 kg table-size and 2 kg+ jumbo categories", "order_index": 1},
                        {"text": "Sales invoice and profit margin balance sheet finalized", "order_index": 2},
                    ],
                },
            ],
        },
    ]

    base["aquaculture"] = {
        "title": "Sustainable Aquaculture",
        "category": "Agriculture",
        "keywords": ["aquaculture", "fish", "catfish", "fingerling", "pond"],
        "weeks": aquaculture_weeks,
        "bayelsa_insights": [
            "Aquaculture is a cornerstone economic driver in Bayelsa, with massive commercial demand for fresh and smoked African catfish.",
            "Acidic mangrove soils require proper agricultural liming and water exchange to maintain optimal pH for fast fish growth.",
            "Operating a dedicated hatchery with Artemia live feeding yields premium prices for fingerlings and post-fingerlings.",
            "Formulating high-protein feeds using local ingredients reduces operating costs by up to 40%, maximizing harvest profits.",
        ],
    }

    # 7. MARINE ENGINE REPAIR & OUTBOARD MECHANICS
    marine_weeks = [
        {
            "week": 1,
            "title": "Two-Stroke Powerhead Architecture & Compression Testing",
            "video_url": STREAM_POOL["steel"],
            "objectives": [
                "Explain the 2-stroke combustion cycle (Scavenging, Compression, Combustion, Exhaust)",
                "Perform dynamic cylinder compression tests using calibrated pressure gauges (> 100 psi target)",
                "Inspect spark plugs for color indicators (dry black carbon, wet oil, light brown tan)",
            ],
            "activities": [
                "2-stroke outboard engine (Yamaha 75HP / 40HP Enduro) tear-down orientation",
                "Cold and warm cylinder compression testing across all cylinders",
                "Spark plug gap calibration with wire feeler gauge (0.8 - 0.9 mm)",
            ],
            "resource": "Two-Stroke Outboard Powerhead & Compression Manual",
            "bayelsa_insight": "Outboard engines (Yamaha Enduro) power daily passenger transit and commercial fishing across Bayelsa waterways. Fast, accurate compression diagnostics is the #1 skill clients pay for.",
            "reading_material": (
                "## Week 1: Two-Stroke Powerhead & Compression\n\n"
                "### 1. The 2-Stroke Scavenging Cycle\n"
                "- In a 2-stroke engine, every downward stroke is a power stroke.\n"
                "- Fuel-oil mix is drawn into the sealed crankcase on piston upstroke, compressed in the crankcase as piston descends, and transferred via scavenge ports into the combustion chamber above.\n\n"
                "### 2. Compression Testing Protocol\n"
                "1. Warm engine to normal operating temperature.\n"
                "2. Remove all spark plugs and kill switch safety lanyard.\n"
                "3. Open throttle to Wide Open Throttle (WOT).\n"
                "4. Screw compression tester into cylinder 1; crank engine 5-6 full compression pulses until gauge peaks.\n"
                "- **Healthy Engine**: **110 - 130 psi**.\n"
                "- **Maximum variance between cylinders**: **Must be within 10%** (e.g. 120 psi vs 115 psi is good; 120 psi vs 90 psi indicates broken rings or scored cylinder wall)."
            ),
            "chapter_markers": [
                {
                    "title": "Cylinder Compression Test Procedure",
                    "start_time": 0.0,
                    "technical_segment": "Compression Test",
                    "checklist_items": [
                        {"text": "All spark plugs removed and throttle held at Wide Open Throttle", "order_index": 0},
                        {"text": "Compression gauge screwed tight into spark plug port", "order_index": 1},
                        {"text": "Readings recorded across all cylinders (variance < 10%)", "order_index": 2},
                    ],
                },
                {
                    "title": "Spark Plug Reading & Gap Calibration",
                    "start_time": 45.0,
                    "technical_segment": "Spark Plugs",
                    "checklist_items": [
                        {"text": "Electrode inspected for light tan brown combustion color", "order_index": 0},
                        {"text": "Gap calibrated to 0.8 mm using wire feeler gauge", "order_index": 1},
                        {"text": "Plug threads coated with marine anti-seize compound", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 2,
            "title": "Fuel Delivery Systems, Carburetor Overhaul & Float Calibration",
            "video_url": STREAM_POOL["fun"],
            "objectives": [
                "Disassemble, clean, and rebuild multi-carburetor outboard systems",
                "Clean main fuel jets, pilot idle jets, and venturi emulsion tubes using ultrasonic cleaners",
                "Calibrate float height and needle-valve seating using precision depth calipers",
            ],
            "activities": [
                "Yamaha Enduro carburetor complete disassembly and chemical soaking",
                "Jet clearing and compressed air passage blow-out",
                "Float level height measurement and needle valve vacuum seating test",
            ],
            "resource": "Marine Carburetor & Fuel Delivery Handbook",
            "bayelsa_insight": "Particulate residue and water contamination in locally sourced river transit fuel is the leading cause of outboard stalling. Installing 10-micron water-separating fuel filters fixes 90% of issues.",
            "reading_material": (
                "## Week 2: Carburetor Overhaul & Float Calibration\n\n"
                "### 1. The Carburetor Circuits\n"
                "- **Idle / Pilot Circuit**: Supplies fuel from idle to 1,500 RPM through micro-orifices.\n"
                "- **Main High-Speed Circuit**: Main jet and emulsion tube take over from 2,000 RPM to WOT.\n"
                "- **Choke / Primer Circuit**: Enriches mixture for cold starts.\n\n"
                "### 2. Float Height Calibration\n"
                "Hold carburetor body upside down so the float rests on the needle valve under its own weight.\n"
                "- Measure distance from gasket mating surface to top of float using a vernier depth gauge (typically **14.0 mm ± 0.5 mm** on Yamaha 75HP).\n"
                "- Bend the small metal tang to adjust height. Never force the plastic float arm."
            ),
            "chapter_markers": [
                {
                    "title": "Carburetor Teardown & Jet Cleaning",
                    "start_time": 0.0,
                    "technical_segment": "Carb Teardown",
                    "checklist_items": [
                        {"text": "Main jet and slow pilot jet removed with brass screwdrivers", "order_index": 0},
                        {"text": "All internal passages cleared with aerosol carb cleaner", "order_index": 1},
                        {"text": "Zero wire picks used to prevent enlarging calibrated jet orifices", "order_index": 2},
                    ],
                },
                {
                    "title": "Float Level Height & Needle Valve Seating",
                    "start_time": 50.0,
                    "technical_segment": "Float Level",
                    "checklist_items": [
                        {"text": "Float height measured parallel to carb bowl flange", "order_index": 0},
                        {"text": "Rubber needle tip inspected for wear ring or hardening", "order_index": 1},
                        {"text": "New bowl gasket fitted and torqued evenly in criss-cross pattern", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 3,
            "title": "Recoil Starters, Torsion Springs & Flywheel Pawl Mechanisms",
            "video_url": STREAM_POOL["elephants"],
            "objectives": [
                "Rebuild manual pull-cord recoil starters and spiral torsion recoil springs",
                "Service flywheel starter pawls, friction springs, and neutral-start interlock safety cables",
                "Apply anti-saline marine grease to pull-cord channels to prevent salt corrosion",
            ],
            "activities": [
                "Recoil starter disassembly and spring tension winding practical",
                "Pull-rope replacement using high-tensile 5 mm braided marine nylon cord",
                "Neutral interlock cable adjustment to prevent starting in gear",
            ],
            "resource": "Recoil Starters & Mechanical Starters Repair Guide",
            "bayelsa_insight": "In riverine passenger transport, broken pull-cords strand boats in remote creeks. Using marine-grade braided nylon cord and treating springs with anti-saline grease prevents failures.",
            "reading_material": (
                "## Week 3: Recoil Starters & Pawl Mechanics\n\n"
                "### 1. Recoil Spring Pre-Tensioning\n"
                "1. Wind the recoil spiral spring into the outer casing starting from outside in.\n"
                "2. Feed the 5 mm rope through the pulley and knot securely.\n"
                "3. Wind the pulley **3 to 4 full pre-tension revolutions** before letting the rope retract so the handle seats firmly against the engine cowl.\n\n"
                "### 2. Neutral Safety Interlock\n"
                "A mechanical lockout arm links the gearshift linkage to the recoil starter. When the engine is in Forward or Reverse gear, the interlock blocks the recoil from engaging, preventing accidental boat launches."
            ),
            "chapter_markers": [
                {
                    "title": "Recoil Spring Winding & Rope Replacement",
                    "start_time": 0.0,
                    "technical_segment": "Recoil Assembly",
                    "checklist_items": [
                        {"text": "Spiral torsion spring seated in casing with marine grease", "order_index": 0},
                        {"text": "High-tensile 5 mm marine rope pre-tensioned with 4 turns", "order_index": 1},
                        {"text": "Pull handle retracts fully and seats firmly against cowl", "order_index": 2},
                    ],
                },
                {
                    "title": "Starter Pawls & Neutral Interlock Calibration",
                    "start_time": 45.0,
                    "technical_segment": "Pawl Interlock",
                    "checklist_items": [
                        {"text": "Pawls extend outward instantly when rope is pulled", "order_index": 0},
                        {"text": "Neutral safety lockout blocks pull cord when in gear", "order_index": 1},
                        {"text": "Flywheel teeth inspected for chips or rounded edges", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 4,
            "title": "Reed Valve Assemblies, Crankcase Seals & Vacuum Leak Diagnostics",
            "video_url": STREAM_POOL["blazes"],
            "objectives": [
                "Inspect stainless steel and carbon-fiber reed valve petals for clearance (< 0.2 mm gap)",
                "Replace upper and lower crankshaft oil seals to maintain crankcase vacuum pressure",
                "Execute crankcase pressure and vacuum tests (6 psi hold test) to detect lean-out air leaks",
            ],
            "activities": [
                "Reed block removal, petal clearance inspection with feeler gauge, and flipping/replacement",
                "Crankshaft oil seal extraction and installation with seal driver tool",
                "Crankcase pressure-vacuum decay testing on assembled powerhead",
            ],
            "resource": "Reed Valves & Crankcase Sealing Engineering Manual",
            "bayelsa_insight": "A leaking lower crankshaft seal pulls water into the bottom cylinder, while an upper seal leak draws in air, leaning out the fuel mix and melting pistons in heavy-load transit runs.",
            "reading_material": (
                "## Week 4: Reed Valves & Crankcase Vacuum\n\n"
                "### 1. Reed Valve Petal Inspection\n"
                "- Reed valves are one-way check valves that allow air-fuel into the crankcase on the upstroke but seal tight on the downstroke to compress the mixture.\n"
                "- Hold reed block up to light: **Zero light gap allowed** between petal and rubber-coated cage (max clearance < 0.2 mm).\n\n"
                "### 2. Crankcase Pressure/Vacuum Testing\n"
                "Seal intake and exhaust ports with rubber block-off plates. Apply **6 psi (0.4 bar) of pressure**: Must hold for 3 minutes without dropping. Then apply **6 in-Hg vacuum**: Must hold for 3 minutes."
            ),
            "chapter_markers": [
                {
                    "title": "Reed Block Petal Clearance Inspection",
                    "start_time": 0.0,
                    "technical_segment": "Reed Valves",
                    "checklist_items": [
                        {"text": "Reed petals seal flat against cage with zero light gap", "order_index": 0},
                        {"text": "Petal stop height verified against factory specification", "order_index": 1},
                        {"text": "Reed cage rubber coating free of chips or gasoline swelling", "order_index": 2},
                    ],
                },
                {
                    "title": "Crankcase 6-PSI Pressure & Vacuum Test",
                    "start_time": 50.0,
                    "technical_segment": "Crankcase Vacuum",
                    "checklist_items": [
                        {"text": "Intake and exhaust ports blocked off with test plates", "order_index": 0},
                        {"text": "6 psi pressure holds for 3 minutes with zero decay", "order_index": 1},
                        {"text": "Upper and lower crank seals tested for bubble leaks with soapy water", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 5,
            "title": "Midsection Exhaust Housing, Swivel Bracket & Pivot Bushings",
            "video_url": STREAM_POOL["sintel"],
            "objectives": [
                "Service swivel bracket pivot shafts, upper/lower rubber motor mounts, and steering tubes",
                "Inspect exhaust megaphones, tuner tubes, and water dump passages for carbon blockages",
                "Apply high-pressure marine grease to grease nipples (zerks) to displace salt slurry",
            ],
            "activities": [
                "Swivel bracket disassembly and brass/nylon pivot bushing replacement",
                "Upper and lower motor mount damper inspection and replacement",
                "Exhaust housing descaling and water-tube grommet replacement practical",
            ],
            "resource": "Outboard Midsection & Steering Swivel Service Guide",
            "bayelsa_insight": "Operating in brackish mangrove estuaries accelerates corrosion on swivel bracket pivot pins, causing stiff steering that makes high-speed river navigation hazardous.",
            "reading_material": (
                "## Week 5: Midsection & Swivel Bracket Servicing\n\n"
                "### 1. Swivel Bracket & Steering Friction\n"
                "- The swivel bracket allows the engine to steer left/right and tilt up/down.\n"
                "- Grease every 50 operating hours with **water-resistant calcium-sulfonate marine grease** through grease zerks until fresh grease purges from both top and bottom bushings.\n\n"
                "### 2. Motor Mount Dampers\n"
                "Upper and lower rubber mounts absorb powerhead vibration. Oil and fuel leaks soften rubber mounts, causing engine shaking, transom flexing, and loss of steering control at high speeds."
            ),
            "chapter_markers": [
                {
                    "title": "Swivel Pivot Pin & Bushing Overhaul",
                    "start_time": 0.0,
                    "technical_segment": "Swivel Bracket",
                    "checklist_items": [
                        {"text": "Pivot shaft polished and checked for grooving or bend", "order_index": 0},
                        {"text": "New marine bronze/nylon bushings pressed into swivel tube", "order_index": 1},
                        {"text": "Grease zerks purged with fresh marine waterproof grease", "order_index": 2},
                    ],
                },
                {
                    "title": "Exhaust Tuner & Water Tube Grommets",
                    "start_time": 45.0,
                    "technical_segment": "Exhaust Midsection",
                    "checklist_items": [
                        {"text": "Exhaust tuner pipe cleared of hard carbon scale", "order_index": 0},
                        {"text": "Copper water tube grommets replaced to prevent cooling leaks", "order_index": 1},
                        {"text": "Motor mount damper bolts torqued to factory specifications", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 6,
            "title": "Electrical Stators, CDI Ignition Packs, Trigger Coils & Spark Timing",
            "video_url": STREAM_POOL["steel"],
            "objectives": [
                "Measure stator charging coil and trigger pulser coil resistance ($\u03a9$) using digital multimeters",
                "Test Peak Reading Voltage (DVA) from CDI switchbox output to ignition coils (> 150V DVA)",
                "Set ignition timing (BTDC) using a dynamic inductive strobe timing light at WOT",
            ],
            "activities": [
                "Stator, trigger, and ignition coil multimeter resistance and DVA test lab",
                "Direct spark gap tester verification (must jump 11 mm / 7/16\" open-air gap)",
                "Flywheel timing marks and trigger advance linkage calibration with strobe light",
            ],
            "resource": "Marine Outboard Electrical & CDI Ignition Manual",
            "bayelsa_insight": "Intermittent engine cutting out at high RPM is almost always a failing stator high-speed charge coil. Testing with a Direct Voltage Adapter (DVA) meter pinpoints the exact faulty component.",
            "reading_material": (
                "## Week 6: Outboard Ignition Systems & CDI Diagnostics\n\n"
                "### 1. Component Roles in CDI Ignition\n"
                "- **Stator Coils**: Generates high-voltage AC electricity from flywheel magnets (Low-speed coil: 0-2000 RPM; High-speed coil: 2000+ RPM).\n"
                "- **Trigger (Pulser) Coil**: Sends timing pulses as flywheel rotates.\n"
                "- **CDI (Capacitor Discharge Ignition) Unit**: Stores electricity in internal capacitors; releases pulse to ignition coil when triggered.\n"
                "- **Ignition Coil**: Steps up 200V primary pulse to **25,000V - 30,000V** secondary spark to jump spark plug gap.\n\n"
                "### 2. Direct Voltage Adapter (DVA) Testing\n"
                "Standard multimeters cannot capture micro-second ignition pulses. Use a **DVA adapter** on DC voltage mode: Stator output must exceed **150V DVA** while cranking."
            ),
            "chapter_markers": [
                {
                    "title": "Stator & Trigger Coil Multimeter Resistance Tests",
                    "start_time": 0.0,
                    "technical_segment": "Stator Testing",
                    "checklist_items": [
                        {"text": "Charge coil resistance checked within factory ohm specs", "order_index": 0},
                        {"text": "Trigger pulser resistance verified across all cylinder channels", "order_index": 1},
                        {"text": "No short-circuit to ground detected on any stator leads", "order_index": 2},
                    ],
                },
                {
                    "title": "DVA Peak Voltage & Spark Gap Verification",
                    "start_time": 50.0,
                    "technical_segment": "DVA Testing",
                    "checklist_items": [
                        {"text": "DVA meter reads > 150V DC peak on CDI output lines", "order_index": 0},
                        {"text": "Crisp blue spark jumps full 11 mm gap on spark tester", "order_index": 1},
                        {"text": "Ignition timing advanced to exact factory degrees BTDC", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 7,
            "title": "Cooling Water Pumps, Rubber Impellers, Thermostats & Salt Flushing",
            "video_url": STREAM_POOL["fun"],
            "objectives": [
                "Rebuild lower unit water pump assemblies (housing, wear plate, insert cup, and impeller)",
                "Inspect thermostats (open at 50°C - 60°C) and pressure-relief poppet bypass valves",
                "Flush salt encrustation and river silt from cooling water jackets using acid descaling solutions",
            ],
            "activities": [
                "Water pump housing teardown, stainless wear plate inspection, and impeller replacement",
                "Thermostat hot-water bath opening temperature calibration test",
                "Cooling jacket cover removal, salt descaling, and new gasket installation",
            ],
            "resource": "Marine Cooling Systems & Impeller Maintenance Handbook",
            "bayelsa_insight": "Invasive water hyacinth roots and suspended silt in the Nun River clog water-pump intake screens. Replacing rubber impellers every 6 months prevents catastrophic engine overheating.",
            "reading_material": (
                "## Week 7: Water Pumps & Cooling Systems\n\n"
                "### 1. Impeller Mechanics & Directional Vane Set\n"
                "- The flexible neoprene rubber impeller is positioned eccentrically inside a stainless steel insert cup.\n"
                "- As the driveshaft spins clockwise, the vanes flex and expand, drawing water up from the lower unit intake screens and pumping it through the powerhead water jacket.\n"
                "- **Never run an engine dry without water for even 5 seconds!** Friction will instantly melt the rubber impeller vanes.\n\n"
                "### 2. Testing the Thermostat\n"
                "Place thermostat in a pot of water with a thermometer; heat slowly. Thermostat must begin opening at **50°C (122°F)** and achieve full 3 mm valve lift at **60°C (140°F)**."
            ),
            "chapter_markers": [
                {
                    "title": "Water Pump Disassembly & Stainless Cup Inspection",
                    "start_time": 0.0,
                    "technical_segment": "Water Pump Rebuild",
                    "checklist_items": [
                        {"text": "Stainless wear plate inspected for deep grooving", "order_index": 0},
                        {"text": "Impeller drive key positioned securely in driveshaft flat", "order_index": 1},
                        {"text": "Impeller vanes rotated clockwise during housing installation", "order_index": 2},
                    ],
                },
                {
                    "title": "Thermostat Hot Water Test & Cylinder Jacket Flush",
                    "start_time": 45.0,
                    "technical_segment": "Thermostat Test",
                    "checklist_items": [
                        {"text": "Thermostat opens fully at 50 to 60 degrees Celsius", "order_index": 0},
                        {"text": "Cylinder head water jacket cleared of salt and river sand", "order_index": 1},
                        {"text": "Steady 'telltale' stream verified exiting engine cowl", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 8,
            "title": "Lower Unit Gearcase Overhaul, Dog Clutch Shimming & Pressure Sealing",
            "video_url": STREAM_POOL["elephants"],
            "objectives": [
                "Disassemble lower unit gearcases (forward gear, reverse gear, pinion, and sliding dog clutch)",
                "Calculate and set gear backlash and pinion depth using feeler gauges and dial indicators",
                "Execute gearcase pressure and vacuum seal testing (15 psi hold test) with dual lip-seals",
            ],
            "activities": [
                "Lower unit teardown using bearing pullers and spanner wrenches",
                "Dog clutch engagement edge inspection for rounded corners and popping out of gear",
                "Propeller shaft dual oil-seal replacement and pressure/vacuum testing",
            ],
            "resource": "Lower Unit Gearbox Overhaul & Shimming Manual",
            "bayelsa_insight": "Sandbars and submerged mangrove roots bend propeller shafts and tear lower unit oil seals. Water entering the gearcase turns gear oil milky, destroying expensive spiral bevel gears.",
            "reading_material": (
                "## Week 8: Lower Unit Gearcase Overhaul\n\n"
                "### 1. Dog Clutch & Bevel Gear Mechanics\n"
                "- Forward and reverse bevel gears spin continuously in opposite directions driven by the vertical pinion gear.\n"
                "- Shifting slides the hardened steel **dog clutch** along propeller shaft splines to lock into the forward or reverse gear drive dogs.\n"
                "- If shift linkage is maladjusted, dog clutch edges round off, causing the engine to violently pop out of gear under acceleration.\n\n"
                "### 2. Dual Prop-Shaft Oil Seals\n"
                "Install two back-to-back oil seals in the bearing carrier:\n"
                "- **Inner Seal**: Spring faces inward to keep gear oil in.\n"
                "- **Outer Seal**: Spring faces outward toward the propeller to keep river water out."
            ),
            "chapter_markers": [
                {
                    "title": "Gearcase Disassembly & Dog Clutch Inspection",
                    "start_time": 0.0,
                    "technical_segment": "Gearcase Teardown",
                    "checklist_items": [
                        {"text": "Prop shaft checked for runout (< 0.05 mm) on dial indicator", "order_index": 0},
                        {"text": "Dog clutch engagement teeth square with zero rounded corners", "order_index": 1},
                        {"text": "Forward and reverse gear teeth free of pitting or chips", "order_index": 2},
                    ],
                },
                {
                    "title": "Dual Seal Installation & 15-PSI Pressure Test",
                    "start_time": 50.0,
                    "technical_segment": "Gearcase Pressure",
                    "checklist_items": [
                        {"text": "Dual lip seals pressed in back-to-back with marine grease", "order_index": 0},
                        {"text": "Gearcase pressurized to 15 psi and holds for 5 minutes", "order_index": 1},
                        {"text": "High-viscosity SAE 90 GL-5 marine gear oil refilled from bottom up", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 9,
            "title": "Propeller Pitch Dynamics, Cavitation Erosion & Shear Pin Replacement",
            "video_url": STREAM_POOL["steel"],
            "objectives": [
                "Calculate propeller pitch, diameter, blade rake, and slip percentage ($10-15\\%$ target)",
                "Differentiate ventilation (air intake) from cavitation (low-pressure boiling erosion)",
                "Service rubber hub drive bushings, spline thrust washers, and cotter pins",
            ],
            "activities": [
                "Propeller pitch measurement on propeller pitch block gauge",
                "Spun rubber hub diagnostic test and hydraulic hub press replacement",
                "Blade edge filing, balancing, and anti-fouling preparation",
            ],
            "resource": "Marine Propeller Hydrodynamics & Selection Guide",
            "bayelsa_insight": "Matching propeller pitch to boat hull type (heavy wooden cargo boats vs lightweight fiberglass speedboats) saves 30% on fuel and extends engine life across Bayelsa creeks.",
            "reading_material": (
                "## Week 9: Propeller Pitch & Hydrodynamics\n\n"
                "### 1. Understanding Propeller Pitch\n"
                "- **Pitch**: The theoretical forward distance (in inches) a propeller moves in one complete 360° revolution.\n"
                "- Example: A **13-1/4 x 17** prop has a **13.25 inch diameter** and **17 inch pitch**.\n"
                "- **Rule of Thumb**: Changing pitch by **2 inches changes engine RPM by ~300 to 400 RPM** at wide open throttle.\n\n"
                "### 2. Cavitation vs Ventilation\n"
                "- **Cavitation**: Extremely low pressure on blade back causes water to boil into micro-bubbles. When bubbles collapse against metal, they blast pits into the blade surface.\n"
                "- **Ventilation**: Air from the surface or exhaust gas gets sucked into the blades, causing engine to over-rev with loss of thrust."
            ),
            "chapter_markers": [
                {
                    "title": "Propeller Pitch Sizing & WOT RPM Matching",
                    "start_time": 0.0,
                    "technical_segment": "Prop Sizing",
                    "checklist_items": [
                        {"text": "WOT RPM verified within manufacturer target (5,000 - 5,500 RPM)", "order_index": 0},
                        {"text": "Thrust washer installed in correct orientation behind prop", "order_index": 1},
                        {"text": "Splines greased with marine waterproof grease", "order_index": 2},
                    ],
                },
                {
                    "title": "Spun Hub Testing & Blade Balancing",
                    "start_time": 45.0,
                    "technical_segment": "Prop Repair",
                    "checklist_items": [
                        {"text": "Rubber shock hub tested for slippage under load", "order_index": 0},
                        {"text": "Blade edges filed smooth to eliminate cavitation burrs", "order_index": 1},
                        {"text": "Castellated prop nut secured with stainless steel cotter pin", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 10,
            "title": "Four-Stroke Outboards: Overhead Camshafts, Valve Lash & Oil Sump Systems",
            "video_url": STREAM_POOL["blazes"],
            "objectives": [
                "Explain 4-stroke marine engine lubrication (wet sump, oil pump, and filters)",
                "Adjust intake and exhaust valve clearances (valve lash) using feeler gauges",
                "Replace rubber overhead camshaft timing belts and calibrate timing alignment marks",
            ],
            "activities": [
                "4-stroke marine oil and filter change with crankcase oil inspection for fuel dilution",
                "Valve clearance measurement and adjustment on 4-stroke powerhead",
                "Timing belt tensioning and TDC alignment calibration practical",
            ],
            "resource": "Four-Stroke Marine Outboard Repair & Valve Lash Manual",
            "bayelsa_insight": "Four-stroke engines are rapidly replacing 2-strokes on long-distance Bayelsa water transit routes due to 50% better fuel economy and zero two-stroke oil mixing requirements.",
            "reading_material": (
                "## Week 10: Four-Stroke Marine Outboards\n\n"
                "### 1. Setting Valve Clearances (Valve Lash)\n"
                "1. Rotate flywheel until **Cylinder 1 is at Top Dead Centre (TDC) on the compression stroke** (both intake and exhaust valves fully closed).\n"
                "2. Slide feeler gauge between rocker arm tip and valve stem.\n"
                "- **Intake Valve Clearance**: **0.15 mm - 0.20 mm**.\n"
                "- **Exhaust Valve Clearance**: **0.20 mm - 0.25 mm**.\n"
                "3. Loosen locknut; turn adjuster screw until feeler gauge exhibits a light, smooth drag.\n\n"
                "### 2. Timing Belt Replacement\n"
                "Align flywheel **TDC mark** with cylinder block pointer, and camshaft sprocket **arrow** with cylinder head mark before sliding on new timing belt."
            ),
            "chapter_markers": [
                {
                    "title": "Valve Clearance (Lash) Adjustment",
                    "start_time": 0.0,
                    "technical_segment": "Valve Lash",
                    "checklist_items": [
                        {"text": "Piston set at exact Top Dead Centre on compression stroke", "order_index": 0},
                        {"text": "Feeler gauge shows light drag between rocker and valve stem", "order_index": 1},
                        {"text": "Locknut tightened without shifting adjuster screw", "order_index": 2},
                    ],
                },
                {
                    "title": "Camshaft Timing Belt & Oil Sump Service",
                    "start_time": 50.0,
                    "technical_segment": "Timing Belt",
                    "checklist_items": [
                        {"text": "Crankshaft and camshaft timing marks aligned exactly", "order_index": 0},
                        {"text": "Timing belt tensioner set to factory deflection (5 mm at 10 N)", "order_index": 1},
                        {"text": "10W-30 FC-W certified marine 4-stroke oil filled to dipstick mark", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 11,
            "title": "Transom Mounting, Dual-Engine Rigging & Steering Linkages",
            "video_url": STREAM_POOL["sintel"],
            "objectives": [
                "Mount outboard engines with correct anti-ventilation plate height relative to hull keel",
                "Rig dual-engine setups with stainless steel tie-bars, toe-in/toe-out alignment, and counter-rotation",
                "Install hydraulic steering cylinders, helm pumps, and purge air bubbles from hydraulic lines",
            ],
            "activities": [
                "Transom height measurement and clamp bolt installation with marine silicone sealant",
                "Dual-engine toe-in alignment measurement (1/4 inch toe-in for high-speed stability)",
                "Hydraulic steering helm bleeding and pressure relief test",
            ],
            "resource": "Outboard Rigging, Steering & Transom Installation Guide",
            "bayelsa_insight": "In Bayelsa twin-engine passenger speedboats, improper engine mounting height creates massive hull drag, wasting 40 litres of fuel daily on Yenagoa-Brass transit routes.",
            "reading_material": (
                "## Week 11: Outboard Rigging & Transom Mounting\n\n"
                "### 1. Engine Mounting Height (Anti-Ventilation Plate)\n"
                "- The anti-ventilation plate (the flat cavitation plate above the propeller) should sit **flush with or up to 25 mm (1 inch) above the bottom of the hull keel**.\n"
                "- **Too Low**: Excessive lower unit drag, bow steering, and massive water spray.\n"
                "- **Too High**: Propeller ventilates and loses grip during turns.\n\n"
                "### 2. Dual Engine Toe-In Alignment\n"
                "Set twin outboard tie-bar so the leading edge of the gearcases is **6 mm (1/4 inch) closer together than the trailing edge (toe-in)**. This creates dynamic directional stability at 40+ knots."
            ),
            "chapter_markers": [
                {
                    "title": "Transom Clamp Mounting & Height Alignment",
                    "start_time": 0.0,
                    "technical_segment": "Transom Mount",
                    "checklist_items": [
                        {"text": "Anti-ventilation plate aligned flush with bottom of boat keel", "order_index": 0},
                        {"text": "Stainless steel 1/2-inch transom bolts coated with marine sealant", "order_index": 1},
                        {"text": "Transom backup plates installed to distribute clamping force", "order_index": 2},
                    ],
                },
                {
                    "title": "Hydraulic Steering Bleeding & Twin Engine Tie-Bar",
                    "start_time": 45.0,
                    "technical_segment": "Hydraulic Steering",
                    "checklist_items": [
                        {"text": "Hydraulic helm bled with clear tubing until zero micro-bubbles remain", "order_index": 0},
                        {"text": "Twin engine tie-bar locked with 1/4-inch toe-in alignment", "order_index": 1},
                        {"text": "Dual throttle/shift control cables synchronized for equal RPM", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 12,
            "title": "Full Powerhead Overhaul, Cylinder Honing, Dyno Testing & Capstone",
            "video_url": STREAM_POOL["joyrides"],
            "objectives": [
                "Disassemble, measure, hone, and rebuild a multi-cylinder 2-stroke powerhead",
                "Measure cylinder bore taper and out-of-round using dial bore gauges (< 0.05 mm limit)",
                "Fit new pistons, rings (end-gap 0.35 mm), wrist pins, needle bearings, and torque cylinder head bolts",
            ],
            "activities": [
                "Powerhead complete teardown, degreasing, and carbon bead-blasting",
                "Cylinder wall flex-honing with 240-grit ball hone to create 45° cross-hatch pattern",
                "Piston ring end-gap fitting, powerhead assembly, and test-tank run-in sequence",
            ],
            "resource": "Master Marine Engine Overhaul & Dyno Testing Guide",
            "bayelsa_insight": "Mastering full engine rebuilding allows mechanics to establish independent marine engineering workshops at Yenagoa jetty, generating steady corporate contracts from oil companies and transit fleets.",
            "reading_material": (
                "## Week 12: Complete Powerhead Overhaul & Capstone\n\n"
                "### 1. Cylinder Honing & Cross-Hatch\n"
                "- Run a 240-grit flex-hone up and down the cylinder bore at 600 RPM with honing oil.\n"
                "- Move hone in smooth continuous strokes to produce an intersecting **45-degree cross-hatch pattern**.\n"
                "- The cross-hatch valleys retain microscopic oil films that lubricate new piston rings during break-in.\n\n"
                "### 2. Cylinder Head Bolt Torque Sequence\n"
                "Always torque cylinder head bolts in **3 progressive stages (e.g. 15 Nm -> 25 Nm -> 35 Nm)** working in an expanding spiral pattern from the center outward to prevent head warpage."
            ),
            "chapter_markers": [
                {
                    "title": "Dial Bore Gauge Measurement & Cross-Hatch Honing",
                    "start_time": 0.0,
                    "technical_segment": "Cylinder Honing",
                    "checklist_items": [
                        {"text": "Cylinder bore taper and out-of-round measured with dial bore gauge", "order_index": 0},
                        {"text": "45-degree cross-hatch pattern achieved on cylinder walls", "order_index": 1},
                        {"text": "Bore washed with hot soapy water to remove abrasive grit", "order_index": 2},
                    ],
                },
                {
                    "title": "Piston Assembly, Torque Sequence & Test Tank Run-In",
                    "start_time": 50.0,
                    "technical_segment": "Engine Run-In",
                    "checklist_items": [
                        {"text": "Piston ring end-gaps verified inside cylinder bore (0.30 - 0.40 mm)", "order_index": 0},
                        {"text": "Cylinder head bolts torqued in spiral sequence to factory spec", "order_index": 1},
                        {"text": "Engine run in test tank on 25:1 double-oil break-in mixture", "order_index": 2},
                    ],
                },
            ],
        },
    ]

    base["marine"] = {
        "title": "Marine Engine Repair",
        "category": "Technical",
        "keywords": ["marine", "engine", "outboard", "boat", "yamaha"],
        "weeks": marine_weeks,
        "bayelsa_insights": [
            "Outboard marine engines are the lifelines of Bayelsa riverine transport, connecting Yenagoa to coastal communities like Brass, Akassa, and Nembe.",
            "Water contamination in transit fuels is the #1 cause of engine stalling; mastering carburetor rebuilds and water separators solves most problems.",
            "Riverbed silt and water hyacinth wear out rubber impellers rapidly, making cooling system overhauls a steady revenue service.",
            "Skilled marine mechanics who can rebuild powerheads and lower units command high daily earnings and corporate marine fleet maintenance contracts.",
        ],
    }

    # 8. MODERN CARPENTRY & FURNITURE JOINERY
    carpentry_weeks = [
        {
            "week": 1,
            "title": "Timber Species, Grain Physics & Moisture Content Calibration",
            "video_url": STREAM_POOL["fun"],
            "objectives": [
                "Identify commercial Nigerian timber species: Iroko, Mahogany, Obeche, Teak, and Mansonia",
                "Measure timber Equilibrium Moisture Content (EMC target 10-12%) using pin-type moisture meters",
                "Differentiate plain-sawn, quarter-sawn, and rift-sawn grain shrinkage characteristics",
            ],
            "activities": [
                "Timber species grain, density, and hardness identification workshop",
                "Digital moisture meter calibration and kiln-dry vs air-dry lumber testing",
                "Rough lumber grading and face/edge squaring layout with framing square",
            ],
            "resource": "Timber Technology & Woodworking Science Handbook",
            "bayelsa_insight": "In Bayelsa's high-humidity climate (80-90% RH), unseasoned green timber shrinks and twists severely once indoor air conditioners dry the air. Using wood with 10-12% EMC prevents warped furniture.",
            "reading_material": (
                "## Week 1: Timber Species, Grain & Moisture\n\n"
                "### 1. Nigerian Commercial Timber Classes\n"
                "- **Iroko (African Teak)**: Extremely durable, dense, natural silica resists termites and marine rot. Ideal for exterior doors and heavy joinery.\n"
                "- **Mahogany (Khaya)**: Rich reddish-brown, stable, excellent workability. Premium cabinet and dining table wood.\n"
                "- **Obeche**: Soft, lightweight, creamy white, easy to carve and mold. Used for interior moldings and drawer sides.\n\n"
                "### 2. Wood Movement Principle\n"
                "Wood is hygroscopic; it expands and contracts across its width (tangential/radial) as humidity changes, but barely moves along its length. All joinery must allow for cross-grain seasonal movement."
            ),
            "chapter_markers": [
                {
                    "title": "Timber Species Identification & Grain Analysis",
                    "start_time": 0.0,
                    "technical_segment": "Wood Species",
                    "checklist_items": [
                        {"text": "Hardwood species (Iroko, Mahogany) differentiated from softwood", "order_index": 0},
                        {"text": "Quarter-sawn boards selected for wide tabletop stability", "order_index": 1},
                        {"text": "Grain direction oriented in consistent direction for planing", "order_index": 2},
                    ],
                },
                {
                    "title": "Moisture Meter Testing & Board Squaring",
                    "start_time": 45.0,
                    "technical_segment": "Moisture Testing",
                    "checklist_items": [
                        {"text": "Moisture content verified between 10% and 12% on digital meter", "order_index": 0},
                        {"text": "Board face checked for cup, bow, or twist using winding sticks", "order_index": 1},
                        {"text": "Reference face and edge marked with traditional carpenter marks", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 2,
            "title": "Hand Tool Mastery: Chisel Honing, Hand Planes & Marking Gauges",
            "video_url": STREAM_POOL["steel"],
            "objectives": [
                "Sharpen and hone bevel-edge bench chisels to razor sharpness on 1000/6000 grit waterstones",
                "Tune and adjust jack planes and smoothing planes (No. 4 / No. 5) for translucent shavings",
                "Use wheel marking gauges, mortise gauges, and try squares to layout joints to 0.1 mm precision",
            ],
            "activities": [
                "Chisel back flattening and 25° primary / 30° micro-bevel sharpening practical",
                "Hand plane sole flattening, chipbreaker tuning, and smoothing plane demonstration",
                "Precision joinery layout on four-sided squared hardwood stock",
            ],
            "resource": "Traditional Hand Tool Care & Tuning Manual",
            "bayelsa_insight": "Mastering hand planes and razor-sharp chisels allows woodworkers to produce mirror-smooth surfaces and tight joint fits without relying on electric sanders during power cuts.",
            "reading_material": (
                "## Week 2: Hand Tool Tuning & Sharpening\n\n"
                "### 1. The 2-Step Chisel Sharpening Method\n"
                "1. **Primary Bevel (25°)**: Ground on bench grinder or coarse 400-grit stone to establish the main bevel wedge.\n"
                "2. **Micro-Bevel (30°)**: Honed on 1000-grit, then polished on **6000/8000-grit waterstone** at a 5° steeper angle. A sharp tool must slice through end-grain pine with zero tear-out.\n\n"
                "### 2. Tuning the Hand Plane Chipbreaker\n"
                "Set the leading edge of the chipbreaker **0.5 mm to 1.0 mm behind the cutting edge** of the iron. This curls the wood shaving forward, breaking the chip immediately and eliminating tear-out."
            ),
            "chapter_markers": [
                {
                    "title": "Chisel Flattening & Waterstone Honing",
                    "start_time": 0.0,
                    "technical_segment": "Chisel Honing",
                    "checklist_items": [
                        {"text": "Chisel back polished mirror-flat on 6000-grit stone", "order_index": 0},
                        {"text": "30-degree micro-bevel honed and burr removed on leather strop", "order_index": 1},
                        {"text": "Chisel shaves arm hair cleanly on first pass", "order_index": 2},
                    ],
                },
                {
                    "title": "Hand Plane Tuning & Shaving Calibration",
                    "start_time": 45.0,
                    "technical_segment": "Plane Tuning",
                    "checklist_items": [
                        {"text": "Plane mouth adjusted tight for fine smoothing cuts", "order_index": 0},
                        {"text": "Lateral adjustment lever centered for equal shaving thickness", "order_index": 1},
                        {"text": "Continuous, translucent full-width shaving produced across board", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 3,
            "title": "Power Tool Safety & Precision Jigs: Table Saws, Routers & Thickness Planers",
            "video_url": STREAM_POOL["blazes"],
            "objectives": [
                "Operate table saws, circular saws, plunge routers, and surface planers with safety guards",
                "Construct zero-clearance table saw cross-cut sleds and miter box jigs",
                "Prevent kickback accidents using riving knives, push sticks, and featherboards",
            ],
            "activities": [
                "Table saw riving knife alignment and cross-cut sled construction practical",
                "Plunge router edge-profiling and dado channel cutting with guide fences",
                "Surface planer / jointer milling sequence to produce 4-side square (S4S) boards",
            ],
            "resource": "Woodworking Machinery Safety & Jig Engineering Guide",
            "bayelsa_insight": "Building precision cross-cut sleds and router jigs turns standard portable jobsite power tools into factory-precision production equipment.",
            "reading_material": (
                "## Week 3: Power Tool Safety & Precision Jigs\n\n"
                "### 1. Preventing Table Saw Kickback\n"
                "- Kickback occurs when a workpiece pinches the back rising teeth of the blade, launching the wood at 160 km/h toward the operator.\n"
                "- **Rule 1**: NEVER remove the riving knife or splitter.\n"
                "- **Rule 2**: NEVER use the rip fence and miter gauge together without a spacer block.\n"
                "- **Rule 3**: Always use push sticks when ripping boards narrower than 150 mm (6 inches).\n\n"
                "### 2. The 4-Step S4S Milling Sequence\n"
                "1. **Face 1**: Plane on Jointer to flatten.\n"
                "2. **Edge 1**: Joint on Jointer at 90° to Face 1.\n"
                "3. **Face 2**: Pass through Thickness Planer (parallel to Face 1).\n"
                "4. **Edge 2**: Rip on Table Saw (parallel to Edge 1)."
            ),
            "chapter_markers": [
                {
                    "title": "Riving Knife Alignment & Push Stick Safety",
                    "start_time": 0.0,
                    "technical_segment": "Table Saw Safety",
                    "checklist_items": [
                        {"text": "Riving knife aligned within 3 mm of saw blade teeth", "order_index": 0},
                        {"text": "Push stick and featherboard positioned before starting cut", "order_index": 1},
                        {"text": "Safety glasses and hearing protection worn", "order_index": 2},
                    ],
                },
                {
                    "title": "Cross-Cut Sled Precision & 5-Cut Squaring Method",
                    "start_time": 50.0,
                    "technical_segment": "Cross-Cut Sled",
                    "checklist_items": [
                        {"text": "Cross-cut sled runners glide smoothly in miter slots without play", "order_index": 0},
                        {"text": "5-cut squaring method verifies fence accuracy within 0.05 mm", "order_index": 1},
                        {"text": "Zero-clearance blade insert prevents bottom tear-out", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 4,
            "title": "Traditional Wood Joinery: Mortise & Tenon, Lap & Halving Joints",
            "video_url": STREAM_POOL["joyrides"],
            "objectives": [
                "Layout and cut blind, through, and haunched mortise and tenon joints",
                "Execute half-lap and cross-lap joints for structural framing and door frames",
                "Fit tenon cheeks to mortise walls with tight 0.1 mm piston-fit tolerance",
            ],
            "activities": [
                "Mortise chopping with dedicated mortise chisel and mallet",
                "Tenon cutting using Japanese pull saw (Ryoba) and tenon saw",
                "Drawbore pinning practical using split oak dowels for glue-free mechanical lock",
            ],
            "resource": "Traditional Wood Joinery & Mortise-Tenon Manual",
            "bayelsa_insight": "Mortise and tenon joinery is the gold standard for high-end solid wood doors and church pews in Bayelsa; glued joints reinforced with wooden dowels last over 50 years.",
            "reading_material": (
                "## Week 4: Mortise & Tenon Joinery\n\n"
                "### 1. The Rule of Thirds\n"
                "- The tenon thickness should be **1/3 of the total timber thickness**.\n"
                "- Example: On a 45 mm thick door rail, the tenon should be **15 mm thick**, leaving 15 mm shoulders on both sides.\n\n"
                "### 2. Drawbore Pinning\n"
                "Drill a peg hole through the mortise walls. Insert the tenon and mark the hole center. Then drill the hole in the tenon **1.5 mm offset closer to the shoulder**. Driving a tapered wooden dowel through draws the joint tight with immense mechanical clamping force."
            ),
            "chapter_markers": [
                {
                    "title": "Mortise Layout & Chisel Chopping",
                    "start_time": 0.0,
                    "technical_segment": "Mortise Chopping",
                    "checklist_items": [
                        {"text": "Mortise gauge referenced strictly from face side", "order_index": 0},
                        {"text": "Mortise walls chopped perpendicular to face using guide block", "order_index": 1},
                        {"text": "Bottom of mortise cleared clean to full depth", "order_index": 2},
                    ],
                },
                {
                    "title": "Tenon Sawing & Shoulder Fitting",
                    "start_time": 45.0,
                    "technical_segment": "Tenon Fitting",
                    "checklist_items": [
                        {"text": "Tenon cheeks sawn on the waste side of layout line", "order_index": 0},
                        {"text": "Tenon shoulders pared flush with wide bench chisel", "order_index": 1},
                        {"text": "Joint slides together under hand pressure with zero wobble", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 5,
            "title": "Precision Dovetail Joinery: Through & Half-Blind Dovetails",
            "video_url": STREAM_POOL["sintel"],
            "objectives": [
                "Layout through and half-blind dovetails using 1:6 (softwood) and 1:8 (hardwood) dovetail markers",
                "Saw pins and tails with Japanese Dozuki or western dovetail back saws",
                "Chop baselines with precision to achieve gap-free furniture corner locking",
            ],
            "activities": [
                "Through dovetail pin-and-tail layout on contrasting hardwood (Mahogany & Obeche)",
                "Dovetail baseline chopping and coping saw waste removal practical",
                "Dry-fit assembly and cross-diagonal squareness verification",
            ],
            "resource": "Dovetail Joinery & Master Cabinetmaker's Guide",
            "bayelsa_insight": "Hand-cut dovetails on jewelry boxes, executive desks, and drawer fronts are the ultimate hallmark of a master cabinetmaker, commanding top luxury furniture prices.",
            "reading_material": (
                "## Week 5: Precision Dovetail Joinery\n\n"
                "### 1. Dovetail Slope Angles\n"
                "- **Hardwoods (Mahogany, Iroko)**: **1:8 slope (~7°)**.\n"
                "- **Softwoods**: **1:6 slope (~9.5°)** for deeper mechanical grip.\n\n"
                "### 2. Tails First vs Pins First\n"
                "- Cutting **Tails First** is the standard cabinetmaking workflow: Cut and chop the tail board, then clamp the tail board onto the pin board to scribe exact pin shapes with a razor-thin marking knife."
            ),
            "chapter_markers": [
                {
                    "title": "Tail Board Layout & Precision Sawing",
                    "start_time": 0.0,
                    "technical_segment": "Dovetail Tails",
                    "checklist_items": [
                        {"text": "Dovetail slopes laid out with 1:8 template marker", "order_index": 0},
                        {"text": "Saw cuts executed directly on the knife line with Dozuki saw", "order_index": 1},
                        {"text": "Waste removed with coping saw, leaving 1 mm before baseline", "order_index": 2},
                    ],
                },
                {
                    "title": "Transferring Pins & Baseline Chopping",
                    "start_time": 45.0,
                    "technical_segment": "Dovetail Pins",
                    "checklist_items": [
                        {"text": "Tail shapes transferred to pin board with sharp marking knife", "order_index": 0},
                        {"text": "Baselines chopped back with chisel from both sides", "order_index": 1},
                        {"text": "Joint tapped together with wooden mallet with zero gap", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 6,
            "title": "Carcass Construction, Cabinet Box Framing & Dowel/Pocket Hole Systems",
            "video_url": STREAM_POOL["elephants"],
            "objectives": [
                "Construct rigid 90° cabinet carcasses using dadoes, rabbets, and dowel joinery",
                "Install face frames using pocket-hole screws and parallel bar clamps",
                "Incorporate square cabinet back panels in 6 mm routed rabbet grooves",
            ],
            "activities": [
                "Cabinet base carcass assembly using 18 mm marine plywood and hardwood face frame",
                "Pocket-hole jig calibration and screw torque testing",
                "Cabinet squaring verification using diagonal corner-to-corner measurements",
            ],
            "resource": "Cabinet Carcass Construction & Kitchen Joinery Manual",
            "bayelsa_insight": "Kitchen cabinets and wardrobe wardrobes in riverine homes must use HMR (High Moisture Resistance) marine board or solid Iroko base framing to prevent water swelling near floor levels.",
            "reading_material": (
                "## Week 6: Cabinet Carcass Construction\n\n"
                "### 1. The Power of the Back Panel\n"
                "A cabinet carcass with open sides can easily rack out of square. Installing a **6 mm plywood back panel seated in a routed 10 mm rabbet groove** permanently locks the cabinet in absolute 90° squareness.\n\n"
                "### 2. Cabinet Squaring Rule\n"
                "Measure diagonal distance from Top-Left to Bottom-Right, then Top-Right to Bottom-Left. **Both diagonal measurements must be identical to 1 mm** before driving screws or letting glue dry."
            ),
            "chapter_markers": [
                {
                    "title": "Dado & Rabbet Joint Routing",
                    "start_time": 0.0,
                    "technical_segment": "Carcass Routing",
                    "checklist_items": [
                        {"text": "Dado grooves routed to 1/3 panel thickness (6 mm depth)", "order_index": 0},
                        {"text": "Rabbet groove on rear perimeter sized for 6 mm back panel", "order_index": 1},
                        {"text": "Dry-fit confirms tight shelf support across all joints", "order_index": 2},
                    ],
                },
                {
                    "title": "Cabinet Clamping & Diagonal Squaring",
                    "start_time": 45.0,
                    "technical_segment": "Carcass Clamping",
                    "checklist_items": [
                        {"text": "Parallel bar clamps applied evenly across top and bottom", "order_index": 0},
                        {"text": "Diagonal cross-measurements verified identical", "order_index": 1},
                        {"text": "Pocket-hole face frame attached flush with carcass sides", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 7,
            "title": "Solid Panel Doors, Stile-and-Rail Construction & Weatherstripping",
            "video_url": STREAM_POOL["steel"],
            "objectives": [
                "Construct raised-panel entry doors using coped stile-and-rail joint cutters",
                "Allow floating expansion gaps (5 mm) around solid wood raised panels with Space Balls",
                "Mortise heavy-duty 4-inch ball-bearing butt hinges into door edges and jambs",
            ],
            "activities": [
                "Stile-and-rail router bit set calibration on 40 mm Iroko hardwood stock",
                "Raised panel bevel shaping on table saw / shaper with featherboards",
                "Hinge mortise routing and flush installation in door jamb",
            ],
            "resource": "Solid Wood Door & Window Frame Fabrication Guide",
            "bayelsa_insight": "Exterior solid wood doors in Bayelsa undergo intense seasonal swelling. Floating raised panels and silicone weatherstripping prevent doors from jamming during the wet season.",
            "reading_material": (
                "## Week 7: Stile-and-Rail Doors & Windows\n\n"
                "### 1. Stile-and-Rail Architecture\n"
                "- **Stiles**: Vertical frame members extending the full height of the door.\n"
                "- **Rails**: Horizontal frame members (Top, Mid/Lock, Bottom).\n"
                "- **Floating Center Panel**: Fits loosely inside 10 mm grooves routed in stiles and rails.\n\n"
                "### 2. Never Glue the Raised Panel!\n"
                "The center panel must be allowed to float freely as moisture changes. If you glue the panel to the stiles and rails, the wood will split down the center when it shrinks in dry weather."
            ),
            "chapter_markers": [
                {
                    "title": "Stile & Rail Router Milling",
                    "start_time": 0.0,
                    "technical_segment": "Stile-and-Rail",
                    "checklist_items": [
                        {"text": "Matching cope and stick router bit profiles cut cleanly", "order_index": 0},
                        {"text": "Panel groove depth verified at 10 mm along all inner edges", "order_index": 1},
                        {"text": "Stiles remain dead flat with zero twist", "order_index": 2},
                    ],
                },
                {
                    "title": "Floating Panel Assembly & Hinge Mortising",
                    "start_time": 50.0,
                    "technical_segment": "Door Assembly",
                    "checklist_items": [
                        {"text": "Rubber space-balls inserted in grooves for panel centering", "order_index": 0},
                        {"text": "Glue applied ONLY to tenon shoulders (zero glue on panel)", "order_index": 1},
                        {"text": "Ball-bearing hinges mortised flush with door edge", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 8,
            "title": "Drawer Construction, Soft-Close Ball-Bearing Slides & Hardware Fitting",
            "video_url": STREAM_POOL["fun"],
            "objectives": [
                "Construct 4-sided drawer boxes with slotted bottoms and dovetail / locking rabbet joints",
                "Install full-extension soft-close ball-bearing drawer runners with 12.7 mm clearance",
                "Mount drawer false fronts with consistent 3 mm perimeter reveal gaps",
            ],
            "activities": [
                "Dovetail drawer box assembly and 6 mm bottom slide insertion",
                "Undermount and side-mount soft-close runner installation using drawer slide jigs",
                "Drawer front alignment, handle drilling, and magnetic catch installation",
            ],
            "resource": "Drawer Engineering & Hardware Mounting Manual",
            "bayelsa_insight": "Smooth, silent soft-close drawers and perfectly aligned 3 mm reveals give custom furniture a luxury, imported feel that commands top-tier pricing.",
            "reading_material": (
                "## Week 8: Drawer Engineering & Hardware Installation\n\n"
                "### 1. Clearance Sizing for Side-Mount Slides\n"
                "- Standard side-mount ball-bearing slides require exactly **12.7 mm (1/2 inch) clearance** on each side.\n"
                "- **Drawer Box Width** = Inside Cabinet Width minus **25.4 mm (1.0 inch)**.\n"
                "- If box is 1 mm too wide, slides will bind; if 1 mm too narrow, slides will rattle.\n\n"
                "### 2. Drawer Bottom Groove\n"
                "Route a 6 mm groove in the drawer front and sides **10 mm up from the bottom edge**. Slide the bottom panel into the groove and fasten ONLY to the back rail from underneath."
            ),
            "chapter_markers": [
                {
                    "title": "Drawer Box Sizing & Slide Alignment",
                    "start_time": 0.0,
                    "technical_segment": "Drawer Box",
                    "checklist_items": [
                        {"text": "Box width sized exactly 25.4 mm narrower than cabinet opening", "order_index": 0},
                        {"text": "Drawer bottom panel seated floating inside routed groove", "order_index": 1},
                        {"text": "Box verified square across both diagonal measurements", "order_index": 2},
                    ],
                },
                {
                    "title": "Soft-Close Runner Mounting & Front Alignment",
                    "start_time": 45.0,
                    "technical_segment": "Slide Mounting",
                    "checklist_items": [
                        {"text": "Drawer slides leveled strictly parallel inside cabinet", "order_index": 0},
                        {"text": "Soft-close damping mechanism engages smoothly on full close", "order_index": 1},
                        {"text": "Drawer front reveal aligned at uniform 3 mm on all four sides", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 9,
            "title": "Solid Timber Table & Bench Construction: Figure-8 Expansion Fastening",
            "video_url": STREAM_POOL["blazes"],
            "objectives": [
                "Edge-glue wide solid wood tabletops with biscuit/dowel reinforcement and alternating growth rings",
                "Construct heavy-duty apron bases with corner stretchers and mortise-tenon leg joints",
                "Fasten wide solid tops to table aprons using Figure-8 fasteners or wooden Z-clips to allow cross-grain movement",
            ],
            "activities": [
                "Tabletop edge jointing, pipe clamping, and alternating growth ring layout",
                "Table leg mortising and apron corner bracket assembly",
                "Figure-8 desktop fastener installation with forstner bit counterbores",
            ],
            "resource": "Dining Table Engineering & Solid Top Construction Guide",
            "bayelsa_insight": "Never screw a wide solid hardwood tabletop directly to the frame! Rigid screws prevent seasonal expansion, causing expensive dining tables to crack right down the middle.",
            "reading_material": (
                "## Week 9: Solid Timber Tables & Tabletop Expansion\n\n"
                "### 1. Alternating Growth Rings\n"
                "When edge-gluing boards for a wide tabletop, alternate the growth rings (Cup Up, Cup Down, Cup Up). This cancels out warping tendencies, keeping the overall tabletop flat.\n\n"
                "### 2. Figure-8 Fasteners & Z-Clips\n"
                "- Drill shallow counterbores in top of apron with a 15 mm Forstner bit.\n"
                "- Screw one loop of Figure-8 fastener to the apron; screw the other loop to the underside of the tabletop.\n"
                "- The fastener pivots slightly as the tabletop expands and contracts with humidity changes."
            ),
            "chapter_markers": [
                {
                    "title": "Edge-Gluing & Pipe Clamp Pressure",
                    "start_time": 0.0,
                    "technical_segment": "Tabletop Gluing",
                    "checklist_items": [
                        {"text": "Board growth rings alternated (up/down/up/down)", "order_index": 0},
                        {"text": "D3/D4 waterproof PVA glue spread evenly on joint faces", "order_index": 1},
                        {"text": "Pipe clamps alternated over and under top to prevent bowing", "order_index": 2},
                    ],
                },
                {
                    "title": "Figure-8 Expansion Fasteners & Leg Rigidity",
                    "start_time": 50.0,
                    "technical_segment": "Table Fastening",
                    "checklist_items": [
                        {"text": "Figure-8 fasteners counterbored flush into apron top", "order_index": 0},
                        {"text": "Heavy-duty apron corner brackets bolted with hanger bolts", "order_index": 1},
                        {"text": "Table stands rock-solid with zero wobble under heavy load", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 10,
            "title": "Sanding Schedules, Wood Staining & Polyurethane Varnish Finishing",
            "video_url": STREAM_POOL["meltdowns"],
            "objectives": [
                "Execute systematic progressive sanding schedules (80 -> 120 -> 180 -> 240 -> 320 grit)",
                "Apply oil-based and alcohol-based wood stains with grain-raising remediation",
                "Apply hand-rubbed Danish oil and marine-grade polyurethane topcoats with zero brush marks",
            ],
            "activities": [
                "Random orbital sander operation with dust extraction and cross-grain scratch removal",
                "Water popping and wipe-on wood stain application on hardwood panels",
                "3-coat polyurethane application with wet 400-grit inter-coat de-nibbing",
            ],
            "resource": "Wood Finishing, Staining & Surface Protection Manual",
            "bayelsa_insight": "In coastal tropical air, water-resistant polyurethane and marine spar varnish protect wood from drink cup rings, hot food plates, and atmospheric moisture damage.",
            "reading_material": (
                "## Week 10: Sanding Schedules & Polyurethane Finishing\n\n"
                "### 1. The 5-Stage Sanding Rule\n"
                "- **80 Grit**: Removes mill marks, plane tracks, and heavy glue squeeze-out.\n"
                "- **120 Grit**: Erases 80-grit scratches.\n"
                "- **180 Grit**: Prepares wood for staining.\n"
                "- **240 Grit**: Final pre-finish smoothing.\n"
                "- **Rule**: Never skip more than one grit step, or lower grit scratches will remain visible under stain!\n\n"
                "### 2. De-Nibbing Between Finish Coats\n"
                "Dust in the air lands on wet polyurethane, creating rough microscopic bumps (nibs). After each coat dries (6-8 hours), lightly sand with **400-grit wet/dry paper** before applying the next coat."
            ),
            "chapter_markers": [
                {
                    "title": "Progressive Sanding & Dust Extraction",
                    "start_time": 0.0,
                    "technical_segment": "Sanding Schedule",
                    "checklist_items": [
                        {"text": "Sanded sequentially through 80, 120, 180, and 240 grit", "order_index": 0},
                        {"text": "Cross-grain scratches inspected under low-angle inspection light", "order_index": 1},
                        {"text": "Tack cloth used to remove 100% of fine sanding dust", "order_index": 2},
                    ],
                },
                {
                    "title": "Wipe-On Polyurethane & Inter-Coat De-Nibbing",
                    "start_time": 45.0,
                    "technical_segment": "Polyurethane Finish",
                    "checklist_items": [
                        {"text": "Polyurethane diluted 50/50 with mineral spirits for wipe-on application", "order_index": 0},
                        {"text": "Inter-coat sanding completed with 400-grit paper to remove nibs", "order_index": 1},
                        {"text": "Final topcoat dries glass-smooth with deep optical clarity", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 11,
            "title": "Wood Decay Remediation, Termite Treatment & Anti-Fungal Sealing",
            "video_url": STREAM_POOL["joyrides"],
            "objectives": [
                "Identify dry-rot (*Serpula lacrymans*), wet-rot, and subterranean termite infestations",
                "Apply chemical borate wood preservatives and copper naphthenate deep penetrants",
                "Stabilize punky, rotted wood sections using two-part penetrating epoxy consolidants",
            ],
            "activities": [
                "Termite damage inspection and moisture intrusion mapping on door frames",
                "Borate chemical treatment application on structural roof trusses and floor studs",
                "Two-part epoxy wood paste mixing, sculpting, and flush paring demonstration",
            ],
            "resource": "Timber Preservation & Termite Remediation Handbook",
            "bayelsa_insight": "Termites and wood-decay fungi thrive in Bayelsa's warm damp soil. Treating all structural timber base plates with copper naphthenate or borates prevents costly building structural failure.",
            "reading_material": (
                "## Week 11: Wood Decay & Termite Remediation\n\n"
                "### 1. Subterranean Termite Prevention\n"
                "- Termites travel from damp soil through mud tubes into structural wood.\n"
                "- Treat all ground-contact wood with **Copper Naphthenate (green preservative)** or **Disodium Octaborate Tetrahydrate (DOT)**.\n"
                "- Maintain a 150 mm physical separation between exterior soil/mulch and bottom of wooden door jambs.\n\n"
                "### 2. Two-Part Epoxy Wood Restoration\n"
                "1. Scrape away soft rotted wood until firm sound fibers appear.\n"
                "2. Saturate area with **Liquid Epoxy Consolidant** to harden spongy fibers.\n"
                "3. Fill void with **Structural Epoxy Wood Putty**; sculpt slightly proud of surface, then sand/chisel flush once cured (24 hours)."
            ),
            "chapter_markers": [
                {
                    "title": "Termite Damage Inspection & Borate Treatment",
                    "start_time": 0.0,
                    "technical_segment": "Termite Treatment",
                    "checklist_items": [
                        {"text": "Termite mud tunnels cleared and wood probed for hollow channels", "order_index": 0},
                        {"text": "Borate chemical solution brushed deeply into end-grain fibers", "order_index": 1},
                        {"text": "Ground contact isolation barrier established", "order_index": 2},
                    ],
                },
                {
                    "title": "Two-Part Epoxy Consolidant & Putty Sculpting",
                    "start_time": 50.0,
                    "technical_segment": "Epoxy Restoration",
                    "checklist_items": [
                        {"text": "Liquid epoxy consolidant soaked into fragile wood fibers", "order_index": 0},
                        {"text": "Two-part epoxy paste sculpted to match original profile", "order_index": 1},
                        {"text": "Cured epoxy sanded flush and sealed with exterior primer", "order_index": 2},
                    ],
                },
            ],
        },
        {
            "week": 12,
            "title": "Workshop Job Costing, Client Estimations, CAD/SketchUp & Capstone Joinery",
            "video_url": STREAM_POOL["sintel"],
            "objectives": [
                "Model 3D furniture designs in CAD / SketchUp to generate accurate cut lists and waste factors",
                "Calculate Board Feet ($BF = \\frac{T \\times W \\times L}{144}$), hardware costs, and workshop overheads",
                "Fabricate, finish, and present a master capstone furniture piece",
            ],
            "activities": [
                "3D furniture modeling and automated cut list generation in SketchUp",
                "Board-foot lumber estimation and formal client quotation preparation",
                "Final capstone furniture piece inspection, photography, and exhibition",
            ],
            "resource": "Carpentry Business Management, CAD & Capstone Portfolio Manual",
            "bayelsa_insight": "Master carpenters who provide 3D visual models and detailed itemized quotes win high-budget contracts for residential villas, hotels, and corporate executive suites across the Niger Delta.",
            "reading_material": (
                "## Week 12: Workshop Costing, CAD & Capstone\n\n"
                "### 1. The Board Foot (BF) Formula\n"
                "Lumber in Nigeria is sold by the Board Foot (or standard 2x4x12, 1x12x12 planks):\n"
                "$$\\text{Board Feet (BF)} = \\frac{\\text{Thickness (inches)} \\times \\text{Width (inches)} \\times \\text{Length (inches)}}{144}$$\n"
                "- Example: An Iroko plank measuring 2 inches thick, 12 inches wide, and 120 inches (10 ft) long = $\\frac{2 \\times 12 \\times 120}{144} = \\mathbf{20\\text{ Board Feet}}$.\n\n"
                "### 2. Job Costing Formula\n"
                "- **Total Project Cost** = (Lumber Cost + 15% Waste) + Hardware (slides, hinges, screws) + Finishing Supplies + Labor Hours + 25% Workshop Overhead (power, rent, tooling).\n"
                "- **Client Quote** = Total Project Cost × 1.35 (35% Net Profit Margin)."
            ),
            "chapter_markers": [
                {
                    "title": "SketchUp 3D Modeling & Cut List Generation",
                    "start_time": 0.0,
                    "technical_segment": "CAD Modeling",
                    "checklist_items": [
                        {"text": "3D model constructed with exact joint thicknesses", "order_index": 0},
                        {"text": "Cut list generated with 15% lumber waste factor", "order_index": 1},
                        {"text": "Board feet volume calculated and costed with current market prices", "order_index": 2},
                    ],
                },
                {
                    "title": "Capstone Masterpiece Inspection & Portfolio Review",
                    "start_time": 50.0,
                    "technical_segment": "Masterpiece Capstone",
                    "checklist_items": [
                        {"text": "All joints tight with zero gaps or visible filler", "order_index": 0},
                        {"text": "Finish is glass-smooth with consistent sheen across all surfaces", "order_index": 1},
                        {"text": "Client handover documentation and care guide presented", "order_index": 2},
                    ],
                },
            ],
        },
    ]

    base["carpentry"] = {
        "title": "Modern Carpentry & Furniture Joinery",
        "category": "Vocational",
        "keywords": ["carpentry", "furniture", "wood", "joinery", "woodworking"],
        "weeks": carpentry_weeks,
        "bayelsa_insights": [
            "Modern furniture and bespoke interior joinery are booming industries in Yenagoa as new residential estates and hotels expand.",
            "Using seasoned lumber with 10-12% moisture content prevents furniture from warping in high-humidity Niger Delta air.",
            "Mastering dovetail drawers, floating raised panels, and smooth polyurethane finishing allows craftsmen to charge premium prices.",
            "Combining 3D computer design with accurate job costing enables carpenters to scale into high-volume commercial furniture manufacturers.",
        ],
    }

    return base


import type { StudyModuleData } from './types'

export const WELDING_STUDY_MODULES: StudyModuleData[] = [
  {
    id: 'welding-week-1',
    trackSlug: 'welding',
    skillId: 3,
    weekNumber: 1,
    title: 'Hot Work Safety, PPE & SMAW Arc Striking Fundamentals',
    subtitle: 'Welding helmet shade 10-12, fire watch, inverter transformer duty cycles, E6013 electrode striking (tap vs scratch), and arc gap.',
    estimatedReadTimeMinutes: 28,
    heroImageUrl: '/images/welding/week1_arc_striking.jpg',
    heroImageCaption: 'SMAW Shielded Metal Arc Welding Setup: Inverter power source, electrode holder, ground clamp, and E6013 rod.',
    videoDuration: '16:20',
    videoTimestamps: [
      { timestamp: '00:00', title: 'Hot Work Safety & Fire Watch Regulations', seconds: 0, description: 'UV radiation protection, leather PPE, and combustible material clearance.' },
      { timestamp: '04:10', title: 'Inverter Welding Machine Setup & Duty Cycle', seconds: 250, description: 'Amperage calibration, DCEP vs DCEN polarity, and duty cycle limits.' },
      { timestamp: '08:30', title: 'Electrode Classification (AWS E6013 / E7018)', seconds: 510, description: 'Tensile strength, position rating, flux coating, and low-hydrogen storage.' },
      { timestamp: '12:45', title: 'Arc Striking Techniques (Tap vs Scratch)', seconds: 765, description: 'Maintaining 3mm arc length and preventing rod sticking.' },
    ],
    overview:
      'Welding and structural metal fabrication are foundational industrial trades across the marine, energy, and construction sectors of Bayelsa State. This module teaches hot-work safety, welding machine duty cycle calibration, electrode classification, and flawless SMAW arc striking.',
    keyTakeaways: [
      'Always wear auto-darkening shade 10-12 helmets, split-cowhide leather gauntlet gloves, and flame-resistant jackets.',
      'Maintain an arc length equal to the core wire diameter (approx. 3mm for a 3.2mm rod).',
      'Understand electrode codes: E6013 (60,000 PSI tensile strength, all-position, rutile coating).',
      'Calibrate amperage correctly: approx. 90-120 Amps for 3.2mm E6013 mild steel rods.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Electrode Arc Ignition (Scratch Method)',
        action: 'Hold electrode at a 70° travel angle. Strike the rod against the steel plate with a swift match-striking arc motion, immediately lifting the tip 3mm once the spark ignites.',
        caution: 'If the electrode sticks to the workpiece, twist the holder firmly to break the bond or release the stinger clamp immediately.',
        standardMetric: 'Arc length: 2.5mm - 3.2mm; Amperage: 105A DC+',
      },
      {
        stepNumber: 2,
        title: 'Ground Clamp Connection & Resistance Check',
        action: 'Grind the steel surface to bare shiny metal before attaching the spring-loaded copper ground clamp directly to the workpiece.',
        caution: 'Loose ground clamps cause arc blow, voltage fluctuations, and excessive machine heating.',
        standardMetric: 'Ground resistance < 0.1 Ohm',
      },
    ],
    safetyAndSanitation: [
      'Maintain a 10-meter clearance zone free of flammable materials and keep a certified CO2 fire extinguisher within 3 meters.',
      'Never weld on galvanized steel or zinc-plated pipe without localized exhaust ventilation to avoid zinc fume fever.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Swali Industrial Cluster & Gbarantoru Gas Plant Corridor',
      marketInsight: 'High demand for certified structural welders for river barge fabrication, oilfield pipeline skids, and architectural steel canopies.',
      equipmentSourcingTip: 'Invest in portable IGBT digital inverter welding machines (200A-250A) with wide voltage tolerance (160V-260V) for generator compatibility.',
      pricingGuidelineNgn: 'Structural steel fabrication & mobile welding day rate: ₦25,000 - ₦45,000 per welder.',
    },
    vocabulary: [
      { term: 'SMAW', definition: 'Shielded Metal Arc Welding (Stick Welding), using a flux-coated consumable electrode.' },
      { term: 'Duty Cycle', definition: 'The percentage of a 10-minute period a welding machine can operate at maximum rated output without overheating.' },
    ],
    markdownBody: `## Hot Work Safety & SMAW Arc Striking

Welding requires precise control of high-temperature electrical arcs and molten puddle dynamics.

### Electrode Classification Code Breakdown (AWS A5.1):
- **E**: Electrode
- **60**: 60,000 PSI minimum tensile strength
- **1**: All welding positions (Flat, Horizontal, Vertical, Overhead)
- **3**: AC or DCEP/DCEN, rutile-potassium flux coating`,
  },
  {
    id: 'welding-week-2',
    trackSlug: 'welding',
    skillId: 3,
    weekNumber: 2,
    title: 'Joint Design, Fit-Up & 1G/2G Butt & Fillet Welds',
    subtitle: 'Tack welding, bevel preparation (37.5° V-groove), root face, root gap (2.5mm), stringer vs weave beads, and slag chipping.',
    estimatedReadTimeMinutes: 26,
    overview: 'Plate edge preparation, 60° included V-bevel grinding, tack weld spacing, flat (1G) and horizontal (2G) butt weld passes, and slag removal.',
    keyTakeaways: [
      'Prepare a 30°-37.5° bevel angle on plates thicker than 6mm with a 2mm root face.',
      'Maintain a 2.5mm uniform root opening using an electrode core wire spacer.',
      'Chip and wire-brush all slag between passes before depositing subsequent weld layers.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Bevel Fit-Up & Root Gap Alignment',
        action: 'Grind matching 30° bevels on both 10mm plates. Align plates with a 2.5mm root gap and tack weld at both ends with 15mm tacks.',
        standardMetric: 'Included angle: 60°; Root face: 1.5mm - 2.0mm; Root gap: 2.5mm ± 0.5mm',
      },
    ],
    safetyAndSanitation: ['Always wear safety glasses underneath the welding hood when chipping brittle slag with a chipping hammer.'],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Yenagoa Steel Warehouse & Fabrication Yards',
      marketInsight: 'Commercial storage tanks, steel warehouse trusses, and boat ramp trailers require ASME Section IX compliant 1G/2G weld procedures.',
      equipmentSourcingTip: 'Use angle grinders with flap discs (40-60 grit) for clean bevel feathering.',
      pricingGuidelineNgn: 'Structural beam joint fit-up & welding: ₦18,000 - ₦35,000 per joint.',
    },
    vocabulary: [{ term: 'Root Gap', definition: 'The space left between the edges of two pieces of metal at the root of the joint before welding.' }],
    markdownBody: `## Joint Design & 1G/2G Multipass Welding
Ensuring full penetration and slag-free interpass integrity on structural steel plate joints.`,
  },
  {
    id: 'welding-week-3',
    trackSlug: 'welding',
    skillId: 3,
    weekNumber: 3,
    title: '3G Vertical-Up & 4G Overhead Multi-Pass Welding',
    subtitle: 'Electrode travel angle, triangular weave motion, puddle shelf building, gravity puddle control, and E7018 low-hydrogen rods.',
    estimatedReadTimeMinutes: 27,
    overview: 'Mastering challenging vertical-up (3G) and overhead (4G) position welds, puddle freezing control, undercut prevention, and capping.',
    keyTakeaways: [
      'In 3G vertical-up welding, pause at the groove sides to fill undercut and sweep quickly across the center.',
      'Reduce amperage by 10-15% compared to flat position to control molten puddle sagging.',
      'Store E7018 low-hydrogen electrodes in portable rod warming ovens at 120°C to prevent moisture cracking.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: '3G Vertical-Up Weave Technique',
        action: 'Hold electrode with 10°-15° push angle. Deposit root pass, then use a triangular or inverted-T weave, pausing 1 second on each bevel edge.',
        standardMetric: 'Weld speed: 75-100 mm/min; Undercut < 0.5mm',
      },
    ],
    safetyAndSanitation: ['Wear leather spats and bib apron to deflect falling hot sparks in overhead 4G positions.'],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Brass Island Shipyard & Marine Jetty',
      marketInsight: 'Hull plate vertical seams on steel tugboats and barges require certified 3G/4G vertical-up welding proficiency.',
      equipmentSourcingTip: 'Procure heated portable rod quivers to keep low-hydrogen E7018 electrodes dry on humid jobsites.',
      pricingGuidelineNgn: 'Certified 3G/4G positional welding contract rate: ₦35,000 - ₦70,000 per day.',
    },
    vocabulary: [{ term: 'Under-cut', definition: 'A groove melted into the base metal adjacent to the weld toe and left unfilled by weld metal.' }],
    markdownBody: `## Vertical-Up (3G) & Overhead (4G) Mastery
Controlling gravity forces and puddle surface tension across out-of-position weld joints.`,
  },
  {
    id: 'welding-week-4',
    trackSlug: 'welding',
    skillId: 3,
    weekNumber: 4,
    title: 'GMAW / MIG Semi-Automatic Welding & Shielding Gases',
    subtitle: 'Solid wire ER70S-6 (0.8mm/1.0mm), wire feed speed, voltage tuning, 75/25 Argon-CO2 gas flow, and short-circuit transfer.',
    estimatedReadTimeMinutes: 26,
    overview: 'MIG welding machinery, shielding gas regulator calibration, wire drive roller tension, contact tip sizing, and high-speed production welding.',
    keyTakeaways: [
      'Use 75% Argon / 25% CO2 (C25) shielding gas for low-spatter short-circuit transfer on mild steel.',
      'Calibrate gas flow rate between 15 - 20 CFH (cubic feet per hour).',
      'Match wire drive roller groove (V-knurled for flux-core, smooth V for solid steel wire).',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'MIG Voltage & Wire Feed Tuning',
        action: 'Set shielding gas to 18 CFH. Adjust wire feed speed until the arc produces a smooth, continuous "bacon sizzle" sound without stubbing.',
        standardMetric: 'Voltage: 18.5V; Wire speed: 220 IPM; Gas: 18 CFH C25',
      },
    ],
    safetyAndSanitation: ['Chain gas cylinders upright to structural building columns to prevent valve shearing.'],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Yenagoa Industrial Bodywork & Tanker Workshops',
      marketInsight: 'MIG welding provides 3x faster deposit rates than stick welding, making it the choice for mass production of gates, railings, and tankers.',
      equipmentSourcingTip: 'Select multi-process 3-in-1 (MIG/TIG/Stick) machines for maximum workshop versatility.',
      pricingGuidelineNgn: 'High-speed MIG production fabrication: ₦30,000 - ₦55,000 daily rate.',
    },
    vocabulary: [{ term: 'GMAW / MIG', definition: 'Gas Metal Arc Welding, an automated wire-fed arc welding process utilizing an external shielding gas.' }],
    markdownBody: `## Semi-Automatic GMAW (MIG) Production Welding
High-efficiency, continuous wire-fed welding techniques for light and medium structural manufacturing.`,
  },
  {
    id: 'welding-week-5',
    trackSlug: 'welding',
    skillId: 3,
    weekNumber: 5,
    title: 'GTAW / TIG Precision Welding, Tungsten & Stainless Steel',
    subtitle: 'High-frequency arc start, 2% Thoriated / Lanthanated tungsten grinding, 100% Argon, foot pedal current control, and stainless root passes.',
    estimatedReadTimeMinutes: 28,
    overview: 'Precision TIG welding, tungsten electrode preparation, shielding gas cup sizing, ceramic gas lens, filler rod feeding, and stainless steel sanitary joints.',
    keyTakeaways: [
      'Grind tungsten electrodes longitudinally to a sharp needle point with a 30° included angle.',
      'Use 100% pure Argon shielding gas (never mix CO2 into TIG gas).',
      'Maintain an extremely tight 1.5mm - 2.0mm arc gap without dipping tungsten into the weld pool.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Tungsten Grind & Tip Geometry',
        action: 'Grind 2.4mm Lanthanated tungsten on a dedicated diamond grinding wheel with grind lines running lengthwise to the electrode axis.',
        standardMetric: 'Included taper angle: 30°; Point flat: 0.5mm',
      },
    ],
    safetyAndSanitation: ['Wear thin deerskin/goatskin TIG gloves for maximum finger dexterity; avoid breathing grinding dust.'],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Agbura & Yenagoa Process Piping Hubs',
      marketInsight: 'High-purity stainless steel food processing and oilfield instrumentation piping requires certified GTAW precision root welders.',
      equipmentSourcingTip: 'Always use gas lens collet bodies for laminar gas flow and oxidation-free stainless weld coloring.',
      pricingGuidelineNgn: 'Precision TIG pipe welding: ₦50,000 - ₦100,000 per weld joint/day.',
    },
    vocabulary: [{ term: 'GTAW / TIG', definition: 'Gas Tungsten Arc Welding, a non-consumable tungsten electrode process delivering unmatched weld cleanliness and precision.' }],
    markdownBody: `## Precision GTAW (TIG) Welding & Exotic Alloys
Mastering the torch and filler rod coordination for high-spec stainless steel, aluminum, and chrome-moly pipes.`,
  },
  {
    id: 'welding-week-6',
    trackSlug: 'welding',
    skillId: 3,
    weekNumber: 6,
    title: 'Weld Quality Inspection, Defects & Dye Penetrant (PT) Testing',
    subtitle: 'Visual inspection (VT) criteria, porosity, lack of fusion, cracking, undercut, 3-stage Liquid Penetrant Testing (Cleaner, Penetrant, Developer).',
    estimatedReadTimeMinutes: 25,
    overview: 'Non-destructive testing (NDT), weld quality criteria (AWS D1.1 / ASME IX), defect root causes, and solvent-removable dye penetrant examination.',
    keyTakeaways: [
      'Visual Inspection (VT) is the first and most critical NDT method.',
      'Dye Penetrant (PT) reveals microscopic surface-breaking cracks invisible to the naked eye.',
      'Follow 3-step PT workflow: Solvent pre-clean → Red dye dwell time (10 mins) → White developer spray.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Liquid Dye Penetrant (PT) Inspection Protocol',
        action: 'Clean weld zone with solvent cleaner. Spray red dye penetrant and let dwell for 15 minutes. Wipe off excess dye with clean rags. Spray light dusting of white chalk developer.',
        standardMetric: 'Dwell time: 15 mins; zero linear bleed-out indications allowed',
      },
    ],
    safetyAndSanitation: ['Use aerosol NDT chemical sprays in well-ventilated areas away from open flames.'],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Gbarantoru, Etelebou & Coastal Oilfield Flowstations',
      marketInsight: 'Third-party NDT certified weld inspectors command high consulting retainers for pipeline integrity audits in the Niger Delta.',
      equipmentSourcingTip: 'Keep certified SKC/SKD dye penetrant test kits and fillet weld profile gauges in inspection bags.',
      pricingGuidelineNgn: 'Weld NDT certification & joint inspection: ₦40,000 - ₦80,000 per inspection batch.',
    },
    vocabulary: [{ term: 'Dye Penetrant Testing (PT)', definition: 'A non-destructive test method using capillary action of a low-viscosity liquid dye to detect surface discontinuities.' }],
    markdownBody: `## Non-Destructive Testing (NDT) & Quality Assurance
Detecting internal and surface discontinuities to guarantee catastrophic failure prevention.`,
  },
  {
    id: 'welding-week-7',
    trackSlug: 'welding',
    skillId: 3,
    weekNumber: 7,
    title: 'Marine Structural Steel Fabrication & Barge Hull Plating',
    subtitle: 'Blueprint reading, structural channel/I-beam layout, flame cutting with oxy-acetylene torch, beveling, and watertight seam welding.',
    estimatedReadTimeMinutes: 28,
    overview: 'Heavy structural steel layout, oxy-fuel cutting torch calibration, stiffener beam fitting, watertight bulkhead welding, and distortion control.',
    keyTakeaways: [
      'Use back-step welding sequencing and staggered passes to minimize angular thermal distortion.',
      'Calibrate oxy-acetylene pressures (Acetylene: 5 PSI max; Oxygen: 40 PSI for 12mm plate).',
      'Fit backing strips on critical single-welded hull seams.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Oxy-Acetylene Flame Cutting Setup',
        action: 'Set acetylene to 5 PSI and oxygen to 35 PSI. Light torch, adjust to neutral flame, depress cutting lever, and advance torch smoothly along chalk line.',
        standardMetric: 'Preheat distance: 3mm; Cut speed: 300 mm/min on 12mm plate',
      },
    ],
    safetyAndSanitation: ['Never exceed 15 PSI on acetylene regulators to avoid explosive dissociation.'],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Yenagoa River Nun Boat Building Yard',
      marketInsight: 'Building steel cargo barges and passenger watercraft requires master fabrication crews skilled in oxy-fuel cutting and structural welding.',
      equipmentSourcingTip: 'Install flashback arrestors on both torch end and regulator end of all oxy-fuel hoses.',
      pricingGuidelineNgn: 'Barge hull plating & structural frame contract: ₦250,000 - ₦600,000 per section.',
    },
    vocabulary: [{ term: 'Back-Step Welding', definition: 'A technique where short weld beads are deposited in the direction opposite to the general progression of the weld to counter distortion.' }],
    markdownBody: `## Marine Structural Fabrication & Thermal Distortion Control
Building robust, seaworthy vessels through precision layout, flame cutting, and balanced welding sequences.`,
  },
  {
    id: 'welding-week-8',
    trackSlug: 'welding',
    skillId: 3,
    weekNumber: 8,
    title: 'Pipe Welding (5G/6G Positions) & Commercial Enterprise Setup',
    subtitle: 'ASME Section IX pipe coupon welding (6G 45° fixed position), uphill progression, keyhole control, workshop quoting, and business launch.',
    estimatedReadTimeMinutes: 30,
    overview: 'Advanced 6G pipe welding qualification, root pass keyhole manipulation, hot pass, fill and cap passes, workshop capital budgeting, and client acquisition.',
    keyTakeaways: [
      'The 6G pipe test is the industry gold standard qualifying welders for all positions.',
      'Maintain an open keyhole of approx. 3mm during the root pass to ensure 100% inside reinforcement.',
      'Develop detailed bill of quantities (BOQ) covering consumables, electricity/diesel, grinding discs, labor, and margin.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: '6G Pipe Root Keyhole Pass',
        action: 'Position 6-inch Schedule 40 pipe at 45° fixed angle. Start at 6 o\'clock bottom position with E6010/E6013, maintaining a visible keyhole through to 12 o\'clock.',
        standardMetric: 'Internal root reinforcement: 1.5mm - 3.0mm; zero burn-through',
      },
    ],
    safetyAndSanitation: ['Ensure proper grounding and exhaust extraction when working inside confined pipe skids.'],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Yenagoa Industrial Estate & Trans-Amadi Hubs',
      marketInsight: '6G certified pipeline welders command highest daily consulting rates in the Nigerian industrial and oil/gas sectors.',
      equipmentSourcingTip: 'Invest in high-frequency diesel generator welder trailers for remote field contracts.',
      pricingGuidelineNgn: '6G pipe welding specialist day rate: ₦50,000 - ₦120,000.',
    },
    vocabulary: [{ term: '6G Position', definition: 'A pipe welding test position where the pipe is fixed at a 45-degree inclination without rotating during welding.' }],
    markdownBody: `## 6G Pipe Welding Mastery & Industrial Enterprise Launch
Achieving elite piping credentials and launching a profitable fabrication and welding engineering venture.`,
  },
]

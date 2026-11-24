import type { StudyModuleData } from './types'

export const BARBING_STUDY_MODULES: StudyModuleData[] = [
  {
    id: 'barbing-week-1',
    trackSlug: 'barbing',
    skillId: 7,
    weekNumber: 1,
    title: 'Sanitation, Sterilization & Infection Control',
    subtitle: 'Why sanitation matters, Barbicide non-porous disinfection, clipper maintenance & cross-contamination prevention.',
    estimatedReadTimeMinutes: 30,
    heroImageUrl: '/images/barbing/week1_sanitation_overview.jpg',
    heroImageCaption: 'Official EduMinds Vocational Sanitation Blueprint: 5-Stage Decontamination, Surface Care, Hand Hygiene, and Blood Spill Safety Protocols.',
    videoDuration: '14:20',
    videoTimestamps: [
      { timestamp: '00:00', title: 'Reading 1: Why Sanitation Matters & Key Definitions', seconds: 0, description: 'Cleaning vs. Disinfection vs. Sterilization concepts and professional responsibilities.' },
      { timestamp: '02:30', title: 'Reading 2: Barbicide & Non-Porous Tool Disinfection', seconds: 150, description: '5-step chemical immersion workflow and manufacturer label contact time.' },
      { timestamp: '06:15', title: 'Reading 3: Clipper Cleaning, Disinfection & Lubrication', seconds: 375, description: 'Dry brushing, aerosol disinfectant application, and 3-drop mineral oil formula.' },
      { timestamp: '09:45', title: 'Reading 4: Preventing Cross-Contamination & Blood Procedures', seconds: 585, description: 'Single-use items, hand hygiene, and blood exposure safety protocols.' },
      { timestamp: '12:10', title: 'Reading 5: 4-Zone Sanitation Station Setup & Bayelsa Insights', seconds: 730, description: 'Setting up used tools, cleaning, disinfection, and clean storage zones in humid climates.' },
    ],
    overview:
      'Sanitation is the foundation of professional barbering. Every barber works with tools that come into contact with hair, skin, oils, sweat and, occasionally, blood. If tools and work surfaces are not properly cleaned and disinfected, microorganisms can be transferred from one client to another.',
    keyTakeaways: [
      'Understand the three core levels: Cleaning (visible debris removal), Disinfection (chemical destruction of microbes on non-porous surfaces), and Sterilization (eliminating all microbial life).',
      'Follow the non-porous disinfection workflow: Clean first → Prepare disinfectant accurately → Complete immersion → Observe contact time → Dry and store safely.',
      'Never submerge electric clippers in liquid disinfectant; clean via dry brushing, spray disinfectant, correct contact timing, and precision lubrication.',
      'Maintain strict cross-contamination barriers: Never reuse single-use razor blades, and organize your station into 4 segregated functional zones.',
    ],
    readings: [
      {
        id: 'barbing-w1-r1',
        readingNumber: 1,
        title: 'Why Sanitation Matters & Professional Infection Control',
        estimatedTimeMinutes: 5,
        imageUrl: '/images/barbing/week1_sanitation_overview.jpg',
        imageCaption: 'Official Multi-Panel Barbering Sanitation Blueprint: Clean & Disinfect, Tools & Surfaces, Hygiene & Handwashing, Disposables, and Blood Spill Safety.',
        paragraphs: [
          'Sanitation is the foundation of professional barbering. Every barber works with tools that come into direct contact with scalp hair, skin, sebaceous oils, sweat, and occasionally blood or bodily fluids. If tools, implements, and work surfaces are not rigorously cleaned and disinfected between clients, pathogenic microorganisms can easily be transferred from one client to another.',
          'A certified professional barber must understand and differentiate between three core levels of decontamination:',
          '• **Cleaning (Sanitizing):** The mechanical removal of visible hair, organic matter, skin flakes, dirt, and excess oil using soap, water, and cleaning brushes. Cleaning does not kill microbes, but it is the mandatory prerequisite before disinfection.',
          '• **Disinfection:** The chemical process of destroying 99.9% of harmful bacteria, viruses, and fungi on non-porous surfaces and implements using EPA-registered hospital-grade disinfectants.',
          '• **Sterilization:** The absolute destruction and elimination of ALL microbial life, including highly resistant bacterial spores. Sterilization requires specialized autoclave steam chambers or dry heat ovens, primarily utilized in surgical settings.',
          'For commercial barbershop operations, **thorough mechanical cleaning followed by hospital-grade chemical disinfection** is the mandatory clinical standard before serving every single client.',
        ],
        keyTakeaway: 'A tool that looks clean is not necessarily disinfected. Cleaning removes visible debris; chemical disinfection destroys invisible pathogens.',
      },
      {
        id: 'barbing-w1-r2',
        readingNumber: 2,
        title: 'Barbicide & Non-Porous Tool Disinfection Protocols',
        estimatedTimeMinutes: 6,
        imageUrl: '/images/barbing/week1_barbicide_immersion.jpg',
        imageCaption: 'Primary Non-Porous Tool Disinfection Blueprint: Calibrated Barbicide glass immersion jar with self-draining stainless steel basket.',
        paragraphs: [
          'Barbicide (quaternary ammonium germicide) is the globally accredited gold standard for liquid immersion disinfection of non-porous implements including stainless steel shears, carbon-fiber cutting combs, plastic clipper guards, and metal sectioning clips.',
          '### The 5-Stage Liquid Immersion Workflow:',
          '• **Stage 1 — Mechanical Pre-Clean:** Wash hair, oil, and visible residue off shears and combs under warm running water with liquid antibacterial soap. Rinse and wipe dry.',
          '• **Stage 2 — Accurate Dilution Formulation:** Calibrate the glass immersion jar with cold water. Add Barbicide concentrate precisely at the manufacturer ratio (60ml / 2 oz concentrate per 946ml / 32 oz cold water). Never use warm or boiling water, which degrades quaternary ammonium compounds.',
          '• **Stage 3 — Full Implement Immersion:** Submerge clean tools entirely into the self-draining stainless steel basket, ensuring all cutting edges, shear pivot screws, and comb teeth are completely bathed in the blue germicide solution.',
          '• **Stage 4 — Observe Mandatory Contact Time:** Allow implements to soak undisturbed for the full label-specified contact time (10 full minutes). Never pull tools out prematurely.',
          '• **Stage 5 — Rinse, Dry & Clean Storage:** Lift the self-draining basket, rinse tools thoroughly under clean water to remove chemical residue, dry completely with a clean lint-free towel, and place in a covered clean storage cabinet.',
          '### Crucial Safety Rules:',
          '⚠️ **Never place visibly dirty tools directly into disinfectant** — organic matter instantly deactivates germicides.',
          '⚠️ **Replace solution daily** or immediately whenever the liquid becomes cloudy, discolored, or contaminated with floating debris.',
          '⚠️ **Never mix different chemical brands** together to avoid hazardous toxic gas emissions.',
        ],
        keyTakeaway: 'Clean First → Calibrate Dilution (60ml : 946ml) → Complete Immersion (10 Mins) → Rinse & Dry → Covered Storage.',
      },
      {
        id: 'barbing-w1-r3',
        readingNumber: 3,
        title: 'Clipper Cleaning, Disinfection & 3-Drop Precision Oiling',
        estimatedTimeMinutes: 7,
        imageUrl: '/images/barbing/week1_clipper_maintenance.jpg',
        imageCaption: 'Clipper Maintenance & Oiling Blueprint: Nylon bristle dry sweeping, aerosol coolant flush, and 3-point mineral oil formula.',
        paragraphs: [
          'Electric clippers, magnetic trimmers, and foil shavers require a specialized dry-cleaning and aerosol disinfection procedure because electrical motor housings, internal wiring, and magnetic armatures must NEVER be submerged in liquid chemicals.',
          '### Step-by-Step Clipper Maintenance Procedure:',
          '• **Step 1 — Nylon Bristle Dry Sweep:** Switch off and unplug the clipper. Use a firm nylon bristle brush to sweep away trapped hair follicles and skin flakes from blade teeth, blade bed, and motor air vents.',
          '• **Step 2 — Aerosol Coolant & Disinfectant Flush:** Hold the clipper with blade teeth angled downward over a waste receptacle. Spray an EPA-registered 5-in-1 clipper spray directly through the moving teeth for 3 to 5 seconds while running. The high-pressure spray dislodges microscopic debris and cools the heated blade metal.',
          '• **Step 3 — Observe Wet Contact Time:** Allow the disinfectant film to sit on the blade surface for the manufacturer-mandated contact time (2 to 5 minutes) to destroy viruses and fungal spores.',
          '• **Step 4 — 3-Drop Precision Mineral Oiling:** With the clipper running, apply exactly 3 small drops of pure mineral clipper oil along the top cutting teeth (left corner, center, right corner). Apply 1 drop to each rear guide rail contact point.',
          '• **Step 5 — Disperse & Wipe Excess:** Allow the motor to run for 5 to 10 seconds to distribute a uniform microscopic lubricating film across the blade friction surfaces. Wipe away all excess oil from the clipper body with a clean microfiber cloth.',
          '### Dangerous Mistakes to Avoid:',
          '❌ **Never submerge an electric clipper in liquid disinfectant or Barbicide.**',
          '❌ **Never lubricate clippers with motor oil, kerosene, WD-40, or cooking oils.**',
          '❌ **Never use chipped, rusted, or misaligned blades on client skin.**',
        ],
        keyTakeaway: 'Dry Brush Hair → Aerosol Coolant Flush → 2-Min Contact Time → 3 Drops Clipper Oil → Wipe Surplus.',
      },
      {
        id: 'barbing-w1-r4',
        readingNumber: 4,
        title: 'Cross-Contamination Prevention & Blood Exposure Protocols',
        estimatedTimeMinutes: 6,
        imageUrl: '/images/barbing/week1_cross_contamination.jpg',
        imageCaption: 'Biohazard & Cross-Contamination Blueprint: Puncture-proof sharps container, single-use neck strips, and gloved emergency response.',
        paragraphs: [
          'Cross-contamination is the accidental transfer of infectious pathogens (including Hepatitis B, Hepatitis C, HIV, and Tinea Capitis/Ringworm) between clients through contaminated clippers, combs, razor blades, capes, or hands.',
          '### Universal Clinical Precautions:',
          '• **Single-Use Consumables Policy:** Disposable razor blades, paper neck strips, cotton rounds, and wooden spatulas are strictly single-use. Double-edge razor blades must be snapped fresh from the wrapper in front of the client and discarded immediately into a puncture-proof sharps container.',
          '• **Sanitary Neck Strip Barrier:** Always wrap a clean, disposable sanitary neck strip around the client\'s neck before fastening the cutting cape to ensure the cape never makes direct contact with the client\'s skin.',
          '• **Clinical Hand Hygiene:** Wash hands with antibacterial soap and warm water for at least 20 seconds, or rub thoroughly with 70% isopropyl hand sanitizer before and after every client service.',
          '### Blood Spill & Accidental Nick Emergency Protocol:',
          '1. **Stop service immediately** and maintain a calm, reassuring composure.',
          '2. **Put on disposable nitrile gloves** before touching or examining the affected skin.',
          '3. **Apply gentle direct pressure** using a sterile cotton pad to arrest bleeding.',
          '4. **Apply liquid styptic spray or single-use styptic powder** using a clean disposable cotton swab (NEVER touch a shared styptic pencil directly to client skin).',
          '5. **Cover the cut with a sterile adhesive bandage** once bleeding has stopped.',
          '6. **Double-bag all contaminated cotton and disposables** in marked biohazard waste.',
          '7. **Disinfect all station surfaces and tools** with hospital-grade disinfectant before resuming service.',
        ],
        keyTakeaway: 'Single-Use Blades in Puncture-Proof Sharps Bins • Clean Neck Strips Every Client • Gloved Blood Response.',
      },
      {
        id: 'barbing-w1-r5',
        readingNumber: 5,
        title: '4-Zone Sanitation Station Setup & Bayelsa Climate Insights',
        estimatedTimeMinutes: 6,
        imageUrl: '/images/barbing/week1_masterclass_5step.jpg',
        imageCaption: 'Master Infection Control Blueprint: 4-zone workstation layout, covered dry storage, and humidity protection.',
        paragraphs: [
          'An ergonomically structured, clinically clean workstation eliminates tool mix-ups, speeds up client turnaround, and builds immediate consumer trust.',
          '### The 4 Segregated Functional Workstation Zones:',
          '1. **Zone 1: Used Implement Reception Tray** — A color-coded red tray where soiled combs, used guards, and unsanitized clippers are isolated immediately after client service.',
          '2. **Zone 2: Mechanical Debris Cleaning Area** — Sink and wash station equipped with nylon cleaning brushes, liquid soap, and running water for mechanical pre-immersion scrubbing.',
          '3. **Zone 3: Chemical Disinfection Center** — Calibrated glass Barbicide immersion jars, implement soaking trays, and aerosol clipper disinfectant sprays.',
          '4. **Zone 4: Clean Protected Storage** — Covered ultraviolet (UV) sanitizer cabinet, clean white towel-lined drawers, or airtight acrylic bins holding 100% disinfected, dry implements ready for client deployment.',
          '### Daily Operating Sanitation Schedule:',
          '• **Morning Opening (10 Mins):** Disinfect all station counters, mirrors, and styling chairs; mix fresh Barbicide solution; verify clipper blade teeth alignment.',
          '• **Between Clients (3 Mins):** Discard neck strips into covered bin; sweep hair from floor; spray and oil clipper blades; immerse shears/combs in Barbicide; wipe chair armrests.',
          '• **Evening Closing (15 Mins):** Empty and clean Barbicide jars; dry all metal implements completely; remove all waste from shop; mop floors with broad-spectrum disinfectant solution.',
          '### Bayelsa Practical Market Insight 🇳🇬:',
          'In the tropical riverine humidity of Bayelsa State (Yenagoa, Swali Market, Mbiama Link, Tombia Roundabout), elevated ambient moisture accelerates metal oxidation and clipper blade rusting. Never store damp tools in sealed dark drawers. Keep silica gel packs in toolboxes, maintain a consistent mineral oil protective barrier on all carbon-steel blades, and purchase certified Barbicide concentrate and cooling sprays from verified beauty supply distributors near Swali Ultra-Modern Market.',
        ],
        keyTakeaway: 'Segregate your station into 4 zones (Used → Cleaning → Disinfection → Clean Storage) to guarantee zero cross-contamination.',
      },
    ],
    equipmentDiagrams: [
      {
        id: 'week1-masterclass-5step',
        title: '5-Stage Clinical Infection Control Masterclass',
        category: 'Master Operational Blueprint',
        description: 'Comprehensive 5-step operational blueprint covering station hygiene, Barbicide tool immersion, clipper maintenance, cross-contamination biohazard protocols, and station layout.',
        diagramUrl: '/images/barbing/week1_masterclass_5step.jpg',
        caption: 'Master technical reference for all routine and hospital-grade barbering sanitation protocols.',
        annotations: [
          { label: 'Stage 1: Sanitation & Hygiene', description: 'Countertop disinfection, antiseptic preparation, and nitrile glove application.', badge: 'Foundation' },
          { label: 'Stage 2: Tool Disinfection', description: 'Full immersion cylinder and stainless steel non-porous implement soaking tray.', badge: 'Hospital-Grade' },
          { label: 'Stage 3: Clipper Maintenance', description: 'Dry hair bristle sweeping, aerosol coolant flushing, and 3-point oiling.', badge: 'Motor Care' },
          { label: 'Stage 4: Cross-Contamination Prevention', description: 'Puncture-proof sharps disposal, single-use neck strips, and blood spill containment.', badge: 'Biohazard Safety' },
          { label: 'Stage 5: Station Layout Setup', description: '4-zone physical workstation segregation with covered dry storage.', badge: 'Workflow' },
        ],
      },
      {
        id: 'week1-barbicide-blueprint',
        title: 'Primary Non-Porous Tool Disinfection Blueprint',
        category: 'Immersion Chemistry',
        description: 'Standard heavy glass Barbicide immersion jar with stainless steel self-draining basket, immersion cylinder, surface disinfectant spray, and metal tool tray.',
        diagramUrl: '/images/barbing/week1_barbicide_immersion.jpg',
        caption: 'Full immersion of clean shears, combs, and non-porous guards for manufacturer label-specified contact time.',
        annotations: [
          { label: 'Barbicide Glass Cylinder', description: 'Submerges shears and combs in quaternary ammonium germicide solution.', badge: '10-Min Immersion' },
          { label: 'Stainless Steel Implement Tray', description: 'Holding area for clipper blade attachments and metal guards.', badge: 'Non-Porous' },
          { label: 'Surface Disinfectant Spray', description: 'Aerosol/liquid surface sanitizer for styling chairs, armrests, and counter mats.', badge: 'Surface Care' },
        ],
      },
      {
        id: 'week1-sanitation-overview-infographic',
        title: 'Multi-Panel Barbering Sanitation Blueprint',
        category: 'Visual Infographic',
        description: 'Visual 5-panel blueprint detailing Clean & Disinfect, Tools & Surfaces, Hygiene & Handwashing, Disposables, and Blood Spill Safety.',
        diagramUrl: '/images/barbing/week1_sanitation_overview.jpg',
        caption: 'The fundamental hygiene barriers required for every client service.',
        annotations: [
          { label: 'Clean & Disinfect', description: 'Mechanical brushing followed by hospital-grade chemical disinfection.', badge: 'Rule #1' },
          { label: 'Tools & Surfaces', description: 'Regular wiping of contact surfaces with disinfectant between clients.', badge: 'Sanitation' },
          { label: 'Hand Hygiene', description: 'Thorough handwashing with antibacterial soap or hospital-grade hand sanitizer.', badge: 'Hygiene' },
          { label: 'Disposables Policy', description: 'Neck strips, cotton pads, and double-edge blades used once only.', badge: 'Single-Use' },
          { label: 'Blood Spill Safety', description: 'Puncture-resistant biohazard sharps disposal container.', badge: 'Safety' },
        ],
      },
      {
        id: 'week1-clipper-maintenance-diagram',
        title: 'Clipper Maintenance & 3-Drop Oiling Protocol',
        category: 'Mechanical Maintenance',
        description: 'Demonstrating aerosol disinfectant & coolant spraying, hair removal bristle sweeping, and 3-drop precision mineral oil application.',
        diagramUrl: '/images/barbing/week1_clipper_maintenance.jpg',
        caption: 'Essential 5-step maintenance for electric clippers: never submerge motor in liquid.',
        annotations: [
          { label: 'Clipper Disinfectant & Coolant', description: 'High-pressure aerosol spray to dislodge trapped hair and cool heated blade teeth.', badge: 'Coolant Flush' },
          { label: 'Precision Clipper Oil', description: 'Pure mineral-grade lubricant applied across cutting teeth (3 drops) and rear guide rails.', badge: '3-Point Formula' },
          { label: 'Lint-Free Microfiber Towel', description: 'Wipes away surplus lubricant to prevent motor clogging.', badge: 'Lint-Free' },
        ],
      },
      {
        id: 'week1-cross-contamination-diagram',
        title: 'Cross-Contamination & Biohazard Containment Station',
        category: 'Biohazard & Clinical Safety',
        description: 'Demonstrating clean tools segregation, biohazard sharps disposal, single-use items policy, and blood spill containment.',
        diagramUrl: '/images/barbing/week1_cross_contamination.jpg',
        caption: 'Rigorous cross-contamination barriers to protect the barber, the client, and subsequent visitors.',
        annotations: [
          { label: 'Biohazard Sharps Container', description: 'Rigid puncture-proof bin for double-edge razor blades.', badge: 'Sharps Safety' },
          { label: 'Clean Tool Barrier', description: 'Disinfected implements placed on clean white towel/mat.', badge: 'Sterile Barrier' },
          { label: 'Blood Spill Response', description: 'Gloved hand, antiseptic cotton pad, and styptic powder application.', badge: 'Emergency Protocol' },
          { label: 'Hand Sanitizer Dispenser', description: 'Hands sanitized before touching clients and after tool handling.', badge: 'Hand Hygiene' },
        ],
      },
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Mechanical Debris Extraction & Surface Sanitation',
        action: 'Brush out trapped hair follicles from clipper blade teeth and wipe counter surfaces clean using a firm nylon bristle sweep.',
        caution: 'Ensure the clipper is switched off and unplugged before dry cleaning.',
        standardMetric: 'Zero visible debris before liquid chemical application.',
        imageUrl: '/images/barbing/week1_masterclass_5step.jpg',
        imageCaption: 'Mechanical bristle sweeping and surface preparation.',
        thumbnailBadge: 'Step 1 • Dry Sweep',
      },
      {
        stepNumber: 2,
        title: 'Barbicide Immersion Dilution & Tool Soaking',
        action: 'Prepare disinfectant solution according to manufacturer label instructions and submerge clean non-porous tools completely in a calibrated glass jar.',
        caution: 'Do not use warm or boiling water as it degrades active quaternary ammonium compounds.',
        standardMetric: 'Accurate dilution ratio; observe manufacturer contact time.',
        imageUrl: '/images/barbing/week1_barbicide_immersion.jpg',
        imageCaption: 'Barbicide immersion cylinder and stainless steel soaking tray.',
        thumbnailBadge: 'Step 2 • Immersion',
      },
      {
        stepNumber: 3,
        title: 'Clipper Disinfection & 3-Drop Precision Oiling',
        action: 'Apply clipper-compatible disinfectant spray for specified contact time, wipe dry, then apply clipper oil to blade teeth and rear rails.',
        caution: 'Excess oil causes hair clumping inside the motor housing; wipe surplus with lint-free cloth. Never submerge clippers in liquid.',
        standardMetric: 'Run for 5 seconds to disperse oil film evenly across moving blade.',
        imageUrl: '/images/barbing/week1_clipper_maintenance.jpg',
        imageCaption: 'Aerosol coolant flushing and 3-point oil application.',
        thumbnailBadge: 'Step 3 • Oiling',
      },
      {
        stepNumber: 4,
        title: 'Cross-Contamination Containment & Clean Storage',
        action: 'Safely dispose of single-use items in biohazard bins, sanitize hands, and store disinfected dry tools in designated Clean Storage zones.',
        caution: 'Never store damp tools in sealed dark spaces as humidity promotes corrosion.',
        standardMetric: 'All tools segregated into Used, Cleaning, Disinfecting, and Clean Storage.',
        imageUrl: '/images/barbing/week1_cross_contamination.jpg',
        imageCaption: 'Biohazard containment, single-use disposal, and clean tool barriers.',
        thumbnailBadge: 'Step 4 • Safe Storage',
      },
    ],
    safetyAndSanitation: [
      'Clean visible debris first before applying any disinfectant; a tool that looks clean is not necessarily disinfected.',
      'Maintain an EPA-registered puncture-proof sharps disposal container for double-edge razor blades (never reuse single-use blades).',
      'Follow blood-exposure safety protocols: stop service immediately, wear disposable gloves, and disinfect affected areas.',
      'Change disposable neck strips and wash or sanitize hands appropriately before and after each client service.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Yenagoa (Swali Market, Mbiama Link Road, Tombia Roundabout)',
      marketInsight:
        'In humid environments like Yenagoa, proper drying, storage and routine equipment maintenance are vital for preventing corrosion and maintaining equipment performance. Avoid leaving damp tools exposed unnecessarily.',
      equipmentSourcingTip: 'Authentic clipper coolants, blade washes, and glass Barbicide jars keep non-porous implements sanitized and corrosion-free.',
    },
    vocabulary: [
      {
        term: 'Cleaning',
        definition: 'Removing visible hair, dirt, oil and other debris from tools and surfaces.',
        localContext: 'The mandatory preliminary step before chemical disinfection.',
      },
      {
        term: 'Disinfection',
        definition: 'Using an appropriate chemical product to destroy many harmful microorganisms on non-porous surfaces.',
        localContext: 'Essential routine standard for shears, plastic guards, and metal implements.',
      },
      {
        term: 'Sterilization',
        definition: 'A higher-level process designed to eliminate all forms of microbial life, requiring specialized equipment and validated procedures.',
        localContext: 'Used in medical and surgical environments; barbershops primarily rely on cleaning + disinfection.',
      },
      {
        term: 'Cross-Contamination',
        definition: 'Unintentional transfer of microorganisms or contaminants from one person, object or surface to another.',
        localContext: 'Prevented by proper hand hygiene, single-use neck strips, and segregated workstation zones.',
      },
    ],
    markdownBody: `
# Week 1 — Sanitation, Sterilization & Infection Control

![Sanitation & Infection Control Multi-Panel Blueprint](/images/barbing/week1_sanitation_overview.jpg)

---

## Reading 1: Why Sanitation Matters in Professional Barbering
*⏱️ Estimated reading time: 5 minutes*

Sanitation is the foundation of professional barbering. Every barber works with tools that come into contact with hair, skin, oils, sweat and, occasionally, blood. If tools and work surfaces are not properly cleaned and disinfected, microorganisms can be transferred from one client to another.

A professional barber should understand three important concepts:
- **Cleaning:** Removing visible hair, dirt, oil and other debris.
- **Disinfection:** Using an appropriate chemical product to destroy many harmful microorganisms on non-porous surfaces.
- **Sterilization:** A higher-level process designed to eliminate all forms of microbial life and generally requires specialized equipment and validated procedures.

For routine barbering, **cleaning followed by appropriate disinfection** is essential.

### Professional Standard
Before serving another client:
1. **Remove visible hair and debris** from tools.
2. **Clean tools** according to the manufacturer's instructions.
3. **Apply the appropriate disinfectant**.
4. **Observe the required concentration and contact time** on the product label.
5. **Store disinfected tools** in a clean, protected area.

> 💡 **Remember:** A tool that looks clean is not necessarily disinfected.

---

## Reading 2: Barbicide and Non-Porous Tool Disinfection
*⏱️ Estimated reading time: 6 minutes*

Barbicide is commonly used by barbers and cosmetology professionals for disinfecting appropriate non-porous implements. The effectiveness of a disinfectant depends on using the correct dilution, contact time and preparation procedure.

![Primary Tool Disinfection Blueprint](/images/barbing/week1_barbicide_immersion.jpg)

### Basic Workflow
- **Step 1 — Clean first:** Remove hair, skin debris, oil and other visible contamination from shears, combs, non-porous guards, and other compatible implements.
- **Step 2 — Prepare the disinfectant:** Prepare the solution according to the current manufacturer's label instructions. Do not guess the concentration.
- **Step 3 — Complete immersion:** Place compatible implements completely into the disinfectant, making sure the solution reaches all required surfaces.
- **Step 4 — Observe contact time:** Keep the implements immersed for the time specified by the disinfectant manufacturer.
- **Step 5 — Remove and store safely:** After disinfection, follow product instructions regarding rinsing/drying and place tools in a clean, protected storage area.

### Important Safety Rules
- ⚠️ **Never put visibly dirty tools directly into disinfectant.**
- ⚠️ **Do not mix different disinfectants or chemicals.**
- ⚠️ **Replace contaminated or degraded solution** according to manufacturer instructions.
- ⚠️ **Keep disinfectants away from children's reach.**
- ⚠️ **Follow product safety data and label instructions.**

> 🔑 **Key takeaway:** Clean → Disinfect → Dry/Store → Reuse

---

## Reading 3: Clipper Cleaning, Disinfection & Lubrication
*⏱️ Estimated reading time: 7 minutes*

Clippers require a different approach from immersion-safe implements because the electrical motor and internal components must not be submerged. After each client, remove hair and debris from the clipper and blade assembly.

![Clipper Maintenance & Oiling Protocol](/images/barbing/week1_clipper_maintenance.jpg)

### Step-by-Step Clipper Maintenance
- **Step 1 — Remove Hair:** Use a clean, appropriate brush to remove loose hair from blade teeth, blade housing, guard attachments, and areas around the clipper head.
- **Step 2 — Disinfect:** Use a clipper-compatible disinfectant/coolant according to its label. Apply only to areas and components approved by the manufacturer. If permitted, spray while running; otherwise, switch off and disconnect power.
- **Step 3 — Allow Appropriate Contact Time:** Do not immediately wipe away disinfectant if a specific wet contact time is required.
- **Step 4 — Lubricate:** Once clean and appropriately dry, apply clipper oil according to manufacturer instructions. A small amount is normally sufficient.
- **Step 5 — Remove Excess Oil:** Run the clipper only when appropriate and wipe away excess oil with a clean, lint-free cloth.

### Never Do This
- ❌ **Submerge an electric clipper or motor housing in disinfectant.**
- ❌ **Pour liquid directly into the motor.**
- ❌ **Use excessive oil.**
- ❌ **Use an incompatible chemical on the blade.**
- ❌ **Continue using a damaged or contaminated blade.**

> 🔑 **Key takeaway:** Brush → Disinfect correctly → Dry as required → Oil → Wipe excess

---

## Reading 4: Preventing Cross-Contamination Between Clients
*⏱️ Estimated reading time: 6 minutes*

Cross-contamination occurs when microorganisms or contaminants are unintentionally transferred from one person, object or surface to another through clippers, combs, shears, guards, chairs, work surfaces, towels, hands, neck strips, and razors.

![Cross-Contamination & Station Workflow](/images/barbing/week1_cross_contamination.jpg)

### The Professional Barber's Routine
- **Before the client:** Prepare → Inspect → Disinfect → Organize
- **During the service:** Clean hands → Use clean tools → Avoid unnecessary contact
- **After the service:** Dispose → Clean → Disinfect → Store

### Critical Protocols
- **Single-Use Items:** Items designed for one-time use (disposable razor blades, neck strips, certain towels) must **never be reused** between clients.
- **Hand Hygiene:** Wash or sanitize hands appropriately before and after client services.
- **If Blood Is Present:** Stop service safely, put on disposable gloves, follow blood-exposure procedures, dispose of contaminated materials safely, and disinfect surfaces and tools.

> 🔑 **Key takeaway:** A professional barber protects the client, the barber and the next client.

---

## Reading 5: Building a Professional Sanitation Station
*⏱️ Estimated reading time: 6 minutes*

A clean workstation communicates professionalism before the haircut even begins. Separate your station into four distinct operational zones:
1. **Used Tools:** Waiting to be cleaned.
2. **Cleaning Area:** Where hair and visible debris are removed.
3. **Disinfection Area:** Where compatible tools undergo disinfecting.
4. **Clean Storage:** Protected area for ready-to-use equipment.

![Comprehensive 5-Step Visual Masterclass](/images/barbing/week1_masterclass_5step.jpg)

### Daily Station Checklist
- **Before opening:** Work surfaces cleaned, disinfectant prepared, clean tools available, clippers/blades inspected, clean towels/neck strips ready, waste container ready.
- **Between clients:** Used disposables discarded, tools cleaned and disinfected, work surface cleaned/disinfected, clean tools returned to storage.
- **At closing:** Equipment cleaned, disinfection area cleaned, waste removed, tools stored safely, clippers maintained.

---

### Bayelsa Practical Insight 🇳🇬
> In humid environments like Yenagoa, proper drying, storage and routine equipment maintenance are vital for preventing corrosion and maintaining equipment performance. Avoid leaving damp tools exposed unnecessarily.
    `,
  },
  {
    id: 'barbing-week-2',
    trackSlug: 'barbing',
    skillId: 7,
    weekNumber: 2,
    title: 'Cranial Landmarks, Hair Follicle Dynamics & 4C Texture Analysis',
    subtitle: 'Mapping the occipital bone, parietal ridge, crown cowlicks, and coiled follicle growth patterns.',
    estimatedReadTimeMinutes: 7,
    heroImageUrl: '/diagrams/barbing/week_2_head_anatomy.svg',
    heroImageCaption: 'Cranial Blueprint: Parietal ridge transition line, apex crown vortex, and occipital bone drop curve.',
    videoDuration: '16:45',
    videoTimestamps: [
      { timestamp: '00:00', title: 'Cranial Anatomy & Bone Topography Mapping', seconds: 0, description: 'Locating occipital, temporal, parietal, and apex cranial landmarks.' },
      { timestamp: '03:20', title: 'Parietal Ridge Weight Line & Fade Transitions', seconds: 200, description: 'Using the ridge curve to establish vertical head symmetry and weight balance.' },
      { timestamp: '07:10', title: '4C Coiled Texture Dynamics & Curl Shrinkage', seconds: 430, description: 'Understanding 40-70% curl shrinkage and proper hair stretching before cutting.' },
      { timestamp: '11:30', title: 'Crown Cowlick Vortex Identification & Combing Direction', seconds: 690, description: 'Combing spiral whorls with the grain to avoid unblendable dark spots.' },
      { timestamp: '14:00', title: 'Preventing Pseudofolliculitis Barbae (Razor Bumps)', seconds: 840, description: 'Grain cutting methods and avoiding aggressive counter-grain scraping on sensitive skin.' },
    ],
    overview:
      'Understanding cranial bone geometry and 4C curl behavior allows barbers to sculpt symmetrical haircuts tailored to each client’s unique skull shape without irritation.',
    keyTakeaways: [
      'The parietal ridge dictates where weight lines sit and where fade transitions begin.',
      '4C hair curls tightly right at the scalp; cutting against the grain on sensitive skin triggers razor bumps (Pseudofolliculitis Barbae).',
      'Always comb hair thoroughly with the grain and stretch curls gently before setting guide lines.',
    ],
    equipmentDiagrams: [
      {
        id: 'cranial-landmarks-diagram',
        title: 'Master Cranial Landmarks & Fade Boundary Map',
        category: 'Anatomical Topography',
        description: 'Visual reference guide showing bone structures and corresponding clipper guard transition zones.',
        diagramUrl: '/diagrams/barbing/week_2_head_anatomy.svg',
        caption: 'Parietal ridge establishes upper weight line; occipital bone anchors low/drop fade curves.',
        annotations: [
          { label: 'Apex (Top Center)', description: 'Highest point of skull determining vertical balance.', badge: 'Balance Datum' },
          { label: 'Parietal Ridge', description: 'Curvature boundary between top length and lateral fade.', badge: 'Weight Zone' },
          { label: 'Occipital Bone', description: 'Rear protrusion anchoring neckline tapers and drop fades.', badge: 'Fade Anchor' },
          { label: 'Temporal Recession', description: 'Frontal temple curvature guiding sharp vertical bar alignment.', badge: 'Edge Landmark' },
        ],
      },
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Cranial Landmark Palpation',
        action: 'Use fingertips to palpate and locate the occipital prominence at the back of the head and the temporal bones at the sides.',
        caution: 'Identify any moles, scars, or irregular bone spurs before running clippers.',
        standardMetric: 'Establish balanced horizontal guideline matching ear-to-ear plane.',
        imageUrl: '/diagrams/barbing/week_2_head_anatomy.svg',
        imageCaption: 'Manual fingertip palpation across the occipital shelf.',
        thumbnailBadge: 'Step 1 • Bone Palpation',
      },
      {
        stepNumber: 2,
        title: 'Crown Spiral Vortex Mapping',
        action: 'Comb hair outward radially from the crown center to identify the natural clockwise or counter-clockwise growth whorl.',
        caution: 'Cutting against the swirl creates unblendable dark patches.',
        standardMetric: 'Cut strictly in direction of swirl for uniform crown density.',
        imageUrl: '/diagrams/barbing/week_2_head_anatomy.svg',
        imageCaption: 'Crown spiral vortex growth vector identification.',
        thumbnailBadge: 'Step 2 • Vortex Mapping',
      },
      {
        stepNumber: 3,
        title: '4C Curl Tension & Stretch Preparation',
        action: 'Use a wide-tooth carbon pick to gently lift and stretch 4C coils from roots to tips without pulling the scalp.',
        caution: 'Do not over-stretch wet coils; 4C hair shrinks 40-70% upon drying.',
        standardMetric: 'Uniformly fluffed Afro silhouette ready for baseline graduation.',
        imageUrl: '/diagrams/barbing/week_2_head_anatomy.svg',
        imageCaption: 'Lifting coils to reveal true length before setting guard lines.',
        thumbnailBadge: 'Step 3 • Coil Stretch',
      },
    ],
    safetyAndSanitation: [
      'Inspect scalp for active dermatitis, tinea capitis, or open lesions before draping.',
      'Refuse razor edge-ups on active inflammatory acne or inflamed ingrown bumps.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Amarata, Etegwe, and Isaac Boro Expressway salons',
      marketInsight:
        'Clients in the Niger Delta frequently deal with heat and humidity sweat buildup that tightens 4C curls. Mastering dry curl stretching with wide-tooth picks is key to crisp lines.',
      equipmentSourcingTip: 'Use carbon-fiber antistatic picks and wooden boar bristle brushes to avoid static frizz during cranial mapping.',
    },
    vocabulary: [
      {
        term: 'Parietal Ridge',
        phonetic: 'puh-RYE-ih-tul rij',
        definition: 'The widest area of the head, starting at the temples and curving down to the bottom of the crown.',
        localContext: 'The dividing ridge where top length transitions into fade side walls.',
      },
      {
        term: 'Pseudofolliculitis Barbae',
        phonetic: 'SOO-doh-fah-lik-yoo-LY-tis',
        definition: 'Inflammatory bump disorder caused by curved hair curving back into the skin after close shaving.',
        localContext: 'Commonly called "shaving bumps" or "ingrown hair bumps" in local barbershops.',
      },
      {
        term: 'Occipital Shelf',
        definition: 'The anatomical ridge at the lower rear skull that serves as the natural anchor for taper fades.',
        localContext: 'The bone you feel just above the nape of the neck.',
      },
    ],
    markdownBody: `
## Week 2: Cranial Landmarks & 4C Texture Mapping

Understanding head anatomy and curl pattern behavior is what separates amateur trimmers from master barber artists.

### 1. Key Cranial Reference Landmarks
- **Occipital Bone:** The bone that protrudes at the base of the skull. This is the foundation anchor for drop fades and low fades.
- **Parietal Ridge:** The widest section of the skull. Transitioning guard sizes above this line creates head shape balance.
- **Apex & Crown:** The highest point of the head and the vortex where hair spirals in clockwise or counterclockwise directions.

### 2. Handling Coiled 4C Hair Textures
- Always cut **with the grain** on initial debulking passes.
- Avoid excessive stretching when wet; 4C hair shrinks 40-70% upon drying.
- Use a soft sponge or boar bristle brush to lay down cuticle layers before setting perimeter tapers.

### 3. Consultation Checklist for Sensitive Scalps
1. Check for keloidal scars or active razor bumps at the nape.
2. Verify if the client prefers a natural hairline or razor finish.
3. Recommend alcohol-free antiseptic toners for acne-prone skin.
    `,
  },
  {
    id: 'barbing-week-3',
    trackSlug: 'barbing',
    skillId: 7,
    weekNumber: 3,
    title: 'Clipper Mechanics, Lever Dynamics & Zero-Gap Blade Tuning',
    subtitle: 'Mastering magnetic vs. rotary motors, taper vs. fade blades, and precise screw calibration.',
    estimatedReadTimeMinutes: 7,
    heroImageUrl: '/diagrams/barbing/week_3_clipper_tapering.svg',
    heroImageCaption: 'Blade Calibration Schematic: 0.3mm–0.5mm moving-to-static blade offset and tension screw torque balancing.',
    videoDuration: '18:10',
    videoTimestamps: [
      { timestamp: '00:00', title: 'Clipper Motor Architecture (Magnetic vs. Rotary)', seconds: 0, description: 'Comparison of 7,200 SPM magnetic motors vs. high-torque rotary motors.' },
      { timestamp: '04:00', title: 'Clipper Lever Mechanics: Closed (0.5mm) vs. Open (2.4mm)', seconds: 240, description: 'Mastering micro-length graduation without guard attachments.' },
      { timestamp: '08:15', title: 'Step-by-Step Zero-Gap Bracket Calibration', seconds: 495, description: 'Loosening rear bracket screws and leveling the cutting blade edge.' },
      { timestamp: '12:40', title: 'Forearm Skin Glide & Safety Verification', seconds: 760, description: 'Testing blade sharpness against sensitive skin to ensure zero scratching.' },
      { timestamp: '15:30', title: 'Motor Tuning Screws & Harmonic Noise Dampening', seconds: 930, description: 'Adjusting side power screws to achieve smooth, quiet motor oscillation.' },
    ],
    overview:
      'A master barber must understand clipper engineering. Learn how to calibrate blade clearance to exactly 0.5mm without overlapping to guarantee crisp cuts without skin biting.',
    keyTakeaways: [
      'Never allow the moving cutting blade to extend past the stationary still blade (causes skin cutting).',
      'The clipper lever varies cutting length between 0.5mm (closed) and 2.4mm (open).',
      'Magnetic motors offer high speed for bulk removal; rotary motors provide strong torque for dense, wet hair.',
    ],
    equipmentDiagrams: [
      {
        id: 'zero-gap-schematic',
        title: 'Zero-Gap Blade Assembly & Clearances',
        category: 'Mechanical Engineering',
        description: 'Detailed mechanical view of cutting blade teeth offset behind the stationary guide blade plate.',
        diagramUrl: '/diagrams/barbing/week_3_clipper_tapering.svg',
        caption: 'Safety margin: 0.3mm–0.5mm setback prevents epidermal slicing while delivering razor-level lines.',
        annotations: [
          { label: 'Moving Cutting Blade', description: 'Oscillates at 7,200 strokes per minute to slice hairs.', badge: 'Moving Element' },
          { label: 'Stationary Guide Blade', description: 'Protects client skin from direct reciprocating motor teeth.', badge: 'Safety Guard' },
          { label: 'Tension Bracket Screws', description: 'Torqued evenly in 1/2 turn increments to prevent blade skew.', badge: 'Tuning Point' },
        ],
      },
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Blade Bracket Screw Loosening',
        action: 'Loosen the two rear tension screws on the blade bracket by one-half turn using a magnetic Phillips screwdriver.',
        caution: 'Do not remove screws entirely to avoid spring misalignment.',
        standardMetric: '1/2 turn loosening.',
        imageUrl: '/diagrams/barbing/week_3_clipper_tapering.svg',
        imageCaption: '1/2 turn counter-clockwise loosening with magnetic driver.',
        thumbnailBadge: 'Step 1 • Loosen Bracket',
      },
      {
        stepNumber: 2,
        title: 'Zero-Gap Alignment & Setback',
        action: 'Slide moving blade teeth parallel to stationary blade teeth with a 0.5mm safety setback from the edge.',
        caution: 'Verify moving teeth are strictly behind stationary teeth across the full width.',
        standardMetric: '0.3mm - 0.5mm gap tolerance.',
        imageUrl: '/diagrams/barbing/week_3_clipper_tapering.svg',
        imageCaption: 'Parallel alignment with 0.5mm safety margin.',
        thumbnailBadge: 'Step 2 • Set 0.5mm Gap',
      },
      {
        stepNumber: 3,
        title: 'Torque Lock & Forearm Skin Glide Test',
        action: 'Alternate tightening the left and right screws evenly; test blade on the inner wrist or back of hand.',
        caution: 'If it scratches skin during light pressure pass, immediately increase the safety setback.',
        standardMetric: 'Smooth gliding touch without snagging.',
        imageUrl: '/diagrams/barbing/week_3_clipper_tapering.svg',
        imageCaption: 'Forearm gliding test for zero skin irritation.',
        thumbnailBadge: 'Step 3 • Skin Test',
      },
    ],
    safetyAndSanitation: [
      'Unplug corded clippers or disengage battery lock before opening blade assembly.',
      'Check power cords regularly for frayed insulation caused by station swivel hooks.',
      'Always use a surge protector to prevent power fluctuation damage in generators.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Yenagoa Technical Clipper Calibration & Tool Maintenance Labs',
      marketInsight:
        'Frequent power voltage fluctuations can cause magnetic motor springs to chatter. Barbers who recalibrate their own power screws and maintain 0.3mm–0.5mm blade clearance ensure quiet, reliable cutting performance.',
      equipmentSourcingTip: 'Ceramic moving blades and titanium zero-gap brackets stay up to 75% cooler during continuous workshop trimming.',
    },
    vocabulary: [
      {
        term: 'Zero-Gapping',
        definition: 'The mechanical alignment where cutting blade teeth sit almost flush with stationary teeth for bald-closeness.',
        localContext: 'Essential tuning step for creating razor-sharp perimeter lines and clean skin fades.',
      },
      {
        term: 'Clipper Lever (Open / Closed)',
        definition: 'A side-mounted mechanism that moves the stationary blade forward (closed) or backward (open) to change length.',
        localContext: 'Lever closed = 000 (shortest); Lever open = #1/2 (longest base length).',
      },
      {
        term: 'Ceramic Blade',
        definition: 'A zirconium oxide cutting blade that stays up to 75% cooler than traditional high-carbon steel.',
        localContext: 'Essential in hot Bayelsa climates for continuous multi-client trimming without burning scalps.',
      },
    ],
    markdownBody: `
## Week 3: Clipper Mechanics & Zero-Gap Blade Tuning

Clipper calibration is the key to effortless fading and sharp edge-ups without irritating sensitive skin.

### 1. Motor Types & Use Cases
- **Magnetic Motors:** High cutting speed (7,200 SPM), ideal for dry, bulk debulking and crisp detailing.
- **Rotary Motors:** Highest torque and power, consistent speed through thick, coarse, and damp hair textures.
- **Pivot Motors:** High power with lower speed, excellent for wet hair and heavy bulk.

### 2. The Golden Rule of Zero-Gapping
When zero-gapping a trimmer:
1. The moving blade must NEVER overhang the static blade.
2. Maintain a hairline gap of **0.3mm – 0.5mm**.
3. Always conduct a skin drag test on your forearm before touching a client’s neckline or temple.

### 3. Noise Dampening & Power Screw Calibration
- On magnetic clippers (e.g., Wahl Super Taper), turn the side power screw clockwise until you hear a sharp clicking clatter.
- Turn counter-clockwise one half-turn until the sound becomes a smooth, quiet hum.
    `,
  },
  {
    id: 'barbing-week-4',
    trackSlug: 'barbing',
    skillId: 7,
    weekNumber: 4,
    title: 'The Flawless Fade: Low, Mid & High Taper Fading Architecture',
    subtitle: 'Systematic guard progression, lever-feathering, and eliminating harsh weight guidelines.',
    estimatedReadTimeMinutes: 8,
    heroImageUrl: '/diagrams/barbing/week_4_fade_technique.svg',
    heroImageCaption: 'Gradient Architecture: 0mm skin baseline, 0.5mm–1.2mm lever open band, and #1/#1.5 guard feather transitions.',
    videoDuration: '22:15',
    videoTimestamps: [
      { timestamp: '00:00', title: 'Fade Topography: Low, Mid, High & Burst Fades', seconds: 0, description: 'Anatomical placement and contrast curves for modern fade variations.' },
      { timestamp: '03:45', title: 'Setting the Primary Bald Guideline (Zone 1)', seconds: 225, description: 'Using trimmers and foil shavers with gentle downward-and-scoop motions.' },
      { timestamp: '08:10', title: 'The "C-Scoop" Wrist Flick & Lever Feathering', seconds: 490, description: 'Flicking out at guideline boundaries to prevent creating hard lines.' },
      { timestamp: '13:30', title: 'Guard Sequencing (#0.5, #1, #1.5, #2)', seconds: 810, description: 'Stepping up guards systematically to blend bald lines into dense top bulk.' },
      { timestamp: '18:00', title: 'Corner-Blade Erasing & Mirror Cross-Check', seconds: 1080, description: 'Using the outer 3 teeth of the blade and mirror reflection to spot dark patches.' },
    ],
    overview:
      'Fading is the pinnacle of modern barbering. Master the 5-step lever-feathering method to blend skin-bald baselines seamlessly into long top bulk without hard lines.',
    keyTakeaways: [
      'Establish your bald baseline with light, upward C-scoop motions to prevent digging.',
      'Use the #1 guard lever open (3mm) to create your primary transition zone above the bald line.',
      'Employ the corners of the clipper blade to target and erase stubborn dark weight spots.',
    ],
    equipmentDiagrams: [
      {
        id: 'fade-heights-map',
        title: 'Fade Zone Graduation & Guard Stepping',
        category: 'Cutting Architecture',
        description: 'Cross-sectional elevation guide mapping guard heights against head contours.',
        diagramUrl: '/diagrams/barbing/week_4_fade_technique.svg',
        caption: 'Low Fade (1cm above ear), Mid Fade (temple level), High Fade (parietal crest).',
        annotations: [
          { label: 'Zone 1: Skin Base (0mm)', description: 'Foil shaver / trimmer bald line.', badge: 'Bald Foundation' },
          { label: 'Zone 2: Half Guard (1.5mm)', description: 'Lever open blade erasing base boundary.', badge: 'Feather Zone' },
          { label: 'Zone 3: Guard #1 Open (3mm)', description: 'Middle blend band connecting to bulk.', badge: 'Transition Band' },
          { label: 'Zone 4: Weight Line (#1.5 - #2)', description: 'Flaring out with C-scoop motion.', badge: 'Bulk Junction' },
        ],
      },
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Bald Guide Line Establishment',
        action: 'Set the initial bald line with trimmer or foil shaver using a gentle downward-then-scoop motion at the desired height.',
        caution: 'Do not press hard into the skin; let the blade weight do the work.',
        standardMetric: 'Uniform height on both left and right cranial hemispheres.',
        imageUrl: '/diagrams/barbing/week_4_fade_technique.svg',
        imageCaption: 'Setting bald perimeter guide line around parietal curve.',
        thumbnailBadge: 'Step 1 • Bald Baseline',
      },
      {
        stepNumber: 2,
        title: 'Lever Open Guideline Band (#0.5)',
        action: 'With clipper lever fully open (no guard), create a 1/2-inch guideline band above the bald baseline.',
        caution: 'Maintain constant flicking motion away from scalp at the top edge of the zone.',
        standardMetric: '1.2cm (1/2 inch) consistent band height.',
        imageUrl: '/diagrams/barbing/week_4_fade_technique.svg',
        imageCaption: '1/2 inch lever open expansion pass.',
        thumbnailBadge: 'Step 2 • 1/2" Open Band',
      },
      {
        stepNumber: 3,
        title: 'Guard Stepping & Lever Blending',
        action: 'Step up to #1 Guard Open, then #1.5 Guard; blend boundary lines by adjusting lever halfway (half-notches).',
        caution: 'Always brush hair down after every 2 clipper passes to see true hair laying position.',
        standardMetric: 'Seamless gradient from 0mm to 6mm.',
        imageUrl: '/diagrams/barbing/week_4_fade_technique.svg',
        imageCaption: 'Corner-blade feathering to erase demarcation lines.',
        thumbnailBadge: 'Step 3 • Notch Blend',
      },
      {
        stepNumber: 4,
        title: 'Corner-Blade Dark Spot Erasing',
        action: 'Tilt clipper onto the corner 3-4 teeth only; tap lightly into stubborn dark shadows along the weight line.',
        caution: 'Using the full blade width on dark spots creates new indentations.',
        standardMetric: 'Even, shadow-free grayscale transition in mirror reflection.',
        imageUrl: '/diagrams/barbing/week_4_fade_technique.svg',
        imageCaption: 'Using corner teeth to detail dark patches.',
        thumbnailBadge: 'Step 4 • Corner Erase',
      },
    ],
    safetyAndSanitation: [
      'Sanitize clipper guard attachments in Barbicide between every fade service.',
      'Use talc-free neck dusting brushes or single-use sanek strips to clear fallen hair.',
      'Check skin for open abrasions before using foil shavers on bald baselines.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Ekeki Park, Biogbolo, and Otuoke Grooming Studios',
      marketInsight:
        'Mid-skin tapers with burst drop fades around the occipital bone require continuous boar-bristle brushing and half-guard (#0.5 and #1.5) C-scoop lever control for a seamless gradient.',
      equipmentSourcingTip: 'Double-magnet guard sets (#0.5 and #1.5) lock securely onto taper blades without slipping during high-speed C-scoop flicking.',
    },
    vocabulary: [
      {
        term: 'C-Scoop Motion',
        definition: 'Curving the clipper path outward away from the scalp like the letter C as you reach the top of each stroke.',
        localContext: 'The core hand movement preventing harsh guide lines.',
      },
      {
        term: 'Fading the Line Down',
        definition: 'Starting with a larger guard at the top and reducing guard sizes downward into the bald line.',
        localContext: 'A popular blending technique to preserve natural hair weight.',
      },
      {
        term: 'Drop Fade',
        definition: 'A fade where the guideline dips down behind the ear following the natural curve of the occipital bone.',
        localContext: 'The most popular modern fade requested by clients in Bayelsa.',
      },
    ],
    markdownBody: `
## Week 4: The Flawless Fade & Taper Blueprint

A clean fade is an illusion of light and shadow created by millimeter-precise hair graduation.

### 1. Fade Categories & Placement
- **Low Fade:** Begins just above the ears and follows the curve of the nape. Preserves maximum dark density.
- **Mid Fade:** Guideline begins at the temple and curves across the occipital bone. The most versatile cut for all face shapes.
- **High Fade:** Begins high at the parietal ridge and transitions rapidly. Creates a bold, dramatic contrast.

### 2. The 4-Step Blend Equation
1. **0mm (Skin):** Trimmer / Shaver baseline.
2. **0.5mm - 1.2mm:** Clipper lever Open / Halfway.
3. **3mm (1/8"):** #1 Guard lever closed.
4. **4.5mm (3/16"):** #1.5 Guard lever open, flicking out into top bulk.

### 3. Eliminating the Hard Line
- Never move the clipper straight up without pulling outward at the top of the stroke.
- If a line persists between 0mm and 0.5mm, close the lever 3/4 and use ONLY the outer 3 teeth of the blade to tap directly on the line.
    `,
  },
  {
    id: 'barbing-week-5',
    trackSlug: 'barbing',
    skillId: 7,
    weekNumber: 5,
    title: 'Precision Shear Mechanics, Sectioning & Scissor-Over-Comb',
    subtitle: 'Mastering ergonomic shear grip, traveling guide sections, texturizing shears, and shear-over-comb blending.',
    estimatedReadTimeMinutes: 7,
    heroImageUrl: '/diagrams/barbing/week_5_scissor_texturizing.svg',
    heroImageCaption: 'Shear Mechanics: 45° comb angle, thumb fulcrum pivot, and continuous scissor-over-comb elevation.',
    videoDuration: '17:50',
    videoTimestamps: [
      { timestamp: '00:00', title: 'Shear Anatomy & Ergonomic Grip (Still Thumb Rule)', seconds: 0, description: 'Holding shears with ring finger anchor and isolated thumb fulcrum motion.' },
      { timestamp: '03:30', title: 'Clipper-Over-Comb Bulk Graduation on 4C Textures', seconds: 210, description: 'Angling barber comb at 45 degrees to blend side walls into top length.' },
      { timestamp: '08:00', title: 'Scissor-Over-Comb for Crown Texture & Volume Control', seconds: 480, description: 'Continuous upward comb travel synchronized with high-speed shear snips.' },
      { timestamp: '12:15', title: 'Thinning Shears (28-Tooth) for Weight Removal', seconds: 735, description: 'Softening dense hair sections without sacrificing overall profile silhouette.' },
      { timestamp: '15:20', title: 'Cross-Sectional Flat Top Leveling & Quality Checks', seconds: 920, description: 'Checking horizontal planes and vertical perpendicularity with mirror guides.' },
    ],
    overview:
      'Shears provide subtle texture, softness, and volume control that clippers cannot duplicate. Master scissor control and finger angles for classic and modern styling.',
    keyTakeaways: [
      'Only the thumb moves when operating Japanese convex shears; the still blade rests on the ring finger.',
      'Scissor-over-comb eliminates clipper steps and blends bulk seamlessly into faded side walls.',
      'Thinning shears remove 20-30% of bulk without reducing overall length.',
    ],
    equipmentDiagrams: [
      {
        id: 'shear-ergonomics-diagram',
        title: 'Master Shear Anatomy & Finger Rest Geometry',
        category: 'Shear Mechanics',
        description: 'Anatomical finger placement showing thumb socket hinge, still ring finger support, and pinky tang balance.',
        diagramUrl: '/diagrams/barbing/week_5_scissor_texturizing.svg',
        caption: 'Convex Japanese cobalt steel blade operates smoothly with zero wrist strain.',
        annotations: [
          { label: 'Still Blade & Ring Finger Loop', description: 'Remains stationary as the stable reference cutting plane.', badge: 'Anchor Loop' },
          { label: 'Moving Blade & Thumb Tip', description: 'Operates as sole moving lever with minimal 1/3 tip insertion.', badge: 'Fulcrum Hinge' },
          { label: 'Texturizing Teeth (28-32 T)', description: 'Notched teeth remove bulk while leaving length intact.', badge: 'Bulk Reducer' },
        ],
      },
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Ergonomic Shear Grip Alignment',
        action: 'Insert ring finger into still blade loop, rest pinky on finger tang, insert thumb tip 1/3 into moving loop.',
        caution: 'Never push thumb past the first knuckle; causes wrist tendon fatigue and irregular cut angles.',
        standardMetric: 'Thumb operates exclusively as the fulcrum hinge.',
        imageUrl: '/diagrams/barbing/week_5_scissor_texturizing.svg',
        imageCaption: 'Ergonomic shear grip with pinky tang balance.',
        thumbnailBadge: 'Step 1 • Thumb Grip',
      },
      {
        stepNumber: 2,
        title: 'Scissor-Over-Comb Graduation',
        action: 'Angle cutting comb outward at 45 degrees from the parietal ridge; open and close shears rapidly as comb climbs.',
        caution: 'Never stop the scissor cadence while moving the comb.',
        standardMetric: 'Comb moves upward smoothly at 2 cm/sec.',
        imageUrl: '/diagrams/barbing/week_5_scissor_texturizing.svg',
        imageCaption: '45° comb angle with rapid rhythmic scissor snips.',
        thumbnailBadge: 'Step 2 • 45° Comb Ascent',
      },
      {
        stepNumber: 3,
        title: 'Traveling Guideline Crown Leveling',
        action: 'Part top hair in 1/2-inch vertical subsections; carry 1/4 of previous cut section forward to guide the next snip.',
        caution: 'Maintain constant 90° elevation from the skull curve to prevent uneven lengths.',
        standardMetric: 'Strict horizontal flatness across Afro/curly top plane.',
        imageUrl: '/diagrams/barbing/week_5_scissor_texturizing.svg',
        imageCaption: 'Traveling guide subsectioning across top crown.',
        thumbnailBadge: 'Step 3 • Traveling Guide',
      },
    ],
    safetyAndSanitation: [
      'Never catch falling shears in mid-air; step back and let them drop to avoid deep lacerations.',
      'Oil shear pivot screws daily with 1 drop of shear lubricant to maintain tension.',
      'Store shears in a padded leather holster, never loose in tool drawers.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Executive Grooming Studios in Yenagoa',
      marketInsight:
        'Scissor-trimmed classic executive crowns require disciplined 45-degree comb elevation and still-thumb shear control to blend side walls smoothly into the parietal ridge.',
      equipmentSourcingTip: '6.0-inch 440C Japanese cobalt steel shears provide high edge retention and corrosion resistance in humid air.',
    },
    vocabulary: [
      {
        term: 'Traveling Guide',
        definition: 'A guideline that moves with each newly parted subsection of hair to maintain uniform top length.',
        localContext: 'Used when leveling the top of an Afro or texturizing curly crowns.',
      },
      {
        term: 'Shear-Over-Comb',
        definition: 'Holding the hair with a comb while simultaneously cutting hair protruding through the comb teeth with shears.',
        localContext: 'The master technique for blending bulky crown hair into side tapers.',
      },
      {
        term: 'Texturizing Shears',
        definition: 'Shears with comb-like teeth along one blade that cut only a fraction of hairs with each snip.',
        localContext: 'Used to reduce density in thick Afro hair without creating holes.',
      },
    ],
    markdownBody: `
## Week 5: Precision Shear Mechanics & Scissor-Over-Comb

Shear mechanics elevate a standard clipper operator into a versatile hair architect.

### 1. The Anatomy of Master Shears
- **Convex Blade:** Razor-sharp Japanese edge for smooth slide cutting and soft finishes.
- **Beveled Edge:** Robust German steel edge, ideal for blunt, crisp line sectioning.
- **Finger Tang:** Provides balance and resting support for the pinky finger.

### 2. Scissor-Over-Comb Mastery
- Keep the comb teeth facing slightly upward.
- Move the comb continuously up the head; never cut in one stationary spot twice.
- Always use the wide teeth of the cutting comb for thick afro textures to prevent uneven tension pulling.

### 3. Thumb Isolation Discipline
- Place the shears in your hand and rest your index and middle fingers along the top bridge.
- Move ONLY your thumb up and down like tapping a key. If your whole hand is opening and closing, your cutting angle will wobble.
    `,
  },
  {
    id: 'barbing-week-6',
    trackSlug: 'barbing',
    skillId: 7,
    weekNumber: 6,
    title: 'Razor-Sharp Edging, Temple Bars & Straight Razor Safety',
    subtitle: 'Achieving symmetrical vertical bars, forehead line-ups, blade angles, and styptic antiseptic protocols.',
    estimatedReadTimeMinutes: 7,
    heroImageUrl: '/diagrams/barbing/week_6_lineup_razor.svg',
    heroImageCaption: 'Line-Up Geometry: Center-out forehead baseline, 90° temple vertical bar, and 30° straight razor skin stretch.',
    videoDuration: '21:00',
    videoTimestamps: [
      { timestamp: '00:00', title: 'Hairline Geometry & Natural Perimeter Mapping', seconds: 0, description: 'Balancing frontal hairlines without pushing back natural growth borders.' },
      { timestamp: '04:15', title: 'Trimmer Blade Leveling on Temple Vertical Bars', seconds: 255, description: 'Aligning vertical side bars perpendicular to the eyebrow arch.' },
      { timestamp: '08:40', title: 'Hot Towel Steaming & Shave Gel Application', seconds: 520, description: 'Softening coarse follicle roots with warm moisture and lubricating gel.' },
      { timestamp: '14:20', title: 'The 30-Degree Straight Razor Rule & Two-Hand Skin Stretch', seconds: 860, description: 'Holding Turkish/Shavette razors at 30° while stretching skin taut with opposite thumb.' },
      { timestamp: '18:10', title: 'Styptic Powder Treatment & Cooling Astringent Finish', seconds: 1090, description: 'Immediate clinical treatment for minor razor nicks and antiseptic sealing.' },
    ],
    overview:
      'The line-up (edge-up) defines the final cut. Master symmetrical facial geometry, tension stretching, straight razor shaving at a 30-degree angle, and strict single-use blade hygiene.',
    keyTakeaways: [
      'Always start from the center of the forehead and work toward the outer corners for natural symmetry.',
      'Hold the straight razor at an exact 30-degree angle to the skin with firm three-point skin stretching.',
      'Never push back a client’s natural hairline; follow natural growth boundaries.',
    ],
    equipmentDiagrams: [
      {
        id: 'straight-razor-angles-map',
        title: '30-Degree Straight Razor Attack Angle & Skin Stretch',
        category: 'Precision Shaving',
        description: 'Biomechanical cross-section demonstrating correct 30° blade incidence angle relative to the epidermal layer.',
        diagramUrl: '/diagrams/barbing/week_6_lineup_razor.svg',
        caption: 'Angle > 30° causes nicks; angle < 30° skates without cutting flush.',
        annotations: [
          { label: '30° Optimal Blade Pitch', description: 'Slices hair flush with follicle opening without abrading stratum corneum.', badge: 'Master Pitch' },
          { label: 'Three-Point Skin Stretch', description: 'Thumb and index pull skin taut in opposite direction of blade stroke.', badge: 'Tension Lock' },
          { label: 'Single-Use Disposable Blade', description: 'Pre-split half razor changed fresh for every single client.', badge: 'Biohazard Safety' },
        ],
      },
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Forehead Center Guide Mark',
        action: 'With trimmer upright, tap the center-most point of the front hairline to establish baseline depth.',
        caution: 'Do not push back into natural baby hairs or recession points.',
        standardMetric: 'Level with client’s horizontal brow bridge.',
        imageUrl: '/diagrams/barbing/week_6_lineup_razor.svg',
        imageCaption: 'Center baseline tap marking horizontal forehead guide.',
        thumbnailBadge: 'Step 1 • Center Datum',
      },
      {
        stepNumber: 2,
        title: 'Vertical Bar & Temple Hook',
        action: 'Form a crisp 90-degree angle at the temple junction connecting to the vertical bar beside the eye corner.',
        caution: 'Check client from front mirror reflection to confirm vertical bars are parallel.',
        standardMetric: 'Strict 90° temple angle.',
        imageUrl: '/diagrams/barbing/week_6_lineup_razor.svg',
        imageCaption: '90° temple corner connecting to eye landmark vertical bar.',
        thumbnailBadge: 'Step 2 • 90° Temple Bar',
      },
      {
        stepNumber: 3,
        title: 'Straight Razor Skin Stretching',
        action: 'Apply clear shave gel; pull skin taut with non-dominant thumb; glide blade at 30° in short 1cm strokes.',
        caution: 'Never glide a razor sideways across the skin plane.',
        standardMetric: '30-degree blade pitch relative to skin.',
        imageUrl: '/diagrams/barbing/week_6_lineup_razor.svg',
        imageCaption: '30° straight razor stroke with thumb counter-tension.',
        thumbnailBadge: 'Step 3 • 30° Razor Stroke',
      },
      {
        stepNumber: 4,
        title: 'Sharps Disposal & Antiseptic Soothing',
        action: 'Eject used razor blade directly into puncture-proof biohazard box; apply witch hazel and alcohol-free soothing balm.',
        caution: 'Never handle used razor blades with bare fingertips.',
        standardMetric: 'Immediate disposal after each client.',
        imageUrl: '/diagrams/barbing/week_6_lineup_razor.svg',
        imageCaption: 'Safe disposal in certified biohazard container.',
        thumbnailBadge: 'Step 4 • Sharps Box',
      },
    ],
    safetyAndSanitation: [
      'Discard each half-razor blade into designated biohazard puncture-proof sharps box after single client use.',
      'Spray alcohol-free antiseptic toner followed by witch hazel soothing mist to close pores.',
      'Always use a fresh styptic powder applicator swab if treating minor nicks.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Kpansia, Tombia & Oxbow Lake Grooming Workshops',
      marketInsight:
        'Line-up symmetry and razor safety rely on starting at the center forehead anchor, applying clear lubricating shave gel, and maintaining a 30-degree blade angle with Three-Point Skin Stretch.',
      equipmentSourcingTip: 'Use individually wrapped single-edge pre-split platinum razor blades and dispose of every blade immediately into a biohazard sharps container.',
    },
    vocabulary: [
      {
        term: 'Three-Point Skin Stretch',
        definition: 'Using thumb, index finger, and blade heel to keep skin flat and taut during razor gliding.',
        localContext: 'Guarantees zero skin wrinkles and completely prevents nicks and cuts.',
      },
      {
        term: 'Styptic Powder',
        phonetic: 'STIP-tik',
        definition: 'An aluminum-sulfate antiseptic compound that immediately stops capillary bleeding from minor nicks.',
        localContext: 'Essential safety item required at every certified barber station.',
      },
      {
        term: 'Shavette Razor',
        definition: 'A straight razor that uses disposable single-use snap blades instead of a stropped permanent blade.',
        localContext: 'The only legally approved straight razor for commercial barbershops in modern sanitation standards.',
      },
    ],
    markdownBody: `
## Week 6: Razor-Sharp Edging, Temple Bars & Straight Razor Safety

The line-up is your signature card. Precision symmetry and straight razor confidence create loyal lifelong clients.

### 1. Symmetrical Line-Up Blueprint
1. **Center Out:** Establish the middle mark, then tap smoothly towards the right temple. Return and tap towards the left.
2. **Vertical Bars:** Must align with the outer corner of the eye and temple bone.
3. **C-Cups:** Curve smoothly along the sideburn contour into the beard line.

### 2. The 30-Degree Straight Razor Rule
- **Angle > 30°:** Blade digs into epidermis, causing razor burn or cuts.
- **Angle < 30°:** Blade skates over hair without cutting flush to skin.
- **Angle = 30°:** Effortless slicing through follicle shafts with baby-smooth skin finish.

### 3. Pre-Shave Prep for Coarse Hair
- Apply warm moist towel for 2 minutes to soften keratin fibers.
- Use clear lubricating shave gel so guidelines remain 100% visible during straight razor gliding.
    `,
  },
  {
    id: 'barbing-week-7',
    trackSlug: 'barbing',
    skillId: 7,
    weekNumber: 7,
    title: 'Color Enhancements, Texture Sponging & Chemical Care',
    subtitle: 'Airbrush pigment application, semi-permanent hair fibers, curl twist sponges, and scalp conditioning.',
    estimatedReadTimeMinutes: 7,
    heroImageUrl: '/diagrams/barbing/week_7_advanced_styling.svg',
    heroImageCaption: 'Enhancement Protocol: Stencil card isolation, 0.3mm airbrush mist gradient, and unidirectional curl sponging.',
    videoDuration: '19:40',
    videoTimestamps: [
      { timestamp: '00:00', title: 'Principles of Natural Enhancement vs. Haircut Foundation', seconds: 0, description: 'Enhancement ethics: accentuating crisp cuts rather than covering poor blending.' },
      { timestamp: '03:40', title: 'Airbrush Gun Setup & Semi-Permanent Dye Formulation', seconds: 220, description: 'Mixing water-resistant cosmetic pigment and calibrating 25 PSI mini-compressors.' },
      { timestamp: '08:15', title: 'Stencil Card Masking & Hairline Gradient Feathering', seconds: 495, description: 'Holding acrylic cards at 45° to project crisp perimeter lines with soft mist fades.' },
      { timestamp: '12:30', title: 'Keratin Fiber Application & Holding Spray Sealant', seconds: 750, description: 'Filling thinning temple corners with electro-static fibers and locking with cool air.' },
      { timestamp: '16:00', title: 'Unidirectional Curl Twist Sponging Technique', seconds: 960, description: 'Applying leave-in conditioner and rotating sponge in ONE continuous direction.' },
    ],
    overview:
      'Modern grooming combines haircutting with cosmetic styling enhancements. Learn airbrush color blending, water-resistant fibers, and curl sponge texturing for high-definition photography finishes.',
    keyTakeaways: [
      'Always perform a skin patch test behind the ear 15 minutes before full enhancement application.',
      'Enhancements should complement a sharp haircut, never mask poor fading technique.',
      'Hold airbrush nozzle 2-3 inches away from hair cards to avoid overspray blotches.',
    ],
    equipmentDiagrams: [
      {
        id: 'airbrush-enhancement-setup',
        title: 'Airbrush Compressor & Fiber Card Alignment',
        category: 'Enhancement Apparatus',
        description: 'Cordless rechargeable mini-compressor (25 PSI) with 0.3mm gravity-feed nozzle and acrylic business card template.',
        diagramUrl: '/diagrams/barbing/week_7_advanced_styling.svg',
        caption: 'Feathering trigger allows light misting that fades naturally from hairline into skin.',
        annotations: [
          { label: '0.3mm Fine Detail Nozzle', description: 'Atomizes semi-permanent dye without spitting droplets.', badge: 'Nozzle Spec' },
          { label: 'Acrylic Enhancement Stencil Card', description: 'Shields skin and defines razor-crisp hairline boundary.', badge: 'Masking Tool' },
          { label: 'Holding Spray Sealant', description: 'Locks fibers and pigment against sweat and light humidity.', badge: 'Water-Resistant' },
        ],
      },
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Enhancement Card Placement',
        action: 'Hold flexible fiber enhancement card firmly along the cut hairline to shield the forehead skin.',
        caution: 'Ensure card does not shift during spraying to keep lines sharp.',
        standardMetric: '45-degree angled card hold.',
        imageUrl: '/diagrams/barbing/week_7_advanced_styling.svg',
        imageCaption: 'Holding acrylic card at 45° along hairline perimeter.',
        thumbnailBadge: 'Step 1 • Stencil Guard',
      },
      {
        stepNumber: 2,
        title: 'Airbrush Compressor Mist Pass',
        action: 'Lightly trigger airbrush gun using black/dark brown semi-permanent dye in short feathering bursts.',
        caution: 'Over-concentrating pigment creates an unnatural painted block look.',
        standardMetric: 'Light gradient mist, darkening towards perimeter boundary.',
        imageUrl: '/diagrams/barbing/week_7_advanced_styling.svg',
        imageCaption: 'Feathered mist spray held 2 inches away from card edge.',
        thumbnailBadge: 'Step 2 • Airbrush Mist',
      },
      {
        stepNumber: 3,
        title: 'Holding Spray Lock & Cool Shot',
        action: 'Mist alcohol-free extra-hold styling spray over fibers from 10 inches away; lock with cool blowdryer air.',
        caution: 'Do not use high heat as it liquefies pigment.',
        standardMetric: '20 seconds cool-shot dry.',
        imageUrl: '/diagrams/barbing/week_7_advanced_styling.svg',
        imageCaption: 'Cool-shot blowdryer pass locking fibers in place.',
        thumbnailBadge: 'Step 3 • Cool-Lock',
      },
      {
        stepNumber: 4,
        title: 'Unidirectional Curl Twist Sponging',
        action: 'Apply light leave-in conditioning cream; rotate curl sponge in small circular motions in ONE direction across head.',
        caution: 'Reversing rotational direction mid-way untwists the formed curl definition.',
        standardMetric: '2-3 minutes continuous unidirectional rotation.',
        imageUrl: '/diagrams/barbing/week_7_advanced_styling.svg',
        imageCaption: 'Consistent clockwise curl sponge rotation for textured coils.',
        thumbnailBadge: 'Step 4 • Curl Sponge',
      },
    ],
    safetyAndSanitation: [
      'Clean airbrush nozzle with cleaning solvent after every service to prevent pigment nozzle clogging.',
      'Do not apply chemical dyes over freshly razor-scraped raw skin.',
      'Ensure client has no known allergies to hair fiber resins before spraying.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Yenagoa Event Styling & Photography Grooming Studios',
      marketInsight:
        'High-definition photo finishes require light airbrush atomization held 2–3 inches behind a bevel stencil card, unidirectional clockwise curl sponging, and pH-balanced chemical neutralization.',
      equipmentSourcingTip: 'Rechargeable cordless handheld airbrush guns with 0.3mm nozzles provide even pigment atomization and should be flushed with isopropyl alcohol after each session.',
    },
    vocabulary: [
      {
        term: 'Hair Enhancement Fibers',
        definition: 'Microscopic keratin or cotton fibers that cling electrostatically to existing hair to build appearance of density.',
        localContext: 'Used on thinning corners and temple lines to create full, thick lines.',
      },
      {
        term: 'Curl Sponge',
        definition: 'A specialized textured foam sponge with holes or grooves that creates defined coils and twists on 4C hair.',
        localContext: 'Commonly known as "twist sponge" or "magic sponge".',
      },
      {
        term: 'Semi-Permanent Pigment',
        definition: 'A water-resistant cosmetic colorant that sits on hair cuticle layers and washes out after 3-5 days.',
        localContext: 'Used in airbrush systems for high-definition event styling.',
      },
    ],
    markdownBody: `
## Week 7: Enhancements, Texture Sponging & Chemical Care

Enhancements provide that HD photo finish that pops on social media and wedding events.

### 1. Principles of Natural Enhancements
- Enhancement should be an accent, not a substitute for accurate clipper symmetry.
- Match dye tone to the client’s natural follicle shade (Jet Black vs. Natural Dark Brown).
- Use business card or acrylic enhancement stencils to shield skin.

### 2. Curl Sponging Technique
- Apply leave-in moisturizing lotion or curl custard.
- Rub sponge in small circular motions in **ONE direction only** across the entire head for 2-3 minutes.
- Changing rotational directions mid-way untwists the curls!

### 3. Cleaning the Airbrush Gun
- Flush the nozzle with warm water and isopropyl alcohol after each client.
- Submerge needle cap in cleaning solvent to avoid nozzle clogging.
    `,
  },
  {
    id: 'barbing-week-8',
    trackSlug: 'barbing',
    skillId: 7,
    weekNumber: 8,
    title: 'Barbershop Hygiene Operations, Client Consultation & Workshop Standards',
    subtitle: 'Mastering 4-zone workstation sanitation, structured 4-point client scalp consultations, weekly clipper teardown maintenance, and clean solar-powered studio operations.',
    estimatedReadTimeMinutes: 8,
    heroImageUrl: '/diagrams/barbing/week_8_shop_management.svg',
    heroImageCaption: 'Barbershop Workshop Architecture: Ergonomic styling stations, 4-zone Barbicide & UV-C sterilization island, and quiet solar inverter backup.',
    videoDuration: '24:30',
    videoTimestamps: [
      { timestamp: '00:00', title: 'Barbershop Floorplan Architecture & 4-Zone Sanitation Layout', seconds: 0, description: 'Ergonomic layout design for hydraulic chairs, decontamination sink, and UV-C sterilization hub.' },
      { timestamp: '04:30', title: 'Solar Inverter Integration for Quiet, Fume-Free Workshop Power', seconds: 270, description: 'Operating a 2.5kVA pure sine wave inverter and LiFePO4 battery bank for stable lighting and clipper charging.' },
      { timestamp: '10:15', title: 'Structured 4-Point Client Scalp & Style Consultation', seconds: 615, description: 'Assessing cranial landmarks, scalp sensitivity, cowlick direction, and guard preferences before cutting.' },
      { timestamp: '15:40', title: 'Weekly Clipper Blade Teardown & Preventive Maintenance', seconds: 940, description: 'Unscrewing blades, clearing internal cam-cavity hair felt, solvent degreasing, and 0.4mm re-alignment.' },
      { timestamp: '20:00', title: 'Apprentice Safety Supervision & Multi-Point Quality Control', seconds: 1200, description: 'Enforcing standardized hygiene checklists, sharps disposal audits, and mirror symmetry inspections.' },
    ],
    overview:
      'Combine master barber craftsmanship with disciplined workshop hygiene, structured client consultations, and weekly preventive tool maintenance for safe, reliable operations.',
    keyTakeaways: [
      'Segregate every workstation into four strict zones: Used Tool Tray, Pre-Cleaning Brush/Wash Area, Barbicide/UV-C Disinfection Island, and Enclosed Clean Storage.',
      'Conduct a 4-point pre-service consultation through the station mirror to map cranial landmarks, check scalp health, and record exact guard numbers.',
      'Perform a full weekly clipper blade teardown to clear compacted hair felt from the cam-follower cavity and re-calibrate the 0.3mm–0.5mm safety setback.',
    ],
    equipmentDiagrams: [
      {
        id: 'barbershop-floorplan-layout',
        title: '3-Chair Professional Barbershop Floorplan & 4-Zone Sterilization Setup',
        category: 'Workshop Architecture',
        description: 'Optimized ergonomic workshop layout featuring dedicated 4-zone sterilization island, client wash basin, and 2.5kVA solar backup system.',
        diagramUrl: '/diagrams/barbing/week_8_shop_management.svg',
        caption: 'Keeps station workflow hygienic, organized, quiet, and 100% fume-free.',
        annotations: [
          { label: 'Chair Stations (3x Hydraulic)', description: 'Spaced 1.5m apart with covered clean-storage drawers and high-CRI LED lighting.', badge: 'Work Stations' },
          { label: 'Central Decontamination Hub', description: '4-zone separation with Barbicide jars, UV-C sterilizer cabinet, and sharps box.', badge: 'Sanitation Island' },
          { label: '2.5kVA Solar Inverter Enclosure', description: 'Powers 12V LED task lights, clippers, UV-C sterilizer, and ventilation quietly.', badge: 'Clean Power' },
        ],
      },
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: '4-Zone Workstation Sanitation Audit',
        action: 'Verify physical separation between Used Tool Trays and Enclosed Clean Storage; mix fresh 1:16 Barbicide solution and inspect the biohazard sharps box.',
        caution: 'Never place uncleaned tools back onto the clean service mat or inside storage drawers.',
        standardMetric: '100% tool disinfection compliance before opening the station.',
        imageUrl: '/diagrams/barbing/week_8_shop_management.svg',
        imageCaption: '4-zone workstation sanitation and Barbicide verification.',
        thumbnailBadge: 'Step 1 • 4-Zone Audit',
      },
      {
        stepNumber: 2,
        title: '4-Point Client Scalp & Style Consultation',
        action: 'Stand behind the seated client, make eye contact in the mirror, palpate the occipital/parietal bones, inspect nape skin for sensitivity, and log guard preferences.',
        caution: 'Always identify moles, keloids, or active folliculitis before selecting blade closeness.',
        standardMetric: 'Complete client care record card before switching on clippers.',
        imageUrl: '/diagrams/barbing/week_8_shop_management.svg',
        imageCaption: 'Client consultation record card logging cranial shape and guard sizes.',
        thumbnailBadge: 'Step 2 • Consultation',
      },
      {
        stepNumber: 3,
        title: 'Weekly Clipper Teardown & Solar Power Check',
        action: 'Unscrew stationary and moving blades, brush compacted hair felt out of the cam-follower cavity, wash blades in solvent, re-align to 0.4mm, oil, and check inverter SoC (>50%).',
        caution: 'Do not submerge the clipper motor body in solvent; only detach and soak the metal blades.',
        standardMetric: '0.3mm–0.5mm parallel blade alignment and cool, quiet motor operation.',
        imageUrl: '/diagrams/barbing/week_8_shop_management.svg',
        imageCaption: 'Weekly clipper blade teardown and cam-cavity maintenance.',
        thumbnailBadge: 'Step 3 • Tool Teardown',
      },
    ],
    safetyAndSanitation: [
      'Maintain an updated first-aid blood-spill kit, dry-chemical fire extinguisher, and clear emergency exit path in the workshop.',
      'Implement weekly deep-clean schedules for hydraulic chairs, mirrors, wash basins, and towel warmers.',
      'Test smoke detectors, GFCI electrical outlets, and grounding rods quarterly.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Yenagoa Master Grooming Workshops & Training Studios',
      marketInsight:
        'A barbershop running on a clean 2.5kVA solar inverter system with strict 4-zone tool disinfection and weekly clipper teardowns operates with zero generator fumes, stable lighting, and hospital-grade client safety.',
      equipmentSourcingTip: 'Keep spare blade tension springs, cam followers, and fresh Barbicide concentrate stocked for uninterrupted weekly preventive maintenance.',
    },
    vocabulary: [
      {
        term: '4-Zone Sanitation Workflow',
        definition: 'Segregating the workstation into Used Tools, Pre-Cleaning Brush/Wash, Chemical/UV Disinfection, and Covered Clean Storage zones.',
        localContext: 'Eliminates cross-contamination between consecutive client services.',
      },
      {
        term: 'Inverter Duty Cycle',
        definition: 'The proportion of electrical equipment runtime that can be sustained cleanly without overloading the battery bank.',
        localContext: 'Balances clipper charging stations, high-CRI LED task lights, and UV-C sterilizer cabinets on clean solar power.',
      },
      {
        term: 'Cam Follower Cavity',
        definition: 'The internal recess under the clipper blade where the motor drive arm oscillates the moving cutting blade laterally.',
        localContext: 'Must be cleared of compacted hair felt weekly to prevent blade drag and motor overheating.',
      },
    ],
    markdownBody: `
## Week 8: Barbershop Hygiene Operations, Client Consultation & Workshop Standards

A master barber combines precision cutting skill with hospital-grade workstation hygiene, thorough client consultations, and disciplined preventive tool maintenance.

### 1. The 4-Zone Workstation Sanitation Architecture
- **Zone 1: Used Implements Tray** — Immediate holding tray for clippers, combs, and shears right after a service.
- **Zone 2: Pre-Cleaning Station** — Stiff nylon brush, soap, and running water to remove all visible hair, skin cells, and oil.
- **Zone 3: Disinfection Island** — Glass Barbicide jar (1:16 dilution, full 10-minute immersion) and 254 nm UV-C cabinet.
- **Zone 4: Enclosed Clean Storage** — Dry, covered drawer keeping disinfected tools protected from humidity and dust.

### 2. The 4-Point Client Intake Consultation
1. **Mirror Eye Contact & Style Goal:** Discuss fade height (Low, Mid, High) and crown length through the front mirror.
2. **Cranial Bone Palpation:** Feel the occipital bone and parietal ridge to customize the fade transition curve.
3. **Scalp & Nape Screening:** Inspect for moles, scars, or Pseudofolliculitis Barbae (razor bumps) under direct LED light.
4. **Technical Guard Record:** Log the exact guard numbers and aftercare products used on the client's care card.

### 3. Weekly Preventive Clipper Teardown & Clean Power
- Unscrew both blades weekly, clear compacted hair felt from the cam-follower cavity, wash metal blades in blade-wash solvent, re-align to **0.3mm–0.5mm**, and apply 3 drops of oil.
- Power station lighting, UV-C sterilizers, and cordless clipper docks via a quiet 2.5kVA pure sine wave solar inverter for a clean, fume-free workshop environment.
    `,
  },
]

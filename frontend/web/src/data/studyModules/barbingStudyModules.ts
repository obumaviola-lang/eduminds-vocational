import type { StudyModuleData } from './types'

export const BARBING_STUDY_MODULES: StudyModuleData[] = [
  {
    id: 'barbing-week-1',
    trackSlug: 'barbing',
    skillId: 7,
    weekNumber: 1,
    title: 'Hospital-Grade Sanitation, Infection Control & Blade Disinfection',
    subtitle: 'Mastering Barbicide immersion protocols, UV sterilizers, and bloodborne pathogen prevention.',
    estimatedReadTimeMinutes: 6,
    heroImageUrl: '/diagrams/barbing/week_1_sanitation.svg',
    heroImageCaption: 'Clinical 3-Stage Decontamination Workflow: Mechanical debris brushing, 1:16 chemical immersion, and 5-in-1 aerosol coolant lubrication.',
    videoDuration: '14:20',
    videoTimestamps: [
      { timestamp: '00:00', title: 'Introduction & Clinical Decontamination Protocols', seconds: 0, description: 'Overview of clinical sterilization standards for professional barbering workstations.' },
      { timestamp: '02:30', title: 'Barbicide 1:16 Chemical Immersion & Contact Timing', seconds: 150, description: 'Proper mixing of 60ml concentrate per 940ml water and 10-minute immersion verification.' },
      { timestamp: '06:15', title: 'Clipper Blade Debris Sweeping & 5-in-1 Aerosol Flushing', seconds: 375, description: 'Using nylon bristle sweeps and running motors to flush out trapped hair.' },
      { timestamp: '09:45', title: '3-Drop Lubrication Formula & Rear Rail Oiling', seconds: 585, description: 'Applying mineral-grade clipper oil across upper and lower teeth.' },
      { timestamp: '12:10', title: 'UV Sterilization Cabinet Maintenance & Tool Storage', seconds: 730, description: 'Storing dry implements in UV-C chambers and sharp blade disposal safety.' },
    ],
    overview:
      'Sanitation is the foundation of professional barbering. Protecting clients from folliculitis, ringworm, and bloodborne cross-contamination elevates your service into a healthcare-grade practice.',
    keyTakeaways: [
      'Submerge clean non-porous tools in 1:16 Barbicide solution for a minimum of 10 full minutes.',
      'Always oil clipper blades with 3 drops across the teeth and 1 on each rear guide after cooling spray.',
      'Never reuse single-use razor blades or disposable neck strips between different clients.',
    ],
    equipmentDiagrams: [
      {
        id: 'barbicide-jar-schematic',
        title: 'Barbicide Immersion Station & Immersion Timing',
        category: 'Disinfection Apparatus',
        description: 'Standard heavy glass immersion jar with stainless steel self-draining basket and 1:16 crystal blue hospital-grade solution.',
        diagramUrl: '/diagrams/barbing/week_1_sanitation.svg',
        caption: 'Jar must be filled with 60ml concentrate per 940ml cold water; solutions replaced daily.',
        annotations: [
          { label: 'Stainless Steel Lift Basket', description: 'Allows safe extraction of shears and guards without touching chemical solution.', badge: 'Non-Corrosive' },
          { label: '10-Minute Minimum Immersion Zone', description: 'Destroys HIV-1, Hepatitis B/C, Staphylococcus, and fungal spores.', badge: 'Hospital-Grade' },
          { label: 'Air-Drying Station', description: 'Clean microfiber towel or vertical wire drying rack.', badge: 'Contamination-Free' },
        ],
      },
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Hair Debris Extraction',
        action: 'Brush out trapped hair follicles from clipper blade teeth using a firm nylon bristle brush.',
        caution: 'Ensure the clipper is switched off before cleaning.',
        standardMetric: 'Zero visible debris before liquid chemical application.',
        imageUrl: '/diagrams/barbing/week_1_sanitation.svg',
        imageCaption: 'Mechanical bristle sweeping across upper blade teeth.',
        thumbnailBadge: 'Step 1 • Dry Sweep',
      },
      {
        stepNumber: 2,
        title: 'Barbicide Immersion Mix',
        action: 'Pour 60ml of certified Barbicide concentrate into 940ml of clean cold water.',
        caution: 'Do not use warm or boiling water as it degrades active quaternary ammonium compounds.',
        standardMetric: '1:16 dilution ratio (crystal clear blue solution).',
        imageUrl: '/diagrams/barbing/week_1_sanitation.svg',
        imageCaption: '1:16 Dilution Ratio in calibrated glass jar.',
        thumbnailBadge: 'Step 2 • 1:16 Mix',
      },
      {
        stepNumber: 3,
        title: 'Clipper Blade Oiling & Disinfection',
        action: 'With motor running, spray 5-in-1 coolant for 3 seconds, wipe dry, then apply 3 drops of oil across teeth.',
        caution: 'Excess oil causes hair clumping inside the motor housing.',
        standardMetric: 'Run for 5 seconds to disperse oil film across moving blade.',
        imageUrl: '/diagrams/barbing/week_1_sanitation.svg',
        imageCaption: '3-point oil application: Left tooth, center tooth, right tooth, plus rear rails.',
        thumbnailBadge: 'Step 3 • 3-Drop Oiling',
      },
    ],
    safetyAndSanitation: [
      'Store clean implements in a dry, covered UV cabinet or sealed drawer.',
      'Maintain an EPA-registered sharps disposal container for double-edge razor blades.',
      'Keep antiseptic styptic powder and 70% isopropyl alcohol at every barber workstation.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Yenagoa (Swali Market, Mbiama Link Road, Tombia Roundabout)',
      marketInsight:
        'High humidity along coastal Bayelsa causes rapid fungal proliferation and blade oxidation. Barbershops with visible, pristine blue Barbicide jars command 50% higher service fees in Yenagoa.',
      equipmentSourcingTip: 'Authentic Andis Cool Care and Barbicide jars are available at professional beauty distributors near Swali Ultra-Modern Market.',
      pricingGuidelineNgn: '₦2,500 – ₦5,000 for standard VIP cut with sanitised tooling.',
    },
    vocabulary: [
      {
        term: 'Quaternary Ammonium',
        phonetic: 'KWAH-ter-nair-ee',
        definition: 'A potent disinfectant compound that destroys bacteria, viruses, and fungi on non-porous tools.',
        localContext: 'The active chemical in genuine blue Barbicide solution.',
      },
      {
        term: 'Zero-Gap',
        definition: 'Adjusting the moving blade of a trimmer flush against the stationary blade for ultra-sharp line definition.',
        localContext: 'Commonly known among Yenagoa barbers as "sharpening or leveling the blade".',
      },
    ],
    markdownBody: `
## Week 1: Hospital-Grade Sanitation & Tool Disinfection Standards

Sanitation is the non-negotiable foundation of professional barbering. Preventing cross-contamination protects your clients and builds an impeccable reputation in the community.

### 1. The Barbicide Disinfection Protocol
- **Concentration:** Always mix 60ml of Barbicide concentrate per 940ml of cold water (1:16 ratio).
- **Immersion Time:** Clean hair, oil, and debris off shears and plastic guards before submerging. Tools must remain fully immersed for **at least 10 minutes**.
- **Frequency:** Replace Barbicide solution daily or immediately if it becomes cloudy or contaminated.

### 2. High-Speed Clipper Blade Spraying & Oiling
- Use a certified 5-in-1 coolant/disinfectant spray with the motor running to flush out trapped hair.
- Wipe down and apply **3 drops of mineral-grade clipper oil** along the top blade teeth and 1 drop on each back rail.
- Run for 5 seconds to evenly coat the blades, then wipe excess with a clean lint-free cloth.

### 3. UV Sterilization Cabinet Mechanics
- UV-C light (wavelength 254 nm) destroys bacteria and fungal spores on dry, clean tools.
- Keep implements exposed inside the cabinet for at least 15 minutes between clients.

> **Bayelsa Pro Tip:** High tropical humidity in Yenagoa accelerates blade rusting and fungal spread. Always keep a secondary set of sanitised clipper heads rotating in Barbicide jars so your station never slows down.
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
        action: 'Use fingertips to locate the occipital prominence at the back of head and the temporal bones at the sides.',
        caution: 'Identify any moles, scars, or irregular bone spurs before running clippers.',
        standardMetric: 'Establish balanced horizontal guideline matching ear-to-ear plane.',
        imageUrl: '/diagrams/barbing/week_2_head_anatomy.svg',
        imageCaption: 'Manual fingertip palpation across the occipital shelf.',
        thumbnailBadge: 'Step 1 • Bone Palpation',
      },
      {
        stepNumber: 2,
        title: 'Grain & Density Mapping',
        action: 'Comb hair outward to observe natural growth whorls around the crown vortex.',
        caution: 'Cutting against the swirl causes unblendable dark patches.',
        standardMetric: 'Cut with the grain around crown cowlicks for uniform density.',
        imageUrl: '/diagrams/barbing/week_2_head_anatomy.svg',
        imageCaption: 'Crown spiral vortex growth vector identification.',
        thumbnailBadge: 'Step 2 • Vortex Mapping',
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
      equipmentSourcingTip: 'Buy carbon-fiber antistatic picks and wooden boar bristle brushes to avoid static frizz during mapping.',
      pricingGuidelineNgn: '₦500 – ₦1,000 add-on for specialized scalp consultation and therapeutic washing.',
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
        definition: 'Inflammatory bump disorder caused by curved hair curving back into the skin after close shaving.',
        localContext: 'Commonly called "shaving bumps" or "ingrown hair bumps" in local barbershops.',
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
        title: 'Blade Plate Screw Loosening',
        action: 'Loosen the two rear tension screws on the blade bracket by one-half turn using a magnetic Phillips screwdriver.',
        caution: 'Do not remove screws entirely to avoid spring misalignment.',
        standardMetric: '1/2 turn loosening.',
        imageUrl: '/diagrams/barbing/week_3_clipper_tapering.svg',
        imageCaption: '1/2 turn counter-clockwise loosening with magnetic driver.',
        thumbnailBadge: 'Step 1 • Loosen Bracket',
      },
      {
        stepNumber: 2,
        title: 'Zero-Gap Alignment',
        action: 'Slide moving blade teeth parallel to stationary blade teeth with a 0.5mm safety setback from the edge.',
        caution: 'Verify moving teeth are strictly behind stationary teeth across the full width.',
        standardMetric: '0.3mm - 0.5mm gap tolerance.',
        imageUrl: '/diagrams/barbing/week_3_clipper_tapering.svg',
        imageCaption: 'Parallel alignment with 0.5mm safety margin.',
        thumbnailBadge: 'Step 2 • Set 0.5mm Gap',
      },
      {
        stepNumber: 3,
        title: 'Torque Lock & Test Cut',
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
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Swali Market electrical repair alley & Yenagoa tool repair stalls',
      marketInsight:
        'Frequent power surges across the Niger Delta can damage magnetic motor springs. Barbers who can recalibrate their own power screws save ₦15,000 monthly in technician downtime.',
      equipmentSourcingTip: 'Replacement ceramic blades and gold titanium zero-gap brackets are readily stocked in Swali electronic markets.',
      pricingGuidelineNgn: '₦1,500 – ₦3,000 for clipper tuning and blade sharpening service.',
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
        title: 'Bald Guide Setting',
        action: 'Set the initial bald line with trimmer or foil shaver using gentle downward-then-scoop motion.',
        caution: 'Do not press hard into the skin; let the blade weight do the work.',
        standardMetric: 'Uniform height on both left and right cranial hemispheres.',
        imageUrl: '/diagrams/barbing/week_4_fade_technique.svg',
        imageCaption: 'Setting bald perimeter guide line around parietal curve.',
        thumbnailBadge: 'Step 1 • Bald Baseline',
      },
      {
        stepNumber: 2,
        title: 'Lever Open Guideline (#0.5)',
        action: 'With clipper lever fully open (no guard), create a 1/2-inch guideline above the bald baseline.',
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
    ],
    safetyAndSanitation: [
      'Sanitize clipper guard attachments in Barbicide between every fade service.',
      'Use talc-free neck dusting brushes or single-use sanek strips to clear fallen hair.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Ekeki Park, Biogbolo, and Otuoke Student Hubs',
      marketInsight:
        'In university hubs like Otuoke and Yenagoa city centers, mid-skin tapers with burst drop fades around the ears are the highest demand style among young professionals and students.',
      equipmentSourcingTip: 'Magnetic double-magnetic guard sets (#0.5 and #1.5) save 10 minutes per fade and can be ordered from verified Port Harcourt / Yenagoa trade reps.',
      pricingGuidelineNgn: '₦3,000 – ₦6,000 for customized drop fade or burst taper.',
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
    ],
    safetyAndSanitation: [
      'Never catch falling shears in mid-air; step back and let them drop to avoid deep lacerations.',
      'Oil shear pivot screws daily with 1 drop of shear lubricant to maintain tension.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Government House Road, VIP lounges in Yenagoa',
      marketInsight:
        'Senior government officials, corporate executives, and expats in Yenagoa frequently request scissor-trimmed classic executive styles rather than high skin fades. Highlighting shear skills commands premium retainer clients.',
      equipmentSourcingTip: 'Invest in 6.0-inch 440C Japanese cobalt steel shears for durability against humid air corrosion.',
      pricingGuidelineNgn: '₦5,000 – ₦10,000 for executive haircut and scissor styling.',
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
    ],
    safetyAndSanitation: [
      'Discard each half-razor blade into designated biohazard puncture-proof sharps box after single client use.',
      'Spray alcohol-free antiseptic toner followed by witch hazel soothing mist to close pores.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Kpansia, Tombia Market & Oxbow Lake recreational district',
      marketInsight:
        'Line-up sharpness is the #1 social media marketing showcase for barbers in Bayelsa. Clients showcase crisp line-up videos on TikTok and WhatsApp status, driving high word-of-mouth client acquisition.',
      equipmentSourcingTip: 'Buy Derby Extra or Dorco single-edge pre-split razor blades in 100-packs from central Yenagoa cosmetic outlets.',
      pricingGuidelineNgn: '₦1,500 – ₦2,500 for standalone beard sculpting and razor edge-up.',
    },
    vocabulary: [
      {
        term: 'Three-Point Skin Stretch',
        definition: 'Using thumb, index finger, and blade heel to keep skin flat and taut during razor gliding.',
        localContext: 'Guarantees zero skin wrinkles and completely prevents nicks and cuts.',
      },
      {
        term: 'Styptic Powder',
        definition: 'An aluminum-sulfate antiseptic compound that immediately stops capillary bleeding from minor nicks.',
        localContext: 'Essential safety item required at every certified barber station.',
      },
    ],
    markdownBody: `
## Week 6: Razor-Sharp Edging, Temple Bars & Straight Razor Safety

The line-up is your signature signature card. Precision symmetry and straight razor confidence create loyal lifelong clients.

### 1. Symmetrical Line-Up Blueprint
1. **Center Out:** Establish the middle mark, then tap smoothly towards the right temple. Return and tap towards the left.
2. **Vertical Bars:** Must align with the outer corner of the eye and temple bone.
3. **C-Cups:** Curve smoothly along the sideburn contour into the beard line.

### 2. The 30-Degree Straight Razor Rule
- Angle > 30°: Blade digs into epidermis, causing razor burn or cuts.
- Angle < 30°: Blade skates over hair without cutting flush to skin.
- Angle = 30°: Effortless slicing through follicle shafts with baby-smooth skin finish.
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
        title: 'Holding Spray Lock',
        action: 'Mist alcohol-free extra-hold styling spray over fibers from 10 inches away; lock with cool blowdryer air.',
        caution: 'Do not use high heat as it liquefies pigment.',
        standardMetric: '20 seconds cool-shot dry.',
        imageUrl: '/diagrams/barbing/week_7_advanced_styling.svg',
        imageCaption: 'Cool-shot blowdryer pass locking fibers in place.',
        thumbnailBadge: 'Step 3 • Cool-Lock',
      },
    ],
    safetyAndSanitation: [
      'Clean airbrush nozzle with cleaning solvent after every service to prevent pigment nozzle clogging.',
      'Do not apply chemical dyes over freshly razor-scraped raw skin.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Yenagoa wedding halls, event centers, and photoshoot studios',
      marketInsight:
        'Grooms, event hosts, and artists in Yenagoa pay up to ₦20,000 for full photo-ready enhancement cuts on weekends. Adding enhancement services triples weekend revenue.',
      equipmentSourcingTip: 'Rechargeable cordless handheld airbrush guns with 0.3mm nozzles are widely available and eliminate tangled compressor hoses.',
      pricingGuidelineNgn: '₦3,000 – ₦8,000 add-on fee for color enhancement and curl styling.',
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
    `,
  },
  {
    id: 'barbing-week-8',
    trackSlug: 'barbing',
    skillId: 7,
    weekNumber: 8,
    title: 'Shop Operations, Pricing Menus & Enterprise Scaling in Niger Delta',
    subtitle: 'Calculating overhead, solar generator ROI, premium VIP service packages, and client booking systems.',
    estimatedReadTimeMinutes: 8,
    heroImageUrl: '/diagrams/barbing/week_8_shop_management.svg',
    heroImageCaption: 'Barbershop Floorplan Architecture: VIP styling stations, Barbicide sterilization island, solar inverter power bank, and reception queue.',
    videoDuration: '24:30',
    videoTimestamps: [
      { timestamp: '00:00', title: 'Barbershop Floorplan Architecture & Station Ergonomics', seconds: 0, description: 'Layout design for 3 hydraulic chairs, sterilization hub, and wash basin.' },
      { timestamp: '04:30', title: 'Solar Inverter Integration & Fuel Cost Optimization', seconds: 270, description: 'Sizing 2.5kVA inverter and LiFePO4 batteries to eliminate ₦90,000/mo petrol bills.' },
      { timestamp: '10:15', title: 'Tiered Pricing Strategy & VIP Package Upselling', seconds: 615, description: 'Structuring Standard (₦2.5k), Signature (₦4.5k), and Royal VIP (₦8.5k) service menus.' },
      { timestamp: '15:40', title: 'WhatsApp CRM Booking & Client Retention Systems', seconds: 940, description: 'Automating appointment notifications and tracking client guard preferences.' },
      { timestamp: '20:00', title: 'Apprentice Training, Quality Control & Enterprise Scaling', seconds: 1200, description: 'Standardizing service SOPs and expanding from a single shop to multi-chair branches.' },
    ],
    overview:
      'Transform technical barber skills into a profitable enterprise. Learn shop layout, inventory tracking, power cost management in Bayelsa, and customer retention systems.',
    keyTakeaways: [
      'Power independence via Solar/Inverter cuts recurring fuel costs by 70% compared to small petrol generators.',
      'Create tiered service menus (Standard Cut, Executive Royal Treatment, Bridal Grooming) to raise average ticket size.',
      'Maintain digital appointment booking via WhatsApp Business to eliminate chaotic waiting queues.',
    ],
    equipmentDiagrams: [
      {
        id: 'barbershop-floorplan-layout',
        title: '3-Chair Professional Barbershop Floorplan & Power Setup',
        category: 'Shop Architecture',
        description: 'Optimized ergonomic shop floor layout featuring dedicated sterilization station, client wash basin, and 2.5kVA solar backup system.',
        diagramUrl: '/diagrams/barbing/week_8_shop_management.svg',
        caption: 'Keeps station workflow clean, quiet, and 100% fume-free.',
        annotations: [
          { label: 'Chair Stations (3x Hydraulic)', description: 'Spaced 1.5m apart with mirrored storage drawers and swivel cord ports.', badge: 'Work Stations' },
          { label: 'Central Decontamination Hub', description: 'Barbicide jars, UV sterilizer cabinet, and towel warmer.', badge: 'Sanitation Island' },
          { label: '2.5kVA Solar Inverter Enclosure', description: 'Powers 12V LED task lights, clippers, sound system, and reception fan.', badge: 'Zero Fuel Power' },
        ],
      },
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Daily Cost of Operation (COGS) Audit',
        action: 'Calculate daily fuel, Barbicide, neck strips, electricity, and shop rent per seat.',
        caution: 'Failing to track generator fuel burns away profit margins.',
        standardMetric: 'Daily overhead budget should not exceed 30% of gross daily seat revenue.',
        imageUrl: '/diagrams/barbing/week_8_shop_management.svg',
        imageCaption: 'Daily seat overhead allocation ledger.',
        thumbnailBadge: 'Step 1 • Seat Audit',
      },
      {
        stepNumber: 2,
        title: 'Client Intake & Loyalty Profiling',
        action: 'Log client preferences, scalp sensitivities, preferred guard sizes, and visit frequency in WhatsApp CRM.',
        caution: 'Always verify appointment reminders 2 hours in advance.',
        standardMetric: 'Target 65%+ monthly client repeat rate.',
        imageUrl: '/diagrams/barbing/week_8_shop_management.svg',
        imageCaption: 'WhatsApp CRM profile card logging client guard sizes.',
        thumbnailBadge: 'Step 2 • Client CRM',
      },
    ],
    safetyAndSanitation: [
      'Maintain an updated first aid kit, dry chemical fire extinguisher, and clear emergency exit path in shop.',
      'Implement weekly deep-clean schedules for stations, mirrors, sinks, and towel warmers.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Downtown Yenagoa, Akenfa, and Bayelsa State Secretariat corridor',
      marketInsight:
        'A 3-chair barbershop running on a 2.5kVA solar inverter system in Yenagoa saves over ₦90,000 monthly on petrol costs while offering continuous air-conditioned comfort that attracts high-paying clientele.',
      equipmentSourcingTip: 'Partner with local EduMinds solar graduates for customized barbershop inverter installations at discounted apprentice rates.',
      pricingGuidelineNgn: '₦15,000 – ₦35,000 for complete monthly VIP subscription grooming packages.',
    },
    vocabulary: [
      {
        term: 'Average Ticket Size',
        definition: 'The average monetary amount spent by each client per visit including services and products.',
        localContext: 'Increased by upselling beard oils, facial scrubs, and hot towel treatments.',
      },
      {
        term: 'Inverter Duty Cycle',
        definition: 'The proportion of electrical equipment runtime that can be sustained without overloading battery banks.',
        localContext: 'Helps barbers balance clipper charging, ring lights, and sterilizer cabinets on solar power.',
      },
    ],
    markdownBody: `
## Week 8: Shop Operations, Pricing Menus & Enterprise Scaling

A skilled barber with poor business management remains an employee; a skilled barber with financial discipline builds an enduring enterprise.

### 1. Tiered Service Menu Strategy
- **Tier 1: Express Clean Cut (₦2,500)** — Standard clipper cut, neck shave, cooling aftershave mist.
- **Tier 2: The Signature Fade & Beard (₦4,500)** — Precision fade, straight razor beard sculpt, hot towel press, curl sponge.
- **Tier 3: Executive Royal VIP (₦8,500)** — Full haircut, beard therapy, clay facial scrub, color enhancement, hair wash, scalp massage.

### 2. Managing Power Economics in the Niger Delta
- Transition station lighting to low-draw 12V LED strips.
- Use cordless clippers charged during solar peak hours (11am - 3pm).
- Run small sterilizer cabinets and sound systems off a 1.5kVA inverter to keep salon quiet, clean, and fume-free.
    `,
  },
]

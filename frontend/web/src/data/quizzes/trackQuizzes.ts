/**
 * trackQuizzes.ts
 *
 * Comprehensive Weekly Certification Quizzes & Badge Registry for EduMinds Vocational.
 * Used by the Automated Quiz Scoring Engine to grade student comprehension, award XP,
 * and unlock official vocational badges & subsequent modules.
 */

export interface QuizQuestion {
  id: string
  question: string
  options: string[]
  correctIndex: number
  explanation: string
}

export interface WeeklyQuizData {
  trackSlug: string
  weekNumber: number
  title: string
  subtitle: string
  passPercentage: number
  xpReward: number
  badgeId: string
  badgeTitle: string
  badgeIcon: string
  badgeDescription: string
  questions: QuizQuestion[]
}

export const BARBING_WEEKLY_QUIZZES: WeeklyQuizData[] = [
  {
    trackSlug: 'barbing',
    weekNumber: 1,
    title: 'Week 1 Certification Quiz: Sanitation, Sterilization & Infection Control',
    subtitle: 'Demonstrate mastery of Barbicide immersion, clipper maintenance, cross-contamination, and station setup.',
    passPercentage: 75,
    xpReward: 150,
    badgeId: 'badge-barbing-w1-sanitation',
    badgeTitle: 'Sanitation Sentinel',
    badgeIcon: '🛡️',
    badgeDescription: 'Certified in hospital-grade immersion protocols, clipper maintenance, and bloodborne pathogen prevention.',
    questions: [
      {
        id: 'b1-q1',
        question: 'What is the key difference between Cleaning and Disinfection in professional barbering?',
        options: [
          'Cleaning removes visible dirt, hair and debris; Disinfection destroys harmful microorganisms on non-porous surfaces with chemicals',
          'Cleaning uses chemicals while disinfection only uses dry paper towels',
          'Cleaning is only done at closing time while disinfection is done once a year',
          'There is no difference between cleaning and disinfection',
        ],
        correctIndex: 0,
        explanation: 'Cleaning physically removes visible soil and hair. Disinfection chemically destroys pathogens on clean non-porous surfaces. A tool that looks clean is not necessarily disinfected.',
      },
      {
        id: 'b1-q2',
        question: 'What is the absolute minimum contact immersion time required for non-porous tools submerged in Barbicide?',
        options: ['2 minutes', '5 minutes', '10 full minutes (or label specified time)', '30 seconds'],
        correctIndex: 2,
        explanation: 'Tools must remain fully submerged for the manufacturer specified time (typically 10 minutes) to reach complete germicidal, virucidal, and fungicidal efficacy.',
      },
      {
        id: 'b1-q3',
        question: 'Which of the following actions must you NEVER perform when servicing electric clippers?',
        options: [
          'Brush off hair with a clean nylon brush',
          'Submerge an electric clipper or motor housing in liquid disinfectant',
          'Apply clipper oil to the blade teeth',
          'Wipe away excess oil with a lint-free cloth',
        ],
        correctIndex: 1,
        explanation: 'Electric clippers and motors must NEVER be submerged in liquid disinfectant. Use dry brushing, spray disinfectant with proper contact time, and precision oiling.',
      },
      {
        id: 'b1-q4',
        question: 'What is the correct protocol regarding single-use items such as razor blades and disposable neck strips?',
        options: [
          'Wash and reuse them on 3 to 5 clients',
          'They must NEVER be reused between clients and must be safely disposed of after a single service',
          'Wipe with a dry cloth and store in the drawer for tomorrow',
          'Use them until they feel blunt',
        ],
        correctIndex: 1,
        explanation: 'Single-use items like double-edge razor blades and paper neck strips must never be reused between clients to prevent bloodborne and bacterial cross-contamination.',
      },
      {
        id: 'b1-q5',
        question: 'In humid Niger Delta environments like Yenagoa, why are proper drying, storage, and routine maintenance vital?',
        options: [
          'High ambient humidity accelerates oxidation (corrosion/rust) and microbial growth on damp tools',
          'It makes the clippers draw too much electrical voltage',
          'It alters the colour of the clipper plastic body',
          'It causes plastic comb guards to dissolve',
        ],
        correctIndex: 0,
        explanation: 'High ambient humidity causes rapid corrosion and bacterial/fungal proliferation if tools are left damp or stored in unventilated spaces.',
      },
    ],
  },
  {
    trackSlug: 'barbing',
    weekNumber: 2,
    title: 'Week 2 Certification Quiz: Cranial Landmarks & 4C Texture Dynamics',
    subtitle: 'Test your understanding of bone geometry, occipital shelving, and curly follicle shrinkage.',
    passPercentage: 75,
    xpReward: 150,
    badgeId: 'badge-barbing-w2-cranial',
    badgeTitle: 'Cranial Topographer',
    badgeIcon: '📐',
    badgeDescription: 'Mastered skull topography, parietal ridge balance, and 4C curl mapping.',
    questions: [
      {
        id: 'b2-q1',
        question: 'Which anatomical skull landmark establishes the upper weight line and transition point for fade walls?',
        options: ['Mandible', 'Parietal Ridge', 'Nasal Bridge', 'Clavicle'],
        correctIndex: 1,
        explanation: 'The parietal ridge is the widest curvature of the skull where top length blends down into lateral fade walls.',
      },
      {
        id: 'b2-q2',
        question: 'Coiled 4C hair textures typically experience what percentage of curl shrinkage upon drying?',
        options: ['5% - 10%', '15% - 25%', '40% - 70%', '90% - 100%'],
        correctIndex: 2,
        explanation: '4C coils contract 40% to 70% as moisture evaporates, which is why dry stretching with picks is mandatory before setting guidelines.',
      },
      {
        id: 'b2-q3',
        question: 'What is the primary cause of Pseudofolliculitis Barbae (shaving bumps) on coiled hair?',
        options: [
          'Using too much cooling spray',
          'Sharp, curved hair tips curving back and re-entering the epidermis after close counter-grain cutting',
          'Washing hair with cold water',
          'Using wide-tooth combs',
        ],
        correctIndex: 1,
        explanation: 'When tightly curled hairs are cut too close against the grain, the sharp edge curves backwards and punctures the follicle wall, causing inflammation.',
      },
      {
        id: 'b2-q4',
        question: 'How should a barber handle the spiral crown cowlick vortex during bulk reduction?',
        options: [
          'Cut against the swirl with a #0 blade',
          'Comb and cut strictly in the direction of the natural swirl to avoid dark unblendable patches',
          'Shave the crown bald immediately',
          'Ignore the crown direction',
        ],
        correctIndex: 1,
        explanation: 'Following the radial spiral whorl ensures uniform hair density and prevents gouging uneven dark spots at the crown apex.',
      },
      {
        id: 'b2-q5',
        question: 'Why must a barber palpate the occipital bone protrusion at the back of the skull before setting a drop-fade guideline?',
        options: [
          'To contour the baseline smoothly beneath or across the occipital shelf so no dark weight shadow appears in the occipital hollow',
          'To measure the client’s body temperature',
          'To test clipper motor speed',
          'The occipital bone has no effect on rear fade blending',
        ],
        correctIndex: 0,
        explanation: 'Dropping and contouring the fade guideline around the occipital bone prevents harsh shadow pockets in the sub-occipital depression.',
      },
    ],
  },
  {
    trackSlug: 'barbing',
    weekNumber: 3,
    title: 'Week 3 Certification Quiz: Clipper Mechanics & Zero-Gap Blade Tuning',
    subtitle: 'Verify precision torque calibration, 0.5mm setback safety margins, and motor harmonics.',
    passPercentage: 75,
    xpReward: 150,
    badgeId: 'badge-barbing-w3-zerogap',
    badgeTitle: 'Master Blade Calibrator',
    badgeIcon: '⚙️',
    badgeDescription: 'Calibrated zero-gap blades to 0.3mm–0.5mm safety tolerances with zero skin scratching.',
    questions: [
      {
        id: 'b3-q1',
        question: 'What is the critical safety rule when zero-gapping a trimmer cutting blade?',
        options: [
          'The moving blade teeth must extend 2mm beyond the stationary blade',
          'The moving blade teeth must NEVER overhang the stationary blade plate',
          'Screws must be left completely loose',
          'Blades should only be adjusted while the motor is spinning at full speed',
        ],
        correctIndex: 1,
        explanation: 'If the reciprocating cutting blade overhangs the stationary guard blade, it directly slices client skin upon contact.',
      },
      {
        id: 'b3-q2',
        question: 'What is the optimal safety clearance gap between moving and static blade tips for ultra-sharp zero-gapping?',
        options: ['0.3mm to 0.5mm', '2.5mm to 3.0mm', '5.0mm', '0.0mm with overlap'],
        correctIndex: 0,
        explanation: 'A 0.3mm to 0.5mm setback delivers razor-sharp bald closeness while maintaining absolute epidermal safety.',
      },
      {
        id: 'b3-q3',
        question: 'How does the clipper taper lever alter cutting length without guard attachments?',
        options: [
          'Changes the motor speed from 110V to 240V',
          'Moves the stationary blade from 0.5mm (closed) to 2.4mm (open)',
          'Turns off the cooling fan',
          'Heats up the ceramic blade',
        ],
        correctIndex: 1,
        explanation: 'Opening the lever increases the blade gap, providing micro-length graduation between 0.5mm (#000) and 2.4mm (#1/2).',
      },
      {
        id: 'b3-q4',
        question: 'Before placing newly tuned zero-gap clippers on a client’s neckline, what test MUST you perform?',
        options: [
          'Submerge in water',
          'Forearm skin glide drag test to verify zero snagging or scratching',
          'Spray with bleach',
          'Cut paper towels',
        ],
        correctIndex: 1,
        explanation: 'Testing blade travel against the sensitive inner wrist or forearm guarantees the alignment does not bite or scratch skin.',
      },
      {
        id: 'b3-q5',
        question: 'Where should the 3 drops of high-viscosity clipper blade oil be applied after disinfecting and aligning a blade set?',
        options: [
          'One drop on each outer corner of the moving teeth and one drop at the center heel rail while the motor is running',
          'Directly inside the USB charging port',
          'On the rubber grip handle',
          'Clipper blades should never be oiled in humid climates',
        ],
        correctIndex: 0,
        explanation: 'Applying 3 drops across the teeth corners and center rail reduces metal-on-metal friction, lowers blade heat, and prevents coastal rust.',
      },
    ],
  },
  {
    trackSlug: 'barbing',
    weekNumber: 4,
    title: 'Week 4 Certification Quiz: The Flawless Fade & Taper Blueprint',
    subtitle: 'Demonstrate guard stepping sequences, C-scoop wrist flicks, and weight-line erasing.',
    passPercentage: 75,
    xpReward: 150,
    badgeId: 'badge-barbing-w4-fade',
    badgeTitle: 'Precision Fade Architect',
    badgeIcon: '💈',
    badgeDescription: 'Mastered seamless 0mm-to-6mm gradient architecture and C-scoop lever feathering.',
    questions: [
      {
        id: 'b4-q1',
        question: 'What is the core biomechanical wrist motion used to prevent creating hard demarcation lines while fading?',
        options: [
          'Pushing straight into the scalp at 90 degrees',
          'The "C-Scoop" outward flicking motion away from the head as you reach the guideline boundary',
          'Pressing down with heavy forearm force',
          'Moving exclusively in horizontal zig-zags',
        ],
        correctIndex: 1,
        explanation: 'Curving the clipper path outward in a C-motion feathers the hair length and prevents creating new harsh steps.',
      },
      {
        id: 'b4-q2',
        question: 'When a stubborn dark shadow persists along the fade transition, what technique erases it without creating a gouge?',
        options: [
          'Press the entire blade flat against the skin with lever closed',
          'Use corner-blade detailing (the outer 3-4 teeth of the blade only) with light tapping motions',
          'Shave the entire side of the head bald',
          'Spray black enhancement paint over the line',
        ],
        correctIndex: 1,
        explanation: 'Corner-blade detailing isolates tiny clusters of dark hair without removing surrounding blended areas.',
      },
      {
        id: 'b4-q3',
        question: 'What distinguishes a Low Fade from a High Fade?',
        options: [
          'A Low Fade begins right above the ear and nape (preserving maximum dark density), while a High Fade begins near the parietal crest',
          'Low fades require scissors only',
          'High fades do not use guards',
          'There is no difference',
        ],
        correctIndex: 0,
        explanation: 'Low fades stay low around the perimeter, mid fades sit at temple level, and high fades transition near the upper cranial ridge.',
      },
      {
        id: 'b4-q4',
        question: 'Why should a barber check the fade in a mirror reflection throughout the service?',
        options: [
          'Mirrors reveal 2D contrast shadows and uneven gradient steps that direct overhead eyes miss',
          'To check the shop lighting only',
          'To look at client shoes',
          'It is purely decorative',
        ],
        correctIndex: 0,
        explanation: 'Mirror reflections flatten depth perception, highlighting dark bulk spots and asymmetrical baseline slopes immediately.',
      },
      {
        id: 'b4-q5',
        question: 'Which intermediate magnetic guard bridges the critical transition between the #1 guard (3.0mm) and #2 guard (6.0mm)?',
        options: [
          'The #1.5 guard (4.5mm) with progressive taper lever feathering',
          'The #8 guard (25mm)',
          'A straight razor blade',
          'No guard is needed between #1 and #2',
        ],
        correctIndex: 0,
        explanation: 'The #1.5 guard (4.5mm) bridges the 3.0mm-to-6.0mm jump, eliminating the mid-fade weight line below the parietal ridge.',
      },
    ],
  },
  {
    trackSlug: 'barbing',
    weekNumber: 5,
    title: 'Week 5 Certification Quiz: Precision Shear Mechanics & Scissor-Over-Comb',
    subtitle: 'Demonstrate still-thumb isolation, traveling guide sectioning, and bulk thinning.',
    passPercentage: 75,
    xpReward: 150,
    badgeId: 'badge-barbing-w5-shears',
    badgeTitle: 'Master Shear Sculptor',
    badgeIcon: '✂️',
    badgeDescription: 'Achieved ergonomic shear control, 45° comb ascent, and cross-sectional leveling.',
    questions: [
      {
        id: 'b5-q1',
        question: 'Which finger operates as the ONLY moving fulcrum lever when holding professional Japanese shears?',
        options: ['Index finger', 'Thumb', 'Pinky finger', 'Middle finger'],
        correctIndex: 1,
        explanation: 'The ring finger stabilizes the still blade while the thumb operates independently as the sole cutting lever.',
      },
      {
        id: 'b5-q2',
        question: 'In the scissor-over-comb technique, at what angle should the cutting comb be held relative to the parietal ridge?',
        options: ['Flat against the scalp (0 degrees)', '45 degrees angled outward', '180 degrees backwards', '90 degrees pointing into the skull'],
        correctIndex: 1,
        explanation: 'Angling the comb 45° outward creates a smooth graduated transition from short side fades into longer crown hair.',
      },
      {
        id: 'b5-q3',
        question: 'What is the function of 28-32 tooth texturizing (thinning) shears?',
        options: [
          'Shave hair bald to the skin',
          'Remove 20% - 30% of bulk and weight without shortening overall length',
          'Sharpen razor blades',
          'Cut power cables',
        ],
        correctIndex: 1,
        explanation: 'Thinning teeth cut a fraction of hairs with each snip, softening dense Afro crowns without altering the silhouette.',
      },
      {
        id: 'b5-q4',
        question: 'If you accidentally drop your shears on the tile floor, what is the mandatory safety action?',
        options: [
          'Try to catch them mid-air with your bare hand',
          'Step back, let them drop to the floor to avoid severe hand laceration, then inspect blade alignment before re-sterilizing',
          'Kick them away',
          'Continue cutting the client without inspection',
        ],
        correctIndex: 1,
        explanation: 'Catching falling razor-sharp shears causes catastrophic tendon injuries. Step back, let them land, and inspect for edge burrs.',
      },
      {
        id: 'b5-q5',
        question: 'Why must a barber palm the shears (remove the thumb from the thumb ring and fold the closed blades into the palm) while combing sections?',
        options: [
          'To prevent accidental eye or scalp punctures while manipulating the comb around the client’s head',
          'To warm up the steel blades',
          'To hide the shears from the client',
          'Palming shears is never used in professional barbering',
        ],
        correctIndex: 0,
        explanation: 'Palming closed shears immobilizes the blades safely whenever both hands are sectioning or combing hair.',
      },
    ],
  },
  {
    trackSlug: 'barbing',
    weekNumber: 6,
    title: 'Week 6 Certification Quiz: Razor-Sharp Edging, Temple Bars & Straight Razor Safety',
    subtitle: 'Verify 30-degree blade pitch, three-point skin stretching, and single-use blade disposal.',
    passPercentage: 75,
    xpReward: 150,
    badgeId: 'badge-barbing-w6-lineup',
    badgeTitle: 'Crisp Lineup Specialist',
    badgeIcon: '🪒',
    badgeDescription: 'Certified in 30° straight razor shaving, temple vertical symmetry, and biohazard disposal.',
    questions: [
      {
        id: 'b6-q1',
        question: 'What is the optimal angle of incidence for a straight razor against the skin during perimeter edging?',
        options: ['90 degrees (perpendicular)', '30 degrees', '60 degrees', '0 degrees flat'],
        correctIndex: 1,
        explanation: 'At 30°, the razor slices hair flush with the follicle. Angles above 30° scrape the epidermis and cause razor burn.',
      },
      {
        id: 'b6-q2',
        question: 'What is the purpose of the "Three-Point Skin Stretch" during straight razor shaving?',
        options: [
          'Pulls the skin taut in the opposite direction of the blade stroke, eliminating wrinkles and preventing cuts',
          'Heats up the shaving gel',
          'Changes the color of the hair',
          'Numbs the client’s forehead',
        ],
        correctIndex: 0,
        explanation: 'Tension stretching provides a flat, firm surface that allows the razor to glide effortlessly without catching skin folds.',
      },
      {
        id: 'b6-q3',
        question: 'How should used double-edge half razor blades be disposed of after a single client service?',
        options: [
          'Washed and reused for the next 5 clients',
          'Thrown into regular plastic trash bins',
          'Ejected immediately into a certified puncture-proof biohazard sharps container',
          'Left on the workstation counter',
        ],
        correctIndex: 2,
        explanation: 'Cross-contamination of bloodborne pathogens is strictly prevented by discarding every blade into a dedicated sharps box.',
      },
      {
        id: 'b6-q4',
        question: 'Where should a barber begin when carving a symmetrical forehead hairline?',
        options: [
          'Far left temple corner',
          'From the center-most point of the forehead, working outward in balanced increments',
          'At the back of the neck',
          'Behind the ear',
        ],
        correctIndex: 1,
        explanation: 'Establishing the center baseline first ensures the left and right temporal arcs remain mirror-image symmetrical.',
      },
      {
        id: 'b6-q5',
        question: 'If a minor pinpoint capillary nick occurs during straight-razor edging, what is the immediate blood-spill protocol?',
        options: [
          'Stop immediately, don nitrile gloves, apply styptic powder with a disposable cotton swab, and discard the blade in the sharps box',
          'Blow on the cut with bare hands and continue shaving',
          'Dab the cut with a reusable cloth towel shared across clients',
          'Apply dirty clipper oil to the skin',
        ],
        correctIndex: 0,
        explanation: 'Immediate glove usage, single-use cotton application of styptic hemostatic powder, and sharps disposal prevent bloodborne pathogen transmission.',
      },
    ],
  },
  {
    trackSlug: 'barbing',
    weekNumber: 7,
    title: 'Week 7 Certification Quiz: Color Enhancements, Texture Sponging & Chemical Care',
    subtitle: 'Test airbrush gradient misting, stencil card angles, and unidirectional curl sponging.',
    passPercentage: 75,
    xpReward: 150,
    badgeId: 'badge-barbing-w7-enhancements',
    badgeTitle: 'Cosmetic Enhancement Pro',
    badgeIcon: '🎨',
    badgeDescription: 'Mastered airbrush pigment gradients, fiber lock-in, and curl sponge texturing.',
    questions: [
      {
        id: 'b7-q1',
        question: 'What is the professional rule regarding hair color enhancements in modern grooming?',
        options: [
          'Enhancements should be an accent to highlight crisp geometry, NEVER a mask for bad fading technique',
          'Enhancements should be painted thick like oil paint',
          'Enhancements replace the need for clippers',
          'Enhancements must stay permanent for 10 years',
        ],
        correctIndex: 0,
        explanation: 'The foundation of a great haircut is precision clipper work; airbrush pigments merely accentuate the natural perimeter.',
      },
      {
        id: 'b7-q2',
        question: 'When using a curl twist sponge on 4C hair, why must the sponge be rubbed in ONE direction only?',
        options: [
          'Reversing circular directions mid-way unravels and untwists the formed coil clusters',
          'It makes the hair grow faster',
          'It changes the color of the sponge',
          'It generates electrical sparks',
        ],
        correctIndex: 0,
        explanation: 'Unidirectional circular friction gathers coils into uniform twist knots. Changing direction untwists what was just created.',
      },
      {
        id: 'b7-q3',
        question: 'How far should an airbrush nozzle be held from the stencil card to prevent blotchy overspray?',
        options: ['10 inches away', '2 to 3 inches away in short feathering bursts', 'Pressed touching the client skin', 'In another room'],
        correctIndex: 1,
        explanation: 'Holding the nozzle 2-3 inches away allows fine atomization that projects a natural gradient mist darkening at the border.',
      },
      {
        id: 'b7-q4',
        question: 'How are electro-static keratin hair fibers locked in place to resist sweat and light rain?',
        options: [
          'With superglue',
          'Mist with alcohol-free holding spray and set with 20 seconds of cool blowdryer air',
          'Rubbing with warm water',
          'Wrapping in plastic wrap',
        ],
        correctIndex: 1,
        explanation: 'Holding spray binds the fibers to follicle shafts, and cool-shot air locks the polymer bond without melting pigment.',
      },
      {
        id: 'b7-q5',
        question: 'Before applying semi-permanent beard dye or chemical color enhancer to a client, what preliminary safety check is required?',
        options: [
          'Perform a patch sensitivity check behind the ear or inner elbow and inspect the skin for open cuts or active irritation',
          'Apply the dye directly over razor burns without checking',
          'Mix household bleach into the pigment',
          'Skip skin inspection to save time',
        ],
        correctIndex: 0,
        explanation: 'Checking for skin hypersensitivity and open lesions prevents severe allergic dermatitis and chemical burns.',
      },
    ],
  },
  {
    trackSlug: 'barbing',
    weekNumber: 8,
    title: 'Week 8 Certification Quiz: Barbershop Hygiene Operations, Client Consultation & Workshop Standards',
    subtitle: 'Demonstrate mastery of 4-zone workstation sanitation, structured 4-point scalp consultations, and weekly clipper teardown maintenance.',
    passPercentage: 75,
    xpReward: 250,
    badgeId: 'badge-barbing-w8-master-craftsman',
    badgeTitle: 'Master Barber & Hygiene Specialist',
    badgeIcon: '👑',
    badgeDescription: 'Completed full 8-week curriculum, masterclass practicals, 4-zone hygiene operations, and preventive equipment maintenance.',
    questions: [
      {
        id: 'b8-q1',
        question: 'In a professional 4-zone barbershop workstation layout, why must the Used Implements Tray be strictly separated from the Enclosed Clean Storage drawer?',
        options: [
          'To increase station clutter',
          'To prevent cross-contamination of hair debris, skin flora, and bloodborne pathogens onto disinfected tools',
          'To keep tools damp and uncleaned',
          'Because clean tools do not require storage',
        ],
        correctIndex: 1,
        explanation: 'Physical 4-zone separation (Used Tray → Pre-Clean Brush/Wash → Barbicide/UV-C Disinfection → Covered Clean Storage) eliminates cross-contamination between clients.',
      },
      {
        id: 'b8-q2',
        question: 'What are the 4 mandatory checks performed during a pre-service Client Scalp & Style Consultation (SOP-BARB-08)?',
        options: [
          'Skip consultation and start cutting immediately with a #0 blade',
          'Confirm desired style/fade height, palpate cranial landmarks (occipital/parietal), inspect scalp/nape for bumps or lesions, and record guard numbers',
          'Apply chemical relaxer before examining the scalp',
          'Only check the client’s footwear',
        ],
        correctIndex: 1,
        explanation: 'A structured 4-point consultation aligns the haircut with the client’s cranial bone geometry, protects sensitive skin from razor irritation, and documents exact guard sizes.',
      },
      {
        id: 'b8-q3',
        question: 'How does powering a barbershop workstation with a 2.5kVA pure sine wave solar inverter system improve technical workshop standards?',
        options: [
          'It creates toxic exhaust fumes indoors',
          'It provides quiet, fume-free, stable 230V power for high-CRI LED task lights, UV-C sterilizers, and cordless clipper charging without voltage spikes',
          'It causes electromagnetic clipper blades to rust',
          'It prevents UV-C cabinets from turning on',
        ],
        correctIndex: 1,
        explanation: 'Clean pure sine wave inverter power eliminates generator exhaust fumes, acoustic fatigue, and voltage fluctuations that cause clipper armature chatter.',
      },
      {
        id: 'b8-q4',
        question: 'Why must barbers unscrew the stationary and moving clipper blades once a week for a preventive teardown inspection?',
        options: [
          'To remove compacted hair felt from the cam-follower cavity, degrease the blades in blade wash, and re-calibrate the 0.3mm–0.5mm parallel setback',
          'To bend the blade teeth outward past the guard edge',
          'To submerge the entire electric motor in tap water',
          'Weekly blade maintenance is never needed if the clipper still turns on',
        ],
        correctIndex: 0,
        explanation: 'Weekly blade teardowns remove internal hair felt drag, restore full motor SPM speed, prevent blade overheating, and maintain surgical zero-gap safety tolerances.',
      },
      {
        id: 'b8-q5',
        question: 'What is the mandatory turnaround sanitation sequence between every client chair session?',
        options: [
          'Sweep hair debris, wipe the chair headrest and armrests with hospital-grade disinfectant, apply a fresh disposable neck strip, and load disinfected tools',
          'Seat the next client immediately using the previous client’s neck strip',
          'Only sweep the floor at the end of the week',
          'Turn off the UV-C cabinet during working hours',
        ],
        correctIndex: 0,
        explanation: 'Complete chair disinfection, fresh neck barrier application, and verified clean tool loading between every client guarantee zero cross-contamination.',
      },
    ],
  },
]

/**
 * Retrieve quiz dataset for any track and week.
 */
export function getWeeklyQuiz(trackSlug: string, weekNumber: number): WeeklyQuizData | null {
  const s = trackSlug.toLowerCase()
  if (s.includes('barb') || s.includes('groom')) {
    return BARBING_WEEKLY_QUIZZES.find((q) => q.weekNumber === weekNumber) || null
  }
  // Generic fallback quiz for other tracks
  return {
    trackSlug,
    weekNumber,
    title: `Week ${weekNumber} Technical Certification Quiz`,
    subtitle: `Demonstrate mastery of Week ${weekNumber} Standard Operating Procedures and safety rules.`,
    passPercentage: 75,
    xpReward: 150,
    badgeId: `badge-${trackSlug}-w${weekNumber}`,
    badgeTitle: `Week ${weekNumber} Certified Technician`,
    badgeIcon: '🏅',
    badgeDescription: `Successfully completed Week ${weekNumber} technical theory, SOP execution, and safety evaluation.`,
    questions: [
      {
        id: 'gen-q1',
        question: `What is the primary objective of Week ${weekNumber} Standard Operating Procedures?`,
        options: [
          'Ensuring strict safety, hygiene, and standardized technical execution',
          'Speeding up without measuring',
          'Skipping client consultations',
          'Using uncalibrated tools',
        ],
        correctIndex: 0,
        explanation: 'SOPs enforce repeatable excellence, client safety, and professional trade standards.',
      },
      {
        id: 'gen-q2',
        question: 'Why is tool inspection and maintenance required before every practical operation?',
        options: [
          'To prevent mechanical failure, electrical hazards, and physical injury',
          'To make tools look shiny only',
          'It is not required',
          'To delay workshop start time',
        ],
        correctIndex: 0,
        explanation: 'Preventative inspection prevents costly equipment breakdowns and ensures student safety.',
      },
      {
        id: 'gen-q3',
        question: 'In coastal Bayelsa environments, what factor must technicians account for regarding tool longevity?',
        options: [
          'High humidity requiring regular anti-corrosion maintenance and dry storage',
          'Freezing snowstorms',
          'Zero solar radiation',
          'Desert dust storms',
        ],
        correctIndex: 0,
        explanation: 'Niger Delta tropical humidity causes rapid oxidation if metal tools are left unlubricated or stored damp.',
      },
      {
        id: 'gen-q4',
        question: 'Why must all practical checklist verification criteria be completed before signing off a workshop task?',
        options: [
          'To confirm calibrated tolerances, safety compliance, and defect-free workmanship',
          'To skip quality inspection',
          'Checklists are purely optional',
          'To avoid cleaning the workstation',
        ],
        correctIndex: 0,
        explanation: 'Completing every checklist item verifies that safety and technical tolerances meet professional trade standards.',
      },
      {
        id: 'gen-q5',
        question: 'What is the required pass mark on EduMinds technical qualification assessments?',
        options: ['75% or higher', '20%', '50%', '10%'],
        correctIndex: 0,
        explanation: 'A minimum score of 75% ensures learners possess verified competency before progressing to subsequent modules.',
      },
    ],
  }
}

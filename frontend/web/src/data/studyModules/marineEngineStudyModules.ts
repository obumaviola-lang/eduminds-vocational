import type { StudyModuleData } from './types'

export const MARINE_ENGINE_STUDY_MODULES: StudyModuleData[] = [
  {
    id: 'marine-engine-week-1',
    trackSlug: 'marine-engine',
    skillId: 1,
    weekNumber: 1,
    title: 'Marine Workshop Safety & 2-Stroke Powerhead Architecture',
    subtitle: 'Principles of marine safety, fuel-oil premix ratios (50:1), crankcase compression, cylinder ports, and piston ring inspection.',
    estimatedReadTimeMinutes: 28,
    heroImageUrl: '/images/marine/week1_powerhead.jpg',
    heroImageCaption: 'Yamaha/Tohatsu 2-Stroke Powerhead Architecture: Crankcase, Transfer Ports, Cylinder Head, and Piston Ring Lands.',
    videoDuration: '16:45',
    videoTimestamps: [
      { timestamp: '00:00', title: 'Workshop Safety & Marine Hazard Protocols', seconds: 0, description: 'Fuel vapor safety, emergency kill switch testing, and grounding spark plugs.' },
      { timestamp: '03:40', title: '2-Stroke vs 4-Stroke Operating Cycle', seconds: 220, description: 'Crankcase pre-compression, transfer ports, and scavenging dynamics.' },
      { timestamp: '07:15', title: '50:1 Fuel Premix Calculation & TC-W3 Marine Oil', seconds: 435, description: 'Preventing piston seizure and carbon accumulation.' },
      { timestamp: '11:30', title: 'Crankcase Leak-Down & Feeler Gauge Inspection', seconds: 690, description: 'Measuring ring end-gap and cylinder taper.' },
    ],
    overview:
      'Marine outboard propulsion in the Niger Delta and Bayelsa waterways relies heavily on robust 2-stroke and 4-stroke powerheads. Understanding the foundational mechanical architecture, fuel premix ratios, and cylinder tolerances is essential for reliable river transport and engine longevity.',
    keyTakeaways: [
      'Always ground spark plug leads before cranking to protect the ignition coil and prevent unintended ignition.',
      'Maintain exact 50:1 premix ratio using TC-W3 certified 2-stroke marine outboard oil.',
      'Inspect reed valves for warping and measure piston ring end-gap (0.25mm - 0.40mm nominal tolerance).',
      'Perform regular crankcase pressure and vacuum tests to verify crankshaft oil seal integrity.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Emergency Grounding & Safety Lockout',
        action: 'Disconnect the emergency kill switch lanyard and remove spark plug leads, grounding each lead securely to the engine crankcase block.',
        caution: 'Never crank an engine with loose spark plug caps near open spark plug holes.',
        standardMetric: 'Zero potential to ground; 100% kill switch circuit isolation',
      },
      {
        stepNumber: 2,
        title: 'Piston-to-Cylinder Clearance Measurement',
        action: 'Use a calibrated feeler gauge and micrometer to measure piston skirt clearance 10mm from the bottom of the skirt perpendicular to the wrist pin.',
        caution: 'Ensure the engine block is at ambient room temperature (20°C-25°C) before taking precision measurements.',
        standardMetric: 'Nominal clearance: 0.045mm - 0.065mm; Service limit: 0.120mm',
      },
      {
        stepNumber: 3,
        title: 'Reed Valve Petal Seating Inspection',
        action: 'Remove the intake manifold cage and hold the reed valve assembly up to a light source to check for daylight gaps under petal edges.',
        caution: 'Do not bend stainless steel or carbon fiber reed petals beyond their designed travel stops.',
        standardMetric: 'Max allowable petal gap: 0.20mm',
      },
      {
        stepNumber: 4,
        title: 'Cylinder Head Re-Torque Pattern',
        action: 'Apply marine anti-seize compound to cylinder head bolts. Torque in a criss-cross spiral pattern starting from the center bolts moving outward in two stages.',
        caution: 'Always replace the cylinder head gasket whenever the head is removed.',
        standardMetric: 'Stage 1: 18 Nm; Stage 2: 35 Nm torque',
      },
    ],
    safetyAndSanitation: [
      'Store fuel containers in well-ventilated, shaded areas away from direct sunlight and battery charging stations.',
      'Wear safety goggles when cleaning cylinder carbon with rotary brass wire brushes.',
      'Dispose of used 2-stroke oil and contaminated petrol in dedicated recovery drums.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Swali Waterfront & Yenagoa Marine Boat Jetty',
      marketInsight: 'High demand for 40HP - 75HP Yamaha outboard maintenance servicing transport boats traveling along the Nun River and brass coastal routes.',
      equipmentSourcingTip: 'Procure genuine Japanese or OEM equivalent piston rings and head gaskets from Swali Market marine parts distributors to prevent premature ring failure.',
      pricingGuidelineNgn: 'Complete powerhead decarbonization and gasket overhaul: ₦45,000 - ₦80,000 labor per engine.',
    },
    vocabulary: [
      { term: 'TC-W3', definition: 'Two-Cycle Water-Cooled specification grade oil formulated for outboard engines to prevent scuffing and ring sticking.' },
      { term: 'Reed Valve', definition: 'One-way flap valve in the intake manifold that allows fuel-air mixture into the crankcase while preventing backflow.' },
      { term: 'Scavenging', definition: 'The process of pushing exhausted combustion gases out of the cylinder using fresh incoming air-fuel charge.' },
    ],
    markdownBody: `## Marine Workshop Safety & 2-Stroke Powerhead Architecture

Outboard marine engines operate under demanding continuous-load conditions in riverine environments. 

### Core Mechanical Principles
1. **Crankcase Pre-Compression**: Unlike automotive 4-strokes with oil sumps, 2-stroke outboards utilize the crankcase as a pressurized charging pump.
2. **Fuel-to-Oil Ratio**: Running leaner than 50:1 causes boundary friction breakdown on connecting rod needle bearings.
3. **Cooling Circulation**: Raw river water is drawn through lower unit pickups directly around cylinder water jackets.

Follow strict workshop protocols when disassembling powerheads to maintain factory tolerances and prevent costly riverside breakdowns.`,
  },
  {
    id: 'marine-engine-week-2',
    trackSlug: 'marine-engine',
    skillId: 1,
    weekNumber: 2,
    title: 'Multi-Carburetor Disassembly, Jet Cleaning & Vacuum Balancing',
    subtitle: 'Disassemble twin carburetors, ultrasonic clean main jets, float height calibration, and idle air-fuel mixture synchronization.',
    estimatedReadTimeMinutes: 25,
    heroImageUrl: '/images/marine/week2_carburetor.jpg',
    heroImageCaption: 'Marine Outboard Dual Carburetor Array: Float Bowl, Pilot Screw, Emulsion Tube, and Synchronizer Linkage.',
    videoDuration: '18:10',
    videoTimestamps: [
      { timestamp: '00:00', title: 'Carburetor Fuel Circuit Overview', seconds: 0, description: 'Idle, intermediate, and high-speed main jet circuitry.' },
      { timestamp: '04:20', title: 'Disassembly & Ultrasonic Bath Cleaning', seconds: 260, description: 'Cleaning varnish and silt deposits from brass jets.' },
      { timestamp: '09:15', title: 'Float Height Gauge Setting', seconds: 555, description: 'Calibrating float drop and needle valve seat seal.' },
      { timestamp: '14:00', title: 'Multi-Carburetor Throttle Synchronization', seconds: 840, description: 'Synchronizing dual butterfly valves with feeler strips and vacuum gauges.' },
    ],
    overview:
      'Water ingress and low-grade fuel in riverine operations lead to clogged idle jets, hesitation on acceleration, and cylinder misfiring. Mastering precision carburetor overhaul ensures instant throttle response and balanced power across all cylinders.',
    keyTakeaways: [
      'Never use hard steel wire to clear brass jet orifices; use dedicated soft brass needles or high-pressure aerosol solvent.',
      'Set float height with the carburetor body inverted using a vernier height gauge.',
      'Synchronize throttle shutter opening points simultaneously across all carburetors.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Float Level Calibration',
        action: 'Invert the carburetor body so the float rests under its own weight on the needle valve. Measure distance from the float chamber mating surface to the float crown.',
        standardMetric: 'Nominal float height: 14.5mm ± 0.5mm',
      },
      {
        stepNumber: 2,
        title: 'Pilot Mixture Screw Initial Setting',
        action: 'Gently screw the pilot air-fuel screw clockwise until lightly seated, then back out exactly the specified turns counterclockwise.',
        caution: 'Do not overtighten pilot screw against the brass seat to avoid gouging the tapered needle tip.',
        standardMetric: '1.5 to 1.75 turns out from seat',
      },
    ],
    safetyAndSanitation: [
      'Wear chemical-resistant nitrile gloves and eye protection when spraying pressurized carburetor cleaner.',
      'Work in an exhaust-ventilated area with dry powder fire extinguishers readily available.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Amassoma Waterways & Southern Ijaw Passenger Terminals',
      marketInsight: 'Frequent sand and sediment accumulation in fuel tanks makes carburetor ultrasonic cleaning one of the top requested weekly services.',
      equipmentSourcingTip: 'Acquire ultrasonic cleaning tanks with heated solvent baths for fast commercial throughput.',
      pricingGuidelineNgn: 'Dual carburetor ultrasonic cleaning and synchronization: ₦25,000 - ₦40,000.',
    },
    vocabulary: [
      { term: 'Float Bowl', definition: 'Chamber holding a constant reservoir of fuel regulated by a buoyant float and needle valve.' },
      { term: 'Emulsion Tube', definition: 'Perforated brass tube that mixes air with fuel before entering the main venturi.' },
    ],
    markdownBody: `## Multi-Carburetor Overhaul & Synchronization

Uneven carburetor synchronization causes rough idling, excessive fuel consumption, and cylinder temperature imbalances.

### Step-by-Step Maintenance Workflow:
1. **Ultrasonic Decontamination**: Submerge carburetor castings for 15 minutes at 50°C in specialized solvent.
2. **Passage Clearing**: Blow every micro-orifice with compressed dry air at 40 PSI.
3. **Linkage Synchronization**: Ensure the master carburetor throttle plate contacts the stop simultaneously with slave carburetors.`,
  },
  {
    id: 'marine-engine-week-3',
    trackSlug: 'marine-engine',
    skillId: 1,
    weekNumber: 3,
    title: 'Fuel Delivery Lines, Water Separators & Primer Bulbs',
    subtitle: 'Marine fuel plumbing, anti-siphon valves, 10-micron water-fuel separators, primer bulb check valves, and vacuum testing.',
    estimatedReadTimeMinutes: 24,
    overview: 'Marine fuel system diagnostics, water contamination remediation, primer bulb testing, and anti-siphon valve maintenance.',
    keyTakeaways: [
      'Install 10-micron spin-on water separator filters between fuel tank and primer bulb.',
      'Check primer bulb internal flap valves; bulb must become rock-hard after 3-5 pumps.',
      'Use ethanol-resistant double-clamped marine grade fuel hose.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Water Separator Filter Replacement',
        action: 'Spin off the filter canister, drain fluid into a transparent glass jar, and inspect for phase separation or water droplets at the bottom.',
        standardMetric: 'Zero water droplets; replace filter every 50 operating hours',
      },
    ],
    safetyAndSanitation: ['Ground fuel drums before siphoning to prevent static discharge sparks.'],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Nembe & Brass Waterways',
      marketInsight: 'Saltwater and rainwater ingress in boat bilges requires heavy-duty transparent-bowl water separators for easy visual inspection.',
      equipmentSourcingTip: 'Use stainless steel 316 hose clamps to prevent saltwater corrosion.',
      pricingGuidelineNgn: 'Fuel system overhaul & filter retrofit: ₦18,000 - ₦30,000.',
    },
    vocabulary: [{ term: 'Primer Bulb', definition: 'Manual rubber suction pump with one-way check valves used to prime the fuel line from tank to engine.' }],
    markdownBody: `## Fuel Delivery & Water Separation
Marine engines operating in riverine and coastal environments are prone to condensation and fuel contamination. 10-micron filtration prevents injector/jet fouling.`,
  },
  {
    id: 'marine-engine-week-4',
    trackSlug: 'marine-engine',
    skillId: 1,
    weekNumber: 4,
    title: 'Ignition Electronics, CDI Modules, Flywheel & Spark Gap',
    subtitle: 'Capacitor Discharge Ignition (CDI) architecture, charge coils, pulser sensors, DVA peak voltage testing, and spark timing.',
    estimatedReadTimeMinutes: 26,
    overview: 'Diagnostic troubleshooting of marine CDI modules, trigger sensors, stator windings, flywheel magnetos, and spark calibration.',
    keyTakeaways: [
      'Use Direct Voltage Adapter (DVA) multimeters to measure high-voltage ignition pulses.',
      'Set spark plug gap accurately to 0.9mm (0.035 in) using a wire feeler gauge.',
      'Check stator charge coil resistance and flywheel woodruff key alignment.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'DVA Peak Output Test',
        action: 'Connect DVA adapter to multimeter. Measure peak AC voltage from stator charge coil while cranking engine.',
        standardMetric: 'Minimum 130V peak output at 300 RPM cranking speed',
      },
    ],
    safetyAndSanitation: ['Never touch live spark plug terminals during engine cranking.'],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Oporoma & Southern Ijaw Marine Hubs',
      marketInsight: 'High humidity causes corrosion on ignition wire harness terminals. Dielectric grease application is standard practice.',
      equipmentSourcingTip: 'Carry digital DVA peak voltage adapters for quick on-water emergency diagnostics.',
      pricingGuidelineNgn: 'Stator / CDI diagnostic and replacement: ₦30,000 - ₦60,000.',
    },
    vocabulary: [{ term: 'CDI Module', definition: 'Capacitor Discharge Ignition box storing electrical energy in a capacitor before releasing it as a high-voltage pulse to the coil.' }],
    markdownBody: `## Marine Ignition Electronics & Timing
Understand electronic ignition timing advance and diagnostic techniques for zero-spark conditions.`,
  },
  {
    id: 'marine-engine-week-5',
    trackSlug: 'marine-engine',
    skillId: 1,
    weekNumber: 5,
    title: 'Lower Unit Gearcase Overhaul, Impeller Rebuild & Pressure Testing',
    subtitle: 'Disassemble gearcase, replace neoprene water pump impeller, renew prop shaft dual oil seals, and 10 PSI pressure testing.',
    estimatedReadTimeMinutes: 30,
    overview: 'Complete overhaul of marine lower units, forward/reverse bevel gears, shift dog clutch, water pump impeller renewal, and gear oil servicing.',
    keyTakeaways: [
      'Always replace the neoprene water pump impeller annually or if run dry.',
      'Pressure and vacuum test the gearcase to 10 PSI for 5 minutes before filling with marine gear oil.',
      'Fill gearcase lubricant from the bottom drain hole until it seeps out of the upper vent hole.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Gearcase 10 PSI Pressure Decay Test',
        action: 'Attach pressure tester to gearcase fill port. Pump to 10 PSI and rotate propeller shaft by hand while monitoring pressure gauge for 5 minutes.',
        standardMetric: 'Must hold 10 PSI with 0 PSI drop over 5 minutes',
      },
    ],
    safetyAndSanitation: ['Never operate outboard out of water without muffs to avoid melting impeller vanes.'],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Yenagoa Oxbow Lake & River Nun Boatyard',
      marketInsight: 'Sandy riverbeds cause abrasive impeller wear and water pump housing scoring. Fast impeller replacements are crucial during dry season.',
      equipmentSourcingTip: 'Stock full water pump repair kits including stainless wear plate, key, and gaskets.',
      pricingGuidelineNgn: 'Lower unit reseal and impeller replacement: ₦35,000 - ₦55,000.',
    },
    vocabulary: [{ term: 'Impeller', definition: 'Flexible neoprene vaned rotor inside the water pump that circulates cooling water through the engine.' }],
    markdownBody: `## Lower Unit Gearcase & Cooling Impeller
Step-by-step rebuild procedures for marine gearcases, propeller shaft seals, and cooling pumps.`,
  },
  {
    id: 'marine-engine-week-6',
    trackSlug: 'marine-engine',
    skillId: 1,
    weekNumber: 6,
    title: 'Saltwater Corrosion Prevention, Sacrificial Anodes & Linkages',
    subtitle: 'Galvanic corrosion prevention, sacrificial zinc anode replacement, tilt-trim hydraulic bleeding, and throttle-shift cable adjustments.',
    estimatedReadTimeMinutes: 24,
    overview: 'Galvanic corrosion control, sacrificial anode metallurgy, remote control cable adjustments, and hydraulic tilt-trim bleeding.',
    keyTakeaways: [
      'Never paint over sacrificial zinc anodes; clean mounting contact points to bare metal.',
      'Replace zinc anodes when 50% of their mass has eroded.',
      'Lubricate all zerk grease fittings with marine lithium-complex waterproof grease.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Anode Electrical Continuity Verification',
        action: 'Use multimeter in resistance mode to test continuity between the zinc anode body and the engine bracket ground.',
        standardMetric: 'Resistance < 0.2 Ohms',
      },
    ],
    safetyAndSanitation: ['Always engage the mechanical tilt support lock lever before working underneath raised outboards.'],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Akassa & Brass Coastal Estuaries',
      marketInsight: 'High salinity in coastal Bayelsa accelerates galvanic corrosion. Upgrading to high-purity zinc/aluminum alloy anodes prevents expensive bracket pitting.',
      equipmentSourcingTip: 'Install trim tab zinc anodes and transom bracket grounding straps.',
      pricingGuidelineNgn: 'Complete anode retrofit & linkage servicing: ₦20,000 - ₦35,000.',
    },
    vocabulary: [{ term: 'Sacrificial Anode', definition: 'A piece of electrochemically active metal (zinc/aluminum) attached to an engine to corrode instead of expensive engine components.' }],
    markdownBody: `## Saltwater Corrosion & Mechanical Linkages
Protecting aluminum engine structures from galvanic electrolysis in brackish and oceanic waterways.`,
  },
  {
    id: 'marine-engine-week-7',
    trackSlug: 'marine-engine',
    skillId: 1,
    weekNumber: 7,
    title: 'Propeller Pitch Selection, Hub Bushing & Cavitation Repair',
    subtitle: 'Calculate optimal propeller pitch, pressed-in rubber hub replacement, blade rake, cup geometry, and cavitation damage mitigation.',
    estimatedReadTimeMinutes: 25,
    overview: 'Propeller hydrodynamics, pitch selection matching engine RPM operating band, rubber hub slippage testing, and blade repair.',
    keyTakeaways: [
      'Match propeller pitch so the engine operates within manufacturer Wide Open Throttle (WOT) RPM (e.g., 5000-5500 RPM).',
      'Test for spun rubber hub by scribing a reference line across hub and prop outer casing.',
      'Dress minor blade leading edge nicks with a flat bastard file to avoid cavitation pitting.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Spun Propeller Hub Slippage Test',
        action: 'Scribe a straight paint mark across the inner brass hub and the outer propeller barrel. Test under full boat load and verify mark alignment.',
        standardMetric: 'Zero angular deviation between hub and outer barrel',
      },
    ],
    safetyAndSanitation: ['Block the propeller with a wooden wedge when removing the propeller nut to prevent blade rotation injury.'],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Kolokuma/Opokuma & Sagbama River Crossings',
      marketInsight: 'Submerged tree branches and sandbanks frequently damage aluminum propeller blades; pitch checking and hub re-pressing is high in demand.',
      equipmentSourcingTip: 'Acquire a hydraulic hub press tool for quick commercial turnarounds.',
      pricingGuidelineNgn: 'Propeller re-pitching & hub pressing: ₦15,000 - ₦28,000.',
    },
    vocabulary: [{ term: 'Pitch', definition: 'The theoretical forward distance (in inches) a propeller moves through water in one complete 360-degree rotation.' }],
    markdownBody: `## Propeller Hydrodynamics & Hub Diagnostics
Selecting optimal diameter and pitch for commercial cargo, fishing, and high-speed passenger rivercraft.`,
  },
  {
    id: 'marine-engine-week-8',
    trackSlug: 'marine-engine',
    skillId: 1,
    weekNumber: 8,
    title: 'Comprehensive Sea Trials, Compression Testing & Customer Handover',
    subtitle: 'Dynamic water sea trials, WOT RPM verification, cylinder compression balance, customer maintenance schedule, and invoicing.',
    estimatedReadTimeMinutes: 30,
    overview: 'Final quality assurance testing, compression gauge diagnostics across all cylinders, underway sea trials, and business management for marine workshops.',
    keyTakeaways: [
      'Perform cylinder compression testing with throttle held wide open on a warm engine.',
      'Verify cylinder-to-cylinder compression variation is under 10%.',
      'Conduct 20-minute on-water sea trials verifying cooling tell-tale stream, idle stability, and full throttle acceleration.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Cylinder Compression Test Protocol',
        action: 'Warm engine to operating temperature. Remove all spark plugs, screw in compression gauge, open throttle fully, and crank engine 5-7 revolutions.',
        standardMetric: '110 - 135 PSI nominal; maximum 10% variation between highest and lowest cylinder',
      },
    ],
    safetyAndSanitation: ['Always carry life jackets and emergency paddles during on-water test runs.'],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Yenagoa Waterfront Workshop District',
      marketInsight: 'Graduates establishing independent marine workshops along transport corridors can generate substantial revenue servicing river fleets.',
      equipmentSourcingTip: 'Provide itemized digital or printed service reports to build institutional trust with fleet operators.',
      pricingGuidelineNgn: 'Full pre-purchase inspection & sea trial certification: ₦30,000 - ₦50,000.',
    },
    vocabulary: [{ term: 'WOT (Wide Open Throttle)', definition: 'The maximum throttle position where the engine operates at its rated maximum continuous RPM and horsepower.' }],
    markdownBody: `## Sea Trials, Quality Control & Enterprise Workshop Handover
Final inspection protocols ensuring safety, peak performance, and customer satisfaction before commercial handover.`,
  },
]

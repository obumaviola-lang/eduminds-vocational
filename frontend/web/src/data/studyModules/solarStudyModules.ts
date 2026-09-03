import type { StudyModuleData } from './types'

export const SOLAR_STUDY_MODULES: StudyModuleData[] = [
  {
    id: 'solar-week-1',
    trackSlug: 'solar',
    skillId: 6,
    weekNumber: 1,
    title: 'Photovoltaic Physics, Solar Irradiance & Multimeter DC Diagnostics',
    subtitle: 'Mastering open circuit voltage (Voc), short circuit current (Isc), and Niger Delta peak sun hour modeling.',
    estimatedReadTimeMinutes: 7,
    overview:
      'Understanding semiconductor photovoltaic mechanics and environmental solar irradiance in the Niger Delta ensures reliable system design despite cloud cover and coastal rain seasons.',
    keyTakeaways: [
      'Niger Delta receives an average of 4.2 to 4.8 Peak Sun Hours (PSH) daily due to cloud cover.',
      'Voc (Open Circuit Voltage) is measured with panels disconnected in full sunlight.',
      'Isc (Short Circuit Current) confirms solar cell integrity using high-amperage multimeter DC current jacks.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Multimeter Scale & Safety Isolation',
        action: 'Turn digital multimeter dial to DC Volts (600V or 1000V range). Inspect test probes for cracked insulation.',
        caution: 'Always wear insulated class-0 electrical gloves when testing string voltages exceeding 50V DC.',
        standardMetric: 'Zero resistance on test leads prior to panel testing.',
      },
      {
        stepNumber: 2,
        title: 'Open Circuit Voltage (Voc) Test',
        action: 'Connect red probe to positive MC4 output and black probe to negative MC4 output under direct sunlight.',
        caution: 'Ensure multimeter is set to Volts DC, NEVER Amps, when testing across panel terminals.',
        standardMetric: 'Measured Voc should match panel nameplate spec ±5%.',
      },
      {
        stepNumber: 3,
        title: 'Short Circuit Current (Isc) Test',
        action: 'Switch red probe to 10A/20A DC jack, turn dial to 10A/20A DC, touch probes briefly across panel terminals.',
        caution: 'Touch probes for max 2 seconds to avoid heating multimeter fuse; never disconnect under active arc load.',
        standardMetric: 'Measured Isc should be within 10% of STC nameplate rating.',
      },
    ],
    safetyAndSanitation: [
      'Never touch exposed MC4 metal pins with bare hands under sunlight.',
      'Keep dry powder (Class C / CO2) fire extinguisher within 5 meters of test bench.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Yenagoa, Amassoma, Brass Island, and Nembe coastal zones',
      marketInsight:
        'Frequent rain and cloud cover in Bayelsa mean standard monocrystalline PERC panels perform significantly better in diffuse light than older polycrystalline cells.',
      equipmentSourcingTip: 'Buy Tier-1 monocrystalline panels (Jinko, Longi, Canadian Solar) with anti-PID coatings from certified distributors at Tombia roundabout.',
      pricingGuidelineNgn: '₦15,000 – ₦25,000 diagnostic audit fee for residential solar setups.',
    },
    vocabulary: [
      {
        term: 'Peak Sun Hours (PSH)',
        definition: 'The equivalent number of hours per day when solar irradiance averages 1,000 Watts per square meter.',
        localContext: 'Bayelsa ranges from 3.8 PSH in rainy July to 5.2 PSH in dry January.',
      },
      {
        term: 'Voc (Open Circuit Voltage)',
        definition: 'Maximum voltage produced by a solar panel when no current is flowing through an external load.',
        localContext: 'Used to ensure string voltage does not exceed charge controller input limits.',
      },
    ],
    markdownBody: `
## Week 1: Photovoltaic Physics, Solar Irradiance & Multimeter DC Diagnostics

Accurate multimeter testing is the starting point of every successful solar installation and troubleshooting job.

### 1. Solar Radiation in the Niger Delta
- Standard Test Conditions (STC): 1,000 W/m² irradiance, 25°C cell temperature, 1.5 Air Mass.
- In coastal Bayelsa, ambient humidity and cloud cover disperse sunlight into diffuse radiation. Monocrystalline half-cut PERC panels capture up to 22% efficiency in diffuse conditions.

### 2. Panel Nameplate Analysis (STC vs. NOCT)
- **Voc (Open Circuit Voltage):** Panel voltage at zero load.
- **Vmp (Max Power Voltage):** Operating voltage where panel outputs maximum wattage.
- **Isc (Short Circuit Current):** Maximum current when positive and negative leads are shorted.
- **Imp (Max Power Current):** Operating current delivered to charge controller at peak power.
    `,
  },
  {
    id: 'solar-week-2',
    trackSlug: 'solar',
    skillId: 6,
    weekNumber: 2,
    title: 'Charge Controllers: PWM vs. MPPT Optimization & String Sizing',
    subtitle: 'Mastering Maximum Power Point Tracking algorithms, series vs. parallel string voltage, and thermal derating.',
    estimatedReadTimeMinutes: 7,
    overview:
      'The charge controller is the brain regulating power between solar panels and the battery bank. Learn why MPPT technology extracts up to 30% more energy than PWM in tropical environments.',
    keyTakeaways: [
      'MPPT controllers step down high solar string voltage into higher charging current with 98% efficiency.',
      'Series connections add voltage ($V_{total} = V_1 + V_2$), keeping current low and reducing wire thickness requirements.',
      'Parallel connections add current ($I_{total} = I_1 + I_2$), requiring thicker copper wire to prevent resistive heat loss.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'String Voltage Ceiling Calculation',
        action: 'Calculate total string Voc including cold-morning thermal coefficient ($Voc \\times 1.15$).',
        caution: 'Never exceed the maximum PV input voltage printed on the MPPT controller (e.g. 150V or 500V).',
        standardMetric: 'Keep max string Voc at least 15% below controller max threshold.',
      },
      {
        stepNumber: 2,
        title: 'Charge Controller Power Connection Sequence',
        action: 'ALWAYS connect Battery cables to charge controller first, wait for screen boot, then connect PV array cables.',
        caution: 'Connecting PV panels before the battery can burn out the MPPT internal MOSFET circuitry.',
        standardMetric: 'Verify battery voltage displays correctly on LCD before flipping PV DC breaker.',
      },
    ],
    safetyAndSanitation: [
      'Install dedicated 2-pole DC circuit breakers between PV array and MPPT controller.',
      'Mount charge controllers vertically on fire-resistant backboards with 15cm ventilation clearance.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Swali solar equipment wholesale depots & Mbiama market',
      marketInsight:
        'Many cheap counterfeit PWM controllers are sold with "MPPT" labels in local markets. EduMinds trainees learn to weigh units (real MPPTs contain heavy toroidal inductors) and verify high input voltage tolerance.',
      equipmentSourcingTip: 'Look for reputable MPPT brands such as SRNE, Fangpusun, Must, or Victron Energy.',
      pricingGuidelineNgn: '₦35,000 – ₦120,000 for genuine 40A to 60A MPPT controllers.',
    },
    vocabulary: [
      {
        term: 'MPPT (Maximum Power Point Tracking)',
        definition: 'An electronic DC-to-DC converter that dynamically adjusts electrical operating point to deliver max power.',
        localContext: 'Essential for harvesting power during hazy Harmattan and overcast rainy Bayelsa seasons.',
      },
      {
        term: 'Toroidal Inductor',
        definition: 'A donut-shaped magnetic copper coil that steps down voltage and steps up current in authentic MPPT units.',
        localContext: 'The hallmark internal component separating real MPPT from cheap fake PWM boxes.',
      },
    ],
    markdownBody: `
## Week 2: Charge Controllers: PWM vs. MPPT Optimization

Choosing the right charge controller prevents system energy bottlenecks and protects battery banks from overcharging.

### 1. PWM vs. MPPT Comparison
- **PWM (Pulse Width Modulation):** Acts like a basic electronic switch connecting panels directly to battery. Drags panel operating voltage down to battery voltage, wasting 25-35% of available panel wattage.
- **MPPT (Maximum Power Point Tracking):** Dynamically converts excess panel voltage into additional charging current. Allows high voltage series panel strings that cut cable costs.

### 2. Series vs. Parallel String Physics
- **Series:** Increases Voltage ($V$), Amperage ($A$) stays constant. Reduces $I^2R$ heat loss over long cable runs from rooftop to inverter room.
- **Parallel:** Increases Amperage ($A$), Voltage ($V$) stays constant. Requires thicker $6mm^2$ or $10mm^2$ PV cables and combiner boxes.
    `,
  },
  {
    id: 'solar-week-3',
    trackSlug: 'solar',
    skillId: 6,
    weekNumber: 3,
    title: 'Battery Bank Sizing, Lithium (LiFePO4) vs. Gel Chemistry & Maintenance',
    subtitle: 'Calculating Depth of Discharge (DoD), Amp-Hour reserves, cycle life economics, and terminal torque specs.',
    estimatedReadTimeMinutes: 8,
    overview:
      'Energy storage is the heart of off-grid solar in riverine communities. Understanding DoD, cycle lifespan, and temperature derating prevents premature battery bank collapse.',
    keyTakeaways: [
      'Deep Cycle Tubular/Gel batteries should not exceed 50% Depth of Discharge for reasonable cycle life (800-1200 cycles).',
      'Lithium Iron Phosphate (LiFePO4) batteries safely support 80-90% DoD and 4,000+ cycles.',
      'Always torque terminal bolts to 10-12 N·m and coat with dielectric grease to prevent coastal salt corrosion.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Open Circuit Voltage Baseline Test',
        action: 'Measure individual battery block OCV with multimeter after 2 hours resting without load.',
        caution: 'Wear chemical-resistant gloves and safety goggles around lead-acid electrolyte.',
        standardMetric: '12.6V - 12.8V per 12V block; blocks within 0.1V of each other.',
      },
      {
        stepNumber: 2,
        title: 'Terminal Lug Torque & Anti-Oxidation Coating',
        action: 'Fasten stainless steel bolts with torque wrench; coat copper lugs with petroleum jelly or dielectric grease.',
        caution: 'Loose connections cause electrical arcing, melted terminals, and fire hazards under high surge loads.',
        standardMetric: '10–12 N·m torque lock.',
      },
    ],
    safetyAndSanitation: [
      'Ensure battery enclosure has passive ventilation louvers to prevent hydrogen gas accumulation.',
      'Never place metal wrenches or screwdrivers across open battery terminals.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Ogbia, Southern Ijaw, and Ekeremor off-grid settlements',
      marketInsight:
        'In riverine communities without grid access, low-maintenance LiFePO4 rack batteries are rapidly replacing heavy Tubular lead-acid banks due to river transport weight savings and 10-year lifespan.',
      equipmentSourcingTip: 'Procure 48V 100Ah/200Ah Lithium wall-mount packs with built-in Smart LCD BMS modules.',
      pricingGuidelineNgn: '₦45,000 – ₦85,000 installation labor fee for 5kVA/48V battery bank integration.',
    },
    vocabulary: [
      {
        term: 'Depth of Discharge (DoD)',
        definition: 'The percentage of battery capacity that has been discharged relative to its rated capacity.',
        localContext: 'Crucial metric for configuring low-voltage disconnects on inverters.',
      },
      {
        term: 'LiFePO4 (Lithium Iron Phosphate)',
        definition: 'A thermally stable, long-life lithium battery chemistry that does not experience thermal runaway.',
        localContext: 'The premier battery choice for modern Nigerian off-grid installations.',
      },
    ],
    markdownBody: `
## Week 3: Battery Bank Sizing & Chemistry Comparison

Understanding battery chemistry economics is vital for delivering reliable, long-lasting power systems to clients.

### 1. Battery Chemistry Breakdown
- **Tubular Lead-Acid:** Affordable upfront, 50% DoD limit, requires distilled water top-ups, heavy.
- **Deep Cycle Gel (VRLA):** Sealed, maintenance-free, 50% DoD limit, sensitive to overcharging voltages above 14.4V.
- **LiFePO4 Lithium:** 80-90% DoD usable capacity, 4,000+ cycles (10+ years), fast 2-hour charging, built-in BMS protection.

### 2. Battery Bank Calculation Formula
$$\\text{Total Energy (Wh)} = \\text{Daily Load (Wh)} \\times \\text{Days of Autonomy} \\div \\text{DoD}$$
$$\\text{Required Amp-Hours (Ah)} = \\text{Total Energy (Wh)} \\div \\text{System Voltage (V)}$$
    `,
  },
  {
    id: 'solar-week-4',
    trackSlug: 'solar',
    skillId: 6,
    weekNumber: 4,
    title: 'Inverter Mechanics: Pure Sine Wave vs. Modified & Hybrid Architecture',
    subtitle: 'Analyzing transformer-based (low-frequency) vs. transformerless (high-frequency) inverters and surge ratings.',
    estimatedReadTimeMinutes: 7,
    overview:
      'Inverters convert stored DC battery energy into standard 230V AC household electricity. Learn why pure sine wave inverters are required for inductive motor loads like refrigerators and water pumps.',
    keyTakeaways: [
      'Pure Sine Wave inverters reproduce smooth 50Hz grid electricity without harmonic distortion or motor buzzing.',
      'Low-frequency inverters with heavy copper toroidal transformers handle 300% motor startup surge loads.',
      'All-in-one Hybrid inverters integrate MPPT charge controller, AC grid charger, and pure sine inverter into one compact chassis.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'AC Output Frequency & Voltage Verification',
        action: 'Switch multimeter to AC Volts (750V range); test Line-to-Neutral output terminals on inverter while running.',
        caution: 'Ensure ground terminal is securely bonded to earth pit before energizing AC loads.',
        standardMetric: '220V - 230V AC at 50.0 Hz (±0.5Hz).',
      },
      {
        stepNumber: 2,
        title: 'Inverter Parameter Programming',
        action: 'Access LCD menu; set Battery Chemistry, Bulk Charge Voltage (57.6V for 48V LiFePO4), Float Voltage, and Low DC Cutoff.',
        caution: 'Incorrect voltage cutoff settings will over-discharge and damage battery banks.',
        standardMetric: 'LiFePO4 cutoff at 46.0V; Gel cutoff at 47.5V for 48V systems.',
      },
    ],
    safetyAndSanitation: [
      'Never connect inverter AC output to NEPA/grid input lines without a certified 3-way manual or automatic changeover switch.',
      'Keep inverter air vents clear of dust and insect webs.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Commercial establishments along Sani Abacha Expressway, Yenagoa',
      marketInsight:
        'Frequent brownouts and grid voltage fluctuations in Bayelsa destroy high-frequency transformerless inverters. Heavy-duty copper transformer inverters (e.g. Sukam, Luminous, Felicity, Must) are preferred for durability.',
      equipmentSourcingTip: 'Select hybrid inverters with built-in Wi-Fi / GPRS dongles for remote battery health monitoring from your smartphone.',
      pricingGuidelineNgn: '₦180,000 – ₦650,000 depending on kVA capacity (1.5kVA to 10kVA).',
    },
    vocabulary: [
      {
        term: 'Pure Sine Wave',
        definition: 'An alternating current waveform with smooth periodic oscillations identical to high-quality utility grid power.',
        localContext: 'Essential for running clinic medical gear, barbing clippers, fans, and freezer compressors quietly.',
      },
      {
        term: 'Inductive Surge Load',
        definition: 'The momentary high current spike (up to 3-5x normal running wattage) drawn by electric motors when starting up.',
        localContext: 'Determines whether an inverter can start a 1HP water pumping machine.',
      },
    ],
    markdownBody: `
## Week 4: Inverter Mechanics & Hybrid Inverter Architecture

Choosing between low-frequency and high-frequency inverter designs determines system reliability under heavy motor loads.

### 1. Pure Sine Wave vs. Modified Sine Wave
- **Modified Sine (Square Wave):** Creates severe electrical noise, causes clippers to buzz loudly, overheats motor coils, and destroys modern smart TVs. Never install for clients.
- **Pure Sine Wave:** 100% clean power matching national grid specifications, 50Hz frequency, zero motor hum, safe for all electronics.

### 2. Hybrid All-in-One Inverter Advantages
- Combines MPPT Solar Charger, AC Grid/Generator Charger, and Pure Sine Inverter.
- Integrated automatic transfer switch transfers power within 10 milliseconds (UPS-grade) without rebooting computers or TV decoders.
    `,
  },
  {
    id: 'solar-week-5',
    trackSlug: 'solar',
    skillId: 6,
    weekNumber: 5,
    title: 'Rooftop Mounting, Rail Geometry & Coastal Wind Engineering',
    subtitle: 'Calculating tilt angles, aluminum rail torque, flashing waterproofing, and saltwater anti-corrosion brackets.',
    estimatedReadTimeMinutes: 7,
    overview:
      'Rooftop mounting in the Niger Delta requires robust anchoring against high-velocity tropical rainstorms and corrosion protection against coastal salt air.',
    keyTakeaways: [
      'Optimal solar panel tilt angle in Bayelsa (Latitude 4.9° N) is 10° to 15° facing true South for self-cleaning rainwater runoff.',
      'Use anodized aluminum rails and Grade-304 stainless steel bolts to resist humid air and coastal corrosion.',
      'Always seal roof screw penetrations with UV-resistant polyurethane sealant or bitumen flashing pads.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Roof Rafter Structural Survey',
        action: 'Inspect wooden rafters or steel purlins from inside attic to identify solid anchor points.',
        caution: 'Never screw L-feet mounting brackets into thin sheet metal alone without catching solid timber beneath.',
        standardMetric: 'Minimum 50mm screw penetration into solid hardwood timber.',
      },
      {
        stepNumber: 2,
        title: 'Mid-Clamp & End-Clamp Torquing',
        action: 'Slide mid-clamps between panels and end-clamps on outer edges; tighten with 6mm hex Allen key.',
        caution: 'Do not over-torque clamps to avoid cracking tempered solar glass.',
        standardMetric: '8–10 N·m clamp torque.',
      },
    ],
    safetyAndSanitation: [
      'Always wear a certified fall-arrest safety harness with shock-absorbing lanyard tied to secure structural anchor.',
      'Never step or kneel directly onto solar panel glass.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Coastal Brass, Akassa, Koluama, and Twon-Brass coastal strips',
      marketInsight:
        'Coastal towns experience high salt fog that corrodes mild steel brackets within 12 months. Installing anodized aluminum mounting structures provides a 25-year structural warranty that wins high-value marine contracts.',
      equipmentSourcingTip: 'Procure stainless-steel MC4 disconnect tools and marine-grade SS304 fasteners from Yenagoa industrial hardware suppliers.',
      pricingGuidelineNgn: '₦20,000 – ₦45,000 per kilowatt for rooftop mounting labor and roof sealing.',
    },
    vocabulary: [
      {
        term: 'True South Orientation',
        definition: 'The solar azimuth direction where panels receive maximum sun exposure throughout the year in the northern hemisphere.',
        localContext: 'In Bayelsa, panels face South at a 10°–15° angle so rain washes away dust and bird droppings.',
      },
      {
        term: 'Galvanic Corrosion',
        definition: 'Electrochemical reaction occurring when dissimilar metals (e.g. copper and aluminum) touch in the presence of moisture.',
        localContext: 'Prevented by using stainless steel bi-metallic isolator washers on coastal roof mounts.',
      },
    ],
    markdownBody: `
## Week 5: Rooftop Mounting & Coastal Mechanical Engineering

Safe and weatherproof rooftop mounting ensures panels survive 25 years of Niger Delta weather.

### 1. Panel Tilt & Azimuth for Bayelsa (Latitude 4.9°N)
- **Tilt Angle:** Set to **10° to 15°**. A minimum 10° angle is mandatory to allow heavy tropical downpours to wash dust and algae off the glass surface.
- **Orientation:** Face true South (180° Azimuth).

### 2. Rooftop Leak Prevention Protocol
1. Drill pilot hole into structural rafter.
2. Inject UV-rated industrial polyurethane mastic sealant into the hole.
3. Position EPDM rubber gasket beneath the aluminum L-bracket.
4. Drive stainless steel lag screw and apply secondary sealant crown over screw head.
    `,
  },
  {
    id: 'solar-week-6',
    trackSlug: 'solar',
    skillId: 6,
    weekNumber: 6,
    title: 'Electrical Distribution, Conduit Sizing, DC Breakers & Surge Protection',
    subtitle: 'Mastering wire gauge ampacity ($I^2R$), Type-2 DC Surge Protective Devices (SPD), and grounding earthing pits.',
    estimatedReadTimeMinutes: 8,
    overview:
      'Proper DC and AC circuit protection prevents electrical fires and protects expensive electronics from lightning strikes and short circuits.',
    keyTakeaways: [
      'Never use AC circuit breakers for high-voltage DC circuits; DC arcs will not extinguish and will melt AC breakers.',
      'Install Class-II DC Surge Protective Devices (SPDs) rated for your string voltage to intercept lightning surges.',
      'Grounding resistance at the copper earth rod pit must measure below 5 Ohms.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Cable Ampacity & Voltage Drop Check',
        action: 'Calculate wire gauge ensuring voltage drop from PV array to inverter is below 2.0% ($V_{drop} = \\frac{2 \\times L \\times I \\times \\rho}{A}$).',
        caution: 'Undersized cables overheat, drop voltage, and waste solar generation.',
        standardMetric: 'Standard 4mm² or 6mm² cross-linked polyethylene (XLPO) double-insulated solar wire.',
      },
      {
        stepNumber: 2,
        title: 'Earth Pit Chemical Soil Treatment & Testing',
        action: 'Drive 2.4-meter solid copper earth rod; fill surrounding trench with bentonite clay, industrial salt, and charcoal.',
        caution: 'Always test resistance with a 3-point digital earth ground clamp tester.',
        standardMetric: 'Earth resistance < 5.0 Ohms (< 2.0 Ohms for telecom/hospital sites).',
      },
    ],
    safetyAndSanitation: [
      'Install rotary DC isolator switch within sight of the inverter unit.',
      'Clearly label all conduit lines: "WARNING: PHOTOVOLTAIC DC POWER SOURCE".',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'High-lightning strike zones across Bayelsa coastal waterways',
      marketInsight:
        'The Niger Delta has one of the highest lightning flash densities in West Africa. Systems installed without dedicated DC SPDs and copper earth pits suffer lightning surge board failure during the rainy season. Including surge protection guarantees zero lightning callbacks.',
      equipmentSourcingTip: 'Buy authentic Suntree, TOMZN, or Schneider DC breakers and SPDs with clear test window indicators.',
      pricingGuidelineNgn: '₦25,000 – ₦60,000 for full electrical balance of system (combiner box, DC breakers, SPD, and earth pit).',
    },
    vocabulary: [
      {
        term: 'Surge Protective Device (SPD)',
        definition: 'A device containing metal oxide varistors (MOVs) that shunts high-voltage transient lightning spikes harmlessly to ground.',
        localContext: 'Essential defense mechanism protecting inverters from coastal lightning strikes.',
      },
      {
        term: 'XLPO Double-Insulated Cable',
        definition: 'UV-resistant, flame-retardant solar cable rated for 1,500V DC and continuous outdoor exposure for 25+ years.',
        localContext: 'Never substitute regular domestic house wiring for outdoor PV panel connections.',
      },
    ],
    markdownBody: `
## Week 6: Electrical Protection, Combiner Boxes & Lightning Defense

A solar power system is only as safe as its electrical distribution and earthing protection.

### 1. DC vs. AC Circuit Breakers
- **AC Current:** Crosses zero voltage 100 times per second (50Hz), allowing arc extinguishing.
- **DC Current:** Continuous non-zero voltage. When contacts open, an intense DC plasma arc forms. Authentic DC breakers feature internal magnetic arc-chutes that quench the arc instantly.

### 2. 3-Point Earth Grounding Construction
1. Drive 16mm x 2.4m copper-bonded steel rod into damp earth.
2. Layer charcoal and sea salt around rod to enhance soil electrical conductivity.
3. Connect 16mm² green/yellow copper earth conductor to the main earthing terminal (MET).
    `,
  },
  {
    id: 'solar-week-7',
    trackSlug: 'solar',
    skillId: 6,
    weekNumber: 7,
    title: 'Commissioning Protocols, Thermal Imaging & Advanced Troubleshooting',
    subtitle: 'Step-by-step cold vs. hot commissioning, clamp meter load balancing, infrared hotspot scanning, and ground fault hunting.',
    estimatedReadTimeMinutes: 7,
    overview:
      'Learn systematic commissioning procedures and fault diagnostics using thermal cameras and DC clamp meters to diagnose open strings, shaded bypassed diodes, and inverter ground faults.',
    keyTakeaways: [
      'Complete cold commissioning (continuity and insulation resistance tests) before switching on any DC or AC breakers.',
      'Use an infrared thermal camera or contactless IR thermometer to detect cell microcracks and loose terminal hotspots.',
      'Check string current balance using a DC Hall-effect clamp meter around individual positive lines.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Cold Commissioning Insulation Resistance Test',
        action: 'With system completely de-energized, use 500V insulation tester (Megger) between PV positive and Earth.',
        caution: 'Never run megger test while panels are connected to charge controller inputs.',
        standardMetric: 'Insulation resistance > 1.0 MegaOhm.',
      },
      {
        stepNumber: 2,
        title: 'Hot Commissioning Full Load Verification',
        action: 'Energize system; turn on client appliances in sequence; measure DC battery discharge current with clamp meter.',
        caution: 'Observe battery voltage sag under max load; ensure voltage drop is within allowable 5% margin.',
        standardMetric: 'Inverter maintains stable 230V ±2% without thermal trip under 80% continuous rating.',
      },
    ],
    safetyAndSanitation: [
      'Lock out/Tag out (LOTO) main changeover switch when performing maintenance.',
      'Wear safety glasses when troubleshooting high-current battery distribution boards.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Telecom base stations (MTN/Airtel/Glo towers) and banks across Bayelsa',
      marketInsight:
        'Corporate clients and cell tower operators pay premium monthly retainer contracts (₦150,000+/month) for certified solar technicians who provide thermal audit reports and preventative maintenance.',
      equipmentSourcingTip: 'Handheld smartphone thermal cameras (FLIR One or Seek Thermal) provide instant visual proof of hotspots for client commissioning sign-offs.',
      pricingGuidelineNgn: '₦30,000 – ₦75,000 for comprehensive commercial solar commissioning audit.',
    },
    vocabulary: [
      {
        term: 'Hotspot',
        definition: 'A localized area of high temperature on a solar panel caused by cell cracking, bird droppings, or defective bypass diodes.',
        localContext: 'Detected quickly via thermal camera before it burns through the rear Tedlar backsheet.',
      },
      {
        term: 'Hall-Effect Clamp Meter',
        definition: 'A multimeter with specialized magnetic jaws capable of measuring DC current without cutting into wires.',
        localContext: 'Indispensable tool for measuring actual amperage drawn by inverter from battery bank.',
      },
    ],
    markdownBody: `
## Week 7: Commissioning Protocols & Advanced Fault Diagnostics

Professional commissioning ensures safety, client confidence, and long system service life.

### 1. The Commissioning Checklist
- [ ] Visual inspection of all cable lugs, crimps, and conduit entries.
- [ ] Voc verification of all series strings (all strings within 2% variance).
- [ ] Polarity verification (Positive is Red, Negative is Black).
- [ ] Earth grounding continuity confirmation (< 5 Ohms).
- [ ] Inverter programming audit (Battery Cutoff, Max Charge Current, Frequency).
- [ ] Live load stress test with clamp meter thermal scan.

### 2. Common Field Faults & Solutions
- **Error: PV Isolation Low (F08 / 08):** Caused by water ingress into rooftop MC4 connectors or pinched wire touching aluminum roof. Locate with insulation megger.
- **Error: Battery Low Voltage Trip:** Caused by loose battery lug causing false voltage drop under sudden inverter surge load.
    `,
  },
  {
    id: 'solar-week-8',
    trackSlug: 'solar',
    skillId: 6,
    weekNumber: 8,
    title: 'Energy Auditing, Commercial System Sizing & Solar Entrepreneurship',
    subtitle: 'Conducting load audits, bill of materials (BOM) cost estimation, solar financing models, and client proposals in Bayelsa.',
    estimatedReadTimeMinutes: 8,
    overview:
      'Transform technical solar expertise into a thriving engineering business. Master appliance wattage audits, power factor calculations, quotation generation, and project management for residential and commercial clients.',
    keyTakeaways: [
      'Calculate total daily energy consumption in Watt-Hours (Watts × Hours of daily use).',
      'Account for system inefficiencies (inverter losses, battery round-trip efficiency, dust) using a 1.25 to 1.3 sizing safety factor.',
      'Present clients with clear ROI comparisons showing fuel savings versus solar installation investment payback in 12-18 months.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Appliance Power Audit & Data Logging',
        action: 'Catalog all client appliances, check nameplate running watts, inductive startup surges, and estimated daily run hours.',
        caution: 'Differentiate between continuous loads (refrigerators, freezers) and intermittent loads (irons, water pumps).',
        standardMetric: 'Accurate total daily Watt-Hour sum with power factor correction ($PF = 0.85$).',
      },
      {
        stepNumber: 2,
        title: 'Professional Bill of Materials (BOM) Proposal',
        action: 'Generate itemized quotation including panels, inverter, battery bank, mounting rails, DC breakers, cable meters, and labor fee.',
        caution: 'Never underquote cable lengths; always add 10% contingency for cable routing through conduits.',
        standardMetric: 'Professional 2-page proposal detailing specifications, warranty terms, and estimated fuel savings.',
      },
    ],
    safetyAndSanitation: [
      'Provide clients with laminated 1-page emergency shutdown instruction guide mounted next to inverter.',
      'Schedule 30-day and 90-day post-installation courtesy checkups.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Yenagoa hospitality sector (Hotels, Hospitals, Filling Stations, Schools)',
      marketInsight:
        'With rising diesel and petrol prices, Bayelsa businesses spend ₦300,000 to ₦1.5M monthly on generator fuel. A properly sized 10kVA - 20kVA commercial solar setup pays for itself in less than 14 months, providing an easy sales pitch for trained EduMinds solar contractors.',
      equipmentSourcingTip: 'Form bulk purchasing partnerships with major importers in Port Harcourt and Lagos to receive 15% trade discounts.',
      pricingGuidelineNgn: '₦150,000 – ₦450,000 contractor project management fee for 5kVA – 15kVA turnkey installations.',
    },
    vocabulary: [
      {
        term: 'Watt-Hour (Wh)',
        definition: 'A unit of energy measuring the amount of electrical power (Watts) consumed over a duration of one hour.',
        localContext: 'The fundamental building block for sizing solar panels and battery storage.',
      },
      {
        term: 'Levelized Cost of Electricity (LCOE)',
        definition: 'The net cost to generate electricity over the lifetime of a solar system compared to generator fuel costs.',
        localContext: 'Demonstrates to clients that solar is 60% cheaper than petrol generator power over 5 years.',
      },
    ],
    markdownBody: `
## Week 8: Energy Auditing, Commercial Sizing & Solar Entrepreneurship

Combining technical mastery with financial modeling turns you from an installer into an energy solutions enterprise.

### 1. Step-by-Step System Sizing Equation
1. **Daily Consumption:**
   $$\\text{Daily Wh} = \\sum (\\text{Appliance Watts} \\times \\text{Hours Run})$$
2. **Solar PV Array Sizing:**
   $$\\text{PV Wattage} = \\frac{\\text{Daily Wh}}{\\text{Peak Sun Hours (4.5)}} \\times 1.30 \\text{ (System Losses)}$$
3. **Battery Storage Sizing:**
   $$\\text{Battery Ah (at 48V)} = \\frac{\\text{Daily Wh} \\times \\text{Days of Autonomy}}{\\text{System Voltage (48V)} \\times \\text{DoD (0.80 for Lithium)}}$$

### 2. Client Proposal & Warranty Structure
- **Solar Panels:** 10-year product warranty / 25-year linear power warranty.
- **Inverter & MPPT:** 2-year manufacturer warranty.
- **Lithium Battery:** 5-year replacement warranty.
- **Workmanship & Labor:** 1-year free maintenance guarantee.
    `,
  },
]

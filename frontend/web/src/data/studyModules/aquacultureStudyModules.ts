import type { StudyModuleData } from './types'

export const AQUACULTURE_STUDY_MODULES: StudyModuleData[] = [
  {
    id: 'aquaculture-week-1',
    trackSlug: 'aquaculture',
    skillId: 2,
    weekNumber: 1,
    title: 'Earthen Pond Engineering, Soil Sampling & Water Chemistry',
    subtitle: 'Soil clay content ribbon testing, pond excavation slopes (2:1), dyke compaction, pH calibration, and lime buffering.',
    estimatedReadTimeMinutes: 28,
    heroImageUrl: '/images/aquaculture/week1_pond_construction.jpg',
    heroImageCaption: 'Commercial Earthen Pond Layout: Inlet monk gate, 2:1 side slope, monk drainage box, and limed pond bottom.',
    videoDuration: '17:30',
    videoTimestamps: [
      { timestamp: '00:00', title: 'Site Selection & Soil Clay Testing', seconds: 0, description: 'Squeeze test, jar sedimentation, and percolation rate.' },
      { timestamp: '04:15', title: 'Pond Dyke Construction & Monk Spillway', seconds: 255, description: '2:1 slope geometry, core trench compaction, and monk drainage boards.' },
      { timestamp: '09:00', title: 'Water Quality Parameters (pH, DO, Ammonia)', seconds: 540, description: 'Testing Dissolved Oxygen, pH, total ammonia nitrogen, and temperature.' },
      { timestamp: '13:30', title: 'Agricultural Liming & Organic Fertilization', seconds: 810, description: 'Calculating CaCO3 dosage based on soil acidity.' },
    ],
    overview:
      'Sustainable fish farming in Bayelsa and the Niger Delta demands sound pond engineering and strict water chemistry management. This module teaches site selection, soil clay testing, monk drainage design, and water quality parameters essential for African Catfish (Clarias gariepinus) and Tilapia.',
    keyTakeaways: [
      'Soil must contain at least 25% clay content to retain water without excessive seepage.',
      'Maintain Dissolved Oxygen (DO) above 4.0 mg/L and pH between 6.5 and 8.5.',
      'Apply agricultural limestone (CaCO3) at 100-150 kg per 500m² pond to neutralize soil acidity.',
      'Construct earthen dykes with a 2:1 slope ratio and minimum 1.5m crown width.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Soil Ribbon & Permeability Squeeze Test',
        action: 'Take soil sample 1 meter below topsoil. Moisten with water and roll into a 1cm diameter ball, then knead into a continuous ribbon between thumb and forefinger.',
        caution: 'If the ribbon breaks before reaching 5cm in length, the soil is excessively sandy and requires pond lining.',
        standardMetric: 'Cohesive ribbon length > 5cm; water percolation loss < 2cm/day',
      },
      {
        stepNumber: 2,
        title: 'Pond Base Liming & Disinfection',
        action: 'Broadcast agricultural quicklime (CaO) or hydrated lime evenly over the dry pond bottom and dyke walls. Allow to bake in the sun for 7 to 10 days before filling.',
        caution: 'Wear protective gloves and dust respirator when broadcasting powdered lime.',
        standardMetric: 'Dosage: 200 - 250 g/m²; target baseline soil pH: 7.2 - 7.8',
      },
    ],
    safetyAndSanitation: [
      'Wear rubber boots and protective gloves when applying agricultural lime or copper sulfate.',
      'Install perimeter fencing and anti-predator netting around fry rearing ponds.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Otuoke, Sagbama & Yenagoa Agricultural Belts',
      marketInsight: 'High freshwater availability along delta tributaries creates strong profit margins for commercial catfish and tilapia farms supplying port cities.',
      equipmentSourcingTip: 'Procure digital multi-parameter water testing pens (pH, TDS, EC, Temp) for rapid daily pond monitoring.',
      pricingGuidelineNgn: 'Earthen pond site survey & excavation supervision: ₦50,000 - ₦100,000 per 1000m² unit.',
    },
    vocabulary: [
      { term: 'Dissolved Oxygen (DO)', definition: 'The concentration of free, non-compound oxygen molecules in water available for aquatic respiration (measured in mg/L or PPM).' },
      { term: 'Monk Gate', definition: 'A U-shaped concrete or PVC drainage structure with removable wooden flashboards used to control pond water level.' },
    ],
    markdownBody: `## Earthen Pond Engineering & Water Chemistry

Proper pond construction and water chemistry form the biological foundation of successful fish farming.

### Key Water Quality Parameters:
- **Dissolved Oxygen (DO)**: > 4.0 mg/L (Critical threshold < 2.0 mg/L)
- **pH Level**: 6.5 – 8.5
- **Temperature**: 26°C – 30°C
- **Un-ionized Ammonia (NH3)**: < 0.05 mg/L`,
  },
  {
    id: 'aquaculture-week-2',
    trackSlug: 'aquaculture',
    skillId: 2,
    weekNumber: 2,
    title: 'Broodstock Conditioning & Hypophysation Hormone Injection',
    subtitle: 'Sex identification, gravid belly palpation, pituitary gland extraction, Ovaprim synthetic hormone dosage, and stripping.',
    estimatedReadTimeMinutes: 26,
    overview: 'Artificial propagation of African catfish, broodstock selection, hormone calculation, latency timing, stripping, and fertilization.',
    keyTakeaways: [
      'Select mature healthy broodstock (minimum 1.5kg - 2.5kg weight).',
      'Administer Ovaprim hormone at 0.5 mL per kg of female body weight at a 45-degree angle under the dorsal fin.',
      'Calculate latency time based on water temperature (e.g., 10-12 hours at 28°C).',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Intramuscular Hormone Administration',
        action: 'Wrap the female catfish in a damp towel. Inject calibrated Ovaprim hormone at a 45° angle 2cm below the dorsal fin, gently massaging the injection site.',
        standardMetric: 'Dosage: 0.5 mL/kg female; 0.25 mL/kg male; latency: 11 hours at 28°C',
      },
    ],
    safetyAndSanitation: ['Use sterile single-use disposable syringes and 21-gauge needles for every injection.'],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Yenagoa Hatchery Hubs & Polaku',
      marketInsight: 'Fingerling supply is the most lucrative segment of aquaculture; high-fertility hatcheries command ₦25 - ₦35 per fingerling.',
      equipmentSourcingTip: 'Store Ovaprim hormone vials in refrigerated coolers at 4°C - 8°C.',
      pricingGuidelineNgn: 'Broodstock conditioning & spawning service: ₦30,000 - ₦60,000 per batch.',
    },
    vocabulary: [{ term: 'Hypophysation', definition: 'The technique of injecting fish with gonadotropin hormones (or pituitary extract) to induce artificial ovulation.' }],
    markdownBody: `## Broodstock Selection & Induced Spawning
Mastering artificial propagation guarantees predictable, disease-free seed stock for commercial operations.`,
  },
  {
    id: 'aquaculture-week-3',
    trackSlug: 'aquaculture',
    skillId: 2,
    weekNumber: 3,
    title: 'Hatchery Flow-Through Systems & Fry-to-Fingerling Nursing',
    subtitle: 'Kakaban mesh egg spreading, yolk sac absorption, Artemia decapsulation, live rotifer feeding, and size grading.',
    estimatedReadTimeMinutes: 25,
    overview: 'Hatchery nursery management, egg incubation, live starter feed feeding protocols, and cannibalism prevention via grading.',
    keyTakeaways: [
      'Spread fertilized eggs evenly on submerged nylon kakaban netting in continuous flow-through troughs.',
      'Begin feeding live Artemia nauplii 48-72 hours post-hatch once yolk sac is absorbed.',
      'Grade fry every 4 to 6 days using mechanical bar graders to eliminate cannibalism.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Fry Mechanical Size Grading',
        action: 'Transfer 2-week-old fry into a floating bar grader basket. Gently agitate to allow smaller fish to pass while retaining shooters.',
        standardMetric: 'Grade every 5 days; sorting variance < 15% body length',
      },
    ],
    safetyAndSanitation: ['Siphon unhatched egg shells and metabolic waste twice daily from nursery troughs.'],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Amassoma & Southern Ijaw Fish Farming Cooperatives',
      marketInsight: 'High fingerling survival rates (>80%) separate professional commercial hatcheries from unprofitable backyard setups.',
      equipmentSourcingTip: 'Use stainless steel or smooth plastic mesh for grading baskets to prevent scale abrasions.',
      pricingGuidelineNgn: '50,000 fingerlings batch nursery cycle management: ₦80,000 - ₦150,000.',
    },
    vocabulary: [{ term: 'Kakaban', definition: 'Submerged mesh or coconut fiber substrate used to catch and hold sticky fertilized fish eggs during incubation.' }],
    markdownBody: `## Hatchery Nursing & Cannibalism Prevention
Optimal incubation and early nutrition protocols to maximize fry survival into robust fingerlings.`,
  },
  {
    id: 'aquaculture-week-4',
    trackSlug: 'aquaculture',
    skillId: 2,
    weekNumber: 4,
    title: 'High-Density Feed Formulation & Feed Conversion Ratio (FCR)',
    subtitle: 'Crude protein calculations (42% fingerling, 32% grow-out), Pearson square method, local ingredient milling, and floating pellet extrusion.',
    estimatedReadTimeMinutes: 27,
    overview: 'Nutritional requirements of Clarias, feed formulation math, local ingredient sourcing (fishmeal, soybean, maize, blood meal), and FCR calculation.',
    keyTakeaways: [
      'Feed represents 65-75% of operational costs; maintain target FCR below 1.25 : 1.',
      'Calculate feed formulations using the Pearson Square method for target crude protein.',
      'Feed to satiation twice daily (morning 08:00 and evening 17:00).',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Feed Conversion Ratio (FCR) Calculation',
        action: 'Weigh total feed consumed by the pond population during the month. Divide by the net weight gain of the sampled fish population.',
        standardMetric: 'FCR = Total Feed Fed (kg) / Net Biomass Gain (kg); Target < 1.25',
      },
    ],
    safetyAndSanitation: ['Store feed bags on wooden pallets 15cm above concrete floors to prevent moisture mold.'],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Yenagoa Feed Milling Hub',
      marketInsight: 'On-farm feed extrusion and milling reduces feed cost by up to 35% compared to imported floating feeds.',
      equipmentSourcingTip: 'Invest in single-screw floating feed extruders capable of producing 2mm, 4mm, and 6mm floating pellets.',
      pricingGuidelineNgn: 'Feed formulation consulting & quality testing: ₦25,000 - ₦45,000.',
    },
    vocabulary: [{ term: 'FCR (Feed Conversion Ratio)', definition: 'The measure of an animal\'s efficiency in converting feed mass into body weight gain.' }],
    markdownBody: `## Feed Formulation & Cost Optimization
Maximizing growth rates while minimizing feed costs through Pearson square balancing and floating pellet technology.`,
  },
  {
    id: 'aquaculture-week-5',
    trackSlug: 'aquaculture',
    skillId: 2,
    weekNumber: 5,
    title: 'Pond Aeration, Recirculating Systems (RAS) & Water Exchange',
    subtitle: 'Paddlewheel aerators, venture injectors, mechanical drum filtration, biological nitrifying filters, and ammonia reduction.',
    estimatedReadTimeMinutes: 26,
    overview: 'Intensive aquaculture systems, oxygenation methods, biological filtration kinetics, and emergency power backup integration.',
    keyTakeaways: [
      'Operate paddlewheel aerators during early morning hours (02:00 - 06:00) when natural photosynthesis DO drops.',
      'Establish nitrifying biofilter media (Nitrosomonas & Nitrobacter bacteria) to convert toxic ammonia to nitrate.',
      'Perform 20-30% weekly water exchanges in static earthen ponds to flush dissolved organics.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Dissolved Oxygen Dawn Monitoring',
        action: 'Calibrate optical DO meter in air. Lower sensor 30cm below pond surface at 05:30 AM before sunrise.',
        standardMetric: 'Minimum acceptable dawn DO: 3.5 mg/L; activate aerators if DO < 3.0 mg/L',
      },
    ],
    safetyAndSanitation: ['Ensure all aerator electrical cabling is double-insulated with GFCI ground fault circuit breakers.'],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Yenagoa Urban RAS Installations',
      marketInsight: 'Urban space constraints make high-density Recirculating Aquaculture Systems (RAS) popular for high-output year-round production.',
      equipmentSourcingTip: 'Pair solar inverter systems with DC aerators for uninterrupted night oxygenation.',
      pricingGuidelineNgn: 'Commercial RAS system design & commissioning: ₦150,000 - ₦350,000.',
    },
    vocabulary: [{ term: 'Biofilter', definition: 'A filtration bed containing beneficial nitrifying bacteria that convert toxic ammonia into harmless nitrate.' }],
    markdownBody: `## Aeration Dynamics & RAS Engineering
High-density stocking strategies utilizing advanced aeration and closed-loop filtration for maximum yield per square meter.`,
  },
  {
    id: 'aquaculture-week-6',
    trackSlug: 'aquaculture',
    skillId: 2,
    weekNumber: 6,
    title: 'Biosecurity, Disease Diagnosis & Fish Health Management',
    subtitle: 'Diagnostic identification of Columnaris, Aeromonas, Ich/white spot, fungal saprolegniasis, salt bath dipping, and biosecurity dips.',
    estimatedReadTimeMinutes: 25,
    overview: 'Aquatic veterinary protocols, stress reduction, disease diagnosis, chemical bath treatments, and farm quarantine procedures.',
    keyTakeaways: [
      'Maintain foot baths with potassium permanganate at all farm entrance gates.',
      'Treat fungal infections with non-iodized sodium chloride (salt) baths (10-20 g/L for 10-15 minutes).',
      'Quarantine incoming broodstock or fingerlings for 14 days before introducing to production units.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Salt Dip Therapeutic Bath',
        action: 'Dissolve 15g of un-iodized coarse rock salt per liter of clean aerated water. Submerge affected fish for 10-15 minutes while observing for respiratory stress.',
        standardMetric: 'Salt concentration: 1.5% (15 ppt); bath duration: 10 - 15 mins',
      },
    ],
    safetyAndSanitation: ['Never dump chemical treatment water directly into natural river streams.'],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Nembe, Brass & Ogbia Coastal Farms',
      marketInsight: 'High rainfall and humidity can trigger sudden parasite blooms; preventive salinity buffering saves thousands of stock.',
      equipmentSourcingTip: 'Keep stock of pure coarse sea salt, methylene blue, and oxytetracycline in locked veterinary cabinets.',
      pricingGuidelineNgn: 'Farm biosecurity audit & treatment regimen: ₦20,000 - ₦40,000.',
    },
    vocabulary: [{ term: 'Biosecurity', definition: 'Procedures and policies designed to prevent the introduction and spread of harmful biological pathogens on a farm.' }],
    markdownBody: `## Biosecurity & Aquatic Pathology
Recognizing early symptom indicators of infection and implementing non-antibiotic environmental health remediation.`,
  },
  {
    id: 'aquaculture-week-7',
    trackSlug: 'aquaculture',
    skillId: 2,
    weekNumber: 7,
    title: 'Partial & Total Harvesting, Netting Techniques & Live Fish Logistics',
    subtitle: 'Seine netting operations, drag net calibration, oxygenated live hauling tanks, salt conditioning, and market sorting.',
    estimatedReadTimeMinutes: 24,
    overview: 'Harvest logistics, pond water lowering, seine netting, stress-free fish handling, sorting by market grade, and live transport tanks.',
    keyTakeaways: [
      'Stop feeding fish 24-48 hours prior to harvest to clear the digestive tract.',
      'Harvest in early morning hours (06:00 - 08:30) to minimize thermal stress.',
      'Use mobile live-transport fiberglass tanks equipped with pure oxygen diffusers for long-distance city delivery.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Seine Netting Pull Operation',
        action: 'Deploy lead-weighted bottom seine net across pond. Pull evenly from both banks keeping lead line firmly pinned to the bottom contour.',
        standardMetric: 'Slow steady pull (0.5 m/s) to prevent fish leaping and skin abrasion',
      },
    ],
    safetyAndSanitation: ['Wear puncture-proof gloves when sorting catfish to avoid painful pectoral fin spine stings.'],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Swali Market & Port Harcourt Interstate Route',
      marketInsight: 'Live table-size catfish (1kg - 1.5kg) command 20-30% price premium over dead iced fish in Niger Delta urban markets.',
      equipmentSourcingTip: 'Construct custom 1000L IBC tank mobile transport units with 12V aerator pumps.',
      pricingGuidelineNgn: 'Harvest crew supervision & transport logistics: ₦30,000 - ₦60,000 per ton.',
    },
    vocabulary: [{ term: 'Seine Net', definition: 'A large vertical fishing net hanging in the water with floats along the top edge and weights along the bottom edge.' }],
    markdownBody: `## Harvest Engineering & Live Fish Transport
Optimizing harvest efficiency and eliminating post-harvest mortality during live transit to urban wholesale buyers.`,
  },
  {
    id: 'aquaculture-week-8',
    trackSlug: 'aquaculture',
    skillId: 2,
    weekNumber: 8,
    title: 'Value-Addition Processing, Smoking Kiln Operations & Farm Business',
    subtitle: 'Catfish gutting & brining, NIOMR smoking kiln temperature stages (60°C to 120°C), vacuum packaging, shelf-life, and farm accounting.',
    estimatedReadTimeMinutes: 30,
    overview: 'Value-added fish processing, smoking kiln engineering, moisture content reduction, hygienic packaging, export standards, and farm financial planning.',
    keyTakeaways: [
      'Smoking increases catfish shelf-life from hours to over 6 months without refrigeration.',
      'Follow 3 smoking stages: Pre-drying (60°C for 2 hrs) → Cooking (110°C for 3 hrs) → Hardening (80°C for 6 hrs).',
      'Target final moisture content below 10-12% for ambient storage and export compliance.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Catfish Brining & Kiln Staging',
        action: 'Gut and wash fish in clean water. Soak in 5% brine solution with 1% spices for 30 minutes. Arrange on kiln racks with belly open downward.',
        standardMetric: 'Pre-dry at 60°C (2 hrs), smoke-cook at 110°C (3 hrs), cure at 80°C (6 hrs)',
      },
    ],
    safetyAndSanitation: ['Operate smoking kilns in well-ventilated sheds away from combustible timber buildings.'],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Yenagoa Agro-Processing Centers',
      marketInsight: 'Smoked catfish packaged in branded vacuum pouches commands ₦6,000 - ₦8,500 per kg in Lagos and international diaspora markets.',
      equipmentSourcingTip: 'Adopt fuel-efficient charcoal-sawdust combination smoking kilns to minimize deforestation and fuel cost.',
      pricingGuidelineNgn: 'Complete kiln installation & value-addition startup setup: ₦120,000 - ₦250,000.',
    },
    vocabulary: [{ term: 'Brining', definition: 'Treating fish with a salt water solution to enhance flavor, inhibit bacteria, and firm flesh texture before smoking.' }],
    markdownBody: `## Post-Harvest Value Addition & Commercial Agribusiness
Transforming fresh harvest into premium shelf-stable smoked products for domestic and export distribution.`,
  },
]

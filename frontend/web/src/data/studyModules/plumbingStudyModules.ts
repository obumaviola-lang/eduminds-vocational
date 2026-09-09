import type { StudyModuleData } from './types'

export const PLUMBING_STUDY_MODULES: StudyModuleData[] = [
  {
    id: 'plumbing-week-1',
    trackSlug: 'plumbing',
    skillId: 4,
    weekNumber: 1,
    title: 'Plumbing Fundamentals, Safety & Pipe Material Selection',
    subtitle: 'Pipe sizing standards (DN15 to DN110), PVC, PPR, PEX, Galvanized Iron, copper tubing, pipe cutter operation, and reaming.',
    estimatedReadTimeMinutes: 26,
    heroImageUrl: '/images/plumbing/week1_pipe_materials.jpg',
    heroImageCaption: 'Commercial Plumbing Pipe Types: PPR Hot-Fusion Pipe, Schedule 40 PVC, PEX-a barrier pipe, and brass gate valves.',
    videoDuration: '15:40',
    videoTimestamps: [
      { timestamp: '00:00', title: 'Plumbing Safety & Trench Hazard Precautions', seconds: 0, description: 'Eye protection, trench shoring, chemical cement ventilation, and biological hazards.' },
      { timestamp: '03:50', title: 'Pipe Materials Comparison (PPR, PVC, PEX, HDPE)', seconds: 230, description: 'Pressure ratings (PN10, PN16, PN20), UV resistance, and thermal expansion.' },
      { timestamp: '08:15', title: 'Precision Pipe Cutting & Chamfering', seconds: 495, description: 'Rotary wheel cutters, ratchet shear operation, and deburring inside burrs.' },
      { timestamp: '12:00', title: 'Fitting Identification & Thread Sealing', seconds: 720, description: 'PTFE Teflon tape application (clockwise 5-7 wraps) and thread pastes.' },
    ],
    overview:
      'Modern plumbing systems in residential, commercial, and agricultural installations demand thorough knowledge of pipe material properties, pressure ratings, and leak-proof joining technologies. This module introduces pipe sizing standards, cutting and deburring, and material selection for Nigerian environmental conditions.',
    keyTakeaways: [
      'Use PPR (Polypropylene Random Copolymer) PN20 for pressurized hot and cold drinking water distribution.',
      'Always ream and deburr internal pipe cuts to prevent hydraulic friction loss and turbulent cavitation.',
      'Wrap PTFE thread seal tape clockwise in the direction of thread engagement (5-7 full turns).',
      'Select PN16 or PN20 pressure-rated fittings for pressurized pump discharge lines.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Pipe Square Cut & Internal Deburring',
        action: 'Use a ratchet pipe cutter to make a 90° perpendicular cut. Rotate an internal deburring reamer clockwise inside the pipe bore to remove all cutting flash.',
        caution: 'Angled cuts create uneven socket seating and premature joint failure under pressure.',
        standardMetric: 'Cut squareness < 1.0° deviation; 100% burr-free internal orifice',
      },
      {
        stepNumber: 2,
        title: 'Male Thread PTFE Sealing',
        action: 'Wrap PTFE Teflon tape starting from the second thread, winding clockwise firmly into thread valleys for 6 full overlapping turns.',
        standardMetric: '6 to 8 wraps of 0.1mm high-density PTFE tape',
      },
    ],
    safetyAndSanitation: [
      'Wear safety glasses when cutting pressurized lines or operating power threaders.',
      'Always wash hands with antibacterial soap after servicing drain or sewage waste lines.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Yenagoa Modern Housing Estates & Etegwe Urban Development',
      marketInsight: 'Rapid residential construction in Bayelsa State has created massive demand for qualified plumbers skilled in PPR thermal fusion and pressure booster systems.',
      equipmentSourcingTip: 'Procure German or high-grade Turkish PPR hot-fusion welding kits with Teflon-coated heating sockets (20mm to 63mm).',
      pricingGuidelineNgn: 'Basic domestic plumbing rough-in layout day rate: ₦20,000 - ₦35,000.',
    },
    vocabulary: [
      { term: 'PPR Pipe', definition: 'Polypropylene Random Copolymer, a heat-fused plastic piping system with exceptional resistance to high temperature and pressure.' },
      { term: 'PTFE Tape', definition: 'Polytetrafluoroethylene thread seal tape applied to male tapered pipe threads to lubricate and seal against leaks.' },
    ],
    markdownBody: `## Plumbing Fundamentals & Pipe Material Engineering

Plumbing is essential infrastructure protecting public health and sanitation.

### Pipe Pressure Ratings (PN Standard):
- **PN10 (10 Bar / 145 PSI)**: Cold water gravity drainage and low-pressure supply.
- **PN16 (16 Bar / 232 PSI)**: Standard domestic pressurized cold water distribution.
- **PN20 (20 Bar / 290 PSI)**: High-pressure booster lines and central hot water systems.`,
  },
  {
    id: 'plumbing-week-2',
    trackSlug: 'plumbing',
    skillId: 4,
    weekNumber: 2,
    title: 'PPR Thermal Socket Fusion & PVC Solvent Cement Welding',
    subtitle: 'Fusion machine temperature (260°C ± 10°C), insertion depth, heating time tables (20mm: 5s, 25mm: 7s), and solvent curing times.',
    estimatedReadTimeMinutes: 25,
    overview: 'Mastering PPR thermo-fusion welding techniques, heating die maintenance, socket depth marking, and high-pressure PVC solvent welding procedures.',
    keyTakeaways: [
      'Set PPR fusion welding iron to exactly 260°C (green ready indicator).',
      'Never twist pipe or fitting during insertion or cooling hold time.',
      'Mark insertion depth with pencil on the pipe before inserting into the heating die.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'PPR 25mm Pipe Fusion Joint Procedure',
        action: 'Clean pipe and socket. Mark 15mm insertion depth. Insert pipe and fitting simultaneously into 260°C heating dies. Heat for 7 seconds. Push together firmly without twisting and hold for 4 seconds.',
        standardMetric: 'Fusion temp: 260°C; Heat time: 7s (25mm); Hold time: 4s; Cool time: 2 mins',
      },
    ],
    safetyAndSanitation: ['Never touch 260°C heating dies with bare hands; use heat-resistant gloves and place iron in metal floor stand.'],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Yenagoa Commercial Hotels & Apartment Complexes',
      marketInsight: 'Hotels and high-end residences require 100% PPR plumbing to eliminate rust and corrosion from acidic delta borehole water.',
      equipmentSourcingTip: 'Check heating die Teflon coating regularly; scratched dies cause melted plastic adhesion and ruined joints.',
      pricingGuidelineNgn: 'Complete 3-bedroom flat PPR water piping contract: ₦80,000 - ₦150,000 labor.',
    },
    vocabulary: [{ term: 'Thermal Fusion', definition: 'The process of melting the outer wall of a pipe and inner wall of a fitting simultaneously, creating a molecularly homogeneous permanent weld.' }],
    markdownBody: `## PPR Thermo-Fusion & PVC Solvent Joining
Achieving zero-leak joints through calibrated temperature control and molecular fusion.`,
  },
  {
    id: 'plumbing-week-3',
    trackSlug: 'plumbing',
    skillId: 4,
    weekNumber: 3,
    title: 'Drainage, Waste & Vent (DWV) Systems & Sewer Slope Rules',
    subtitle: 'Standard fall slope (1:50 or 2cm per meter), P-traps, S-traps, air admittance valves (AAV), stack venting, and cleanout access.',
    estimatedReadTimeMinutes: 28,
    overview: 'Sanitary drainage design, stack venting physics, preventing siphonage of water seals, sewer gas blocking, and gradient slope calculation.',
    keyTakeaways: [
      'Maintain minimum 1:50 gradient (2% slope) on 110mm horizontal soil pipes to carry solids and liquids simultaneously.',
      'Every plumbing fixture must have a trapped water seal (minimum 50mm - 75mm depth).',
      'Install accessible rodding cleanout eyes at every 90° change of direction.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Drainage Gradient Slope Verification',
        action: 'Place magnetic spirit level on horizontal 110mm PVC waste line. Verify bubble indicator rests on the 1:50 (2cm/m) gradient line.',
        standardMetric: 'Slope: 20mm drop per 1 meter run (2.0% gradient)',
      },
    ],
    safetyAndSanitation: ['Vent stacks must terminate minimum 3 meters away from openable windows to prevent noxious gas ingestion.'],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Swali, Tombia & Yenagoa Wetland Construction Sites',
      marketInsight: 'High water tables in Bayelsa make correct drainage slope and septic inspection chambers vital to prevent back-siphonage during floods.',
      equipmentSourcingTip: 'Use heavy-duty Schedule 40 drainage fittings and rubber-gasket socket pipes for underground runs.',
      pricingGuidelineNgn: 'Full house DWV drainage & inspection chamber installation: ₦100,000 - ₦220,000.',
    },
    vocabulary: [{ term: 'P-Trap', definition: 'A curved pipe fitting designed to retain a small quantity of water, creating a liquid seal preventing sewer gas entry into living spaces.' }],
    markdownBody: `## DWV Sanitary Drainage & Venting Systems
Principles of self-scouring drainage velocity, hydraulic trap seals, and atmospheric venting.`,
  },
  {
    id: 'plumbing-week-4',
    trackSlug: 'plumbing',
    skillId: 4,
    weekNumber: 4,
    title: 'Water Pressure Booster Pumps, Pressure Tanks & Float Switches',
    subtitle: '0.5HP - 1.5HP centrifugal pumps, diaphragm pressure tanks (24L/50L), automatic pressure switches (20/40 PSI), and dual liquid level float sensors.',
    estimatedReadTimeMinutes: 27,
    overview: 'Sizing automatic domestic booster systems, pressure switch cut-in/cut-out tuning, diaphragm tank pre-charge, and overhead tank float wiring.',
    keyTakeaways: [
      'Set diaphragm pressure tank pre-charge air pressure to 2 PSI below the pump cut-in pressure.',
      'Wire upper and lower float switches to automate pump on/off cycles and prevent dry running.',
      'Install a brass spring-loaded check valve (non-return valve) on the pump suction inlet.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Pressure Switch Calibration & Tank Pre-Charge',
        action: 'Depressurize water system. Use tire pressure gauge to measure tank air valve. Charge to 28 PSI. Adjust pressure switch spring nut for 30 PSI cut-in / 50 PSI cut-out.',
        standardMetric: 'Pre-charge: 28 PSI; Cut-in: 30 PSI; Cut-out: 50 PSI',
      },
    ],
    safetyAndSanitation: ['Ground pump motor frames securely to the main electrical earth busbar.'],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Kpansia, Biogbolo & Opolo Residential Districts',
      marketInsight: 'Multi-story residential buildings rely heavily on automated booster pumps to deliver continuous 3-bar shower pressure.',
      equipmentSourcingTip: 'Install electronic dry-run protection controllers to prevent pump burnout when borehole water levels drop.',
      pricingGuidelineNgn: 'Booster pump & automatic pressure control installation: ₦35,000 - ₦65,000.',
    },
    vocabulary: [{ term: 'Pressure Switch', definition: 'An electro-mechanical sensor that automatically turns a pump on when system pressure drops and turns it off at target pressure.' }],
    markdownBody: `## Automatic Pressure Booster Systems & Level Automation
Ensuring constant water pressure and automated tank filling in residential and commercial buildings.`,
  },
  {
    id: 'plumbing-week-5',
    trackSlug: 'plumbing',
    skillId: 4,
    weekNumber: 5,
    title: 'Water Filtration, Sediment Cartridges & Iron Removal Units',
    subtitle: 'Borehole water treatment, 5-micron spun polypropylene filters, activated carbon blocks, manganese greensand iron filters, and UV sterilizers.',
    estimatedReadTimeMinutes: 26,
    overview: 'Water quality diagnostics, iron/manganese removal, backwashing filter media, reverse osmosis filtration, and ultraviolet (UV) germicidal disinfection.',
    keyTakeaways: [
      'Borehole water in coastal areas often contains dissolved iron (Fe2+) which stains fixtures brown.',
      'Install 3-stage filtration: 5-micron sediment filter → Carbon block filter → UV sterilizer chamber.',
      'Regularly backwash iron filter media vessels to flush accumulated precipitates.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Multi-Stage Filter Array Installation',
        action: 'Mount 10-inch or 20-inch Big Blue filter housings in series. Install 5-micron PP sediment cartridge in stage 1 and activated carbon in stage 2. Check O-ring lubrication.',
        standardMetric: 'Max operating pressure: 6 Bar (90 PSI); cartridge life: 3-6 months',
      },
    ],
    safetyAndSanitation: ['Never look directly into an active UV disinfection lamp without UV-blocking eyewear.'],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Yenagoa Central Water Quality Zone',
      marketInsight: 'Iron and sediment filtration systems are standard requirements for all modern residential builds in Bayelsa State.',
      equipmentSourcingTip: 'Supply automatic multi-port backwash valves for client convenience.',
      pricingGuidelineNgn: 'Whole-house water filtration installation: ₦45,000 - ₦90,000 labor.',
    },
    vocabulary: [{ term: 'Iron Removal Filter', definition: 'A filtration media tank that oxidizes and filters soluble ferrous iron out of raw borehole water.' }],
    markdownBody: `## Water Treatment Engineering & Iron Filtration
Transforming raw borehole groundwater into crystal-clear, potable drinking water.`,
  },
  {
    id: 'plumbing-week-6',
    trackSlug: 'plumbing',
    skillId: 4,
    weekNumber: 6,
    title: 'Solar Water Heating Plumbing & Thermosyphon Circulation',
    subtitle: 'Flat plate & evacuated tube solar collectors, insulated PPR-AL-PPR lines, temperature-pressure relief valves (TPR), and mixing valves.',
    estimatedReadTimeMinutes: 27,
    overview: 'Solar thermal plumbing principles, thermosyphon natural convection, roof collector mounting angles (10°-15°), and thermostatic mixing valve safety.',
    keyTakeaways: [
      'Install high-temperature insulated lines from rooftop collector to storage cylinder.',
      'Equip all pressurized solar cylinders with certified 99°C / 7 Bar Temperature-Pressure Relief (TPR) valves.',
      'Install thermostatic mixing valves set to 48°C to prevent scald injuries at taps.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'TPR Safety Valve Installation & Discharge Line',
        action: 'Thread 3/4-inch TPR relief valve directly into top cylinder port. Run dedicated copper or high-temp pipe downward to discharge safely within 15cm of ground level.',
        standardMetric: 'TPR rating: 99°C / 7 Bar; zero shutoff valves allowed on discharge line',
      },
    ],
    safetyAndSanitation: ['Never install shutoff valves on TPR safety discharge lines.'],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Yenagoa Green Energy & Luxury Housing Projects',
      marketInsight: 'Solar water heaters save massive electricity bills for hospitals, hotels, and luxury residences in off-grid or power-constrained regions.',
      equipmentSourcingTip: 'Use stainless steel evacuated tube manifolds for maximum tropical solar efficiency.',
      pricingGuidelineNgn: 'Solar water heater plumbing & commissioning: ₦50,000 - ₦100,000.',
    },
    vocabulary: [{ term: 'Thermosyphon', definition: 'Natural passive circulation of hot liquid based on thermal density differences without requiring an electric circulating pump.' }],
    markdownBody: `## Solar Thermal Plumbing & High-Temperature Safety
Harnessing solar thermal energy for continuous, zero-electricity hot water delivery.`,
  },
  {
    id: 'plumbing-week-7',
    trackSlug: 'plumbing',
    skillId: 4,
    weekNumber: 7,
    title: 'Agricultural Drip & Micro-Sprinkler Irrigation Systems',
    subtitle: 'LDPE mainline piping (32mm/50mm), pressure-compensating drip tape (16mm, 20cm spacing), disc filters, fertilizer venturi injectors, and zoning.',
    estimatedReadTimeMinutes: 28,
    overview: 'Precision irrigation engineering, soil moisture zones, drip tape hydraulic calculations, venturi fertigation injectors, and automatic irrigation timers.',
    keyTakeaways: [
      'Use 120-mesh disc filtration to prevent microscopic silt clogging in drip emitters.',
      'Operate drip tape lines at optimal 1.0 to 1.5 Bar (15 - 22 PSI) working pressure.',
      'Integrate Venturi fertilizer injectors for automated crop nutrient feeding directly through irrigation lines.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Venturi Fertigation Injector Setup',
        action: 'Plumb bypass loop on mainline with ball valves. Install venturi injector. Restrict mainline ball valve until differential pressure creates vacuum suction in fertilizer uptake hose.',
        standardMetric: 'Suction vacuum: 0.5 - 0.8 Bar; injection rate: 20-50 L/hour',
      },
    ],
    safetyAndSanitation: ['Install dual check backflow preventers to prevent fertilizer from back-siphoning into drinking water wells.'],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Sagbama, Otuoke & Kolokuma Commercial Farming Belts',
      marketInsight: 'Drip irrigation for commercial greenhouse tomatoes, peppers, and plantain orchards increases crop yields by 40% while cutting water usage in half.',
      equipmentSourcingTip: 'Supply UV-stabilized virgin HDPE/LDPE piping that withstands high tropical soil heat.',
      pricingGuidelineNgn: 'Commercial 1-hectare drip irrigation design & installation: ₦150,000 - ₦300,000.',
    },
    vocabulary: [{ term: 'Venturi Injector', definition: 'A tapered constriction fitting that creates a pressure drop (vacuum) to draw liquid fertilizers or chemicals into a pressurized water line.' }],
    markdownBody: `## Precision Drip Irrigation & Agricultural Engineering
Designing high-efficiency crop irrigation and automated fertigation systems for commercial farms.`,
  },
  {
    id: 'plumbing-week-8',
    trackSlug: 'plumbing',
    skillId: 4,
    weekNumber: 8,
    title: 'Hydrostatic Pressure Testing, Backflow Prevention & Handover',
    subtitle: 'Manual hydrostatic test pump, 10 Bar (150 PSI) hold test for 60 minutes, backflow RPZ devices, inspection signoff, and plumbing enterprise launch.',
    estimatedReadTimeMinutes: 30,
    overview: 'Quality verification, hydrostatic pressure testing protocols, backflow prevention assembly, client documentation, pricing estimations, and launching a licensed plumbing firm.',
    keyTakeaways: [
      'Hydrostatic test water lines at 1.5x working pressure (minimum 10 Bar / 150 PSI) for 60 minutes before concealing inside walls or concrete screed.',
      'Inspect every joint for micro-weeping or pressure drops on the test gauge.',
      'Provide clients with an as-built piping schematic diagram showing concealed pipe runs.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Hydrostatic Pressure Test Execution',
        action: 'Cap all fixture outlets. Fill system completely with water, venting all trapped air from the highest point. Connect manual hydraulic test pump. Pressurize to 10 Bar and monitor gauge for 60 minutes.',
        standardMetric: '10 Bar (150 PSI) hold; 0.0 Bar pressure drop over 60 minutes',
      },
    ],
    safetyAndSanitation: ['Never use compressed air or gas for pressure testing PVC or PPR pipes due to explosive shrapnel risk; always use liquid water.'],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Yenagoa Building Contractors & Consulting Firms',
      marketInsight: 'Plumbing contractors who provide pressure test certificates and as-built drawings command the largest commercial developer contracts in the Niger Delta.',
      equipmentSourcingTip: 'Invest in calibrated hydraulic pressure test pumps and digital pipe locators.',
      pricingGuidelineNgn: 'Complete project pressure testing certification & handover: ₦30,000 - ₦60,000.',
    },
    vocabulary: [{ term: 'Hydrostatic Test', definition: 'A pressure test using water to check the structural integrity and leak-tightness of a closed piping system.' }],
    markdownBody: `## Hydrostatic Quality Assurance & Commercial Enterprise Launch
Rigorous testing standards and business frameworks for building a reputable plumbing enterprise.`,
  },
]

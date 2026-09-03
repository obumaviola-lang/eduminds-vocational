import type { StudyModuleData } from './types'

export const CATERING_STUDY_MODULES: StudyModuleData[] = [
  {
    id: 'catering-week-1',
    trackSlug: 'catering',
    skillId: 8,
    weekNumber: 1,
    title: 'HACCP Food Safety, Temperature Danger Zone & Commercial Kitchen Hygiene',
    subtitle: 'Mastering cross-contamination prevention, food temperature safety (4°C - 60°C), sanitized knife handling, and chemical storage.',
    estimatedReadTimeMinutes: 7,
    overview:
      'Commercial kitchen excellence begins with uncompromising food safety and hygiene. Master Hazard Analysis Critical Control Points (HACCP), color-coded cutting boards, hot/cold food temperature controls, and foodborne pathogen prevention.',
    keyTakeaways: [
      'The Temperature Danger Zone is between 4°C and 60°C (40°F - 140°F) where bacteria double every 20 minutes.',
      'Always use color-coded chopping boards (Red: Raw Meat; Blue: Raw Seafood; Yellow: Poultry; Green: Vegetables; White: Dairy/Bakery).',
      'Wash hands for 20 seconds with antibacterial soap before handling ready-to-eat foods.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Calibrated Probe Thermometer Verification',
        action: 'Insert digital probe into crushed ice slurry (50% ice, 50% water); calibrate dial or offset until it reads exactly 0.0°C (32°F).',
        caution: 'Do not touch sides or bottom of the glass with probe tip during calibration.',
        standardMetric: 'Exact 0.0°C ±0.2°C calibration.',
      },
      {
        stepNumber: 2,
        title: 'Color-Coded Board & Knife Sanitization Protocol',
        action: 'Wash prep boards with hot detergent water; spray 100ppm chlorine sanitizer or food-grade quat solution; air dry vertically in wire rack.',
        caution: 'Never use raw poultry boards for ready-to-eat salads.',
        standardMetric: '100ppm active sanitizer surface contact for 60 seconds.',
      },
    ],
    safetyAndSanitation: [
      'Store raw proteins on the bottom-most shelf of commercial chillers below prepared vegetables and cooked items.',
      'Wear non-slip closed-toe steel-toe kitchen clogs and hairnets at all times in food production zones.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Yenagoa hospitality corridor, Swali food markets, Tombia seafood depot',
      marketInsight:
        'High ambient humidity and tropical heat in the Niger Delta dramatically accelerate bacterial spoilage of fresh seafood and poultry. Caterers who use calibrated digital probe thermometers and insulated cooler boxes maintain 100% food safety during outdoor event catering.',
      equipmentSourcingTip: 'Buy NSF-certified stainless steel digital probe thermometers and commercial food-grade Cambro containers in Port Harcourt or Yenagoa restaurant supply hubs.',
      pricingGuidelineNgn: '₦10,000 – ₦25,000 commercial kitchen food safety audit and staff training certification.',
    },
    vocabulary: [
      {
        term: 'HACCP',
        phonetic: 'HASS-ip',
        definition: 'Hazard Analysis Critical Control Point: A systematic preventive approach to food safety from biological, chemical, and physical hazards.',
        localContext: 'The global standard required by luxury oil and gas catering contracts in the Niger Delta.',
      },
      {
        term: 'Temperature Danger Zone',
        definition: 'The temperature range between 4°C and 60°C where foodborne pathogens proliferate rapidly.',
        localContext: 'Cooked event foods must be kept piping hot above 63°C in chafing dishes.',
      },
    ],
    markdownBody: `
## Week 1: HACCP Food Safety & Commercial Kitchen Hygiene

Food safety is the sacred trust between the culinary artist and the dining guest.

### 1. The Core HACCP Principles
1. **Hazard Analysis:** Identify potential biological, chemical, or physical risks in recipes.
2. **Critical Control Points (CCPs):** Pinpoint steps where control is essential (e.g. cooking seafood to internal 63°C).
3. **Critical Limits:** Establish minimum cooking temperatures and holding times.
4. **Monitoring & Corrective Actions:** Log internal temperatures on hourly clipboards.

### 2. The Color-Coded Cutting Board Standard
- 🔴 **Red:** Raw Beef & Red Meats
- 🟡 **Yellow:** Raw Poultry & Chicken
- 🔵 **Blue:** Raw Seafood & Fresh River Fish
- 🟢 **Green:** Fresh Vegetables, Fruits & Herbs
- ⚪ **White:** Cooked Foods, Cheeses, Bread & Pastry
    `,
  },
  {
    id: 'catering-week-2',
    trackSlug: 'catering',
    skillId: 8,
    weekNumber: 2,
    title: 'Culinary Knife Skills, French Cuts & Classical Stocks (Mirepoix & Bouillon)',
    subtitle: 'Mastering the chef’s knife pinch grip, Julienne, Brunoise, Chiffonade, and brown vs. white fond reduction.',
    estimatedReadTimeMinutes: 7,
    overview:
      'Speed, uniform presentation, and flavor foundation rely on knife mastery and classical stock preparation. Learn ergonomic claw grips, French vegetable cuts, and simmering rich aromatics.',
    keyTakeaways: [
      'The "pinch grip" (thumb and index finger gripping the blade heel) gives maximum control and balance.',
      'The guiding hand must always form a "protective claw" with fingertips curled inward away from the blade.',
      'Never allow stocks to boil violently; a gentle 85°C simmer extracts clear gelatin without emulsifying fats into a cloudy liquid.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Classical French Cut Precision',
        action: 'Square off vegetables; slice into exact dimensions: Julienne ($2mm \\times 2mm \\times 5cm$), Brunoise ($2mm \\times 2mm \\times 2mm$), Macedoine ($5mm$ dice), Paysanne ($1cm \\times 1cm \\times 2mm$).',
        caution: 'Keep cutting board steady by placing a damp cloth underneath.',
        standardMetric: 'Uniform millimeter dice ensures even cooking time.',
      },
      {
        stepNumber: 2,
        title: 'White & Brown Stock Extraction',
        action: 'Simmer roasted beef/poultry bones with standard Mirepoix (50% onion, 25% carrot, 25% celery) and Bouquet Garni for 4-6 hours; skim foam continuously.',
        caution: 'Do not add salt during stock reduction to prevent over-salting as liquid concentrates.',
        standardMetric: 'Crystal-clear, rich gelatinous stock when chilled.',
      },
    ],
    safetyAndSanitation: [
      'Hone knife blades at a 20-degree angle on a ceramic or diamond sharpening steel before every shift.',
      'Never place dirty knives into soapy sink water where blades cannot be seen by dishwashers.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Executive guest houses, oil rig catering galleys, upscale restaurants in Yenagoa',
      marketInsight:
        'Uniformly diced vegetables and rich bone stocks separate luxury hotel banquet food from ordinary canteen cooking. Oil and gas offshore catering contractors require certified culinary knife proficiencies for executive mess staff.',
      equipmentSourcingTip: 'Invest in 8-inch high-carbon German or Japanese stainless steel chef knives (Victorinox, Wüsthof, Mercer).',
      pricingGuidelineNgn: '₦8,000 – ₦18,000 per plate for executive 4-course dining featuring classical stock sauces.',
    },
    vocabulary: [
      {
        term: 'Mirepoix',
        phonetic: 'meer-PWAH',
        definition: 'A classical French aromatic base consisting of 2 parts chopped onions, 1 part carrots, and 1 part celery.',
        localContext: 'The foundational flavor base for all premium soups, braises, and gravies.',
      },
      {
        term: 'Brunoise',
        phonetic: 'broon-WAHZ',
        definition: 'A culinary knife cut in which the food item is first julienned and then turned a quarter turn and diced into 2mm cubes.',
        localContext: 'Used for elegant garnishes on fried rice and native delicacies.',
      },
    ],
    markdownBody: `
## Week 2: Culinary Knife Skills & Classical Stocks

Precision cutting and deep, slow-simmered stocks provide the visual elegance and umami foundation of luxury cuisine.

### 1. Essential Knife Cuts Dimensions
- **Julienne:** $2mm \\times 2mm \\times 5cm$ (Matchstick cut)
- **Brunoise:** $2mm \\times 2mm \\times 2mm$ (Fine cube cut from Julienne)
- **Batonnet:** $6mm \\times 6mm \\times 6cm$ (Stick cut for French fries/crudités)
- **Medium Dice (Macedoine):** $6mm \\times 6mm \\times 6mm$
- **Chiffonade:** Finely sliced ribbons of leafy herbs (Ugwu, Scent leaf, Basil)

### 2. Stock Rules of Thumb
- Start with cold water to slowly dissolve soluble proteins.
- Skim albumin scum (foam) every 15 minutes during the initial boil.
- Strain through a fine-mesh chinois sieve lined with cheesecloth.
    `,
  },
  {
    id: 'catering-week-3',
    trackSlug: 'catering',
    skillId: 8,
    weekNumber: 3,
    title: 'Niger Delta Heritage Cuisine: Banga Soup, Owo Soup, Fisherman Soup & Native Delicacies',
    subtitle: 'Extracting fresh palm fruit concentrate, handling live coastal mud crabs/periwinkles, native spices, and starch pounding.',
    estimatedReadTimeMinutes: 8,
    overview:
      'Niger Delta cuisine is celebrated for its deep aromatic palm fruit sauces, pristine river seafood, and native spices like Beletete, Ounene, and Uyayak. Master indigenous culinary heritage at fine-dining standards.',
    keyTakeaways: [
      'Extract fresh palm fruit oily nectar by pounding boiled Banga nuts in a mortar and straining with warm water (never boiling).',
      'Wash periwinkles and mud crabs thoroughly in salted lime water to remove riverine estuary silt.',
      'Fisherman Soup relies on fresh river catfish/croaker cooked gently with crushed scent leaves, yellow scotch bonnet, and sea salt.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Palm Fruit Banga Nectar Extraction',
        action: 'Boil palm nuts until soft (25 mins); pound gently in wooden mortar to detach pulp without cracking hard kernel nuts; strain with warm water.',
        caution: 'Cracking palm kernels introduces bitter astringency into the Banga soup.',
        standardMetric: 'Thick, silky, golden-orange palm fruit nectar concentrate.',
      },
      {
        stepNumber: 2,
        title: 'Fisherman Soup Seafood Staggered Cooking',
        action: 'Simmer fresh fish broth with ground native spices and scent leaves; add cleaned crabs first, fresh prawns second, tender catfish steaks last (cook 8 mins).',
        caution: 'Do not stir violently with metal ladle or fish steaks will disintegrate into the pot; swirl pot gently by handles.',
        standardMetric: 'Intact fish steaks with tender prawns and rich aromatics.',
      },
    ],
    safetyAndSanitation: [
      'De-vein prawns and purge live river periwinkles in clean saltwater for 2 hours before cooking.',
      'Cook seafood until internal temperature reaches 63°C (145°F).',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Swali Waterside Seafood Market, Brass/Nembe coastal fish landings, Oxbow Lake restaurants',
      marketInsight:
        'Authentic, high-end Niger Delta Native Soup banquets (Fisherman soup, Banga & Native Starch) are the highest margin catering menu items for gubernatorial banquets, traditional weddings, and oil executive galas in Yenagoa.',
      equipmentSourcingTip: 'Source live mangrove crabs, fresh giant tiger prawns, and yellow Cameroon peppers directly from coastal fishermen at Swali jetty.',
      pricingGuidelineNgn: '₦12,000 – ₦25,000 per portion for luxury Niger Delta Fisherman Soup with king prawns and crab.',
    },
    vocabulary: [
      {
        term: 'Beletete & Ounene',
        definition: 'Indigenous aromatic dried herbs and spice blends used to impart signature earthy fragrance to authentic Delta Banga soup.',
        localContext: 'The indispensable secret spice combination for traditional Bayelsa/Delta cookery.',
      },
      {
        term: 'Native Starch (Osi)',
        definition: 'Cassava-derived edible starch cooked with palm oil in a brass pot until translucent, glossy, and stretchy.',
        localContext: 'The traditional accompaniment served alongside Banga and Owo soups.',
      },
    ],
    markdownBody: `
## Week 3: Niger Delta Heritage Cuisine & Native Delicacies

Mastering regional heritage dishes with modern fine-dining plating elevates local culinary treasures into five-star dining experiences.

### 1. The Anatomy of Authentic Bayelsa Fisherman Soup
- **Base Broth:** Slow-simmered fish heads, crayfish powder, blended yellow scotch bonnet peppers, and aromatic scent leaf (Nchuanwu/Efirin).
- **Seafood Medley:** Fresh sea catfish, red snapper, giant tiger prawns, mangrove mud crabs, and shelled periwinkles (Isam).
- **Thickener:** Light cocoyam paste or blended fresh okra for subtle velvet texture.

### 2. Cooking Native Starch (Osi)
1. Dissolve pure cassava starch in cold water to form a smooth milky slurry.
2. Add 2 tablespoons of unrefined red palm oil.
3. Cook over medium-low heat in a heavy bottom pot, stirring continuously in one direction with a wooden paddle.
4. As it thickens, fold and press against the pot walls until it turns into a glossy, translucent amber mound.
    `,
  },
  {
    id: 'catering-week-4',
    trackSlug: 'catering',
    skillId: 8,
    weekNumber: 4,
    title: 'Large-Scale Banquet Rice Mastery: Nigerian Party Jollof, Fried Rice & Proteins',
    subtitle: 'Mastering the bottom-pot smoky maillard reaction, parboiling ratios, long-grain basmati vs. parboiled rice, and protein searing.',
    estimatedReadTimeMinutes: 8,
    overview:
      'Banquet rice dishes are the commercial backbone of event catering. Learn the secrets of authentic firewood-smoky Nigerian Party Jollof for 500+ guests, vibrant crisp fried rice, and tender marinated proteins.',
    keyTakeaways: [
      'The signature "Party Jollof" flavor comes from controlled bottom-pot caramelization (Maillard reaction) sealed under aluminum foil or banana leaves.',
      'Parboil long-grain rice to exactly 70% doneness before adding to seasoned tomato-pepper reduction sauce.',
      'Pre-sear marinated chicken and beef at high heat before braising to lock in juices.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Tomato-Tatashe-Shombo Reduction Base',
        action: 'Roast red bell peppers (Tatashe), scotch bonnets (Ata Rodo), onions, and plum tomatoes; blend and boil down until water evaporates and oil floats.',
        caution: 'Under-reduced tomato sauce results in sour, soggy Jollof rice.',
        standardMetric: 'Thick, deep crimson concentrated pepper paste.',
      },
      {
        stepNumber: 2,
        title: 'Foil-Sealed Steam Trapping & Smoky Char Finish',
        action: 'Combine parboiled rice with seasoned broth; cover pot with double-layer heavy aluminum foil; seal with lid; cook on low heat for 35 mins; increase heat for 5 mins to char bottom.',
        caution: 'Do not stir frequently while cooking or rice grains will break and become mushy.',
        standardMetric: 'Individual grains separate cleanly with rich smoky aroma.',
      },
    ],
    safetyAndSanitation: [
      'Cool cooked rice from 60°C to below 21°C within 2 hours in shallow trays to prevent Bacillus cereus spore growth.',
      'Keep hot banquet chafing dishes maintained at a minimum of 63°C throughout service.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Yenagoa event centers, coronation grounds, state banquet halls',
      marketInsight:
        'Caterers who can flawlessly execute 1,000-guest Party Jollof rice with consistent smoky flavor and zero mushy grains dominate Bayelsa political rally and wedding catering contracts.',
      equipmentSourcingTip: 'Invest in heavy cast-aluminum Nigerian cauldrons (Pot Size 20, 25, 30) and high-output industrial gas burners.',
      pricingGuidelineNgn: '₦3,500 – ₦7,500 per guest banquet package including proteins, salads, and drinks.',
    },
    vocabulary: [
      {
        term: 'Maillard Reaction',
        definition: 'A chemical reaction between amino acids and reducing sugars that gives browned food its distinctive desirable flavor.',
        localContext: 'The scientific process behind the famous smoky bottom-pot "party" flavor.',
      },
      {
        term: 'Bacillus Cereus',
        definition: 'A spore-forming bacterium found in rice that produces toxins if cooked rice is left at warm room temperature.',
        localContext: 'Why leftovers must be cooled rapidly or kept hot above 63°C.',
      },
    ],
    markdownBody: `
## Week 4: Large-Scale Banquet Rice Mastery

Executing hundreds of portions of perfectly seasoned, non-soggy Nigerian Party Jollof is the hallmark of commercial catering success.

### 1. The 5 Rules of Flawless Jollof
1. **The Pepper Blend Ratio:** 4 parts Red Bell Pepper (Tatashe) : 2 parts Plum Tomato : 1 part Scotch Bonnet : 2 parts Red Onion.
2. **Deep Reduction:** Fry the pepper blend in seasoned vegetable/palm oil with thyme, curry, bay leaves, and tomato paste until oil separates.
3. **Rich Meat Stock:** Use rich beef/chicken stock instead of plain water.
4. **Steam Over Liquid:** The steam trapped under foil cooks the rice, not excess water.
5. **The Controlled Burn:** Allow the bottom layer to char slightly for 5-8 minutes at the end of cooking to infuse the entire pot with that iconic woodsmoke party aroma.
    `,
  },
  {
    id: 'catering-week-5',
    trackSlug: 'catering',
    skillId: 8,
    weekNumber: 5,
    title: 'Pastry & Baking Science: Meat Pies, Small Chops (Samosa, Spring Rolls, Puff Puff) & Bread',
    subtitle: 'Mastering shortcrust pastry butter lamination, gluten network development, yeast proofing, and deep-frying oil thermodynamics.',
    estimatedReadTimeMinutes: 7,
    overview:
      'Baking is exact culinary chemistry. Learn shortcrust pastry mechanics for flaky Nigerian meat pies, yeast fermentation for golden puff puff, and ultra-thin pastry wrapping for samosas and spring rolls.',
    keyTakeaways: [
      'Keep butter and water ice-cold when making shortcrust pastry to prevent butter melting into flour before baking.',
      'Maintain deep-frying oil temperature at an exact 175°C - 180°C (350°F) to prevent oily, soggy small chops.',
      'Yeast ferments sugars into carbon dioxide and ethanol between 28°C and 38°C during dough proofing.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Flaky Shortcrust Pastry Dough Rubbing',
        action: 'Rub cold unsalted margarine into flour with fingertips until mixture resembles coarse breadcrumbs; add ice water gradually; rest dough in chiller for 30 mins.',
        caution: 'Do not overwork or knead shortcrust dough; excess gluten makes pastry tough and rubbery.',
        standardMetric: 'Chilled dough rests for minimum 30 minutes before rolling.',
      },
      {
        stepNumber: 2,
        title: 'Small Chops Deep-Frying Oil Temperature Control',
        action: 'Heat vegetable oil in commercial deep fryer to 175°C; drop puff puff or samosas in batches; maintain oil level.',
        caution: 'Overcrowding the fryer drops oil temperature, causing pastry to absorb excess oil.',
        standardMetric: '175°C - 180°C constant frying temperature.',
      },
    ],
    safetyAndSanitation: [
      'Never throw water onto a hot oil fryer fire; use a certified wet chemical (Class K) or fire blanket.',
      'Filter and test frying oil daily with polar compound test strips; discard darkened oil.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Corporate seminars, church conventions, and birthday party deliveries across Yenagoa',
      marketInsight:
        'Small chops packs (Puff puff, samosa, spring roll, mosa, peppered gizzard) have the highest profit margin (up to 65%) in the catering industry. Operating an online small chops delivery kitchen requires minimal startup capital.',
      equipmentSourcingTip: 'Buy countertop double-tank commercial electric fryers with thermostat temperature control.',
      pricingGuidelineNgn: '₦1,500 – ₦3,500 per VIP small chops cocktail box.',
    },
    vocabulary: [
      {
        term: 'Shortcrust Pastry',
        definition: 'A pastry dough made with flour, fat (butter/shortening), and minimal cold water, producing a crumbly, flaky texture.',
        localContext: 'The golden standard crust for Nigerian meat pies and chicken pies.',
      },
      {
        term: 'Smoke Point',
        definition: 'The temperature at which cooking oil begins to break down, produce bluish smoke, and form harmful free radicals.',
        localContext: 'Always choose refined vegetable oils with smoke points above 220°C for deep frying.',
      },
    ],
    markdownBody: `
## Week 5: Pastry & Baking Science: Meat Pies & Finger Foods

Mastering pastry textures and small chops presentation delivers consistent high-margin revenue.

### 1. The Golden Ratio for Flaky Meat Pie Pastry
- **500g All-Purpose Flour : 250g Cold Butter/Margarine : 1/2 tsp Salt : 1 tsp Baking Powder : 100ml Ice Cold Water.**
- Roll pastry to 4mm thickness, fill with savory minced beef and potato filling, brush edges with egg wash, seal with fork tines, and bake at 180°C for 30 minutes.

### 2. Perfect Puff Puff Chemistry
- **Active Dry Yeast + Warm Water (37°C) + Sugar + Flour + Nutmeg.**
- Allow batter to proof in a warm spot for 45 minutes until doubled with bubbly yeast honeycomb structure.
- Fry in 175°C clean oil, dropping spherical balls using thumb and index finger squeezing motion.
    `,
  },
  {
    id: 'catering-week-6',
    trackSlug: 'catering',
    skillId: 8,
    weekNumber: 6,
    title: 'Continental & Pan-African Entrées: Sauces, Grilling, Steaks & Seafood Platters',
    subtitle: 'Mastering the 5 French Mother Sauces (Béchamel, Velouté, Espagnole, Tomato, Hollandaise), Suya spice marinades, and charcoal grilling.',
    estimatedReadTimeMinutes: 8,
    overview:
      'Expand culinary versatility with classical Continental and Pan-African main courses. Learn the 5 French mother sauces, tender grilled steaks, authentic Yaji (Suya) spice rubs, and grilled seafood platters.',
    keyTakeaways: [
      'A Roux is equal parts flour and fat cooked together to form the thickening agent for mother sauces.',
      'Yaji spice combines ground roasted kuli-kuli (peanut cake), ginger, garlic, cloves, and chili pepper.',
      'Always rest grilled steaks and whole fish for 5-8 minutes after cooking to allow juices to redistribute.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Classical Roux & Béchamel Sauce Making',
        action: 'Melt 50g butter in saucepan; whisk in 50g all-purpose flour; cook for 2 mins (white roux); slowly whisk in 500ml warm whole milk; simmer until sauce coats the back of a spoon (Nappé).',
        caution: 'Add milk slowly while whisking vigorously to avoid flour lumps.',
        standardMetric: 'Smooth, velvety Nappé consistency with no graininess.',
      },
      {
        stepNumber: 2,
        title: 'Charcoal Grilling & Core Temperature Monitoring',
        action: 'Prepare two-zone charcoal fire (direct high heat zone and indirect low heat zone); sear meat over coals; move to indirect zone to finish; check internal temp with meat thermometer.',
        caution: 'Never press meat down with spatula onto the grill; this squeezes out tasty flavorful juices.',
        standardMetric: 'Steaks: Medium-Rare 57°C / Medium 63°C; Poultry: 74°C internal.',
      },
    ],
    safetyAndSanitation: [
      'Maintain separate tongs and platters for raw meat versus cooked grilled meat.',
      'Clean grill grates with wire brush and oil with high-smoke-point oil before lighting.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Yenagoa luxury hotels, waterfront lounges along Epie Creek',
      marketInsight:
        'Expats, multinational oil executives, and corporate clients in Bayelsa demand diverse menus combining Continental steak/pasta dishes with upscale grilled seafood platters. Chefs with Continental mastery command top salaries.',
      equipmentSourcingTip: 'Procure cast-iron grill pans and heavy-duty stainless steel outdoor charcoal barbecue smokers.',
      pricingGuidelineNgn: '₦15,000 – ₦35,000 for Continental ribeye steak or jumbo grilled seafood platter.',
    },
    vocabulary: [
      {
        term: 'Nappé',
        phonetic: 'nah-PAY',
        definition: 'A culinary term describing the thickness of a sauce when it evenly coats the back of a spoon without running off.',
        localContext: 'The visual standard for testing properly thickened creamy sauces.',
      },
      {
        term: 'Yaji',
        definition: 'A Northern Nigerian dry spice blend made from roasted groundnut paste (kuli-kuli), ginger, chili, and African spices.',
        localContext: 'The essential rub for authentic suya and grilled skewers.',
      },
    ],
    markdownBody: `
## Week 6: Continental & Pan-African Entrées

Versatility across classical European sauces and bold African charcoal grills establishes culinary authority.

### 1. The 5 Classical French Mother Sauces
1. **Béchamel:** White Roux + Whole Milk (base for cheese sauces, gratins, lasagna).
2. **Velouté:** Blond Roux + White Chicken/Fish Stock.
3. **Espagnole:** Brown Roux + Roasted Veal/Beef Stock + Tomato Purée.
4. **Classic Tomato:** Tomato reduction + Aromatic Mirepoix.
5. **Hollandaise:** Egg yolks emulsified with clarified warm butter + lemon juice.

### 2. The Art of Grilled Whole Fish Platter
- Scale and score fresh sea croaker or tilapia with 3 diagonal slits per side.
- Marinate in blended ginger, garlic, scotch bonnet, green bell pepper, white pepper, bouillon, and cold-pressed vegetable oil for 2 hours.
- Grill over hardwood charcoal for 12 minutes per side, basting with seasoned herb oil until skin is crispy and flesh is flaky.
    `,
  },
  {
    id: 'catering-week-7',
    trackSlug: 'catering',
    skillId: 8,
    weekNumber: 7,
    title: 'Banquet Logistics, Buffet Flow, Chafing Dish Management & Beverage Stations',
    subtitle: 'Planning buffet line capacity, banquet guest ratios, fuel burners, beverage ice logistics, and VIP table service.',
    estimatedReadTimeMinutes: 7,
    overview:
      'Banquet service is precision operations. Learn how to design two-sided buffet lines, calculate food portions per 100 guests, manage stern chafing fuels, and coordinate waitstaff for seamless 500+ guest events.',
    keyTakeaways: [
      'A single buffet line serves 75-100 guests in 30 minutes; double-sided lines serve 150-200 guests.',
      'Always arrange buffet stations logically: Plates $\\rightarrow$ Starches (Rice) $\\rightarrow$ Proteins $\\rightarrow$ Vegetables $\\rightarrow$ Cutlery/Napkins at the end.',
      'Keep hot water pans in chafing dishes filled to 1 inch depth to prevent scorching food pans.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Chafing Dish Setup & Sterno Fuel Management',
        action: 'Fill bottom water pan with hot boiling water (2.5cm depth); ignite 2 sterno fuel cans beneath; place food pan on top; cover with lid.',
        caution: 'Never light sterno fuel cans before water is in the water pan; dry heating warps stainless steel pans.',
        standardMetric: 'Water temperature in chafer maintained at > 80°C.',
      },
      {
        stepNumber: 2,
        title: 'Beverage Station Ice & Cocktail Sizing',
        action: 'Calculate 0.5kg of clean food-grade tube ice per guest for tropical outdoor events; chill beverages in insulated cooler chests 2 hours before reception.',
        caution: 'Never use ice that was used to chill bottles for serving in guest drinking glasses.',
        standardMetric: 'Separate clean ice scoop stored in sanitized holster.',
      },
    ],
    safetyAndSanitation: [
      'Maintain an on-site burn kit and fire extinguisher near buffet warming stations.',
      'Ensure service staff wear black uniforms, non-slip shoes, and disposable food serving gloves.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Oxbow Lake event centers, Yenagoa clubhouses, outdoor community squares',
      marketInsight:
        'In Bayelsa’s tropical climate, outdoor event ice melts twice as fast. Caterers who invest in heavy-duty commercial rotomolded coolers (like Coleman or Yeti) and clean bag-ice suppliers provide cold drinks that leave a lasting positive impression.',
      equipmentSourcingTip: 'Rent or purchase heavy-gauge 9-liter rectangular roll-top stainless steel chafing dishes in bulk.',
      pricingGuidelineNgn: '₦200,000 – ₦650,000 banquet equipment rental and logistics management fee.',
    },
    vocabulary: [
      {
        term: 'Chafing Dish',
        definition: 'A metal cooking or warming pan resting on a stand with a heated water reservoir used for buffet food holding.',
        localContext: 'The universal centerpiece of all Nigerian event buffet catering.',
      },
      {
        term: 'Sterno (Chafing Fuel)',
        definition: 'Jellied ethanol or methanol fuel in small metal cans used to heat chafing dish water pans for 2 to 4 hours.',
        localContext: 'Essential consumable stock item for event caterers.',
      },
    ],
    markdownBody: `
## Week 7: Banquet Logistics & Buffet Service Management

Flawless logistics ensure that food prepared in the kitchen arrives piping hot and elegantly served to every guest.

### 1. Buffet Table Architecture Blueprint
- **Position 1: Plates** (Stack no higher than 25 plates per pile for safety).
- **Position 2: Bulk Starches** (Party Jollof Rice, Fried Rice, Pounded Yam).
- **Position 3: Sauces & Soups** (Fisherman Soup, Banga Soup, Egusi).
- **Position 4: Proteins** (Grilled Chicken, Assorted Beef, Fish, Prawns).
- **Position 5: Fresh Salads & Coleslaw** (Kept in ice-bottom bowls).
- **Position 6: Cutlery & Linen Napkins** (Placed at the very end so guests do not drop forks while scooping food).

### 2. Portion Control Sizing per 100 Guests
- Raw Rice: 7.5 kg - 8.5 kg (Yields ~25 kg cooked rice)
- Boneless Meat/Chicken: 15 kg - 18 kg
- Salad Vegetables: 6 kg - 8 kg
- Cooking Oil: 5 Liters
    `,
  },
  {
    id: 'catering-week-8',
    trackSlug: 'catering',
    skillId: 8,
    weekNumber: 8,
    title: 'Catering Business Economics, Menu Engineering, Pricing Formulas & Event Contracts',
    subtitle: 'Costing recipes (Food Cost % targets), negotiating client contracts, managing kitchen labor, and scaling an event brand.',
    estimatedReadTimeMinutes: 8,
    overview:
      'Transform culinary passion into a profitable catering enterprise. Learn recipe costing sheets, food cost percentage targets (28%-32%), event contracts, liability clauses, and building a high-margin brand.',
    keyTakeaways: [
      'Target a Food Cost Percentage between 28% and 32% of the selling price for sustainable profitability.',
      'Never cater an event without a signed catering agreement and a minimum 70% non-refundable deposit.',
      'Menu Engineering categorizes dishes into Stars (High Profit, High Popularity), Plowhorses, Puzzles, and Dogs.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Itemized Recipe Costing Sheet Calculation',
        action: 'List every ingredient down to grams/spices; calculate cost per portion ($Total Ingredient Cost \\div Yield$); divide by target food cost percentage ($0.30$) to determine menu selling price.',
        caution: 'Always account for gas fuel, cleaning chemicals, and delivery transport in operating overhead.',
        standardMetric: 'Maximum 30% food cost ratio.',
      },
      {
        stepNumber: 2,
        title: 'Catering Service Agreement & Milestone Sign-Off',
        action: 'Issue formal legal contract detailing guest headcount, menu selection, service hours, overtime hourly fee, cancellation policy, and payment milestones (70% on booking, 30% 72 hours before event).',
        caution: 'Never allow clients to pay final balance on the wedding day after food is served.',
        standardMetric: '100% full payment cleared 72 hours prior to kitchen prep.',
      },
    ],
    safetyAndSanitation: [
      'Maintain comprehensive commercial liability insurance for large corporate events.',
      'Keep backup emergency generator and water filtration tanks for central prep kitchen.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Yenagoa wedding industry, corporate government tenders, annual festival galas',
      marketInsight:
        'A reputable catering brand handling 4 wedding banquets per month in Bayelsa can generate between ₦4M and ₦12M in gross revenue. Standardizing recipe yield sheets prevents the common kitchen shrinkage and theft that bankrupts amateur caterers.',
      equipmentSourcingTip: 'Use digital catering software and spreadsheet templates on laptops to calculate instant guest quotations.',
      pricingGuidelineNgn: '₦1.5M – ₦6.5M total contract value for 300 to 800 guest wedding banquets.',
    },
    vocabulary: [
      {
        term: 'Food Cost Percentage',
        definition: 'The ratio of raw food ingredient costs to the revenue generated by selling those food items.',
        localContext: '$$\\text{Food Cost \\%} = \\frac{\\text{Raw Food Cost}}{\\text{Selling Price}} \\times 100$$. Should be 28%–32%.',
      },
      {
        term: 'Menu Engineering',
        definition: 'The interdisciplinary study of menu design, profitability, and customer psychology to maximize restaurant revenue.',
        localContext: 'Highlighting high-margin native seafood specialties on wedding menus.',
      },
    ],
    markdownBody: `
## Week 8: Catering Business Economics & Menu Engineering

A chef who understands numbers, food costing, and contracts builds a multi-million Naira culinary enterprise.

### 1. The Professional Catering Pricing Formula
$$\\text{Selling Price per Plate} = \\frac{\\text{Raw Ingredient Cost per Plate}}{\\text{Target Food Cost \\% (e.g. 0.30)}}$$
- If raw ingredients for a 3-course plate cost **₦1,500**, then:
  $$\\text{Selling Price} = \\frac{1500}{0.30} = ₦5,000$$
- This leaves **₦3,500 (70%)** to cover kitchen labor (20%), operating overhead/fuel (15%), and net company profit (35%).

### 2. Mandatory Contract Clauses for Event Caterers
- **Guaranteed Headcount Clause:** Final guest count locked 7 days prior. Client pays for full guaranteed count even if fewer guests attend.
- **Overtime Service Fee:** ₦20,000 per hour for service exceeding contracted schedule.
- **Force Majeure & Weather Clause:** Client provides covered waterproof tents for buffet line in outdoor rain events.
    `,
  },
]

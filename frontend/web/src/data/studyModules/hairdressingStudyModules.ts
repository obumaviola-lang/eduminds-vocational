import type { StudyModuleData } from './types'

export const HAIRDRESSING_STUDY_MODULES: StudyModuleData[] = [
  {
    id: 'hairdressing-week-1',
    trackSlug: 'hairdressing',
    skillId: 7, // or secondary personal services
    weekNumber: 1,
    title: 'Scalp Trichology, Hair Shaft Anatomy & pH Balancing Chemistry',
    subtitle: 'Analyzing the cuticle, cortex, medulla, disulfide bonds, scalp porosity, and acid-balanced shampoos.',
    estimatedReadTimeMinutes: 7,
    overview:
      'Healthy hair styling begins with scientific understanding of hair trichology. Master the three layers of the hair shaft, keratin protein chains, elasticity testing, porosity analysis, and balancing pH after alkaline treatments.',
    keyTakeaways: [
      'Natural hair and scalp have an acidic pH of 4.5 to 5.5; alkaline chemical treatments lift the protective cuticle layer.',
      'High-porosity hair absorbs water instantly but loses moisture rapidly; requires heavier butter/oil sealants.',
      'Always perform a strand elasticity test: healthy wet hair stretches up to 50% of its length and returns without snapping.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Hair Porosity Float & Slide Test',
        action: 'Place shed clean strand into a glass of room-temp water; observe for 3 mins (Floats = Low Porosity, Suspended = Medium, Sinks = High Porosity); slide fingers up strand to feel cuticle roughness.',
        caution: 'Ensure hair strand is free of oils/gels before testing.',
        standardMetric: 'Accurate porosity classification within 3 minutes.',
      },
      {
        stepNumber: 2,
        title: 'Acidic Neutralizing Cleansing Protocol',
        action: 'Wash hair with sulfate-free clarifying shampoo; apply pH 4.5 acidic conditioner; let sit for 5 minutes with steam cap to smooth cuticles flat.',
        caution: 'Rinse with cool water to lock cuticle plates closed.',
        standardMetric: 'Restoration of scalp pH between 4.5 and 5.5.',
      },
    ],
    safetyAndSanitation: [
      'Sanitize all rat-tail combs, detangling brushes, and alligator clips in Barbicide between every client.',
      'Examine scalp for signs of scalp psoriasis, ringworm (Tinea Capitis), or severe open abrasions.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Yenagoa salon corridors (Etegwe, Opolo, Tombia Road)',
      marketInsight:
        'Clients in the Niger Delta face constant humidity and hard water buildup from borehole supplies that leaves mineral deposits on 4C hair. Salons offering chelating hard-water detox treatments command premium loyalty.',
      equipmentSourcingTip: 'Procure salon-grade ozone standing hood steamers and ionic blowdryers with diffuser attachments from Swali cosmetic wholesalers.',
      pricingGuidelineNgn: '₦4,000 – ₦10,000 for specialized trichology scalp detox and deep steam conditioning.',
    },
    vocabulary: [
      {
        term: 'Trichology',
        phonetic: 'trik-OL-uh-jee',
        definition: 'The branch of medical and cosmetic science concerned with the health and diseases of human hair and scalp.',
        localContext: 'The scientific foundation of professional salon haircare.',
      },
      {
        term: 'Disulfide Bonds',
        definition: 'Strong chemical cross-links between sulfur atoms in keratin protein chains that give hair its permanent curl pattern and strength.',
        localContext: 'The molecular bonds altered during chemical relaxing or texturizing.',
      },
    ],
    markdownBody: `
## Week 1: Scalp Trichology & pH Balancing Chemistry

Understanding hair at a microscopic and chemical level separates elite hair stylists from amateur braiders.

### 1. The Structure of the Hair Shaft
- **Cuticle:** The outermost protective layer of overlapping translucent shingles. Alkaline products lift it; acidic products flatten and seal it for shine.
- **Cortex:** The thick middle fibrous layer containing melanin pigment granules and keratin disulfide bonds. Provides 90% of hair strength.
- **Medulla:** The innermost central core found in thick, coarse hair.

### 2. The pH Scale in Cosmetology
- **pH 4.5 – 5.5:** Natural healthy scalp & hair acid mantle.
- **pH 7.0:** Neutral (distilled water).
- **pH 8.5 – 10.0:** Shampoos, bleaches, and chemical color (opens cuticles).
- **pH 12.0 – 14.0:** Sodium hydroxide chemical relaxers (breaks disulfide bonds).
    `,
  },
  {
    id: 'hairdressing-week-2',
    trackSlug: 'hairdressing',
    skillId: 7,
    weekNumber: 2,
    title: 'Knotless Box Braids, Bohemian Curls & Precision Parting Geometry',
    subtitle: 'Mastering the feed-in braiding technique, triangular/bricklayer grid parting, tension control, and hot water setting.',
    estimatedReadTimeMinutes: 7,
    overview:
      'Knotless braiding has revolutionized African hair styling by eliminating scalp tension and traction alopecia. Master feed-in thumb mechanics, clean geometric partings, and setting lightweight synthetic/human hair curls.',
    keyTakeaways: [
      'Knotless braids begin with the client’s natural hair, feeding in small synthetic extensions gradually down the braid.',
      'Feed-in braiding puts zero tension on sensitive hairline follicles, preventing traction alopecia.',
      'Dip finished synthetic braids in boiling water (100°C) with fabric softener or mousse to lock ends and eliminate stiffness.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Precision Grid Parting with Edge Tamer',
        action: 'Apply clear braiding gel along section lines; carve razor-clean square, triangle, or diamond partings using metal pin-tail comb.',
        caution: 'Ensure partings are uniform in size to maintain equal weight distribution across braids.',
        standardMetric: 'Laser-straight, crisp parts with zero stray crossover hairs.',
      },
      {
        stepNumber: 2,
        title: 'Knotless Feed-In Thumb Rotation',
        action: 'Start 3-strand plait with natural hair; on the 3rd crossover pass, feed in a micro-strip of extension hair between thumb and index finger; add 4-6 pieces gradually.',
        caution: 'Keep grip relaxed near the root to prevent painful scalp bumps.',
        standardMetric: 'Seamless, flat transition from natural scalp with zero bulky knots.',
      },
    ],
    safetyAndSanitation: [
      'Use high-heat-resistant plastic jugs when carrying boiling water for braid dipping.',
      'Toweldry dipped braid ends immediately to prevent boiling water from dripping onto client’s neck or back.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'University of Africa Toru-Orua, Niger Delta University (NDU) Amassoma, Yenagoa campuses',
      marketInsight:
        'Knotless braids (French curl braids, Bohemian goddess braids) are in constant high demand among students and young professionals year-round. Braiders who braid with zero scalp pain and clean parts book 3-4 clients daily.',
      equipmentSourcingTip: 'Buy pre-stretched hypoallergenic synthetic braiding hair (X-Pression, Darling, Lush) in multi-packs at wholesale rates in Swali.',
      pricingGuidelineNgn: '₦8,000 – ₦25,000 labor fee depending on braid length and size (Smedium/Jumbo).',
    },
    vocabulary: [
      {
        term: 'Traction Alopecia',
        definition: 'Hair loss caused by localized continuous pulling force on hair follicles from overly tight braids or heavy extensions.',
        localContext: 'Completely eliminated by adopting modern knotless feed-in braiding.',
      },
      {
        term: 'Feed-In Method',
        definition: 'The technique of gradually introducing small strands of synthetic hair into a live braid as you move downward.',
        localContext: 'Creates a natural, flat, painless braid root.',
      },
    ],
    markdownBody: `
## Week 2: Knotless Box Braids & Precision Parting Geometry

Mastering knotless braiding technique delivers high-speed, painless, and stunning protective styling for clients.

### 1. Parting Geometry Styles
- **Classic Square Grid:** The timeless standard for clean box braids.
- **Bricklayer Pattern:** Staggers parts so braids fall naturally between gaps, creating maximum volume and concealing part lines.
- **Triangle / Diamond Parts:** Modern trendy aesthetic for luxury Bohemian goddess braids.

### 2. Boiling Water Sealing Protocol
1. Secure braid ends with small elastic bands or braid all the way down.
2. Pour boiling water ($100^\\circ C$) into an insulated pitcher with a drop of leave-in conditioner.
3. Submerge braid ends for **15 seconds**; gently pat dry with a thick microfiber towel.
    `,
  },
  {
    id: 'hairdressing-week-3',
    trackSlug: 'hairdressing',
    skillId: 7,
    weekNumber: 3,
    title: 'Cornrow Architecture, Stitch Braids & Tribal Geometrics',
    subtitle: 'Mastering the pinky-nail tuck, stitch lines with conditioning butter, Fulani braids, and wooden bead styling.',
    estimatedReadTimeMinutes: 7,
    overview:
      'Stitch braiding is the modern evolution of traditional cornrows, characterized by razor-sharp horizontal stitch grooves. Master stitch finger positioning, curved tribal mapping, and symmetrical scalp feeds.',
    keyTakeaways: [
      'Stitch braiding uses the pinky fingernail or metal tail comb to slice horizontal sub-sections into the braid line.',
      'Apply firm-hold edge tamer paste along the guide path to keep stitch ridges crisp and frizz-free.',
      'Symmetrical curved cornrows (Fulani braids, Ghana weaving) require establishing a central anchor braid first.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Pinky-Nail Stitch Slicing Technique',
        action: 'As you braid forward, use your pinky fingernail or metal rattail comb to slice a clean 5mm horizontal line into the cornrow path before gripping hair into the center strand.',
        caution: 'Maintain constant upward tension so stitch grooves remain sharply defined.',
        standardMetric: 'Evenly spaced 5mm stitch lines along the entire cornrow.',
      },
      {
        stepNumber: 2,
        title: 'Tribal Center-Part Anchor Braid',
        action: 'Carve a center line from forehead to nape; braid the central anchor line first, then mirror curved cornrows on both left and right sides.',
        caution: 'Check side symmetry in mirror after every second braid.',
        standardMetric: 'Equal braid count and spacing on both cranial hemispheres.',
      },
    ],
    safetyAndSanitation: [
      'Clean comb tails with disinfectant wipes between different clients.',
      'Avoid pulling fragile baby hairs at the temple edges into tight cornrows.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Festive cultural festivals, Bayelsa state cultural troupes, youth pageants',
      marketInsight:
        'Stitch braid ponytails and Fulani tribal braids with cowrie shells and wooden beads are top-selling styles for cultural ceremonies and photo shoots in Yenagoa.',
      equipmentSourcingTip: 'Buy authentic wooden beads, metallic cuffs, and cowrie shells in bulk from local craft stalls.',
      pricingGuidelineNgn: '₦6,000 – ₦18,000 for intricate 8-12 stitch cornrow designs.',
    },
    vocabulary: [
      {
        term: 'Stitch Braiding',
        definition: 'A cornrow technique where distinct horizontal lines (stitches) are created along the scalp within the braid path.',
        localContext: 'One of the most popular and premium modern cornrow styling techniques.',
      },
      {
        term: 'Ghana Weaving',
        definition: 'A traditional African feed-in cornrow technique where hair extensions are added gradually to build braid thickness.',
        localContext: 'A staple protective style known for long-lasting sleekness.',
      },
    ],
    markdownBody: `
## Week 3: Cornrow Architecture & Stitch Braids

Stitch braiding combines ancient African cornrow heritage with high-definition modern geometric precision.

### 1. Key Principles of Stitch Braiding
- **Product Application:** Apply a generous layer of non-flaking braiding butter along the parting channel.
- **Tension Consistency:** Keep fingers tight against the scalp; do not lift hands away while feeding in hair.
- **Feed-in Sizing:** Start small at the hairline and increase extension bundle thickness as you approach the crown.

### 2. Fulani & Tribal Styling
- Incorporate horizontal side braids sweeping towards the ears.
- Add decorative accessories (gold thread wrapping, cowrie shells, and wooden beads) to braid ends.
    `,
  },
  {
    id: 'hairdressing-week-4',
    trackSlug: 'hairdressing',
    skillId: 7,
    weekNumber: 4,
    title: 'Weave Installations: Flat Braiding Foundations, Track Sewing & Net Weaving',
    subtitle: 'Designing 5-braid perimeter foundation anchors, curved needle stitching, flip-over methods, and closure/leave-out blending.',
    estimatedReadTimeMinutes: 7,
    overview:
      'A flawless sew-in weave relies 80% on the underlying cornrow foundation. Learn flat beehive and straight-back braiding foundations, breathable net placement, double-track lock stitching, and seamless leave-out blending.',
    keyTakeaways: [
      'The cornrow foundation must be ultra-flat with anchor braids around the perimeter to support weft weight.',
      'Sewing through a breathable weave net protects natural hair from direct thread friction and extends install longevity.',
      'Use a curved C-needle and nylon weaving thread; sew using the "lock stitch" every 2 inches along tracks.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Flat Foundation Cornrow Mapping',
        action: 'Braid 8-10 micro cornrows ending into an interconnected perimeter base; sew hanging braid tails flat against the scalp with thread.',
        caution: 'Do not create lumpy braid crossings that will cause visible bumps beneath wefts.',
        standardMetric: 'Zero bumps; foundation sits less than 0.5cm high from scalp.',
      },
      {
        stepNumber: 2,
        title: 'Lock-Stitch Track Anchoring',
        action: 'Pass curved needle through net and braid, wrap thread loop twice around needle tip, pull tight to lock knot onto the track.',
        caution: 'Never pierce the hair weft track itself with the needle (sew beneath track) to prevent hair shedding.',
        standardMetric: 'Reinforced double-lock knots at both ends of every track.',
      },
    ],
    safetyAndSanitation: [
      'Use blunt-tip curved weaving needles to prevent accidental scalp pricking.',
      'Check that thread tension is comfortable for the client before sewing the upper crown tracks.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Corporate executive women, bank managers, and wedding guests in Yenagoa',
      marketInsight:
        'Clients invest heavily in Raw Virgin Human Hair bundles (₦80,000 – ₦300,000 per bundle). Stylists who know how to install tracks without cutting wefts (fold-over method) protect the client’s hair investment and build long-term high-net-worth relationships.',
      equipmentSourcingTip: 'Buy 100% bonded nylon weaving thread and high-stretch breathable dome nets.',
      pricingGuidelineNgn: '₦10,000 – ₦25,000 for full sew-in weave installation and styling.',
    },
    vocabulary: [
      {
        term: 'Fold-Over Method',
        definition: 'Bending the hair weft track backward at the side edge instead of cutting it, preventing hair shed and fraying.',
        localContext: 'Essential technique for preserving reusable luxury human hair bundles.',
      },
      {
        term: 'Leave-Out',
        definition: 'A small section of natural hair left unbraided at the top or perimeter to cover the installed weave tracks.',
        localContext: 'Must be flat-ironed or hot-combed to match the weave texture.',
      },
    ],
    markdownBody: `
## Week 4: Weave Installations & Track Sewing

A flat, secure cornrow foundation is the secret behind natural-looking, comfortable weave installs.

### 1. Weave Foundation Blueprints
- **Straight Back with Net:** 8–12 cornrows going straight back, joined at the nape. Ideal for traditional center or side part weaves.
- **Beehive Circular Foundation:** Cornrows spiral inward towards the crown. Best for versatile full head weaves without leave-out.
- **Cross-Over Foundation:** Ideal for middle and side flip-over versatile sew-ins.

### 2. The Lock-Stitch Technique
1. Insert needle under braid and net.
2. Loop thread twice over needle tip.
3. Pull thread firmly to create an anchor knot that prevents tracks from loosening during washing.
    `,
  },
  {
    id: 'hairdressing-week-5',
    trackSlug: 'hairdressing',
    skillId: 7,
    weekNumber: 5,
    title: 'Lace Frontal & Closure Customization: Bleaching Knots, Plucking & Melting',
    subtitle: 'Mixing 20-volume developer and blue bleach powder, hairline tweezing, skin-tone lace tinting, and waterproof lace adhesives.',
    estimatedReadTimeMinutes: 8,
    overview:
      'Lace frontals and closures provide an undetectable scalp illusion. Master the chemistry of bleaching dark hair knots, realistic hairline plucking, matching lace tint to melanin skin tones, and waterproof adhesive melting.',
    keyTakeaways: [
      'Mix bleach powder and 20-volume developer into a thick, cake-batter consistency to prevent bleach seeping through the lace grid into hair roots.',
      'Pluck the hairline in staggered layers to recreate the natural density gradient of human hairlines.',
      'Apply waterproof lace glue in 3-4 ultra-thin, translucent layers, drying clear before pressing lace down with an elastic melt band.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Lace Knot Bleaching Application',
        action: 'Mix 1 scoop blue bleach with 20V developer until thick; gently spread over underside of lace with tint brush; do not press through lace; process for 25-30 mins; wash with neutralizing purple shampoo.',
        caution: 'Over-processing or thin bleach will cause brassy orange roots ("over-bleached knots").',
        standardMetric: 'Knots turn translucent golden tone matching lace base.',
      },
      {
        stepNumber: 2,
        title: 'Graduated Hairline Customization Plucking',
        action: 'Place frontal on mannequin head; pin down; pluck hairs in a zigzag motion from behind the hairline forward, alternating tweezers passes.',
        caution: 'Never pluck repeatedly in the same spot to avoid tearing holes in Swiss HD lace.',
        standardMetric: 'Natural low-density gradient leading into fuller crown density.',
      },
      {
        stepNumber: 3,
        title: 'Waterproof Adhesive Application & Melt Band',
        action: 'Clean client forehead with 99% alcohol; apply 3 micro-layers of lace adhesive, allowing each layer to turn 100% clear; press lace into glue; tie elastic melt band for 15 minutes.',
        caution: 'Never apply lace glue over natural baby hair follicles.',
        standardMetric: 'Undetectable "scalp melt" with zero white glue residue.',
      },
    ],
    safetyAndSanitation: [
      'Perform a skin adhesive patch test on client’s inner arm 24 hours prior to full installation.',
      'Use citrus-based adhesive removers to gently detach lace without pulling skin.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Bridal salons, luxury photoshoots, celebrity styling in Yenagoa and Port Harcourt',
      marketInsight:
        'Lace frontal customization and wig installations are among the highest-paid services in modern cosmetology. Brides in Bayelsa pay up to ₦50,000 for frontal customization and styling alone on wedding days.',
      equipmentSourcingTip: 'Procure genuine Ultra-Thin HD Swiss Lace frontals and Ghost Bond / Bold Hold adhesives from certified distributors.',
      pricingGuidelineNgn: '₦15,000 – ₦35,000 for lace frontal bleaching, plucking, and installation.',
    },
    vocabulary: [
      {
        term: 'HD Lace',
        definition: 'High-Definition Swiss lace with ultra-fine, transparent threads that melt invisibly into all human skin tones.',
        localContext: 'The premier luxury standard for lace wig frontals.',
      },
      {
        term: 'Melt Band',
        definition: 'An adjustable elastic headband wrapped tightly over glued lace during drying to fuse the lace mesh flush against the skin.',
        localContext: 'Mandatory tool for achieving a seamless, invisible lace edge.',
      },
    ],
    markdownBody: `
## Week 5: Lace Frontal & Closure Customization & Scalp Melting

Lace customization is where chemistry, art, and surgical precision meet to create an undetectable natural hairline.

### 1. Bleaching Knots Recipe & Steps
- **Consistency:** Thick like toothpaste so it stays on the lace surface without dripping through.
- **Formula:** 1 Part Blue Bleach Powder + 1.5 Parts 20-Volume Developer.
- **Timing:** 25 to 30 minutes at room temperature.
- **Neutralization:** Immediately wash with purple neutralizing shampoo to cancel yellow/brassy undertones.

### 2. The 3-Layer Glue Melting Protocol
1. Clean forehead perimeter with 99% Isopropyl Alcohol to remove skin oils and makeup.
2. Layer 1: Apply thin line $\\rightarrow$ Dry with cool blowdryer until clear.
3. Layer 2: Apply second thin line $\\rightarrow$ Dry until clear.
4. Layer 3: Apply final thin line $\\rightarrow$ Dry until tacky and clear.
5. Lay HD lace, press with fine-tooth comb, and tie melt band for 15 minutes.
    `,
  },
  {
    id: 'hairdressing-week-6',
    trackSlug: 'hairdressing',
    skillId: 7,
    weekNumber: 6,
    title: 'Chemical Processing: Relaxers, Texturizers, Neutralization & Keratin Treatments',
    subtitle: 'Sodium Hydroxide vs. Calcium Hydroxide mechanics, base cream scalp protection, pH neutralization, and deep protein reconstruction.',
    estimatedReadTimeMinutes: 8,
    overview:
      'Chemical relaxers alter hair structure permanently by breaking 35% of natural disulfide bonds. Master chemical safety, scalp protective basing, timing zones (virgin vs. retouch), and acidic neutralization chemistry.',
    keyTakeaways: [
      'Always apply petroleum base cream across the client’s scalp and hairline before applying chemical relaxers.',
      'Apply relaxer 0.5cm away from the scalp; body heat from the scalp naturally conducts the chemical to the root.',
      'Neutralizing shampoo with color indicator is non-negotiable; wash until foam turns pure white (pH 5.0).',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Scalp Protective Basing & Barrier Cream',
        action: 'Part hair into 4 quadrants; apply petroleum-based scalp protector cream generously across hairline, ears, and exposed scalp parting lines.',
        caution: 'Do not scratch or irritate client’s scalp during basing.',
        standardMetric: '100% scalp coverage with protective barrier.',
      },
      {
        stepNumber: 2,
        title: 'Relaxer Application & Smoothing Timing',
        action: 'Apply relaxer to new growth with tint brush starting from the coolest zone (nape) to warmest zone (crown); smooth with back of comb for max 12-15 mins total.',
        caution: 'Never overlap relaxer onto previously relaxed hair (causes chemical breakage).',
        standardMetric: 'Total processing time must not exceed manufacturer limit (15-18 mins).',
      },
      {
        stepNumber: 3,
        title: 'Neutralizing Shampoo Washing with Color Indicator',
        action: 'Rinse thoroughly with warm water for 5 mins; wash with neutralizing shampoo; observe lather color (Pink = chemical residue remains; White = neutralized).',
        caution: 'Repeat washing until shampoo lather turns 100% white.',
        standardMetric: 'Minimum 3 washes until pink indicator vanishes completely.',
      },
    ],
    safetyAndSanitation: [
      'Stylist must wear nitrile chemical-resistant gloves at all times during relaxer application.',
      'Keep emergency eye-wash solution ready in case of chemical splashing.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Established salons in Yenagoa, Otuoke, and Kaiama',
      marketInsight:
        'Many clients have experienced hair breakage from salon chemical overlap. Stylists who specialize in healthy relaxer retouches, protein reconstruction treatments, and scalp health retain long-term loyal clients.',
      equipmentSourcingTip: 'Stock professional sodium hydroxide (Lye) and guanidine carbonate (No-Lye) relaxer kits from reputable brands (Mizani, ORS, Dark & Lovely Professional).',
      pricingGuidelineNgn: '₦6,000 – ₦15,000 for professional relaxer retouch with protein reconstruction treatment.',
    },
    vocabulary: [
      {
        term: 'Lanthionization',
        definition: 'The chemical process where relaxers convert disulfide bonds in hair keratin into lanthionine bonds, permanently relaxing the curl pattern.',
        localContext: 'The molecular reaction occurring during chemical straightening.',
      },
      {
        term: 'Color Indicator Shampoo',
        definition: 'A specialized neutralizing shampoo with phenolsulfonphthalein dye that lathers pink in alkaline pH and white when hair reaches safe pH 5.0.',
        localContext: 'The visual safeguard preventing chemical scalp burns.',
      },
    ],
    markdownBody: `
## Week 6: Chemical Processing: Relaxers & Neutralization

Chemical processing requires strict discipline in timing, scalp protection, and complete chemical neutralization.

### 1. Lye vs. No-Lye Relaxer Chemistry
- **Sodium Hydroxide (Lye):** Rapid processing (12-15 mins), rinsed quickly, leaves minimal mineral residue on hair. Preferred by professional salon stylists.
- **Calcium Hydroxide / Guanidine (No-Lye):** Gentler on sensitive scalps but can cause calcium mineral deposits that dry out hair if not washed with chelating shampoo.

### 2. The Golden Rules of Chemical Safety
1. **Never relax hair that was washed in the previous 48 hours** (natural sebum oils protect the scalp).
2. **Never overlap:** Apply strictly to the 1-2 inches of new growth.
3. **Neutralize until lather is 100% snow white.**
    `,
  },
  {
    id: 'hairdressing-week-7',
    trackSlug: 'hairdressing',
    skillId: 7,
    weekNumber: 7,
    title: 'Locs Science: Starter Locs, Interlocking, Palm Rolling & Retwist Maintenance',
    subtitle: 'Mastering comb coils, two-strand twists, micro-locs, organic locking oils, scalp detoxes, and loc styling.',
    estimatedReadTimeMinutes: 7,
    overview:
      'Locs (Dreadlocks) represent a natural, regal, and growing sector of African hair care. Master starter loc techniques (comb coils, interlocking), palm rolling with natural flaxseed/aloe gels, apple cider vinegar scalp detoxes, and barrel roll loc styling.',
    keyTakeaways: [
      'Starter locs require 6 to 12 months to mature through the 5 loc stages (Starter, Budding, Teen, Mature, Rooted).',
      'Never use heavy beeswax or petroleum pomades in locs; they cause permanent internal mold and lint buildup.',
      'Interlocking uses a latch hook tool to pull the loc tip through the root base in a 4-point rotation (North, South, East, West).',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Comb Coils Starter Loc Installation',
        action: 'Part hair into 1.5cm square grid; apply light aloe or flaxseed gel; insert fine-tooth tail comb at root and rotate 360° continuously down the shaft.',
        caution: 'Ensure parting grid is precise; starter parting size dictates mature loc thickness.',
        standardMetric: 'Uniform spiral cylindrical coils from root to tip.',
      },
      {
        stepNumber: 2,
        title: 'Palm Rolling & Drying Protocol',
        action: 'Apply water-based twist gel to new growth; roll loc vigorously between flat palms in a single clockwise direction; clip at root with single-prong metal clip; dry under hooded dryer for 45 mins.',
        caution: 'Ensure locs are 100% dry before removing clips to prevent unraveling.',
        standardMetric: '45-60 mins hooded dryer time until roots are completely dry and firm.',
      },
    ],
    safetyAndSanitation: [
      'Disinfect latch hook tools and clips in Barbicide between clients.',
      'Perform annual Apple Cider Vinegar (ACV) and baking soda loc detox to strip internal product residue.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Yenagoa artistic community, creative directors, professionals',
      marketInsight:
        'Loc care is a high-retention monthly subscription business. A dedicated loctician with 50 regular clients booking monthly retwists earns consistent, predictable cash flow without high chemical inventory costs.',
      equipmentSourcingTip: 'Source natural organic aloe vera gels, pure rose water, and stainless steel interlocking needles.',
      pricingGuidelineNgn: '₦15,000 – ₦35,000 for starter locs; ₦5,000 – ₦12,000 for monthly wash, retwist, and styling.',
    },
    vocabulary: [
      {
        term: 'Palm Rolling',
        definition: 'Rolling a loc back and forth between flat palms in a single direction to compact and round the hair fibers.',
        localContext: 'The classic technique for maintaining smooth, cylindrical locs.',
      },
      {
        term: 'Budding Stage',
        definition: 'The second stage of loc development where hair fibers begin to swell, matte, and tangle inside the shaft (months 3-6).',
        localContext: 'Normal development stage where clients must be reassured that frizz is part of the process.',
      },
    ],
    markdownBody: `
## Week 7: Locs Science & Maintenance

Loc care is an art form of patience, organic hair health, and structural locking techniques.

### 1. The 5 Stages of Loc Development
1. **Stage 1: Starter / Baby Phase (Months 1–3):** Fresh coils or twists. Can easily unravel when wet.
2. **Stage 2: Budding Phase (Months 3–6):** Hair expands and begins matting internally.
3. **Stage 3: Teen Phase (Months 6–12):** Locs gain density and structure.
4. **Stage 4: Mature Phase (Months 12–24):** Fully locked, uniform cylinders.
5. **Stage 5: Rooted / Elder Phase (2+ Years):** Heavy, settled locs that hang freely.

### 2. The Apple Cider Vinegar (ACV) Loc Detox Recipe
- 1/2 Cup Organic Apple Cider Vinegar + 2 tbsp Baking Soda + 5 drops Tea Tree Oil + Warm Water in deep basin.
- Submerge locs for 15 minutes. Squeeze gently to dissolve years of trapped dust, sweat, and lint.
    `,
  },
  {
    id: 'hairdressing-week-8',
    trackSlug: 'hairdressing',
    skillId: 7,
    weekNumber: 8,
    title: 'Salon Operations, Bridal Booking Packages & Beauty Business Economics',
    subtitle: 'Structuring bridal contracts, salon station rental vs. commission models, inventory management, and digital portfolio branding.',
    estimatedReadTimeMinutes: 8,
    overview:
      'Transform cosmetology artistry into a lucrative salon business. Master bridal contract negotiations, booking deposits, retail product upselling, managing salon assistants, and running digital marketing campaigns.',
    keyTakeaways: [
      'Bridal hair styling packages (Bride + Bridesmaids + Touch-Up kit) command the highest margins in the beauty sector.',
      'Require a 50% non-refundable retainer fee upon booking to secure wedding calendar dates.',
      'Upselling retail maintenance products (satin bonnets, hair oils, edge controls) adds 25% extra net profit to salon stations.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Bridal Trial & Contract Milestone Sign-Off',
        action: 'Conduct hairstyle trial run 3 weeks before wedding; photograph from 4 angles; document hair piece placement, timing schedule, and signed bridal agreement.',
        caution: 'Never book a wedding day service without a completed hair trial and signed contract.',
        standardMetric: '100% signed contract with 50% retainer deposit cleared.',
      },
      {
        stepNumber: 2,
        title: 'Salon Daily Cashflow & Product Inventory Audit',
        action: 'Log all services rendered, cash/POS transfers, stylist commissions (50/50 or 60/40), and consumable product deductions at end of day.',
        caution: 'Failing to track hair extension inventory leads to unaccounted losses.',
        standardMetric: 'Daily balanced ledger matching physical cash, POS receipts, and bank credits.',
      },
    ],
    safetyAndSanitation: [
      'Maintain an updated fire safety extinguisher and emergency first aid kit in salon.',
      'Keep towels laundered and dried daily in commercial high-temperature dryers.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Downtown Yenagoa luxury hotels, event centers, VIP beauty parlors',
      marketInsight:
        'A professional salon operator in Yenagoa managing 4 active styling chairs can generate between ₦800,000 and ₦2.5M gross monthly revenue, especially during the festive holiday and wedding seasons (October to January).',
      equipmentSourcingTip: 'Partner with international hair bundle importers and cosmetic distributors to secure wholesale retail stock.',
      pricingGuidelineNgn: '₦50,000 – ₦180,000 for full VIP bridal entourage hair styling packages.',
    },
    vocabulary: [
      {
        term: 'Non-Refundable Retainer',
        definition: 'An upfront deposit paid by a client that secures a specific date and time on the stylist’s calendar and is forfeited if the client cancels.',
        localContext: 'Essential legal protection for high-demand wedding dates.',
      },
      {
        term: 'Chair Rental Model',
        definition: 'A salon business model where independent stylists pay a flat weekly/monthly fee to the salon owner to use a styling station.',
        localContext: 'Provides guaranteed passive revenue for salon studio owners.',
      },
    ],
    markdownBody: `
## Week 8: Salon Operations, Bridal Packages & Beauty Business

Combining creative technical styling with business discipline builds a sustainable, high-earning beauty empire.

### 1. High-Margin Bridal Service Package Structure
- **Package A: The Royal Bride (₦65,000):** Hairstyle trial run, day-of luxury bridal styling, hair accessory placement, veil pinning, complimentary satin sleep bonnet, and 2-hour photo session touch-up.
- **Package B: The Complete Bridal Party (₦160,000):** Bride + Mother of the Bride + 4 Bridesmaids hairstyles on-site at wedding hotel suite.

### 2. Key Metrics of Salon Profitability
1. **Average Ticket Value (ATV):** Target ₦12,000+ per client visit by bundling deep conditioning steam treatments or retail products.
2. **Chair Occupancy Rate:** Aim for 70%+ capacity across active working hours (10am – 7pm).
3. **Client Retention Rate:** Aim for 60%+ monthly rebooking rate via automated WhatsApp reminders.
    `,
  },
]

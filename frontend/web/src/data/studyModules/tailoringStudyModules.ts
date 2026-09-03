import type { StudyModuleData } from './types'

export const TAILORING_STUDY_MODULES: StudyModuleData[] = [
  {
    id: 'tailoring-week-1',
    trackSlug: 'fashion',
    skillId: 5,
    weekNumber: 1,
    title: 'Textile Science, Fiber Identification & Precision Anatomy Measurements',
    subtitle: 'Analyzing warp/weft grain lines, fabric drape, and taking 18-point bespoke body measurements.',
    estimatedReadTimeMinutes: 7,
    overview:
      'Precision garment construction starts with accurate anatomical measurements and deep understanding of textile behavior. Master measuring across 18 anatomical checkpoints and working along the true fabric grain.',
    keyTakeaways: [
      'Warp threads run lengthwise parallel to the selvedge with minimal stretch; weft threads run crosswise with slight give.',
      'Always position client with upright posture and neutral stance when taking circumferences.',
      'Always add appropriate wearing ease (4cm - 8cm) to raw body measurements for tailored comfort.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Fabric Grain Alignment & Ironing Pre-Treatment',
        action: 'Steam press fabric along the lengthwise selvedge grain to preshrink fibers and remove creases before marking.',
        caution: 'Do not pull or stretch fabric diagonally on the bias while pressing.',
        standardMetric: 'True 90-degree intersection between warp and weft threads.',
      },
      {
        stepNumber: 2,
        title: '18-Point Anatomical Measurement Protocol',
        action: 'Measure Neck, Across Shoulder, Chest/Bust, Underbust, Waist, Hip, Sleeve Length, Bicep, Wrist, Shirt Length, Trouser Waist, Thigh, Knee, Ankle, Inseam, Outseam, Crotch Depth, and Back Width.',
        caution: 'Keep measuring tape snug but flat; do not pinch into soft body tissue.',
        standardMetric: 'Record all measurements in centimeters (cm) with 0.5cm precision.',
      },
    ],
    safetyAndSanitation: [
      'Store tailoring shears in protective sheath; never cut paper or cardboard with fabric scissors.',
      'Use magnetic wrist pin holders to prevent stray pins on the workshop floor.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Yenagoa (Swali Central Fabric Market, Kpansia Market)',
      marketInsight:
        'In the Niger Delta, heavy high-density Cashmere wool, Italian cottons, and genuine Swiss Voile lace are highly popular for traditional ceremonial outfits. Preshrinking and grain matching are essential to prevent garment distortion after dry-cleaning.',
      equipmentSourcingTip: 'Procure flexible German fiberglass measuring tapes and tailor’s tailor chalk triangles from Swali haberdashery stores.',
      pricingGuidelineNgn: '₦5,000 – ₦10,000 for bespoke styling and measurement consultation.',
    },
    vocabulary: [
      {
        term: 'Selvedge (Selvage)',
        definition: 'The tightly woven edge of fabric running parallel to warp threads that prevents unraveling.',
        localContext: 'The primary guideline edge for folding fabric symmetrically before cutting pattern pieces.',
      },
      {
        term: 'Wearing Ease',
        definition: 'The extra measurement added to raw body dimensions to allow normal breathing, sitting, and arm movement.',
        localContext: 'Essential for ensuring Senator suits fit smoothly across the shoulders without pulling.',
      },
    ],
    markdownBody: `
## Week 1: Textile Science & Precision Anatomy Measurements

Flawless fit begins with rigorous measurement accuracy and respect for fabric grain lines.

### 1. Understanding Fabric Grain
- **Lengthwise Grain (Warp):** Runs parallel to the selvedge. Strongest threads with minimal stretch. Garments cut on the lengthwise grain hang straight and do not sag.
- **Crosswise Grain (Weft):** Runs perpendicular to selvedge. Has slight elasticity.
- **True Bias (45° Angle):** Has maximum stretch and fluidity, ideal for neck bindings and fluid cowls.

### 2. Standard Measurement Protocol
1. Stand client in front of full-length mirror with arms relaxed.
2. Tie an elastic ribbon at natural waistline as an anchor datum point.
3. Record measurements systematically from top to bottom (Neck $\\rightarrow$ Shoulders $\\rightarrow$ Torso $\\rightarrow$ Limbs).
    `,
  },
  {
    id: 'tailoring-week-2',
    trackSlug: 'fashion',
    skillId: 5,
    weekNumber: 2,
    title: 'Industrial Lockstitch & Overlock Machine Calibration & Thread Tension',
    subtitle: 'Mastering direct-drive servo motors, bobbin case tension tuning, needle sizing, and clean 4-thread overlock serging.',
    estimatedReadTimeMinutes: 7,
    overview:
      'Industrial sewing machines are high-speed precision tools. Learn how to calibrate upper tension discs, bobbin cases, and differential feed dogs to produce flat, puckering-free seams on all fabric weights.',
    keyTakeaways: [
      'The "drop test" ensures correct bobbin tension: bobbin case suspended by thread should drop 2-3cm under gentle wrist flick.',
      'Match needle system (DBx1 / 16x231) and size (Size 11 for silk/voile, Size 14/16 for cashmere/cotton, Size 18 for denim).',
      'Overlock machines (sergers) trim fabric edges while binding raw threads with 4 or 5 interlocking loops to prevent fraying.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Bobbin Case Tension Adjustment',
        action: 'Turn the small screw on the bobbin spring clockwise to tighten or counterclockwise to loosen.',
        caution: 'Turn in micro-increments of 1/8 turn; never over-loosen or screw will fall out and be lost.',
        standardMetric: 'Bobbin drops exactly 2-3cm when thread is lightly jerked.',
      },
      {
        stepNumber: 2,
        title: 'Upper Thread Tension Balancing',
        action: 'Sew a test strip on scrap fabric folded twice. Inspect top and bottom stitch loops.',
        caution: 'If bottom thread shows on top, loosen upper tension; if top thread shows below, tighten upper tension.',
        standardMetric: 'Stitch knot locks precisely in the center between fabric layers.',
      },
    ],
    safetyAndSanitation: [
      'Always switch off power switch when threading needle, changing presser foot, or replacing bobbin.',
      'Maintain oil level in clear inspection window; use clear paraffin-based white spindle oil only.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Yenagoa tailoring clusters & industrial park',
      marketInsight:
        'Direct-drive servo motors save up to 70% electrical energy compared to old clutch motors and run smoothly on small inverters during power outages. Upgrading to direct-drive allows ateliers to operate continuously without noisy generator fumes.',
      equipmentSourcingTip: 'Buy authentic industrial machines (Juki, Jack, Brother, Emel) from authorized industrial dealers.',
      pricingGuidelineNgn: '₦8,000 – ₦15,000 for professional industrial machine tuning and timing overhaul.',
    },
    vocabulary: [
      {
        term: 'Differential Feed',
        definition: 'A mechanism with two separate feed dogs moving at different speeds to prevent fabric puckering or stretching.',
        localContext: 'Critical for sewing stretchy Lycra or slippery silk fabrics cleanly on overlock machines.',
      },
      {
        term: 'Lockstitch',
        definition: 'A stitch formed by the interlocking of two threads (top needle thread and lower bobbin thread).',
        localContext: 'The fundamental high-strength stitch produced by standard industrial straight stitch machines.',
      },
    ],
    markdownBody: `
## Week 2: Industrial Lockstitch & Overlock Machine Calibration

Mastering machine mechanics ensures smooth, puckering-free stitches and zero thread breakage during production.

### 1. Needle & Thread Compatibility Matrix
| Fabric Type | Needle System & Size | Recommended Thread |
| :--- | :--- | :--- |
| Chiffon / Silk / Voile | DBx1 Size 9 - 11 | 100% Fine Spun Polyester (120 weight) |
| Cotton / Linen / Senator Cashmere | DBx1 Size 14 - 16 | Standard Poly Core Thread (100 weight) |
| Denim / Canvas / Heavy Wool | DBx1 Size 18 - 21 | Heavy Duty Poly Filament (40/60 weight) |

### 2. Daily Machine Maintenance Routine
1. Brush lint out of bobbin hook race every morning.
2. Check oil level in oil reservoir pan (must sit between High and Low markers).
3. Wipe needle plate and presser foot with dry microfiber cloth.
    `,
  },
  {
    id: 'tailoring-week-3',
    trackSlug: 'fashion',
    skillId: 5,
    weekNumber: 3,
    title: 'Pattern Drafting Fundamentals: Blocks, Dart Manipulation & Bodice Slopers',
    subtitle: 'Drafting 2D geometric blocks from 3D body measurements, pivot methods, and seam allowance engineering.',
    estimatedReadTimeMinutes: 8,
    overview:
      'Pattern drafting is the engineering language of fashion. Learn how to transform flat brown paper into 3D body contours using master bodice slopers, shoulder darts, and armhole curve rulers.',
    keyTakeaways: [
      'A pattern block (sloper) has zero seam allowance and represents the raw body contour.',
      'Darts convert 2D flat fabric into a 3D convex shape over the bust and shoulder blades.',
      'Always use French curves to draw smooth armscye and neckline contours.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Master Grid Setup & Datum Lines',
        action: 'Draw a crisp perpendicular 90-degree reference axis on brown pattern paper using steel L-square ruler.',
        caution: 'Ensure paper edges are perfectly squared to prevent skewed side seams.',
        standardMetric: 'Precise 90° reference line with labeled Center Front (CF) and Center Back (CB).',
      },
      {
        stepNumber: 2,
        title: 'Armhole & Neckline Curve Geometry',
        action: 'Position French curve connecting shoulder tip, across-back guide mark, and underarm point.',
        caution: 'Avoid creating sharp angles or V-notches where the curve meets the side seam.',
        standardMetric: 'Smooth tangent curve touching all three anatomical guide points.',
      },
    ],
    safetyAndSanitation: [
      'Use pattern weights instead of pins when cutting delicate fabrics to prevent pin puncture holes.',
      'Keep rotary cutter blades retracted when not in active motion.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Fashion academies and design studios across Yenagoa and Port Harcourt corridor',
      marketInsight:
        'Many traditional roadside tailors cut directly onto fabric ("freehand") resulting in inconsistent fit and high client disputes. Drafted pattern templates ensure 100% repeatability for lucrative corporate uniforms and bridal entourages.',
      equipmentSourcingTip: 'Clear acrylic pattern ruler sets (L-Square, French curve, hip curve, grading ruler) can be purchased in bulk at Swali central craft markets.',
      pricingGuidelineNgn: '₦10,000 – ₦25,000 for custom bespoke master pattern sloper drafting.',
    },
    vocabulary: [
      {
        term: 'Armscye',
        definition: 'The curved armhole opening in a garment pattern into which the sleeve is fitted and sewn.',
        localContext: 'The most critical fitting curve determining arm mobility without pulling the shirt hem.',
      },
      {
        term: 'Sloper / Block',
        definition: 'A basic foundational pattern template without seam allowances used as the starting point for pattern manipulation.',
        localContext: 'The master template kept on file for regular VIP clients.',
      },
    ],
    markdownBody: `
## Week 3: Pattern Drafting Fundamentals & Bodice Slopers

Pattern drafting is the science that guarantees consistent, perfect-fitting garments every time.

### 1. Core Pattern Drafting Rules
- **Rule of Symmetry:** Draft on fold (half pattern) for symmetrical garments to guarantee identical left and right panels.
- **Seam Allowances (SA):** Always add standard seam allowances after drafting:
  - Necklines & Collars: 0.6cm (1/4")
  - Armholes & Sleeves: 1.0cm (3/8")
  - Side Seams & Inseams: 1.5cm - 2.0cm (5/8" - 3/4")
  - Hems: 3.0cm - 4.0cm (1.5")

### 2. Dart Manipulation Techniques
- **Pivoting Method:** Rotate the pattern around the bust apex point to transfer shoulder darts into side bust darts or French darts.
- **Slash-and-Spread Method:** Cut along new design lines to introduce gathers, pleats, or flares while maintaining original perimeter fit.
    `,
  },
  {
    id: 'tailoring-week-4',
    trackSlug: 'fashion',
    skillId: 5,
    weekNumber: 4,
    title: 'The Men’s Bespoke Senator Suit: Anatomy, Kaftan Plackets & Mandarin Collars',
    subtitle: 'Constructing hidden button plackets, fusible hair canvas interfacing, sharp chest welt pockets, and sleeve vents.',
    estimatedReadTimeMinutes: 8,
    overview:
      'The "Senator Suit" (Kaftan tunic and tailored trousers) is the iconic power outfit of the Niger Delta. Master hidden placket construction, razor-sharp collar points, and structured chest canvases.',
    keyTakeaways: [
      'Use woven fusible interlining (hair canvas or premium stay) pressed at 150°C for 12 seconds to give collars crisp rigidity.',
      'A hidden placket completely conceals front buttons beneath a sleek 3.5cm clean-finish fabric fly.',
      'Mandarin / Nehru collar stand must curve smoothly around the neck base without choking or gaping.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Hidden Placket Fly Folding & Topstitching',
        action: 'Cut continuous placket strip (10cm width); fuse interlining to upper layer; fold into 4-layer box fly; topstitch 1mm edge.',
        caution: 'Ensure placket remains perfectly straight and perpendicular to chest grainline.',
        standardMetric: '3.5cm finished placket width with zero rippling.',
      },
      {
        stepNumber: 2,
        title: 'Mandarin Collar Stand Insertion',
        action: 'Interface outer collar band; sandwich shirt neckline between inner and outer collar stands; sew at 0.6cm seam; edge-stitch.',
        caution: 'Clip neckline curves before enclosing to allow seam allowances to spread smoothly inside collar.',
        standardMetric: 'Symmetrical 3.0cm collar height with crisp squared or rounded tips.',
      },
    ],
    safetyAndSanitation: [
      'Use a Teflon iron shoe or pressing cloth to avoid creating shiny heat marks on wool cashmere fabric.',
      'Check iron thermostat before pressing fusible interlinings.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Bayelsa State House of Assembly, High Court, and Executive Oil & Gas Corridors',
      marketInsight:
        'A high-end bespoke Senator suit crafted from Italian wool cashmere commands between ₦45,000 and ₦120,000 in Yenagoa. Ateliers that produce razor-sharp plackets and smooth roll-collars capture continuous high-margin executive orders.',
      equipmentSourcingTip: 'Source woven German interlinings and horn buttons from reputable Aba and Lagos textile agents.',
      pricingGuidelineNgn: '₦35,000 – ₦80,000 tailoring labor fee for 2-piece luxury bespoke Senator suit.',
    },
    vocabulary: [
      {
        term: 'Hidden Placket',
        definition: 'A tailored shirt front closure where buttons are fastened under an overlapping double fabric flap.',
        localContext: 'The gold standard closure for modern Niger Delta Senator kaftans.',
      },
      {
        term: 'Stay Stitching',
        definition: 'A line of directional straight stitching sewn just inside the seamline to prevent curved edges from stretching.',
        localContext: 'Applied immediately to necklines before collar attachment to prevent neckline gaping.',
      },
    ],
    markdownBody: `
## Week 4: The Men’s Bespoke Senator Suit & Kaftan Architecture

The Senator suit is the signature formal attire across the Niger Delta. Precision plackets and collar engineering define luxury craftsmanship.

### 1. Construction Blueprint of the Senator Top
1. **Front Panels:** Cut left and right front panels with center allowance for placket insertion.
2. **Interfacing Application:** Fuse woven interlining to placket, collar, chest pocket welt, and sleeve cuffs.
3. **Placket Assembly:** Form the 3.5cm hidden fly with buttonhole flap underneath.
4. **Shoulder Joining:** Join front and back at shoulder seams with reinforcement stay tape.
5. **Collar Attachment:** Pin collar stand starting from center back; ease neckline into collar band; topstitch along lower edge.

### 2. Tailor's Secret for Flawless Collars
- Cut the inner collar stand **2mm shorter** than the outer collar stand. When pressed, this forces the seam to roll invisibly to the inside, guaranteeing a pristine outer view.
    `,
  },
  {
    id: 'tailoring-week-5',
    trackSlug: 'fashion',
    skillId: 5,
    weekNumber: 5,
    title: 'Bespoke Trouser Engineering: Waistbands, Fly Zippers, Slanted Pockets & Crotch Curves',
    subtitle: 'Drafting trouser rises, french fly extensions, bar-tacking stress points, and hem cuffs.',
    estimatedReadTimeMinutes: 7,
    overview:
      'Trousers require exact balance between front and back rise curves to ensure comfort while sitting and walking. Master trouser drafting, front pocket welt bags, fly zipper guards, and split-waistband tailoring.',
    keyTakeaways: [
      'The back crotch extension must be significantly deeper than the front to accommodate gluteal volume.',
      'A split waistband allows easy 3cm waist alterations without deconstructing the entire trouser.',
      'Always add reinforcement bar-tacks at pocket mouth stress points and bottom of fly zipper.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Crotch Curve Balancing',
        action: 'Draft front rise at 1/4 Hip minus 1cm; extend back rise upward by 3.5cm at waist and outward by 1/8 Hip at crotch.',
        caution: 'Too shallow back crotch curve causes painful riding up; too deep causes baggy drag lines behind thighs.',
        standardMetric: 'Smooth continuous J-curve connecting to inseam.',
      },
      {
        stepNumber: 2,
        title: 'Trouser Fly Zipper & Guard Shield Insertion',
        action: 'Sew zipper to left fly facing; attach under-guard shield to right fly; fold and topstitch curved J-stitch on front.',
        caution: 'Ensure zipper metal bottom stop sits at least 1.5cm above the crotch intersection to prevent needle strikes.',
        standardMetric: 'Clean 3.0cm curved J-stitch with reinforced bar-tack at curve terminus.',
      },
    ],
    safetyAndSanitation: [
      'Ensure seam edges are overlocked before assembling pocket bags.',
      'Check trouser fly sliders for smooth locking action before stitching down.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Downtown Yenagoa corporate corridors and wedding ateliers',
      marketInsight:
        'Trousers that fit smoothly over dress shoes without bunching at the hem ("no break" or "slight break") are the top demand among young professionals in Bayelsa.',
      equipmentSourcingTip: 'Procure brass YKK #3 auto-lock trouser zippers and pocketing cotton twill from Swali haberdashery suppliers.',
      pricingGuidelineNgn: '₦15,000 – ₦30,000 for bespoke trousers only.',
    },
    vocabulary: [
      {
        term: 'Crotch Depth / Rise',
        definition: 'The vertical distance from the waistline down to the base of the crotch seam while seated on a flat chair.',
        localContext: 'The single most critical dimension for trouser comfort.',
      },
      {
        term: 'Split Waistband',
        definition: 'A waistband construction with an open center back seam that enables fast, seamless waist expansion or reduction.',
        localContext: 'The hallmark of premium bespoke men’s tailoring.',
      },
    ],
    markdownBody: `
## Week 5: Bespoke Trouser Engineering

A perfectly drafted pair of trousers drapes cleanly from the hip down to the shoe instep with zero drag lines.

### 1. Anatomy of High-End Trouser Construction
- **Slanted Front Pockets:** Reinforced with inner stay tape along pocket mouth to prevent gaping after repeated hand insertion.
- **Trouser Fly Shield:** Protects the wearer’s undergarments from the zipper teeth.
- **Split Back Waistband:** Provides flexibility and allows future size alterations in under 10 minutes.

### 2. Hem Break Options
- **No Break:** Trouser hem just kisses the top of the dress shoe. Ultra-modern, slim silhouette.
- **Slight Break:** Hem creates a slight, subtle horizontal crease over shoe laces. The classic executive standard.
- **Full Break:** Deep fold over shoe. Suitable for traditional wider trouser cuts.
    `,
  },
  {
    id: 'tailoring-week-6',
    trackSlug: 'fashion',
    skillId: 5,
    weekNumber: 6,
    title: 'Women’s Couture: Structured Corsetry, Boning Channels & Dart Manipulation',
    subtitle: 'Mastering plastic vs. spiral steel boning, cup sculpting, waist cinching, and sweetheart necklines.',
    estimatedReadTimeMinutes: 8,
    overview:
      'Couture women’s wear in the Niger Delta revolves around regal corset dresses for traditional marriages and luxury events. Learn boning channel placement, padded cup insertion, and eyelet lace-up backs.',
    keyTakeaways: [
      'Rigilene boning can be sewn directly through; spiral steel boning requires pre-made casing channels and capped ends.',
      'Corset waistlines require a negative ease of 5cm - 8cm to achieve structural waist cinching without fabric wrinkling.',
      'Underwire and molded cup integration provides firm bust support without visible bra straps.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Boning Channel Stitching & End Capping',
        action: 'Stitch 1.2cm bias channels along corset seam lines; insert boning trimmed 1.5cm shorter than seam; cap with silicone or fabric.',
        caution: 'Uncapped boning ends will poke painfully through fabric into the client’s skin.',
        standardMetric: 'Boning ends recessed 1.5cm from top and bottom seam lines.',
      },
      {
        stepNumber: 2,
        title: 'Lace-Up Eyelet Back Panel Reinforcement',
        action: 'Interface back panel with double layer of heavy canvas; install #0 brass eyelets spaced at 2.5cm intervals.',
        caution: 'Always reinforce eyelet strip with parallel boning channels to prevent panel buckling under lace tension.',
        standardMetric: 'Even 2.5cm eyelet spacing with reinforced modesty panel beneath.',
      },
    ],
    safetyAndSanitation: [
      'Use eyelet punch plier on a solid wooden cutting block to protect table surfaces.',
      'Test eyelet grip on scrap fabric to ensure rings do not pull out under pressure.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Yenagoa wedding reception halls, traditional bridal events (Ijaw, Nembe, Ogbia nuptials)',
      marketInsight:
        'Traditional wedding brides in Bayelsa spend between ₦150,000 and ₦500,000 on custom corset lace dresses with George wrappers. Master corsetiers are booked 3 to 6 months in advance throughout the festive wedding season.',
      equipmentSourcingTip: 'Buy molded bra cups, spiral steel boning, and heavy grommets in bulk from specialized bridal suppliers in Onitsha or Lagos.',
      pricingGuidelineNgn: '₦60,000 – ₦250,000 for bespoke corset bridal gown construction.',
    },
    vocabulary: [
      {
        term: 'Rigilene Boning',
        definition: 'Woven polyester boning rods that can be stitched through directly on standard industrial sewing machines.',
        localContext: 'Popular for lightweight occasion corsets and evening wear.',
      },
      {
        term: 'Modesty Panel',
        definition: 'A fabric flap sewn beneath the lace-up back of a corset to conceal exposed skin or undergarments.',
        localContext: 'Ensures the client feels comfortable and covered while cinched.',
      },
    ],
    markdownBody: `
## Week 6: Women’s Couture: Structured Corsetry & Boning Channels

Corsetry is the art of structural body sculpting through engineering fabric tension, boning architecture, and padded cups.

### 1. Boning Types & Application
- **Plastic / Rigilene Boning:** Flexible, sew-through, ideal for lightweight evening dresses.
- **Spiral Steel Boning:** Flexible in all directions while providing rigid vertical waist cinching. Best for heavy bridal gowns with crystal beading.
- **Flat Spring Steel Boning:** Extremely rigid, strictly used adjacent to back eyelet panels to keep lace-up edges straight.

### 2. The 6-Panel Corset Blueprint
- **Front Center Panel:** Anchors the bust curve and sweetheart neckline.
- **Front Side Panels:** Sculpt the underbust and taper into the waist cinch.
- **Back Side Panels:** Distribute rib cage compression comfortably.
- **Back Center Panel:** Houses the reinforced eyelet lacing system and modesty flap.
    `,
  },
  {
    id: 'tailoring-week-7',
    trackSlug: 'fashion',
    skillId: 5,
    weekNumber: 7,
    title: 'Advanced Finishing, Concealed Zippers, Welt Pockets & Steam Sculpting',
    subtitle: 'Installing invisible zippers flush to seamline, single/double welt pockets, and professional tailor’s ham pressing.',
    estimatedReadTimeMinutes: 7,
    overview:
      'The difference between homemade and luxury couture is in the finishing details. Learn invisible zipper foot installation, double-lip welt pockets, and 3D wool steam sculpting with a tailor’s ham.',
    keyTakeaways: [
      'An invisible zipper foot unrolls the plastic zipper coil so stitches sit directly beside the teeth for 100% concealment.',
      'Welt pockets require millimeter-accurate triangular corner clipping to prevent puckering or fraying at the pocket mouth.',
      'Never press flat seams on a flat board; use a tailor’s ham to preserve curved body contours.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Invisible Zipper Foot Installation',
        action: 'Unroll zipper coil with fingertips; guide needle through groove of specialized invisible zipper foot; sew from top to pull tab.',
        caution: 'Do not pierce the plastic zipper teeth with the needle or the zipper slider will jam.',
        standardMetric: 'Zero visible zipper tape on the right side of the closed garment.',
      },
      {
        stepNumber: 2,
        title: 'Double Welt Pocket Precision Corner Clipping',
        action: 'Sew 6mm welt strips; slash center line between stitching lines; clip diagonally into corners precisely 1mm from stitch knot.',
        caution: 'Under-clipping creates puckers; over-clipping cuts the stitch and creates a hole in the garment.',
        standardMetric: 'Precise 1mm diagonal corner cut.',
      },
    ],
    safetyAndSanitation: [
      'Always release boiler steam pressure before opening water inlet cap on gravity feed steam irons.',
      'Keep silicone iron rest pad clean to prevent synthetic fiber melting.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'High-end boutiques and fashion ateliers along Oxbow Lake and Isaac Boro Road',
      marketInsight:
        'VIP clients immediately inspect the inside lining, welt pockets, and invisible zippers. Flawless internal finishes allow ateliers to position their brands alongside luxury international labels.',
      equipmentSourcingTip: 'Invest in a Silver Star gravity feed industrial steam iron with water tank and demineralizer resin filter.',
      pricingGuidelineNgn: '₦5,000 – ₦12,000 add-on for fully lined luxury welt pockets and silk piping finishes.',
    },
    vocabulary: [
      {
        term: 'Tailor’s Ham',
        definition: 'A firm, tightly stuffed ham-shaped cushion used for pressing curved seams, darts, and sleeve caps into 3D shapes.',
        localContext: 'Essential pressing tool for shaping shoulder rolls and chest contours.',
      },
      {
        term: 'Invisible Zipper',
        definition: 'A zipper with teeth hidden on the underside that disappears into the seamline when closed.',
        localContext: 'The mandatory zipper choice for high-end women’s dresses and skirts.',
      },
    ],
    markdownBody: `
## Week 7: Advanced Finishing, Concealed Zippers & Steam Sculpting

Mastering immaculate finishes and steam pressing transforms ordinary sewn pieces into haute couture garments.

### 1. Invisible Zipper Mastery
1. Open zipper and lightly iron coils flat with low heat.
2. Pin right side of zipper face down to right side of garment seam.
3. Use specialized grooved invisible zipper foot to stitch down both sides.
4. Close zipper and verify seam looks completely unbroken from the outside.

### 2. The Art of Under-Pressing
- Press every seam immediately after sewing before joining it to another section.
- Press seams open first, then press from the right side using a clean pressing cloth.
- Use a wooden clapper immediately after steaming to trap heat and create razor-sharp edges without iron shine.
    `,
  },
  {
    id: 'tailoring-week-8',
    trackSlug: 'fashion',
    skillId: 5,
    weekNumber: 8,
    title: 'Fashion Business Management, Pricing Formulas & Atelier Operations',
    subtitle: 'Costing labor/materials, client fitting milestone schedules, fabric inventory control, and scaling a fashion brand.',
    estimatedReadTimeMinutes: 8,
    overview:
      'Turn tailoring skills into a high-earning fashion enterprise. Master pricing formulas (COGS + Labor + Overhead + Markup), client booking systems, managing apprentice seamstresses, and scaling production.',
    keyTakeaways: [
      'Never price garments based on guess-work; use the standard formula: $(Fabric + Notions + Hourly Labor + Overhead) \\times Markup$.',
      'Establish strict milestone fitting dates (1st Fitting: Skeleton Basting; 2nd Fitting: Fully Assembled; Final Collection).',
      'Require a 70% upfront deposit before cutting client fabric to protect cash flow and material costs.',
    ],
    technicalSops: [
      {
        stepNumber: 1,
        title: 'Bespoke Garment Costing Calculation',
        action: 'Sum materials (fabric, interlining, zippers, buttons, thread), add production hours ($Hours \\times ₦1,500/hr$), add 20% shop overhead, apply 40% profit margin.',
        caution: 'Always account for thread, needle wear, and electricity generator fuel in overhead.',
        standardMetric: 'Profitable pricing model ensuring min 40% net margin.',
      },
      {
        stepNumber: 2,
        title: 'Client Intake Contract & Measurement Archival',
        action: 'Document exact design sketch, fabric sample swatch, delivery timeline, and signed measurement sheet in CRM log.',
        caution: 'Have client sign off on style sketch and deposit terms before making the first scissor cut.',
        standardMetric: '100% written sign-off on design specs before cutting.',
      },
    ],
    safetyAndSanitation: [
      'Install adequate LED daylight task lighting (5000K) over cutting tables to prevent eye strain.',
      'Organize fabric inventory in raised moisture-proof shelving to prevent Niger Delta mold damage.',
    ],
    bayelsaIndustrySpotlight: {
      locationFocus: 'Yenagoa Fashion Week, regional beauty pageants, and bridal expos',
      marketInsight:
        'Ateliers in Yenagoa that establish reliable 7-day turnaround times capture massive market share from unreliable traditional tailors who delay orders. Implementing standardized production workflows eliminates client delivery delays.',
      equipmentSourcingTip: 'Equip your workshop with digital industrial cutting machines and computerized embroidery units as you scale.',
      pricingGuidelineNgn: '₦500,000 – ₦2.5M monthly recurring gross revenue for a 4-tailor organized atelier in Bayelsa.',
    },
    vocabulary: [
      {
        term: 'Cost of Goods Sold (COGS)',
        definition: 'The direct costs attributable to the production of a garment, including fabric, trims, interlining, and direct sewing labor.',
        localContext: 'The foundational baseline before adding shop overhead and profit markup.',
      },
      {
        term: 'Basting Stitch',
        definition: 'Long, loose temporary hand or machine stitches used to hold garment panels together during preliminary client fitting.',
        localContext: 'Enables quick adjustments before final permanent lockstitching.',
      },
    ],
    markdownBody: `
## Week 8: Fashion Business Management & Atelier Operations

A great fashion designer is also a disciplined business manager with transparent pricing and strict production deadlines.

### 1. The Standard Fashion Pricing Formula
$$\\text{Retail Price} = (\\text{Materials} + \\text{Direct Labor} + \\text{Overhead}) \\times (1 + \\text{Profit Margin %})$$
- **Materials:** Fabric, lining, interlining, shoulder pads, zippers, buttons, hanger, suit bag.
- **Direct Labor:** Hours spent cutting, basting, sewing, and finishing multiplied by your hourly rate.
- **Overhead:** Shop rent, generator fuel, machine maintenance, WiFi, packaging.
- **Profit Margin:** Minimum 35% - 50% for bespoke custom wear.

### 2. The 3-Stage Client Fitting Protocol
1. **Stage 1 (Skeleton Fitting):** Raw garment basted together without collars, sleeves, or hems. Check balance, shoulder slope, and waist circumference.
2. **Stage 2 (Refined Assembly):** Sleeves and collar set, pockets installed. Check sleeve length, collar drape, and trouser break.
3. **Stage 3 (Final Delivery):** Fully pressed with suit bag and branded hanger. Client tries on for final mirror satisfaction.
    `,
  },
]

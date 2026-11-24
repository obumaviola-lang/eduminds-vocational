import type { LucideIcon } from 'lucide-react'
import {
  Scissors,
  Anchor,
  Fish,
  Flame,
  Droplets,
  Layers,
  Sun,
  UtensilsCrossed,
  BookOpen,
  Sparkles,
} from 'lucide-react'
import type { ChapterData, ChecklistItemData } from '../components/VideoPlayer'
export type { ChapterData, ChecklistItemData }

export interface VocationalSkill {
  id: number
  title: string
  category: string
  bayelsa_focus: boolean
}

export interface RoadmapWeek {
  week: number
  title: string
  objectives: string[]
  activities: string[]
  resource: string
  bayelsa_insight?: string
}

export interface RoadmapData {
  skill_id: number
  skill_title: string
  category: string
  total_weeks: number
  weeks: RoadmapWeek[]
  bayelsa_insights: string[]
}

export interface CurriculumWeek {
  week: number
  title: string
  objectives: string[]
  activities: string[]
  resource: string
}

export interface CurriculumData {
  skill_id: number
  skill_title: string
  category: string
  bayelsa_focus: boolean
  total_weeks: number
  weeks: CurriculumWeek[]
  bayelsa_section?: {
    headline: string
    description: string
    workshops: { name: string; type: string; location: string }[]
    tip: string
  }
  generated_by?: string
}

export interface FieldGuideData {
  track_slug: string
  id?: string
  title: string
  description: string
  steps: string[]
  available?: boolean
}

export interface TrackMeta {
  weeksCount: number
  badge: string
  description: string
  highlights: string[]
  accentColor: string
  gradient: string
  borderColor: string
  icon: LucideIcon
  isFeatured: boolean
  slug: string
}

/**
 * 9 Standard Canonical Vocational Tracks defined in the EduMinds Control Panel
 */
export const DEFAULT_VOCATIONAL_TRACKS: VocationalSkill[] = [
  { id: 1, title: 'Marine Engine Maintenance', category: 'Technical', bayelsa_focus: true },
  { id: 2, title: 'Aquaculture & Fish Farming', category: 'Agriculture', bayelsa_focus: true },
  { id: 3, title: 'Welding & Fabrication', category: 'Technical', bayelsa_focus: true },
  { id: 4, title: 'Plumbing & Pipefitting', category: 'Technical', bayelsa_focus: true },
  { id: 5, title: 'Fashion Design & Tailoring', category: 'Creative', bayelsa_focus: true },
  { id: 6, title: 'Hairdressing & Cosmetology', category: 'Personal Services', bayelsa_focus: true },
  { id: 7, title: 'Barbing & Modern Grooming', category: 'Personal Services', bayelsa_focus: true },
  { id: 8, title: 'Catering & Culinary Arts', category: 'Hospitality', bayelsa_focus: true },
  { id: 9, title: 'Solar Energy Installation', category: 'Energy', bayelsa_focus: true },
]

export function resolveCanonicalTrackSlug(title?: string): string {
  const t = (title || '').toLowerCase()
  if (t.includes('barb') || t.includes('groom')) return 'modern-grooming'
  if (t.includes('hair') || t.includes('cosmetol') || t.includes('beauty')) return 'hairdressing'
  if (t.includes('marine') || t.includes('outboard') || t.includes('engine')) return 'marine-engine'
  if (t.includes('aqua') || t.includes('fish')) return 'aquaculture'
  if (t.includes('weld') || t.includes('fabricat')) return 'welding'
  if (t.includes('plumb') || t.includes('pipe') || t.includes('irrigat')) return 'plumbing'
  if (t.includes('tailor') || t.includes('fashion') || t.includes('sew') || t.includes('garment')) return 'fashion'
  if (t.includes('solar') || t.includes('inverter') || t.includes('renew') || t.includes('power')) return 'solar'
  if (t.includes('cater') || t.includes('cook') || t.includes('culinary') || t.includes('food')) return 'catering'
  return 'general'
}

export function getTrackDirectoryMeta(title: string): TrackMeta {
  const slug = resolveCanonicalTrackSlug(title)

  switch (slug) {
    case 'modern-grooming':
      return {
        slug: 'modern-grooming',
        weeksCount: 8,
        badge: 'Featured 8-Week Track • Bayelsa Focus',
        description:
          'Comprehensive technical training in hospital-grade sanitation, clipper fading mechanics, scissor texturizing, straight razor edging, and shop enterprise ethics.',
        highlights: [
          'Hospital Disinfection SOP',
          'Head Anatomy & 4C Texture',
          'Low, Mid & High Fades',
          'Straight Razor Safety',
          'Workshop Hygiene & Client Care',
        ],
        accentColor: '#06d6a0',
        gradient: 'linear-gradient(145deg, rgba(6,214,160,0.16) 0%, rgba(15,23,42,0.92) 100%)',
        borderColor: 'rgba(6,214,160,0.35)',
        icon: Scissors,
        isFeatured: true,
      }

    case 'marine-engine':
      return {
        slug: 'marine-engine',
        weeksCount: 8,
        badge: 'Maritime & Riverine Transit • Bayelsa Focus',
        description:
          'Two-stroke and four-stroke outboard powerhead overhaul, multi-carburetor vacuum synchronization, water pump rebuild, and ignition troubleshooting for Niger Delta waterways.',
        highlights: [
          'Powerhead Compression Testing',
          'Multi-Carb Vacuum Sync',
          'Lower Unit Impeller Rebuild',
          'CDI Ignition Recovery',
        ],
        accentColor: '#38bdf8',
        gradient: 'linear-gradient(145deg, rgba(56,189,248,0.16) 0%, rgba(15,23,42,0.92) 100%)',
        borderColor: 'rgba(56,189,248,0.35)',
        icon: Anchor,
        isFeatured: false,
      }

    case 'aquaculture':
      return {
        slug: 'aquaculture',
        weeksCount: 8,
        badge: 'Sustainable Agriculture • Bayelsa Focus',
        description:
          'Earthen and tarpaulin pond management, dissolved oxygen and pH water quality control, high-FCR feed protocols, parasite bath biosecurity, and eco-kiln fish smoking.',
        highlights: [
          'Water Quality Parameter Testing',
          'Fingerling Stocking SOP',
          'High-FCR Feed Formulations',
          'Eco-Kiln Smoked Catfish',
        ],
        accentColor: '#34d399',
        gradient: 'linear-gradient(145deg, rgba(52,211,153,0.16) 0%, rgba(15,23,42,0.92) 100%)',
        borderColor: 'rgba(52,211,153,0.35)',
        icon: Fish,
        isFeatured: false,
      }

    case 'welding':
      return {
        slug: 'welding',
        weeksCount: 8,
        badge: 'Heavy Industrial & Energy • Bayelsa Focus',
        description:
          'Shielded metal arc welding (SMAW/MMAW), electrode moisture control (E6013, E7018), groove joint beveling (30°), pipe fabrication, and oxy-fuel torch cutting safety.',
        highlights: [
          'SMAW Inverter Calibration',
          'Electrode Metallurgy & Polarity',
          '30° Beveled Pipe Joints',
          'Slag Inspection & Hot Work PPE',
        ],
        accentColor: '#f87171',
        gradient: 'linear-gradient(145deg, rgba(239,68,68,0.16) 0%, rgba(15,23,42,0.92) 100%)',
        borderColor: 'rgba(239,68,68,0.35)',
        icon: Flame,
        isFeatured: false,
      }

    case 'plumbing':
      return {
        slug: 'plumbing',
        weeksCount: 8,
        badge: 'Building Infrastructure • Bayelsa Focus',
        description:
          'Polypropylene Random (PPR) 260°C heat fusion, PVC drainage slope gradient (1:40), hydrostatic pressure testing (10 Bar), booster pumps, and agricultural irrigation skids.',
        highlights: [
          'PPR Heat Fusion (260°C)',
          'Hydrostatic Testing (10 Bar)',
          'Sanitary Drainage & Soil Vents',
          'Booster Pumps & Drip Skids',
        ],
        accentColor: '#60a5fa',
        gradient: 'linear-gradient(145deg, rgba(96,165,250,0.16) 0%, rgba(15,23,42,0.92) 100%)',
        borderColor: 'rgba(96,165,250,0.35)',
        icon: Droplets,
        isFeatured: false,
      }

    case 'fashion':
      return {
        slug: 'fashion',
        weeksCount: 8,
        badge: 'Creative Industry & Textile • Bayelsa Focus',
        description:
          'Industrial lockstitch machine calibration, anthropometric body measurement, flat pattern drafting (slopers), bespoke French and flat-fell seams, and African wax print matching.',
        highlights: [
          'Lockstitch Tension Calibration',
          'Bodice & Trouser Slopers',
          'Bespoke Seam Construction',
          'African Wax Pattern Matching',
        ],
        accentColor: '#c084fc',
        gradient: 'linear-gradient(145deg, rgba(192,132,252,0.16) 0%, rgba(15,23,42,0.92) 100%)',
        borderColor: 'rgba(192,132,252,0.35)',
        icon: Layers,
        isFeatured: false,
      }

    case 'solar':
      return {
        slug: 'solar',
        weeksCount: 8,
        badge: 'Clean Energy & Inverters • Bayelsa Focus',
        description:
          'Photovoltaic array sizing, MPPT charge controllers, LiFePO4 battery bank calculation, pure sine wave hybrid inverters, AC/DC surge protection, and tropical grounding.',
        highlights: [
          'Daily Watt-Hour Load Sizing',
          'MPPT Controller Calibration',
          'LiFePO4 & Gel Battery Banks',
          'Surge Arrestors & Grounding',
        ],
        accentColor: '#fbbf24',
        gradient: 'linear-gradient(145deg, rgba(251,191,36,0.16) 0%, rgba(15,23,42,0.92) 100%)',
        borderColor: 'rgba(251,191,36,0.35)',
        icon: Sun,
        isFeatured: false,
      }

    case 'catering':
      return {
        slug: 'catering',
        weeksCount: 8,
        badge: 'Hospitality & Culinary Arts • Bayelsa Focus',
        description:
          'HACCP food safety and temperature control, master knife cuts (julienne, brunoise), authentic Nigerian regional soups and party jollof scaling (50–200 covers), and commercial bakery.',
        highlights: [
          'HACCP Food Safety Standards',
          'Master Knife Cuts (Julienne)',
          'Regional Soups & Party Jollof',
          'Banquet Scaling (50-200 Covers)',
        ],
        accentColor: '#fb923c',
        gradient: 'linear-gradient(145deg, rgba(251,146,60,0.16) 0%, rgba(15,23,42,0.92) 100%)',
        borderColor: 'rgba(251,146,60,0.35)',
        icon: UtensilsCrossed,
        isFeatured: false,
      }

    case 'hairdressing':
      return {
        slug: 'hairdressing',
        weeksCount: 8,
        badge: 'Beauty & Personal Care • Bayelsa Focus',
        description:
          'Professional hair consultation, trichology & scalp therapy, chemical relaxer & keratin smoothing safety, African bridal styling & weaving, custom wig ventilation, and salon hygiene operations.',
        highlights: [
          'Trichology & Scalp Therapy',
          'Bridal Weaving & Cornrows',
          'Chemical Relaxer pH Control',
          'Lace Wig Ventilation & Customization',
        ],
        accentColor: '#ec4899',
        gradient: 'linear-gradient(145deg, rgba(236,72,153,0.16) 0%, rgba(15,23,42,0.92) 100%)',
        borderColor: 'rgba(236,72,153,0.35)',
        icon: Sparkles,
        isFeatured: false,
      }

    default:
      return {
        slug: 'general',
        weeksCount: 8,
        badge: 'Vocational Mastery',
        description:
          'Comprehensive practical training, hands-on workshop procedures, equipment safety, and local trade enterprise development.',
        highlights: [
          'Practical Workshop Training',
          'Safety & PPE Compliance',
          'Diagnostic Troubleshooting',
          'Local Enterprise Development',
        ],
        accentColor: '#22d3ee',
        gradient: 'linear-gradient(135deg, rgba(34,211,238,0.16) 0%, rgba(59,130,246,0.08) 100%)',
        borderColor: 'rgba(34,211,238,0.35)',
        icon: BookOpen,
        isFeatured: false,
      }
  }
}

// ── Complete 8-Week Barbing Chapters ──────────────────────────────────────────

// ── Complete 8-Week Barbing Chapters ──────────────────────────────────────────

export const BARBING_FULL_CHAPTERS: ChapterData[] = [
  {
    id: 701,
    skill_id: 7,
    week_number: 1,
    start_time: 0,
    title: 'Sanitation, Sterilization & Infection Control',
    description:
      'Master hospital-grade hygiene, Barbicide immersion ratios, UV sterilizer operations, blade disinfection sprays, and bloodborne pathogen protocols for professional barbering.',
    stream_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    video_url: 'https://www.youtube.com/watch?v=TFOutBiXvFI',
    is_completed: false,
    diagram_url: '/diagrams/barbing/week_1_sanitation.svg',
    reading_material: `## Week 1: Hospital-Grade Sanitation & Tool Disinfection Standards

Sanitation is the non-negotiable foundation of professional barbering. Preventing cross-contamination protects your clients and builds an impeccable reputation in the community.

### 1. The Barbicide Disinfection Protocol
- **Concentration:** Always mix 60ml of Barbicide concentrate per 940ml of cold water (1:16 ratio).
- **Immersion Time:** Clean hair, oil, and debris off shears and plastic guards before submerging. Tools must remain fully immersed for **at least 10 minutes**.
- **Frequency:** Replace Barbicide solution daily or immediately if it becomes cloudy or contaminated.

### 2. High-Speed Clipper Blade Spraying & Oiling
- Use a certified 5-in-1 coolant/disinfectant spray (e.g., Andis Cool Care or Clippercide) with the motor running to flush out trapped hair.
- Wipe down and apply **3 drops of mineral-grade clipper oil** along the top blade teeth and 1 drop on each back rail.
- Run for 5 seconds to evenly coat the blades, then wipe excess with a clean lint-free cloth.

### 3. UV Sterilization Cabinet Mechanics
- UV-C light (wavelength 254 nm) destroys bacteria and fungal spores on dry, clean tools.
- Keep implements exposed inside the cabinet for at least 15 minutes between clients.

> **Bayelsa Pro Tip:** High tropical humidity in Yenagoa accelerates blade rusting and fungal spread. Always keep a secondary set of sanitised clipper heads rotating in Barbicide jars so your station never slows down.`,
    sop: 'Immerse all non-porous tools in hospital-grade Barbicide for 10 minutes between every client. Spray clippers with 5-in-1 disinfectant and lubricate with 3 drops of oil before turning on.',
    checklist_items: [
      { id: 7011, order_index: 1, text: 'Clean hair debris from clipper blades using stiff nylon brush', is_checked: false },
      { id: 7012, order_index: 2, text: 'Mix fresh 1:16 Barbicide solution in glass immersion jar', is_checked: false },
      { id: 7013, order_index: 3, text: 'Submerge shears, combs, and plastic guard attachments for 10 minutes', is_checked: false },
      { id: 7014, order_index: 4, text: 'Apply 5-in-1 cooling/disinfecting spray while motor is running', is_checked: false },
      { id: 7015, order_index: 5, text: 'Apply 3 drops of clipper oil across teeth and wipe excess', is_checked: false },
    ],
  },
  {
    id: 702,
    skill_id: 7,
    week_number: 2,
    start_time: 60,
    title: 'Scalp Anatomy, Hair Follicle Dynamics & 4C Texture Analysis',
    description:
      'Analyze the occipital bone, parietal ridge, crown cowlicks, and follicle growth angles. Master handling coiled 4C hair textures without irritation or ingrown bumps.',
    stream_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    video_url: 'https://www.youtube.com/watch?v=TFOutBiXvFI',
    is_completed: false,
    diagram_url: '/diagrams/barbing/week_2_head_anatomy.svg',
    reading_material: `## Week 2: Cranial Landmarks & 4C Texture Mapping

Understanding head anatomy and curl pattern behavior is what separates amateur trimmers from master barber artists.

### 1. Key Cranial Reference Landmarks
- **Occipital Bone:** The protruding bone at the lower back of the skull. Fades should be anchored just above or below this bone to flatter head shape.
- **Parietal Ridge:** The widest area of the head starting above the temples. Transition lines from fade to bulk sit here.
- **Apex:** The highest point of the head; critical for checking horizontal symmetry.

### 2. Working with 4C Texture & Follicle Angles
- 4C hair has tight zig-zag coils with elliptical follicles that grow at acute angles to the scalp.
- Always cut **with the grain (WTG)** when removing bulk, and **against the grain (ATG)** only when establishing a crisp zero-level guideline.
- Pre-soften coarse 4C hair with a warm damp towel and light oil sheen before cutting to prevent painful snagging.

> **Bayelsa Pro Tip:** Pseudofolliculitis barbae (razor bumps) is the #1 client complaint in the Niger Delta. Never shave against the grain on the lower neckline for clients prone to keloids.`,
    sop: 'Perform a 60-second visual scalp audit under direct LED lighting to identify moles, scars, cowlicks, and follicle growth direction before picking up a clipper.',
    checklist_items: [
      { id: 7021, order_index: 1, text: 'Palpate occipital bone and parietal ridge to map head shape', is_checked: false },
      { id: 7022, order_index: 2, text: 'Inspect scalp for abrasions, folliculitis, or sensitive moles', is_checked: false },
      { id: 7023, order_index: 3, text: 'Identify crown swirl rotation and natural hair growth directions', is_checked: false },
      { id: 7024, order_index: 4, text: 'Consult client on preferred fade height (low, mid, or high)', is_checked: false },
    ],
  },
  {
    id: 703,
    skill_id: 7,
    week_number: 3,
    start_time: 120,
    title: 'Clipper Anatomy, Electromagnetic Motors & Guard Calibration',
    description:
      'Learn electromagnetic, rotary, and pivot clipper motor mechanics. Calibrate zero-gap blades safely without skin pinching, and master guard numbering standards.',
    stream_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    video_url: 'https://www.youtube.com/watch?v=TFOutBiXvFI',
    is_completed: false,
    diagram_url: '/diagrams/barbing/week_3_clipper_tapering.svg',
    reading_material: `## Week 3: Clipper Mechanics & Zero-Gap Blade Tuning

A master barber must know their machines inside and out. Different motor types serve distinct cutting roles.

### 1. Motor Types & Use Cases
- **Electromagnetic Motors (e.g. Wahl Senior):** 7,200 SPM; high blade speed ideal for crisp tapering and single-pass bulk removal on dry hair.
- **Rotary Motors (e.g. Cordless Magic Clip, BaBylissPRO):** High torque; maintains speed through wet or extremely thick, coarse hair.
- **Pivot Motors:** Low speed, immense power; great for heavy bulk clearing.

### 2. Zero-Gap Blade Alignment SOP
- Loosen the two blade screws on the still blade by 1.5 turns.
- Align the moving blade teeth so they sit **0.5mm behind** the still blade edge. The moving blade must NEVER overhang the still blade, or it will cut the client's skin.
- Verify teeth are parallel, then tighten screws alternately while pressing against a flat surface.
- Test on the soft skin of your inner wrist before touching a client.

> **Bayelsa Pro Tip:** Power fluctuations in local salons can alter clipper power screws. Turn the side tuning screw clockwise until it chatters loudly, then turn counter-clockwise 1/4 turn until it runs quietly with maximum torque.`,
    sop: 'Calibrate moving blade teeth precisely 0.5mm behind fixed teeth. Test tension and zero-gap alignment on inner forearm prior to client service.',
    checklist_items: [
      { id: 7031, order_index: 1, text: 'Inspect cutting blade teeth for chips or bent tines', is_checked: false },
      { id: 7032, order_index: 2, text: 'Loosen blade screws and align moving blade to 0.5mm clearance', is_checked: false },
      { id: 7033, order_index: 3, text: 'Tighten screws alternately to maintain parallel tooth alignment', is_checked: false },
      { id: 7034, order_index: 4, text: 'Test clipper on inner wrist skin for zero bite or pinching', is_checked: false },
    ],
  },
  {
    id: 704,
    skill_id: 7,
    week_number: 4,
    start_time: 180,
    title: 'Tapering Mechanics, Low/Mid/High Fades & Guideline Blending',
    description:
      'Master the step-by-step fade formula: setting the bald baseline, #1 open guard guideline, #0.5 blending flick, and seamless lever-transition mechanics.',
    stream_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    video_url: 'https://www.youtube.com/watch?v=TFOutBiXvFI',
    is_completed: false,
    diagram_url: '/diagrams/barbing/week_4_fade_technique.svg',
    reading_material: `## Week 4: The Flawless Fade & Taper Blueprint

Fading is the optical illusion of hair density transitioning smoothly from bare skin to bulk without visible hard lines.

### 1. Fade Heights & Guidelines
- **Low Fade:** Baseline sits 1–2 cm above the ear and dips below the occipital bone.
- **Mid Fade:** Baseline sits directly on the temple peak and curves around the center of the occipital ridge.
- **High Fade:** Baseline sits above temples near the crown; creates a dramatic, high-contrast silhouette.

### 2. The Universal 4-Step Blending Formula
1. **Step 1 - Set Bald Line:** Use trimmer or clipper closed lever to establish the bottom baseline.
2. **Step 2 - #1 Guard Open:** Clear a 1-inch band directly above the baseline using upward scooping strokes.
3. **Step 3 - Lever Play (No Guard):** Move lever halfway open. Use the corner 3–4 teeth of the blade to erase the hard bottom line.
4. **Step 4 - #0.5 Guard Blending:** Close lever on the 0.5 guard to connect the bottom bald transition to the #1 open guideline.

> **Bayelsa Pro Tip:** Use the mirror constantly! The human eye in direct view can deceive you, but the mirror reflection exposes shadow inconsistencies and dark spots in the blend instantly.`,
    sop: 'Establish parallel guidelines on both sides before blending. Use the outer 3 teeth of the blade in a "C-scoop" motion to soften line boundaries.',
    checklist_items: [
      { id: 7041, order_index: 1, text: 'Establish clean, symmetrical bald baseline around the perimeter', is_checked: false },
      { id: 7042, order_index: 2, text: 'Create 1-inch guideline with #1 guard in open position', is_checked: false },
      { id: 7043, order_index: 3, text: 'Use clipper lever midway in C-scoop motion to erase the bottom demarcation', is_checked: false },
      { id: 7044, order_index: 4, text: 'Blend intermediate band using #0.5 guard with corner blade work', is_checked: false },
      { id: 7045, order_index: 5, text: 'Inspect blend in mirror from 2 meters distance for dark spots', is_checked: false },
    ],
  },
  {
    id: 705,
    skill_id: 7,
    week_number: 5,
    start_time: 240,
    title: 'Scissor-Over-Comb, Texturizing & Sectioning Geometry',
    description:
      'Master professional shear grips, scissor-over-comb blending, thinning shear weight removal, and crown sectioning geometry for versatile modern cuts.',
    stream_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
    video_url: 'https://www.youtube.com/watch?v=TFOutBiXvFI',
    is_completed: false,
    diagram_url: '/diagrams/barbing/week_5_scissor_texturizing.svg',
    reading_material: `## Week 5: Precision Shear Mechanics & Scissor-Over-Comb

Shears provide softness, organic weight removal, and silhouette control that clippers alone cannot achieve.

### 1. Proper Ergonomic Shear Grip
- Insert ring finger into the finger hole; rest pinky on the finger tang.
- Only the **thumb moves** the cutting blade. The still blade stays anchored by your index and middle fingers.
- This prevents hand fatigue and ensures laser-straight cutting lines.

### 2. Scissor-Over-Comb Technique
- Insert barber comb into the hair at a 45° angle relative to the scalp.
- Move comb continuously upward while opening and closing shears in rapid rhythm above the comb spine.
- Never stop the comb moving while cutting, or you will create gouges in the blend.

### 3. Thinning & Texturizing
- Use 28–32 tooth texturizing shears on dense afro crowns to remove bulk without reducing length.
- Cut only midway down the hair shaft; never cut near the root.

> **Bayelsa Pro Tip:** Keep your shears sharp! Dull blades bend 4C hair instead of slicing cleanly, causing split ends and irritated clients.`,
    sop: 'Anchor still shear blade with stationary ring and middle fingers. Move only the thumb blade while angling the guide comb at 45° off the parietal ridge.',
    checklist_items: [
      { id: 7051, order_index: 1, text: 'Demonstrate proper ergonomic scissor hold with isolated thumb movement', is_checked: false },
      { id: 7052, order_index: 2, text: 'Section crown hair into 4 quadrants using duckbill clips', is_checked: false },
      { id: 7053, order_index: 3, text: 'Execute scissor-over-comb blending along parietal ridge boundary', is_checked: false },
      { id: 7054, order_index: 4, text: 'Use texturizing shears to debulk dense crown sections evenly', is_checked: false },
    ],
  },
  {
    id: 706,
    skill_id: 7,
    week_number: 6,
    start_time: 300,
    title: 'Precision Line-Ups, Temple Edges & Straight Razor Shaving',
    description:
      'Carve razor-sharp hairline contours, crisp 90° temple vertical bars, C-cup arches, and master straight razor safety angles (30°) with hot-towel preparation.',
    stream_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyBlazes.mp4',
    video_url: 'https://www.youtube.com/watch?v=TFOutBiXvFI',
    is_completed: false,
    diagram_url: '/diagrams/barbing/week_6_lineup_razor.svg',
    reading_material: `## Week 6: Razor-Sharp Edging, Temple Bars & Straight Razor Safety

The hairline (edge-up) frames the face like a painting. It must be geometric, balanced, and perfectly symmetrical.

### 1. The Trimmer Edge-Up Sequence
1. **Center Forehead Anchor:** Find the center of the forehead and establish the first horizontal tap.
2. **Work Center-to-Left:** Connect center to left corner, keeping the blade level.
3. **Work Center-to-Right:** Match the left side symmetrically without pushing the hairline back.
4. **Vertical Bars:** Align with the outer edge of the eyebrows. Keep vertical bars at 90° to the horizontal line.
5. **C-Cups:** Carve clean semi-circles connecting temple bars to the sideburns.

### 2. Straight Razor Shaving Mechanics
- Stretch the skin taut with non-dominant thumb and forefinger.
- Hold disposable blade straight razor at a **30° angle** to the skin surface.
- Use short, gliding strokes in the direction of hair growth. Never drag the blade sideways.

> **Bayelsa Pro Tip:** Always discard used razor blades into a designated puncture-proof sharps container immediately in front of the client. It gives clients supreme confidence in your hygiene standards.`,
    sop: 'Never push a client’s natural hairline back. Hold straight razor at 30° on tautly stretched skin with single-use disposable blades disposed in sharps box.',
    checklist_items: [
      { id: 7061, order_index: 1, text: 'Establish center forehead guideline without pushing hairline back', is_checked: false },
      { id: 7062, order_index: 2, text: 'Carve crisp 90° vertical bars aligned with eyebrow corners', is_checked: false },
      { id: 7063, order_index: 3, text: 'Insert brand-new disposable blade into straight razor holder', is_checked: false },
      { id: 7064, order_index: 4, text: 'Stretch skin taut and execute 30° gliding finishing strokes', is_checked: false },
      { id: 7065, order_index: 5, text: 'Apply antiseptic astringent and soothing aftershave balm', is_checked: false },
    ],
  },
  {
    id: 707,
    skill_id: 7,
    week_number: 7,
    start_time: 360,
    title: 'Advanced Styling, Hair Enhancements & Chemical Relaxer Care',
    description:
      'Apply natural keratin color enhancements, sponge twist texturizing, wave compression techniques, and safe scalp relaxer neutralisation procedures.',
    stream_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
    video_url: 'https://www.youtube.com/watch?v=TFOutBiXvFI',
    is_completed: false,
    diagram_url: '/diagrams/barbing/week_7_advanced_styling.svg',
    reading_material: `## Week 7: Enhancements, Texture Sponging & Chemical Care

Advanced finishing techniques elevate a standard cut into a premium VIP experience that commands double the service fee.

### 1. Airbrush & Keratin Fiber Enhancements
- Apply holding spray lightly along the perimeter.
- Use an enhancement card to shield forehead skin and spray fibers 4 inches away in a soft mist.
- Lock fibers in place with a second mist of holding spray and diffuse with a cool blowdryer.

### 2. Wave & Sponge Texture Formation
- Apply curl pudding or shea butter evenly across 4C hair.
- Move curl sponge in uniform clockwise circles for 2 minutes to define natural curls into structured coils.

### 3. Safe Chemical Relaxer & Scalp Neutralization
- Apply petroleum barrier cream along entire hairline and ears.
- Apply relaxer crème swiftly avoiding the scalp; process max 12–15 minutes.
- Wash with neutralizing shampoo (color-indicator) until lather turns from pink to pure white.

> **Technical Craftsmanship Note:** In humid tropical workshops, proper skin barrier preparation and cool-shot fiber sealing preserve hairline definition and protect scalp health.`,
    sop: 'Use enhancement shield card to keep hairline natural and sharp. Always apply protective base cream prior to chemical relaxers and neutralize until lather indicates white.',
    checklist_items: [
      { id: 7071, order_index: 1, text: 'Apply holding spray foundation along hairline boundary', is_checked: false },
      { id: 7072, order_index: 2, text: 'Mist color enhancements evenly using edge shield card', is_checked: false },
      { id: 7073, order_index: 3, text: 'Execute uniform circular sponge curl texturizing with curl balm', is_checked: false },
      { id: 7074, order_index: 4, text: 'Demonstrate chemical relaxer base protection and pH neutralization test', is_checked: false },
    ],
  },
  {
    id: 708,
    skill_id: 7,
    week_number: 8,
    start_time: 420,
    title: 'Barbershop Hygiene Operations, Client Consultation & Workshop Standards',
    description:
      'Master 4-zone barbershop sanitation workflow, structured 4-point client scalp & style consultations, weekly clipper blade teardown maintenance, and quiet solar-backed workshop operations.',
    stream_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
    video_url: 'https://www.youtube.com/watch?v=TFOutBiXvFI',
    is_completed: false,
    diagram_url: '/diagrams/barbing/week_8_shop_management.svg',
    reading_material: `## Week 8: Barbershop Hygiene Operations, Client Consultation & Workshop Standards

Technical excellence paired with disciplined workstation hygiene, preventive tool maintenance, and structured client consultations defines a master barber.

### 1. The 4-Zone Sanitation & Workstation Workflow
- **Zone 1 (Used Implements Tray):** Dedicated tray for tools immediately after client service before debris removal.
- **Zone 2 (Pre-Cleaning Sink & Brush Area):** Nylon and brass brush station for removing all visible hair, oil, and skin debris.
- **Zone 3 (Chemical & UV-C Disinfection Island):** 1:16 Barbicide immersion jars (10-minute contact time) and 254 nm UV-C cabinet.
- **Zone 4 (Enclosed Clean Storage):** Covered, dry drawers protecting sanitized clippers, guards, and shears from humidity and dust.

### 2. Weekly Clipper Teardown & Preventive Maintenance Checklist
- Unscrew stationary and moving blades weekly; clear compacted hair felt from the cam-follower cavity.
- Degrease metal blades in blade-wash solvent, dry thoroughly, re-align to a **0.3mm–0.5mm parallel setback**, and lubricate with 3 drops of clipper oil.
- Launder microfiber barber capes daily in disinfectant detergent and always use a fresh disposable neck strip for every client.

### 3. Structured 4-Point Client Intake Consultation
- **Cranial & Follicle Assessment:** Palpate the occipital bone and parietal ridge; inspect the nape for razor-bump sensitivity.
- **Technical Style Record:** Log the client's preferred guard numbers, fade height, and hairline geometry on their consultation card.

> **Technical Craftsmanship Note:** Operating your workstation with a clean 2.5kVA solar inverter backup keeps task lighting bright and clippers running smoothly in a quiet, fume-free environment.`,
    sop: 'Segregate workstation into 4 distinct sanitation zones, complete a 4-point pre-service scalp consultation card, and perform weekly clipper blade teardown and 0.4mm re-calibration.',
    checklist_items: [
      { id: 7081, order_index: 1, text: 'Audit 4-zone workstation sanitation separation and fresh 1:16 Barbicide immersion jars', is_checked: false },
      { id: 7082, order_index: 2, text: 'Complete 4-point client consultation card logging cranial shape, scalp health, and guard sizes', is_checked: false },
      { id: 7083, order_index: 3, text: 'Execute weekly clipper blade teardown, cam-cavity cleaning, and 0.4mm parallel re-alignment', is_checked: false },
      { id: 7084, order_index: 4, text: 'Verify laundered cape rotation, disposable neck-strip stock, and biohazard sharps container', is_checked: false },
    ],
  },
]

// ── Structured 8-Week Syllabi for Other 7 Tracks ─────────────────────────────

export interface StructuredTrackData {
  slug: string
  title: string
  category: string
  chapters: ChapterData[]
  roadmap: RoadmapData
  curriculum: CurriculumData
  fieldGuide: FieldGuideData
}

export function getStructuredTrackSyllabus(slug: string, skillId: number, title: string): StructuredTrackData {
  switch (slug) {
    case 'hairdressing':
      return generateHairdressingData(skillId, title)
    case 'marine-engine':
      return generateMarineEngineData(skillId, title)
    case 'aquaculture':
      return generateAquacultureData(skillId, title)
    case 'welding':
      return generateWeldingData(skillId, title)
    case 'plumbing':
      return generatePlumbingData(skillId, title)
    case 'fashion':
      return generateFashionData(skillId, title)
    case 'solar':
      return generateSolarData(skillId, title)
    case 'catering':
      return generateCateringData(skillId, title)
    default:
      return generateGeneralData(skillId, title)
  }
}

function generateHairdressingData(skillId: number, title: string): StructuredTrackData {
  const weeksData = [
    {
      week: 1,
      title: 'Salon Sanitation, Scalp Trichology & Client Consultation',
      desc: 'Occupational salon hygiene, Barbicide chemical immersion, scalp porosity analysis, 4C hair texture anatomy, and client consultations.',
      sop: 'Sterilize all combs, shears, and clips in hospital-grade disinfectant for 10 minutes prior to client consultation.',
      objectives: ['Master salon sanitation protocols', 'Identify 4C hair textures and porosity levels', 'Perform professional scalp analysis'],
      activities: ['Demonstrate 10-minute Barbicide tool sterilization', 'Perform hair strand elasticity and porosity test', 'Complete client consultation intake sheet'],
      checklist: ['Disinfect combs and clips in Barbicide', 'Perform scalp health inspection', 'Determine hair density and porosity', 'Confirm client styling requirements'],
    },
    {
      week: 2,
      title: 'Therapeutic Shampooing, Deep Conditioning & Blowout Ergonomics',
      desc: 'Hydrotherapy temperature control, clarifying vs moisturizing shampoo formulas, protein treatments, and tension blowout mechanics.',
      sop: 'Always apply thermal heat protectant before blowout; maintain blowdryer nozzle 2 inches away from hair shaft with directional airflow.',
      objectives: ['Select correct shampoo and treatment products', 'Execute scalp massage circulation techniques', 'Master low-damage tension blowouts'],
      activities: ['Perform 3-stage clarifying and moisture shampoo cycle', 'Apply deep conditioning steam treatment', 'Execute round-brush tension blowout with cool shot lock'],
      checklist: ['Adjust water temperature to lukewarm', 'Massage scalp in gentle circular motions', 'Apply thermal heat protectant spray', 'Execute sectional blowout with paddle brush'],
    },
    {
      week: 3,
      title: 'Precision Haircutting, Layering & Texturizing Mechanics',
      desc: 'Ergonomic shear grip, 0° solid form, 45° graduated bob, 90° uniform layers, and shear-over-comb texturizing.',
      sop: 'Maintain consistent wet-to-damp hair moisture and 90° elevation angle for uniform layered cuts.',
      objectives: ['Hold shears with correct thumb-pivot ergonomics', 'Cut clean blunt perimeters and graduated bobs', 'Execute slide cutting and point texturizing'],
      activities: ['Section hair into 4 quadrants', 'Cut uniform perimeter baseline', 'Blend internal layers using point-cutting shears'],
      checklist: ['Verify shear sharpness and tension screw', 'Section hair into clean quadrants', 'Maintain consistent finger elevation', 'Cross-check symmetry across all angles'],
    },
    {
      week: 4,
      title: 'Chemical Relaxing, Keratin Smoothing & Neutralization Chemistry',
      desc: 'Sodium hydroxide vs calcium hydroxide chemistry, protective scalp basing, strand timing test, and acid pH neutralization.',
      sop: 'Apply petroleum base cream along hairline and scalp; never process relaxer beyond 15 minutes. Neutralize until lather tests pH balanced.',
      objectives: ['Understand relaxer chemical action on disulfide bonds', 'Apply protective scalp barrier base', 'Perform thorough pH neutralizing washes'],
      activities: ['Perform preliminary strand elasticity test', 'Apply relaxer with swift back-to-front quadrant application', 'Wash with pH color-indicating neutralizing shampoo until white'],
      checklist: ['Apply protective scalp base ointment', 'Apply relaxer avoiding previously relaxed ends', 'Rinse thoroughly with lukewarm water', 'Neutralize with indicator shampoo until lather is pure white'],
    },
    {
      week: 5,
      title: 'African Hair Braiding, Cornrows, Feed-In & Knotless Extensions',
      desc: 'Clean geometric parting, feed-in braiding tension control, knotless braid root mechanics, and hot water dipping finishing.',
      sop: 'Maintain gentle root tension to prevent traction alopecia; dip extension tips in 90°C water with towel protection.',
      objectives: ['Create razor-clean grid and curved parts', 'Execute knotless braids without scalp tension', 'Finish extensions with hot water seal'],
      activities: ['Section clean geometric scalp grid', 'Braid feed-in cornrows with synthetic extensions', 'Perform hot water dipping and mousse finishing'],
      checklist: ['Use tail comb for clean geometric partings', 'Feed extension hair gradually to maintain light root tension', 'Dip extension braid ends in hot water safely', 'Apply soothing scalp oil and edge control'],
    },
    {
      week: 6,
      title: 'Weave Installations, Lace Frontal Customization & Ventilation',
      desc: 'Braid foundation patterns, net sewing, lace bleaching, hairline tweezing/customization, and melt-band adhesion.',
      sop: 'Bleach lace knots with 20-volume developer for 25 minutes; never scratch lace mesh during tweezing.',
      objectives: ['Sew secure perimeter weave foundation tracks', 'Bleach and pluck lace frontals for natural hairline', 'Install glueless and adhesive lace units'],
      activities: ['Braid flat beehive anchor pattern', 'Bleach lace knots and tone with purple shampoo', 'Custom-pluck frontal hairline on canvas block'],
      checklist: ['Braid flat foundation with secure perimeter anchors', 'Bleach lace knots and tone brassiness', 'Pluck frontal hairline for realistic graduation', 'Sew tracks with double-lock stitch on perimeter'],
    },
    {
      week: 7,
      title: 'Bridal Updos, Creative Avant-Garde Styling & Color Formulations',
      desc: 'High-fashion bridal updos, hair padding structural pinning, semi-permanent and permanent color formulations, and developer ratios.',
      sop: 'Perform 48-hour skin allergy patch test before all permanent oxidative hair color services.',
      objectives: ['Build high-volume structural bridal updos', 'Formulate hair color and developer volumes (10–30 Vol)', 'Execute seamless balayage and highlights'],
      activities: ['Create structured bridal chignon with invisible hairpins', 'Perform skin patch test and mix 20-vol permanent color', 'Apply foil highlights with feathered root blend'],
      checklist: ['Conduct mandatory skin allergy patch test', 'Anchor bridal padding securely with bobby pins', 'Formulate color with precise 1:1 developer ratio', 'Apply gloss toner and final high-shine serum'],
    },
    {
      week: 8,
      title: 'Salon Hygiene Operations, Tool Sterilization & Client Care Standards',
      desc: 'Managing a hygienic beauty salon: 4-zone tool sterilization, chemical stock safety logs, thorough scalp consultations, and aftercare guidance.',
      sop: 'Maintain daily sterilization logs for all chemical and thermal tools and conduct pre-service scalp and strand sensitivity assessments.',
      objectives: ['Organize 4-zone salon sanitation and tool sterilization stations', 'Conduct structured client scalp and hair porosity consultations', 'Execute weekly thermal tool and shear preventive maintenance'],
      activities: ['Set up a 4-zone salon decontamination and clean-storage station', 'Complete client trichology and styling consultation cards', 'Perform weekly shear tension tuning and thermal iron plate cleaning'],
      checklist: ['Verify 4-zone salon sanitation layout', 'Complete client scalp & strand consultation record', 'Implement daily tool disinfection and chemical safety log', 'Inspect and clean thermal styling instruments'],
    },
  ]

  return buildStructuredPackage('hairdressing', skillId, title, 'Personal Services', weeksData, [
    'Thorough strand porosity testing and tension-free braiding techniques protect client hair health and prevent traction damage.',
    'Flawless hygiene and scalp care build lasting client confidence and technical excellence.',
  ])
}

function generateMarineEngineData(skillId: number, title: string): StructuredTrackData {
  const weeksData = [
    {
      week: 1,
      title: 'Marine Workshop Safety & 2-Stroke Powerhead Architecture',
      desc: 'Principles of marine safety, fuel-oil premix ratios (50:1), crankcase compression, cylinder ports, and piston ring inspection.',
      sop: 'Disconnect emergency kill switch and ground spark plug leads before inspecting flywheel or piston assemblies.',
      objectives: ['Understand 2-stroke vs 4-stroke marine cycles', 'Calculate precise 50:1 oil-fuel ratios', 'Inspect cylinder bore and piston rings'],
      activities: ['Perform crankcase cylinder leak-down test', 'Measure piston-to-cylinder clearance using feeler gauge', 'Inspect reed valves for warping'],
      checklist: ['Ground spark plug leads', 'Inspect reed valve petals', 'Measure piston-to-cylinder clearance', 'Confirm fuel premix ratio'],
    },
    {
      week: 2,
      title: 'Multi-Carburetor Disassembly, Jet Cleaning & Vacuum Balancing',
      desc: 'Disassemble twin carburetors, ultrasonic clean main jets, float height calibration, and idle air-fuel mixture synchronization.',
      sop: 'Ensure all jet orifices are blown clear with compressed air; never ream brass jets with hard steel wire.',
      objectives: ['Master carburetor circuit flow', 'Calibrate float level height with vernier caliper', 'Balance multi-carburetor linkage'],
      activities: ['Ultrasonic clean carburetor body and idle jets', 'Adjust float needle valve seated height', 'Synchronize dual throttle shutters with vacuum gauge'],
      checklist: ['Disassemble float bowl and pilot jets', 'Inspect needle valve rubber tip for grooving', 'Set float drop height to factory spec', 'Synchronize throttle pickup cam'],
    },
    {
      week: 3,
      title: 'Fuel Lines, Water-Separating Filters & Primer Bulbs',
      desc: 'Marine fuel system diagnostics, anti-siphon valves, 10-micron water-fuel separators, and primer bulb vacuum testing.',
      sop: 'Check all fuel hose barbs for double stainless steel clamping; inspect for ethanol degradation.',
      objectives: ['Diagnose fuel delivery restrictions', 'Replace 10-micron spin-on water separator', 'Test primer bulb one-way check valves'],
      activities: ['Inspect fuel suction line for air leaks', 'Drain water separator and test fuel sample with water-indicating paste', 'Measure fuel pump delivery pressure'],
      checklist: ['Replace water-separating fuel filter cartridge', 'Test primer bulb firmness under pressure', 'Inspect fuel line clamps for marine-grade stainless', 'Check tank breather vent valve'],
    },
    {
      week: 4,
      title: 'Ignition Electronics, CDI Modules, Flywheel & Spark Gap',
      desc: 'Capacitor Discharge Ignition (CDI) architecture, stator charging coils, trigger pulser coils, and timing light verification.',
      sop: 'Never crank an outboard with disconnected spark plug caps without grounding; this protects CDI module coils from internal arcing.',
      objectives: ['Diagnose CDI box and stator resistance', 'Measure peak voltage with DVA multimeter adapter', 'Set spark plug gap (0.9mm)'],
      activities: ['Test stator low-speed and high-speed coil ohm resistance', 'Check spark gap using calibrated open-air tester (7/16 inch jump)', 'Verify ignition advance with strobe timing light'],
      checklist: ['Measure stator coil resistance', 'Test trigger coil output with DVA adapter', 'Set spark plug gap to 0.9mm', 'Verify flywheel keyway alignment'],
    },
    {
      week: 5,
      title: 'Lower Unit Gearcase Overhaul, Impeller Rebuild & Pressure Testing',
      desc: 'Disassemble gearcase, replace neoprene water pump impeller, renew prop shaft oil seals, and pressure/vacuum test gear housing.',
      sop: 'Lubricate water pump housing with marine soap; never run neoprene impeller dry. Pressure test gearcase to 10 PSI.',
      objectives: ['Rebuild water pump impeller assembly', 'Replace prop shaft dual oil seals', 'Perform gearcase 10 PSI pressure and vacuum decay test'],
      activities: ['Drop lower unit and inspect wear plate', 'Install new impeller with clockwise vane rotation', 'Pressure test gearcase seals at 10 PSI for 5 minutes', 'Refill with high-viscosity marine gear lube from bottom plug up'],
      checklist: ['Inspect impeller housing for grooving', 'Install new impeller key and gasket', 'Perform 10 PSI pressure hold test', 'Fill gear lube from bottom till weeping from top vent'],
    },
    {
      week: 6,
      title: 'Saltwater Corrosion Prevention, Sacrificial Anodes & Linkages',
      desc: 'Galvanic corrosion prevention, sacrificial zinc anode replacement, tilt-trim hydraulic bleeding, and throttle-shift cable adjustments.',
      sop: 'Never paint over sacrificial zinc anodes; clean mounting surfaces to bare metal for electrical continuity.',
      objectives: ['Master marine galvanic isolation', 'Replace transom and trim zinc anodes', 'Bleed hydraulic tilt-trim rams'],
      activities: ['Inspect zinc anodes and replace when 50% depleted', 'Lubricate grease nipples with marine lithium-complex grease', 'Adjust remote control throttle and gear shift cable pre-load'],
      checklist: ['Verify zinc anode electrical bonding', 'Bleed tilt-trim hydraulic fluid', 'Apply marine waterproof grease to prop splines', 'Adjust shift cable neutral detent'],
    },
    {
      week: 7,
      title: 'In-Water Diagnostics, Compression Testing & Sea Trial Tuning',
      desc: 'Full-throttle sea trials, WOT RPM verification, cylinder compression balance (within 10%), and propeller pitch optimization.',
      sop: 'Record baseline engine compression on warm engine with wide-open throttle. All cylinders must be within 10% PSI variance.',
      objectives: ['Execute compression testing SOP', 'Diagnose overheating tell-tale stream', 'Optimize propeller pitch for riverine loads'],
      activities: ['Conduct dry and wet cylinder compression test', 'Test thermostat opening temperature in heated water bath (60°C)', 'Conduct river sea trial verifying 5500 RPM full throttle'],
      checklist: ['Test cylinder compression (min 110 PSI)', 'Verify steady cooling water tell-tale stream', 'Inspect prop blades for cavitation damage', 'Check idle speed under gear load (750 RPM)'],
    },
    {
      week: 8,
      title: 'Riverine Preventive Maintenance, Spares Inventory & Emergency Diagnostics',
      desc: 'Managing a marine repair workshop in Niger Delta waterways: spare parts organization, emergency on-water diagnostics, and preventive engine maintenance schedules.',
      sop: 'Maintain a mobile river emergency toolkit with spare impeller, fuel filters, spark plugs, prop shear pins, and waterproof multimeter.',
      objectives: ['Organize critical marine spare parts and diagnostic tools', 'Execute 100-hour preventive maintenance overhaul schedules', 'Manage waterway safety and emergency recovery protocols'],
      activities: ['Assemble riverine marine emergency diagnostic kit', 'Complete 100-hour outboard preventive service logbook', 'Verify environmental fuel and gear-oil waste containment'],
      checklist: ['Audit workshop mobile breakdown kit', 'Create boat engine 100-hour preventive service logbook', 'Verify torque and corrosion protection on all critical fasteners', 'Review environmental fuel waste disposal protocols'],
    },
  ]

  return buildStructuredPackage('marine-engine', skillId, title, 'Technical', weeksData, [
    'Always use genuine marine-grade 2-stroke oil (TC-W3) to prevent carbon buildup in riverine transit.',
    'Saltwater brackish environments in Brass & Nembe require flushing cooling channels with fresh water weekly.',
  ])
}

function generateAquacultureData(skillId: number, title: string): StructuredTrackData {
  const weeksData = [
    {
      week: 1,
      title: 'Pond Site Selection, Soil Permeability & Tarpaulin Systems',
      desc: 'Soil clay-content testing (squeeze ball method), earthen pond construction, tarpaulin tank framing, and drainage slope topography.',
      sop: 'Test soil permeability: soil must hold water without seepage greater than 2cm per day before earthen pond excavation.',
      objectives: ['Assess site soil clay composition', 'Design earthen pond drainage slope (1:300)', 'Assemble heavy-duty PVC tarpaulin tank system'],
      activities: ['Execute soil jar sedimentation test', 'Calculate pond excavation volumes and dyke slopes', 'Assemble 10,000-liter tarpaulin tank with bottom monk drain'],
      checklist: ['Confirm water source reliability and flow rate', 'Test soil clay percentage (>30%)', 'Level tarpaulin tank foundation with sand base', 'Install overflow drainage pipe'],
    },
    {
      week: 2,
      title: 'Water Chemistry: Dissolved Oxygen (DO), pH & Ammonia Thresholds',
      desc: 'Master photometer and titration testing for DO (>5mg/L), pH (6.5–8.0), Total Ammonia Nitrogen (<0.05mg/L), and water transparency.',
      sop: 'Measure DO at 6:00 AM (lowest point) and 4:00 PM daily. Immediately aerate if DO drops below 4.0 mg/L.',
      objectives: ['Calibrate digital DO meter and pH probe', 'Understand nitrogen cycle and toxic un-ionized ammonia', 'Use agricultural lime to buffer low pH'],
      activities: ['Conduct morning and evening water quality parameter testing', 'Calculate lime requirement for pond pH adjustment', 'Measure water transparency with Secchi disk (30–40 cm optimal)'],
      checklist: ['Calibrate digital pH meter with buffer 7.0', 'Test dissolved oxygen level (>5 mg/L)', 'Measure unionized ammonia level', 'Log daily water temperature'],
    },
    {
      week: 3,
      title: 'Broodstock Selection, Fingerling Acclimatization & Stocking',
      desc: 'Healthy Clarias gariepinus fingerling grading, salt bath disinfection (5g/L), water temperature equilibration, and stocking density.',
      sop: 'Float fingerling bags in receiving pond for 30 minutes to equalize temperature within 1°C before slow release.',
      objectives: ['Grade fingerlings to eliminate cannibalism', 'Execute salt bath prophylactic dip', 'Calculate optimal stocking density (50–100 fish/m²)'],
      activities: ['Grade 5,000 fingerlings into uniform size batches', 'Perform 1% saline bath immersion for 3 minutes', 'Acclimatize and release fingerlings into nursery tarpaulin system'],
      checklist: ['Equalize bag water temperature with pond water', 'Sort fingerlings with mechanical grading tray', 'Conduct 3-minute saline biosecurity dip', 'Verify initial count and mortality rate'],
    },
    {
      week: 4,
      title: 'Feed Conversion Ratio (FCR), Floating Pellets & Nutrition',
      desc: 'Crude protein requirements (42% nursery to 32% grow-out), feed size grading (1.5mm to 6mm), response feeding, and FCR tracking.',
      sop: 'Feed twice daily based on 3-5% total body weight. Achieve target Feed Conversion Ratio of 1.0 to 1.2 kg feed per 1 kg fish gained.',
      objectives: ['Formulate feeding timetable based on biomass', 'Master response feeding technique to prevent waste', 'Calculate weekly Feed Conversion Ratio (FCR)'],
      activities: ['Sample 30 fish to compute average body weight', 'Calculate daily feed ration for 5,000 catfish biomass', 'Observe surface feeding frenzy and adjust pellet delivery'],
      checklist: ['Weigh fish sample to calculate average body weight', 'Calculate daily feed allotment', 'Inspect pellet size matching mouth gape', 'Record feed consumption log'],
    },
    {
      week: 5,
      title: 'Disease Diagnostics, Parasite Control & Biosecurity Protocols',
      desc: 'Diagnosing bacterial tail rot, columnaris, Trichodina parasites, salt immersion therapy, and biosecurity sanitation.',
      sop: 'Isolate any lethargic or lesion-bearing fish immediately. Disinfect nets and sampling buckets in potassium permanganate.',
      objectives: ['Identify common catfish diseases and symptoms', 'Prepare therapeutic saline and formalin baths', 'Enforce farm biosecurity barriers'],
      activities: ['Perform skin scrape examination for ectoparasites', 'Administer 5-day salt treatment protocol for nursery tanks', 'Disinfect equipment with potassium permanganate dip'],
      checklist: ['Inspect fish gills for pale discoloration or mucus', 'Check body skin for ulcers or fin erosion', 'Sanitize sampling nets in disinfectant dip', 'Isolate symptomatic fish in quarantine tank'],
    },
    {
      week: 6,
      title: 'Aeration Systems, Submersible Pumps & Water Exchange Cycles',
      desc: 'Venturi air injectors, paddlewheel aerators, solar DC submersible water pumps, and routine 30% weekly water renewal schedules.',
      sop: 'Execute 30% bottom-water siphon exchange weekly to remove toxic accumulated organic sludge and unconsumed feed.',
      objectives: ['Install and operate venturi aeration injector', 'Size solar DC borehole submersible pump', 'Execute bottom sludge drainage cycle'],
      activities: ['Assemble PVC venturi aeration manifold', 'Measure pump flow rate (liters per hour)', 'Flush out 30% pond bottom sludge through monk drain'],
      checklist: ['Inspect aeration pump impeller and air hose', 'Measure dissolved oxygen increase after 1 hour aeration', 'Execute bottom drain flush', 'Check water inflow filter mesh to block predator eggs'],
    },
    {
      week: 7,
      title: 'Post-Harvest Processing: Eco-Kiln Smoked Catfish Production',
      desc: 'Harvesting, humane stunning, gutting hygiene, brine curing, and temperature-controlled smoking in modern eco-friendly kilns.',
      sop: 'Maintain kiln temperature at 80°C for initial 2 hours (cooking) then 60°C for 6 hours (dehydrating) for moisture content below 12%.',
      objectives: ['Master hygienic fish gutting and washing', 'Prepare 10% brine curing solution', 'Operate low-smoke eco-drying kiln'],
      activities: ['Harvest and humanely stun 100 table-size catfish', 'Clean and coil catfish with stainless steel skewers', 'Smoke fish in eco-kiln to golden-brown finish and package in sealed barrier bags'],
      checklist: ['Inspect gutting table hygiene', 'Submerge cleaned fish in 10% brine for 15 minutes', 'Load kiln racks evenly without overlapping', 'Check finished moisture level (<12%)'],
    },
    {
      week: 8,
      title: 'Harvest Grading, Oxygenated Live-Haulage & Pond Biosecurity Standards',
      desc: 'Hygienic harvest grading, cold-chain and aerated live-fish transport, dissolved oxygen stabilization during transit, and between-cycle pond disinfection.',
      sop: 'Keep live transport tanks aerated with 12V DC battery air stones; fast fish for 24 hours prior to live transit to prevent ammonia water fouling.',
      objectives: ['Execute low-stress fish harvest and size grading', 'Fast and pack live fish for oxygenated transport without mortality', 'Sanitize and sun-dry drained ponds between production cycles'],
      activities: ['Fast harvest batch for 24 hours', 'Pack live catfish into oxygenated transport containers', 'Complete pond bottom liming and biosecurity disinfection log'],
      checklist: ['Confirm 24-hour pre-harvest fasting', 'Test live transport aerator battery and dissolved oxygen', 'Weigh and grade final harvest batch by size class', 'Complete post-harvest pond disinfection checklist'],
    },
  ]

  return buildStructuredPackage('aquaculture', skillId, title, 'Agriculture', weeksData, [
    'Catfish grow 25% faster in warm tropical ambient waters when morning dissolved oxygen is kept above 5 mg/L.',
    'Smoking fish using dry hardwood in temperature-controlled kilns (<12% moisture) ensures long shelf life and hygienic preservation.',
  ])
}

function generateWeldingData(skillId: number, title: string): StructuredTrackData {
  const weeksData = [
    {
      week: 1,
      title: 'Hot Work Safety, Arc Radiation PPE & Ventilation Standards',
      desc: 'Shade 10–12 auto-darkening helmets, leather welding gauntlets, fire prevention barriers, electrical grounding, and fume extraction.',
      sop: 'Inspect welding leads for bare copper insulation breaches; confirm fire extinguisher is within 3 meters before striking an arc.',
      objectives: ['Master PPE compliance and arc eye prevention', 'Verify hot work area isolation and fire safety', 'Inspect welding cable insulation and ground clamps'],
      activities: ['Set up hot work containment screen', 'Inspect and test auto-darkening helmet shade response', 'Secure high-conductivity brass ground clamp to clean metal'],
      checklist: ['Inspect welding cables for insulation cuts', 'Confirm auto-darkening shade setting (10–11)', 'Verify leather spats and welding gauntlets', 'Clear combustible materials in 10m radius'],
    },
    {
      week: 2,
      title: 'Shielded Metal Arc Welding (SMAW) Inverter Calibration',
      desc: 'Inverter power sources, Constant Current (CC) characteristics, Direct Current Electrode Positive (DCEP) vs DCEN, and amperage tuning.',
      sop: 'Set amperage according to rod diameter (approx. 30–40 amps per millimeter of core wire diameter).',
      objectives: ['Understand DCEP vs DCEN penetration differences', 'Calibrate inverter amperage for plate thickness', 'Strike and maintain a stable 3mm arc length'],
      activities: ['Connect leads for DCEP reverse polarity', 'Adjust inverter output for 3.2mm electrode (110–120 Amps)', 'Run straight stringer bead pads on mild steel plate'],
      checklist: ['Verify DCEP lead connection (+ to electrode)', 'Set amperage dial to recommended rod parameter', 'Maintain 3mm arc gap distance', 'Inspect bead width consistency'],
    },
    {
      week: 3,
      title: 'Electrode Metallurgy: E6013 Rutile & E7018 Low-Hydrogen Rods',
      desc: 'AWS electrode classification, rutile E6013 for general fabrication, low-hydrogen E7018 for structural loads, and electrode oven storage.',
      sop: 'Keep E7018 electrodes stored in portable holding oven at 120°C to prevent moisture absorption and hydrogen-induced cracking.',
      objectives: ['Understand AWS classification numbers', 'Select optimal electrode for material tensile strength', 'Manage low-hydrogen electrode baking and holding ovens'],
      activities: ['Compare bead penetration of E6013 vs E7018', 'Load E7018 rods into portable rod warmer oven', 'Weld multi-pass tee joints with proper slag peeling'],
      checklist: ['Verify electrode classification stamp', 'Check rod warmer oven temperature (120°C)', 'Chip slag and wire-brush weld bead', 'Inspect weld toe for undercut'],
    },
    {
      week: 4,
      title: '1F & 2F Fillet Welds: Stringer vs. Weave Beads & Arc Length',
      desc: 'Tee and lap joints in flat (1F) and horizontal (2F) positions, 45° electrode work angle, 15° push/drag travel angle, and slag control.',
      sop: 'Maintain 45° work angle splitting the joint corner evenly; travel at steady speed to prevent slag entrapment.',
      objectives: ['Master 1F and 2F fillet weld positioning', 'Control electrode angles and steady travel speed', 'Eliminate slag inclusions and porosity'],
      activities: ['Weld 3-pass fillet weld on 6mm steel plates in 2F position', 'Inspect weld leg length and throat thickness with fillet gauge', 'Perform break-test on tee joint to inspect root fusion'],
      checklist: ['Check plate fit-up (zero gap on tee joint)', 'Maintain 45° bisecting work angle', 'Keep 10–15° drag travel angle', 'Measure fillet weld leg size with gauge'],
    },
    {
      week: 5,
      title: 'Groove Joint Beveling (30° Angle), Root Pass & Fit-Up',
      desc: 'Single V-groove preparation, 30° bevel angle (60° included angle), 2mm root face (land), 2mm root gap, and keyhole root pass.',
      sop: 'Grind 2mm root land and set 2mm root gap using spacer wire before tack welding both ends.',
      objectives: ['Bevel 10mm mild steel plates with angle grinder', 'Set uniform root opening with alignment clamps', 'Deposit 1G complete penetration root pass'],
      activities: ['Bevel plate edges to 30° using 5-inch angle grinder', 'Fit up and tack weld single-V groove test plate with 2.5mm gap', 'Deposit full penetration root pass with E6010/E6013'],
      checklist: ['Measure 30° bevel angle with protractor gauge', 'Verify 2mm root face and 2mm root gap', 'Feather tack welds with grinding disk', 'Inspect root pass penetration on back side'],
    },
    {
      week: 6,
      title: 'Oxy-Fuel & Plasma Torch Cutting, Bevel Grinding & Slag Cleaning',
      desc: 'Oxy-acetylene/propane cutting torch setup, preheat flame adjustment, oxygen cutting lever control, and plasma torch arc speeds.',
      sop: 'Set oxygen pressure to 40 PSI and fuel gas to 5 PSI; check for leaks using soapy water before lighting with spark striker.',
      objectives: ['Operate oxy-fuel cutting torch safely', 'Achieve clean square cut edges with minimal dross', 'Operate compressed-air plasma arc cutter'],
      activities: ['Light and adjust neutral oxy-fuel preheat flame', 'Execute straight-line cut on 12mm steel plate using guide bar', 'Grind cut edges clean of dross to prepare for welding'],
      checklist: ['Check gas cylinder pressures and leak checks', 'Set neutral preheat flame', 'Confirm safety check valves/flashback arrestors', 'Chip cutting dross with cold chisel'],
    },
    {
      week: 7,
      title: 'Pipe Joint Fabrication (2G & 5G Positions) & Hydro-Testing',
      desc: 'Welding schedule 40 pipes, 2G horizontal fixed position, 5G vertical fixed position, uphill progression, and pressure leak testing.',
      sop: 'Weld pipe joints using uphill progression in 4 quadrants (bottom 6 o\'clock to top 12 o\'clock).',
      objectives: ['Master pipe quadrant welding technique', 'Deposit hot pass, filler, and cap passes on 4-inch pipe', 'Hydrostatically test fabricated spool to 15 Bar'],
      activities: ['Fit up 4-inch pipe-to-pipe V-groove joint', 'Weld 5G pipe test with root, hot pass, fill, and weave cap', 'Cap ends and perform water hydrostatic pressure test'],
      checklist: ['Verify 4-quadrant tacking at 12, 3, 6, 9 o\'clock', 'Deposit uphill root pass with keyhole technique', 'Interpass grinding to remove slag pockets', 'Inspect completed cap reinforcement (<2mm)'],
    },
    {
      week: 8,
      title: 'Non-Destructive Testing (NDT), Visual Defect Logs & Structural Quality Control',
      desc: 'Visual inspection standards (AWS D1.1), liquid dye penetrant testing (PT), identifying porosity/undercut, and structural weld quality documentation.',
      sop: 'Apply dye penetrant cleaner, penetrant spray (10 min dwell), remove excess, and apply white developer to expose surface micro-cracks.',
      objectives: ['Inspect welds to AWS D1.1 visual acceptance criteria', 'Perform 3-step dye penetrant test for surface flaws', 'Compile structural material cut-lists and weld inspection certificates'],
      activities: ['Conduct visual inspection log of test weldments', 'Perform dye penetrant examination on pipe weld seam', 'Prepare structural steel cut-list and dimensional tolerance report'],
      checklist: ['Apply dye penetrant cleaner and wipe dry', 'Spray red dye penetrant with 10 min dwell time', 'Apply white developer spray and inspect for red bleed indications', 'Complete AWS D1.1 weld quality inspection report'],
    },
  ]

  return buildStructuredPackage('welding', skillId, title, 'Technical', weeksData, [
    'Industrial flowlines in Niger Delta swamp locations demand high-impact toughness electrodes like E7018.',
    'Always store coated electrodes in heated ovens — coastal humidity causes porosity and weld rejection in oil & gas audits.',
  ])
}

function generatePlumbingData(skillId: number, title: string): StructuredTrackData {
  const weeksData = [
    {
      week: 1,
      title: 'Plumbing Fundamentals, Pipe Material Standards & Safety',
      desc: 'PPR, PVC, CPVC, HDPE, and copper pipe classifications, pressure ratings (PN16/PN20), pipe cutting tools, and jobsite safety.',
      sop: 'Always wear eye protection and heat-resistant gloves when operating pipe slicing shears and fusion tools.',
      objectives: ['Identify plumbing pipe types and pressure ratings', 'Select proper fittings (elbows, tees, reducers, unions)', 'Use ratchet pipe shears for burr-free square cuts'],
      activities: ['Identify and sort PPR (PN20), PVC (Class D), and CPVC pipes', 'Execute square cuts on 1/2-inch to 2-inch pipes using ratchet shears', 'Inspect pipe interior diameter for obstructions'],
      checklist: ['Verify pipe pressure rating rating stamp (PN16/PN20)', 'Inspect pipe shear blade sharpness', 'Wear cut-resistant safety gloves', 'Check fittings for manufacturer defect cracks'],
    },
    {
      week: 2,
      title: 'PPR Heat Fusion Tooling & 260°C Socket Bonding Mechanics',
      desc: 'Operating PPR polyfusion welding machines, heating die calibration (260°C ± 5°C), insertion depth marking, and dwell time standards.',
      sop: 'Ensure fusion machine temperature indicator reaches 260°C; insert pipe and fitting simultaneously without twisting.',
      objectives: ['Calibrate PPR digital welding machine to 260°C', 'Mark precise pipe insertion depths (e.g. 14mm for 20mm pipe)', 'Execute seamless socket fusion without internal bore constriction'],
      activities: ['Set up 260°C fusion machine with Teflon dies', 'Mark insertion depth and weld 20mm, 25mm, and 32mm PPR joints', 'Cut completed joints longitudinally to inspect fusion bead fusion weld homogeneity'],
      checklist: ['Confirm welding machine temperature at 260°C', 'Mark insertion depth with pencil on pipe end', 'Count heating dwell time (5 sec for 20mm)', 'Join pipe and fitting without twisting during hold time'],
    },
    {
      week: 3,
      title: 'PVC Solvent Cement Welding, Pipe Slicing & Alignment',
      desc: 'PVC-U pressure and drainage systems, pipe chamfering (15°), solvent cement chemical bonding, and alignment markings.',
      sop: 'Chamfer cut pipe ends at 15° and apply primer; apply even cement layer and hold joint firmly for 30 seconds to prevent push-out.',
      objectives: ['Master chemical solvent welding process', 'Bevel pipe spigot to prevent wiping cement into fitting', 'Ensure proper alignment of angled fittings'],
      activities: ['Chamfer 4-inch PVC pipe with rasp tool', 'Clean surfaces with PVC pipe primer', 'Apply solvent cement and assemble 90° and 45° bends with 1/4 turn twist'],
      checklist: ['Bevel pipe spigot end to 15 degrees', 'Clean fitting and spigot with PVC cleaner', 'Apply smooth layer of heavy-duty solvent cement', 'Hold joint for 30 seconds to prevent back-out'],
    },
    {
      week: 4,
      title: 'Sanitary Drainage Gradients (1:40), Traps & Soil Stack Venting',
      desc: 'Drainage slope physics (minimum 1:40 / 2.5cm drop per meter), P-traps, S-traps, anti-siphon air admittance valves, and soil stack venting.',
      sop: 'Maintain minimum 1:40 fall on all 4-inch waste lines to ensure solid waste floats without stranding.',
      objectives: ['Calculate and establish drainage gradient with spirit level', 'Install P-traps to maintain water seal barriers', 'Design roof-terminating soil vent stacks'],
      activities: ['Set up spirit level and string line for 1:40 drainage pipe run', 'Assemble floor drain gullies with inspection access plugs', 'Install 4-inch stack pipe with weather cowl roof vent'],
      checklist: ['Verify 1:40 fall with spirit level bubble', 'Inspect water seal depth on all traps (min 50mm)', 'Install cleanout rodding access eye at changes of direction', 'Secure pipe brackets every 1 meter'],
    },
    {
      week: 5,
      title: 'Hydrostatic Pressure Testing (10 Bar) & Leak Diagnostics',
      desc: 'Manual and electric hydrostatic test pumps, pressurizing water lines to 10 Bar (150 PSI), pressure gauge holding tests, and leak repair.',
      sop: 'Fill pipeline with water and bleed all air from highest points before pressurizing to 10 Bar. Hold for 60 minutes minimum.',
      objectives: ['Bleed trapped air from pressurized domestic loops', 'Operate hydrostatic pressure test pump', 'Verify zero pressure drop over 1 hour audit'],
      activities: ['Connect test pump to water distribution manifold', 'Bleed air from terminal fixture bib taps', 'Pump system to 10 Bar and monitor gauge for 60 minutes'],
      checklist: ['Bleed all trapped air from terminal outlets', 'Pressurize test manifold to 10 Bar', 'Inspect every PPR and threaded joint for moisture weeping', 'Record test log certificate'],
    },
    {
      week: 6,
      title: 'Domestic Booster Pumps, Pressure Vessels & Float Switches',
      desc: 'Automatic pressure booster pumps, diaphragm expansion tanks, mechanical pressure switches (cut-in/cut-out), and overhead tank float switches.',
      sop: 'Set expansion vessel pre-charge air pressure to 2 PSI below pump cut-in pressure using tire gauge.',
      objectives: ['Wire overhead water tank automatic float switch', 'Calibrate pump pressure switch cut-in and cut-out points', 'Pre-charge pressure tank diaphragm with air pump'],
      activities: ['Connect single-phase automatic pressure pump with check valve', 'Adjust mechanical pressure switch differential screws', 'Wire 2-core cable from overhead tank float switch to ground pump control box'],
      checklist: ['Check non-return valve installed on pump suction line', 'Measure expansion tank pre-charge air pressure', 'Test pump automatic start on tap opening', 'Verify float switch shuts off pump at tank high-water line'],
    },
    {
      week: 7,
      title: 'Agricultural Drip & Overhead Sprinkler Irrigation Layouts',
      desc: 'Mainline, sub-main, and lateral drip irrigation tubing, pressure compensating drippers, screen filtration, and solenoid valves.',
      sop: 'Flush irrigation laterals with clean water before plugging end caps to clear construction grit and prevent dripper clogging.',
      objectives: ['Design farm plot irrigation zone manifolds', 'Install 120-mesh disc filter and pressure regulator', 'Punch and seat pressure-compensating button emitters'],
      activities: ['Lay out 16mm LDPE lateral tubing along crop rows', 'Punch and install 4 L/hr button drippers at 30cm spacing', 'Flush manifold and measure emitter flow uniformity'],
      checklist: ['Install 120-mesh disc filter on pump line', 'Verify lateral tubing line pressure (1.5 Bar)', 'Inspect drippers for uniform water distribution', 'Secure tubing with ground anchor pegs'],
    },
    {
      week: 8,
      title: 'Sanitary Fixtures, Water Filtration Skids & Maintenance Contracts',
      desc: 'Installing wall-hung basins, concealed cistern toilets, mixer taps, carbon and sand water filtration vessels, and plumbing maintenance contracts.',
      sop: 'Apply Teflon tape clockwise on all male NPT/BSP threads (6–8 wraps); avoid over-tightening brass-to-plastic transitions.',
      objectives: ['Install modern ceramic sanitary fixtures with waste popups', 'Assemble whole-house 3-stage water filter skid', 'Draft commercial building preventive plumbing service contracts'],
      activities: ['Mount ceramic vanity basin with single-lever mixer and flexible tails', 'Assemble dual-vessel sand and activated carbon filtration unit', 'Calculate project bill of materials (BOM) and customer maintenance retainer'],
      checklist: ['Apply Teflon tape clockwise on threaded joints', 'Test toilet cistern siphon flush volume and seal', 'Inspect whole-house filter pressure gauges for differential pressure', 'Draft client plumbing warranty document'],
    },
  ]

  return buildStructuredPackage('plumbing', skillId, title, 'Technical', weeksData, [
    'In coastal Yenagoa, iron and mineral-rich groundwater requires whole-house sediment and carbon filters before booster pumps to prevent valve clogging.',
    'Always use PPR PN20 rated pipes for hot water and exposed rooftop lines subject to tropical sunlight degradation.',
  ])
}

function generateFashionData(skillId: number, title: string): StructuredTrackData {
  const weeksData = [
    {
      week: 1,
      title: 'Industrial Lockstitch Setup, Needle Sizing & Tension Tuning',
      desc: 'Operating industrial straight-stitch machines, clutch/servo motors, DBx1 needle sizing, bobbin winding, and upper/lower tension balancing.',
      sop: 'Always disengage foot pedal when threading needles; adjust bobbin case tension screw until bobbin drops 2cm under gentle jerk test.',
      objectives: ['Operate industrial servo-motor sewing machine with speed control', 'Select correct needle sizes (#11 for silk to #18 for denim)', 'Balance top tension dial and bobbin case spring tension'],
      activities: ['Thread machine path and wind bobbin uniformly', 'Perform bobbin tension suspension test', 'Sew straight parallel stitch lines on calico test strips with balanced knot formation'],
      checklist: ['Inspect needle point for burrs or bending', 'Thread upper path through tension discs', 'Perform bobbin case drop-test for correct tension', 'Oil machine reservoir to baseline indicator line'],
    },
    {
      week: 2,
      title: 'Body Measurement Science, Anthropometrics & Ease Allowances',
      desc: 'Precision body measurement: bust, waist, hips, shoulder width, apex, nape-to-waist, armscye depth, and standard wearing ease calculations.',
      sop: 'Take measurements over light undergarments; ensure tape measure is level horizontally and not pulled too tight.',
      objectives: ['Take accurate 16-point anatomical body measurements', 'Add standard ease allowances (4cm bust, 2cm waist, 4cm hip)', 'Document client measurement profile cards'],
      activities: ['Measure mannequin and peer partner anatomical reference points', 'Record measurements on standard atelier production chart', 'Calculate ease allowances for fitted vs loose silhouettes'],
      checklist: ['Ensure tape measure is level across shoulder blades and bust apex', 'Record vertical back waist length from C7 vertebra', 'Add appropriate wearing ease according to garment design', 'Confirm sleeve length and bicep girth'],
    },
    {
      week: 3,
      title: 'Flat Pattern Drafting: Master Bodice, Skirt & Trouser Slopers',
      desc: 'Drafting basic pattern blocks on brown craft paper using French curves, grading rulers, hip curves, and L-squares.',
      sop: 'Always square guide lines from baseline edge with L-square; verify front and back side seam lengths match exactly before cutting paper.',
      objectives: ['Draft basic front and back bodice slopers with waist darts', 'Draft straight pencil skirt block with hip curve', 'Draft classic trouser block with crotch depth curve'],
      activities: ['Draft 1:1 scale front bodice pattern on pattern paper', 'Shape armscye and neckline using French curve ruler', 'True side seams and dart legs with tracing wheel'],
      checklist: ['Square all baseline reference lines with L-square', 'Mark grainline parallel to center front/back', 'Add 1.5cm seam allowances to pattern edges', 'Notch balance points at armhole and waist'],
    },
    {
      week: 4,
      title: 'Fabric Anatomy: Grainlines, Bias Cuts & African Wax Matching',
      desc: 'Warp, weft, bias grain elasticity, pre-shrinking cotton fabrics, pattern layout, and continuous motif matching on African Ankara wax prints.',
      sop: 'Align dominant African wax print motifs symmetrically across center front and sleeve seams before pinning and cutting.',
      objectives: ['Identify lengthwise, crosswise, and 45° bias grain direction', 'Pre-iron and check fabric for print distortion', 'Execute symmetrical pattern matching on Ankara wax prints'],
      activities: ['Test bias stretch elasticity on cotton fabric', 'Layout front and back bodice blocks on folded Ankara print matching horizontal bands', 'Pin and cut fabric with 8-inch tailoring shears keeping lower blade flat on cutting table'],
      checklist: ['Straighten fabric crosswise grain by pulling a weft thread', 'Align pattern grainline arrow parallel to fabric selvedge', 'Match prominent print motifs across center front seam', 'Pin pattern pieces without lifting fabric from table'],
    },
    {
      week: 5,
      title: 'Bespoke Seam Engineering: French, Flat-Fell & Overlocking',
      desc: 'Enclosed seams (French seams on sheer fabric, flat-felled on menswear/denim), 3-thread overlocking, seam allowances, and press-as-you-sew.',
      sop: 'Press every seam open or to one side with iron immediately after stitching before intersecting with another seam.',
      objectives: ['Sew neat 5mm French enclosed seams', 'Execute flat-felled double topstitched structural seams', 'Operate 3-thread overlock serger machine for raw edge finishing'],
      activities: ['Construct French seam on chiffon sample swatch', 'Sew flat-felled seam on cotton shirt yoke', 'Finish curved garment edges with overlock machine'],
      checklist: ['Sew first pass of French seam wrong-sides-together at 5mm', 'Trim seam allowance to 3mm and press crisp fold', 'Sew second pass right-sides-together enclosing raw edge', 'Inspect overlock loop tension balance'],
    },
    {
      week: 6,
      title: 'Dart Manipulation, Collar Drafting & Invisible Zippers',
      desc: 'Pivoting bust darts to side/waist/shoulder, drafting Mandarin and shirt collars, and installing invisible zippers with specialized foot.',
      sop: 'Use invisible zipper foot to roll coil teeth flat while stitching as close to coils as possible without catching teeth.',
      objectives: ['Pivot bust darts using slash-and-spread method', 'Draft and interface a two-piece shirt collar with stand', 'Install an invisible zipper in center back seam with zero gaping'],
      activities: ['Pivot shoulder dart into French diagonal side dart', 'Fuse woven interfacing to upper collar and collar stand', 'Install 22-inch invisible zipper in garment back seam'],
      checklist: ['Interface collar stand to provide structural roll', 'Open and iron invisible zipper coils flat before stitching', 'Stitch invisible zipper with specialized groove foot', 'Verify waistline seam matches perfectly across closed zipper'],
    },
    {
      week: 7,
      title: 'Garment Fitting, Alterations & Industrial Steam Pressing',
      desc: 'First fitting checks on client, pin-fitting adjustments (swayback, gaping armholes, bust apex shifts), and tailoring steam press vacuum tables.',
      sop: 'Use a tailor’s ham and pressing cloth when ironing curved bust and shoulder seams to shape the 3D garment contour.',
      objectives: ['Conduct methodical garment fitting evaluation', 'Pin and transfer alterations back to paper patterns', 'Use industrial gravity-feed steam iron and tailor\'s ham for bespoke finishing'],
      activities: ['Conduct fit analysis on basted test garment', 'Pin out excess fabric for swayback alteration and adjust dart intake', 'Press complete garment using gravity-feed steam iron and sleeve roll'],
      checklist: ['Check horizontal balance lines across bust and hip', 'Inspect armhole for pinching or gaping', 'Press all internal seams with tailor\'s ham', 'Inspect hemline level from floor with hem marker'],
    },
    {
      week: 8,
      title: 'Garment Quality Control, Final Finishing & Atelier Workshop Standards',
      desc: 'Small-batch apparel quality inspection, fabric yield layout optimization, seam tension verification, garment pressing, and protective packaging.',
      sop: 'Inspect every finished garment inside-out on a dress form under 5000K daylight LEDs to verify seam symmetry, secure closures, and zero loose threads.',
      objectives: ['Calculate fabric yields and optimize marker cut-layout efficiency', 'Perform 12-point garment quality assurance and symmetry inspections', 'Finish and package bespoke garments with care labels and dust covers'],
      activities: ['Prepare full bill of materials (fabric, lining, zipper, buttons, thread, interfacing)', 'Conduct 12-point quality control audit on completed traditional attire (Agbada/Senator suit/Iro & Buba)', 'Attach woven care labels and steam-press garment into breathable dust cover'],
      checklist: ['Audit completed garment for loose thread tails and chalk marks', 'Verify functional buttonholes and zipper smooth operation', 'Confirm hem level and seam press symmetry on dress form', 'Package garment in breathable protective dust cover bag'],
    },
  ]

  return buildStructuredPackage('fashion', skillId, title, 'Creative', weeksData, [
    'Traditional Niger Delta ceremonial attires (such as George fabrics and Senator suits) achieve superior drape and longevity when finished with enclosed French or flat-felled seams.',
    'Always fuse interfacing with high heat and steady pressure — humidity will cause bubbles on collars if poorly fused.',
  ])
}

function generateSolarData(skillId: number, title: string): StructuredTrackData {
  const weeksData = [
    {
      week: 1,
      title: 'Photovoltaic Physics, Solar Irradiance & DC Safety Protocols',
      desc: 'Solar cell silicon physics, photovoltaic effect, Peak Sun Hours (PSH) in Niger Delta (4.2 PSH), DC arc flash hazards, and electrical PPE.',
      sop: 'Treat all PV array strings as live DC voltage sources whenever exposed to sunlight; never disconnect DC MC4 plugs under load.',
      objectives: ['Understand solar irradiance and temperature coefficients', 'Calculate Peak Sun Hours for southern Nigeria', 'Use Class 0 (1000V) electrical insulating gloves and DC disconnect procedures'],
      activities: ['Measure solar panel open-circuit voltage (Voc) and short-circuit current (Isc) with digital multimeter and clamp meter', 'Observe irradiance changes across morning and afternoon using solar power meter', 'Connect MC4 connectors using specialized crimping and disassembly tools'],
      checklist: ['Wear 1000V rated insulated electrical gloves and safety glasses', 'Verify multimeter rated for CAT III 1000V / CAT IV 600V', 'Confirm DC isolator switch is open before touching wires', 'Inspect solar panel glass for micro-cracks'],
    },
    {
      week: 2,
      title: 'Daily Load Sizing Calculations: Watt-Hours & Surge Demands',
      desc: 'Auditing client appliances, calculating Watt-Hour daily consumption, inductive motor startup surges (3x-5x), and system efficiency factor (0.85).',
      sop: 'Always size inverter capacity for inductive motor surge power (refrigerators, water pumps, air conditioners) plus 25% safety headroom.',
      objectives: ['Conduct comprehensive client electrical appliance energy audit', 'Calculate total Daily Energy Demand (Watt-Hours/day)', 'Determine inverter peak wattage and continuous power requirements'],
      activities: ['Measure real appliance power consumption using digital plug-in wattmeter', 'Calculate complete energy spreadsheet for 3-bedroom residential home', 'Size inverter, battery bank, and PV array capacities from audit data'],
      checklist: ['List every connected appliance with wattage and operating hours', 'Identify inductive loads requiring high surge capacity', 'Apply 20% system conversion loss factor', 'Calculate total Daily Watt-Hours required'],
    },
    {
      week: 3,
      title: 'PV Panel Technologies (Mono vs Poly) & Array Wiring Configurations',
      desc: 'Monocrystalline vs polycrystalline efficiency, temperature derating, series wiring (voltage addition), parallel wiring (current addition), and string sizing.',
      sop: 'Ensure maximum string voltage at minimum winter temperature (-10°C calculation) never exceeds charge controller maximum Voc input limit.',
      objectives: ['Compare mono Perc vs poly solar panel performance in tropical heat', 'Calculate series and parallel string voltages and currents', 'Design multi-string array matching MPPT voltage window'],
      activities: ['Wire two 400W panels in series; measure doubling of Voc voltage with multimeter', 'Wire two 400W panels in parallel; measure doubling of Isc current with clamp meter', 'Assemble 2S2P (2-series 2-parallel) 1.6kW array with Y-branch connectors'],
      checklist: ['Confirm series string Voc is below MPPT maximum input limit', 'Confirm series string Vmp is above MPPT minimum startup voltage', 'Verify solar DC cable size (6mm² minimum for long runs)', 'Crimp MC4 terminals with calibrated ratchet crimper tool'],
    },
    {
      week: 4,
      title: 'Maximum Power Point Tracking (MPPT) vs. PWM Charge Controllers',
      desc: 'MPPT algorithm tracking IV curve peak power, PWM switching limitations, voltage stepping efficiency (+30% gain), and parameter configuration.',
      sop: 'Always connect battery bank to charge controller FIRST before connecting PV panels; disconnect PV panels first before disconnecting batteries.',
      objectives: ['Understand MPPT buck converter electronics and IV sweep', 'Configure charge controller parameters for lithium vs lead-acid', 'Monitor real-time PV generation and charging stages (Bulk, Absorption, Float)'],
      activities: ['Wire 60A MPPT charge controller following proper connection sequence', 'Program battery charging parameters (Absorption voltage, Float voltage, Low Voltage Disconnect)', 'Measure efficiency gain of MPPT over PWM controller under partial load'],
      checklist: ['Follow connection order: Battery FIRST, PV SECOND, Load LAST', 'Select correct battery chemistry profile (LiFePO4/Gel)', 'Set maximum charging current matching battery C-rate specification', 'Verify cooling heatsink clearance (>15cm around controller)'],
    },
    {
      week: 5,
      title: 'Battery Chemistry: LiFePO4 vs. Deep-Cycle Gel Bank Design',
      desc: 'Lithium Iron Phosphate (LiFePO4) vs tubular deep-cycle gel, Depth of Discharge (DoD 80% vs 50%), cycle life (4000 vs 1000), BMS protection, and busbar design.',
      sop: 'Use heavy-duty pure copper busbars and torque battery terminal bolts with torque wrench; never mix old and new batteries in series.',
      objectives: ['Calculate required battery storage capacity in Amp-Hours and kWh', 'Understand Battery Management System (BMS) cell balancing and cut-offs', 'Assemble 48V battery bank with equalized resistance interconnects'],
      activities: ['Measure individual battery internal resistance and resting open-circuit voltages', 'Assemble 48V 200Ah battery bank using 35mm² flexible copper cables and lugs', 'Configure BMS communication protocol with inverter'],
      checklist: ['Verify all batteries are at equal voltage before linking (<0.1V delta)', 'Torque terminal bolts to manufacturer specification (9–11 Nm)', 'Install DC mega-fuse on positive battery feeder line', 'Apply dielectric grease to battery terminal posts to prevent corrosion'],
    },
    {
      week: 6,
      title: 'Pure Sine Wave Inverters, Transfer Switches & AC Panels',
      desc: 'High-frequency hybrid inverters, low-frequency transformer inverters, pure sine wave vs modified wave harmonics, automatic transfer switches (ATS), and AC distribution.',
      sop: 'Ensure inverter AC output neutral is bonded to ground according to local code; never connect public grid power directly to inverter AC output.',
      objectives: ['Select between transformer-based and high-frequency hybrid inverters', 'Wire automatic transfer switch (ATS) with 10ms transfer time', 'Install dual-pole AC breaker sub-distribution panel for critical loads'],
      activities: ['Mount and wire 5kVA 48V hybrid pure sine wave inverter', 'Connect AC input from utility/generator and AC output to consumer load center', 'Observe waveform output on oscilloscope during inductive load switching'],
      checklist: ['Verify pure sine wave output on oscilloscope', 'Install dedicated AC input and output dual-pole circuit breakers', 'Ensure inverter chassis earth wire is securely bonded to ground', 'Test automatic transfer switch operation during power outage simulation'],
    },
    {
      week: 7,
      title: 'Earthing, Earth Rod Installation, Surge Arrestors & Breakers',
      desc: 'Low-resistance earth pit installation (<5 Ohms), copper-bonded earth rods, Type 2 DC and AC surge protective devices (SPD), and DC circuit breakers.',
      sop: 'Drive copper earth rod deep into moist subsoil; verify ground resistance is below 5 Ohms with Earth Resistance Clamp Tester.',
      objectives: ['Install low-impedance grounding electrode system for lightning protection', 'Install DC surge protective devices (SPD) in combiner box', 'Install DC miniature circuit breakers (MCB) with non-polarized magnetic blowouts'],
      activities: ['Drive 2.4m copper-bonded steel earth rod and treat pit with bentonite/salt-charcoal mix', 'Measure soil earth resistance using 3-point fall-of-potential tester', 'Wire DC combiner box with 1000V DC SPDs and 1000V DC 2-pole breakers'],
      checklist: ['Measure earth loop resistance (<5 Ohms target)', 'Connect PV panel metal frames to grounding electrode with 16mm² copper earth cable', 'Install DC surge arrestor (SPD) before MPPT input', 'Install AC surge arrestor on main consumer distribution board'],
    },
    {
      week: 8,
      title: 'System Commissioning, Fault Finding & Enterprise Maintenance',
      desc: 'Comprehensive commissioning protocol, thermal camera hotspot audit, inverter fault codes (Overload, PV High, Battery Low), maintenance logs, and ROI payback calculation.',
      sop: 'Complete step-by-step commissioning checklist: verify polarity, insulation resistance (megger test), terminal torques, and voltage parameters before flipping main breakers.',
      objectives: ['Execute systematic solar system commissioning test procedures', 'Diagnose inverter error codes and battery balancing faults', 'Draft client handover manual, warranty terms, and annual maintenance contract'],
      activities: ['Conduct thermal camera scan of PV array and breaker terminations under full load to detect hotspots', 'Simulate grid failure, overload, and low battery fault conditions to test automatic shutdown protections', 'Calculate system Return on Investment (ROI) and diesel generator fuel savings for client handover portfolio'],
      checklist: ['Perform DC polarity verification on all string inputs', 'Thermal scan all breaker terminals under full load for loose connections', 'Verify battery low-voltage alarm and cutoff functions', 'Issue signed commissioning certificate and client operating manual'],
    },
  ]

  return buildStructuredPackage('solar', skillId, title, 'Technical', weeksData, [
    'Heavy cloud cover and high humidity in the Niger Delta require high-efficiency Monocrystalline PERC panels that produce strong output in low-diffuse light.',
    'Battery banks in Yenagoa homes often pay for themselves in under 14 months when compared to the soaring cost of petrol and diesel generator fuel.',
  ])
}

function generateCateringData(skillId: number, title: string): StructuredTrackData {
  const weeksData = [
    {
      week: 1,
      title: 'Commercial Kitchen Safety, HACCP & Temperature Zones',
      desc: 'HACCP principles, cross-contamination prevention, food temperature danger zone (5°C to 63°C), sanitizer concentrations, and kitchen PPE.',
      sop: 'Store raw meat on lowest refrigerator shelf; sanitize all food-contact prep surfaces with 100 ppm chlorine solution between tasks.',
      objectives: ['Understand 7 core HACCP food safety principles', 'Monitor food storage temperatures with digital probe thermometer', 'Prevent cross-contamination with color-coded chopping boards'],
      activities: ['Calibrate digital food core thermometer in ice-water bath (0°C)', 'Conduct kitchen sanitation audit and chemical sanitizer test strip verification', 'Setup color-coded prep station (Red: meat, Blue: fish, Green: vegetables, Yellow: poultry)'],
      checklist: ['Calibrate probe thermometer in ice slurry (0°C)', 'Inspect refrigerator temperature (<4°C) and freezer (<-18°C)', 'Sanitize cutting boards with food-safe disinfectant', 'Wear chef jacket, non-slip shoes, and hairnet'],
    },
    {
      week: 2,
      title: 'Chef Knife Mechanics, Sharpening & Classical Precision Cuts',
      desc: 'Knife anatomy, whetstone sharpening (1000/6000 grit, 20° angle), blade grips (pinch grip), and precision classical cuts (julienne, brunoise, paysanne).',
      sop: 'Maintain the "claw grip" on guide hand at all times with fingertips tucked inward; never attempt to catch a falling knife.',
      objectives: ['Sharpen 8-inch chef knife on whetstones to razor edge', 'Master ergonomic pinch grip and claw guiding technique', 'Execute precise vegetable cuts (Julienne 2mm×2mm×5cm, Brunoise 2mm cubes, Mirepoix)'],
      activities: ['Sharpen chef knife on 1000 grit waterstone then polish on 6000 grit', 'Cut 1kg of carrots into uniform Brunoise and Julienne dimensions', 'Prep classical aromatic Mirepoix (onions, carrots, celery) for stock base'],
      checklist: ['Sharpen knife to slice paper cleanly without snagging', 'Demonstrate correct guiding claw hand posture', 'Verify uniform dimensions of julienne and brunoise cuts with culinary ruler', 'Clean and hone knife steel after prep'],
    },
    {
      week: 3,
      title: 'Culinary Foundations: Stocks, Clarification & Mother Sauces',
      desc: 'White and brown stocks (veal, chicken, fish), mirepoix reduction, clarification, roux emulsions (white, blond, brown), and mother sauce families.',
      sop: 'Simmer stocks gently below 90°C without rapid boiling; skim surface scum (depouillage) regularly to achieve clear, unclouded stocks.',
      objectives: ['Prepare rich brown beef stock and clear chicken stock', 'Master roux preparation and gelatin extraction', 'Produce classical Bechamel, Velouté, and Tomato reduction sauces'],
      activities: ['Roast bones and aromatic mirepoix to deep caramelization', 'Simmer stock for 4 hours with bouquet garni and skim surface impurities', 'Make white roux and whisk in scalded milk for smooth lump-free Béchamel'],
      checklist: ['Roast bones until golden brown without burning', 'Maintain gentle simmer (no rapid rolling boil)', 'Strain stock through fine-mesh chinois and cheesecloth', 'Rapidly chill stock in ice bath before cold storage'],
    },
    {
      week: 4,
      title: 'Authentic Nigerian Regional Specialties: Banga & Native Soups',
      desc: 'Delta/Bayelsa specialties: authentic Banga soup (palm fruit extract, beletete, oburunbebe stick), Fisherman soup with fresh river seafood, and Afang.',
      sop: 'Simmer Banga extract until palm oil floats on surface; season with indigenous spices in sequence to develop deep aroma without bitterness.',
      objectives: ['Extract and refine pure palm fruit concentrate from fresh oil palm nuts', 'Balance native Bayelsa spices (beletete, aidan/uyayak, country onions)', 'Cook traditional Yenagoa Fisherman soup with fresh fish, crabs, and periwinkles'],
      activities: ['Pound boiled palm fruits in wooden mortar and strain rich Banga extract', 'Slow-simmer Banga soup with fresh catfish, dried prawns, and oburunbebe aromatic stick', 'Prepare Fisherman soup with fresh river prawns, sea snails, and scent leaves'],
      checklist: ['Boil and extract fresh palm fruit pulp', 'Inspect seafood freshness (clear eyes, firm flesh, sea aroma)', 'Simmer until palm oil separates to the surface', 'Taste and balance native herb seasonings'],
    },
    {
      week: 5,
      title: 'Party Jollof Rice Science: Smoky Aromas & 100-Cover Banquet Scaling',
      desc: 'The science of authentic Nigerian party Jollof: tomato-pepper base reduction (tatashe, rodo, tomatoes), parboiling kinetics, bottom-pot caramelization, and firewood smoke infusion.',
      sop: 'Seal jollof pot with double-layer heavy foil beneath the lid to trap steam; simmer on low heat for even grain absorption without mushiness.',
      objectives: ['Formulate perfectly balanced tomato-pepper paste base', 'Calculate scaling ratios for 50-cover and 100-cover banquet batches', 'Master controlled bottom caramelization (party smoke aroma) without burning the core rice'],
      activities: ['Roast and blend bell peppers, scotch bonnets, tomatoes, and onions', 'Fry tomato paste base in seasoned oil until oil separates cleanly from pepper', 'Steam long-grain parboiled rice under foil seal and develop signature smoky party finish'],
      checklist: ['Blend pepper base at 4:2:1 ratio (tatashe : tomato : rodo)', 'Fry base until deep red with zero water content', 'Seal pot with heavy foil for uniform steam cooking', 'Achieve distinct separated rice grains with rich orange-red glaze'],
    },
    {
      week: 6,
      title: 'Commercial Bakery: Dough Proofing, Pastry & Savory Snacks',
      desc: 'Yeast fermentation science, gluten windowpane test, bread proofing cabinets, shortcrust pastry for meat pies, sausage rolls, and chinchin.',
      sop: 'Rest shortcrust pastry dough in refrigerator for 30 minutes before rolling; keep butter cold to ensure flaky, tender crusts.',
      objectives: ['Understand yeast kinetics, proofing humidity, and baking temperatures', 'Execute flaky shortcrust pastry for Nigerian meat pies with seasoned minced beef filling', 'Fry golden, crunchy Nigerian chinchin and puff-puff in bulk batch oil'],
      activities: ['Knead enriched white bread dough to windowpane stage and proof to double volume', 'Make shortcrust dough with cold butter; fill and crimp 50 individual meat pies', 'Fry batch of traditional yeasted puff-puff with golden round spheres'],
      checklist: ['Test yeast activity in warm water with sugar froth test', 'Knead dough to translucent windowpane elasticity', 'Chill shortcrust pastry dough before rolling to 3mm thickness', 'Maintain frying oil temperature at 170°C with candy thermometer'],
    },
    {
      week: 7,
      title: 'Large-Scale Banquet Event Logistics & Buffet Presentation',
      desc: '50–200 cover catering workflow, chafing dish temperature management (water pan steam), food transport hot boxes, and hygienic buffet setup.',
      sop: 'Keep hot buffet foods held above 63°C in heated water-pan chafing dishes; discard perishable food held at ambient temperature past 2 hours.',
      objectives: ['Design efficient buffet line layouts for rapid high-volume guest flow', 'Operate chafing dish sternos and maintain safe serving temperatures', 'Calculate banquet portion sizes (protein, starch, vegetables, salad)'],
      activities: ['Set up complete banquet buffet station with chafing dishes, food warmers, and labeled sneeze guards', 'Pack insulated food carriers for transport to off-site event venue', 'Conduct mock dinner service with portion control plating guides'],
      checklist: ['Fill chafing water pans with boiling water before lighting sterno', 'Verify food temperature inside chafing pans (>63°C)', 'Ensure dedicated serving tongs/spoons for every dish', 'Stage backup refill trays in insulated transport boxes'],
    },
    {
      week: 8,
      title: 'Kitchen Hygiene Audits, Portion Standardization & Cold-Chain Storage',
      desc: 'Standardized recipe portioning sheets, Yield Percentage (Edible Portion vs As-Purchased), FIFO cold-storage rotation, and post-service kitchen deep-sanitation.',
      sop: 'Enforce First-In, First-Out (FIFO) date-labeled cold storage below 4°C and sanitize all prep stations with 200 ppm food-grade chlorine after every service.',
      objectives: ['Calculate ingredient yield percentage (Edible Portion vs. As-Purchased weight)', 'Standardize portion weights using digital kitchen scales for consistent nutrition and plating', 'Execute full commercial kitchen deep-sanitation and cold-chain temperature logging'],
      activities: ['Measure raw-to-cooked yield ratios for meats, fish, and grains using digital scales', 'Standardize 100-guest banquet portion weights and food allergen labels', 'Perform end-of-week deep degreasing and 200 ppm chlorine sanitization of all prep surfaces'],
      checklist: ['Verify Edible Portion (EP) vs. As-Purchased (AP) yield weights on digital scale', 'Label all cold-storage containers with preparation dates for FIFO rotation', 'Confirm refrigerator (<4°C) and freezer (<-18°C) temperature logs', 'Complete 200 ppm chlorine surface sanitization and utensil sterilization'],
    },
  ]

  return buildStructuredPackage('catering', skillId, title, 'Hospitality', weeksData, [
    'Fresh river fish and periwinkles sourced from local waterside markets require immediate ice-slurry chilling (<4°C) to preserve texture and food safety.',
    'Party Jollof rice prepared with tight foil steam-locking achieves uniform grain gelatinization without excess liquid.',
  ])
}

function generateGeneralData(skillId: number, title: string): StructuredTrackData {
  const weeksData = [
    {
      week: 1,
      title: 'Workshop Safety Fundamentals, PPE & Tool Ergonomics',
      desc: 'Occupational safety standards, hazard identification, proper PPE selection, electrical and mechanical workshop safety guidelines.',
      sop: 'Wear appropriate PPE and perform visual inspection of all tools before initiating practical workshop operations.',
      objectives: ['Master standard workshop safety rules', 'Identify safety hazard zones', 'Select and maintain PPE gear'],
      activities: ['Inspect workshop layout for hazard zones', 'Execute tool pre-check routine', 'Practice emergency response protocols'],
      checklist: ['Inspect safety gear and PPE', 'Check fire extinguisher status', 'Clear workspace obstacles', 'Review workshop safety SOP'],
    },
    {
      week: 2,
      title: 'Technical Schematics, Blueprint Reading & Precision Measurements',
      desc: 'Reading engineering schematics, dimensioning conventions, using vernier calipers, micrometers, and precision layout markings.',
      sop: 'Verify calibration zero-points on measuring tools before logging project dimensions.',
      objectives: ['Read technical blueprints and layout schematics', 'Use vernier calipers and dial indicators', 'Mark precise workpieces to tolerances'],
      activities: ['Interpret schematic symbols', 'Measure component tolerances with vernier caliper', 'Transfer blueprint dimensions to workpiece'],
      checklist: ['Calibrate measuring instruments to zero', 'Verify blueprint scale factor', 'Mark workpiece guidelines with scribe', 'Double-check critical tolerances'],
    },
    {
      week: 3,
      title: 'Material Science, Fasteners & Joinery Mechanics',
      desc: 'Understanding metallurgy, polymers, timber grades, tensile strength, standard threaded fasteners, torque specifications, and adhesives.',
      sop: 'Match fastener grade and torque rating to the base material to prevent thread stripping or shear failure.',
      objectives: ['Identify material properties and applications', 'Select correct grade fasteners and adhesives', 'Torque bolts to manufacturer specifications'],
      activities: ['Sort and test fasteners by grade', 'Execute threaded and adhesive joint assemblies', 'Measure clamping forces with torque wrench'],
      checklist: ['Confirm fastener grade marking', 'Inspect material surface cleanliness', 'Apply specified torque values', 'Check joint alignment'],
    },
    {
      week: 4,
      title: 'Diagnostic Troubleshooting, Fault Isolation & Quality Control',
      desc: 'Root cause analysis, systematic 5-step fault isolation, multimeters and testing instruments, and quality verification standards.',
      sop: 'Follow symptom-to-cause diagnostic flowcharts without skipping baseline test steps.',
      objectives: ['Apply methodical troubleshooting techniques', 'Use diagnostic test equipment', 'Document quality inspection logs'],
      activities: ['Isolate simulated equipment faults', 'Perform continuity and resistance tests', 'Draft diagnostic inspection report'],
      checklist: ['Record initial fault symptoms', 'Isolate subsystem variables', 'Test with calibrated instruments', 'Verify repair under full load'],
    },
    {
      week: 5,
      title: 'Preventive Maintenance, Lubrication & Servicing Schedules',
      desc: 'Developing preventive maintenance logs, lubricant selection (viscosity and thermal ratings), wear inspection, and part replacement.',
      sop: 'Maintain strict periodic service logs and replace consumable filters and seals before failure thresholds.',
      objectives: ['Create equipment preventive maintenance schedules', 'Select appropriate industrial lubricants', 'Inspect high-wear components'],
      activities: ['Perform comprehensive equipment service checklist', 'Replace filters, seals, and fluids', 'Update maintenance log database'],
      checklist: ['Check fluid levels and cleanliness', 'Lubricate designated grease points', 'Inspect belts and drive linkages', 'Update service logbook'],
    },
    {
      week: 6,
      title: 'Local Supply Chain, Parts Sourcing & Inventory Control',
      desc: 'Managing spare parts inventory, evaluating component quality, moisture-protected storage in humid climates, and avoiding counterfeit parts.',
      sop: 'Verify authenticity stamps and test replacement parts before installing on equipment.',
      objectives: ['Organize technical spare parts storage', 'Implement inventory minimum-stock thresholds', 'Detect counterfeit parts and sub-standard materials'],
      activities: ['Conduct technical component quality audit', 'Create organized parts storage ledger', 'Inspect and test incoming parts stock'],
      checklist: ['Verify manufacturer authenticity marks', 'Check inventory reorder points', 'Store parts in climate-controlled shelving', 'Record component technical specifications'],
    },
    {
      week: 7,
      title: 'Client Consultation, Technical Documentation & Jobsite Ethics',
      desc: 'Professional communication, client consultation, explaining technical diagnostics clearly, safety documentation, and workshop ethics.',
      sop: 'Document pre-service technical inspections and obtain client sign-off on scope of work before beginning non-routine procedures.',
      objectives: ['Communicate technical diagnostics clearly to clients', 'Document thorough pre-work inspection checklists', 'Maintain workplace professionalism and safety ethics'],
      activities: ['Conduct structured client intake and diagnostic consultation', 'Complete technical scope-of-work and safety checklist', 'Practice post-service care and maintenance briefing'],
      checklist: ['Deliver clear initial technical consultation', 'Complete written diagnostic inspection sheet', 'Confirm client understanding of care instructions', 'Log completed service in workshop register'],
    },
    {
      week: 8,
      title: 'Workshop Hygiene Operations, Quality Assurance & Master Standards',
      desc: 'Organizing a high-standard technical workshop: 4-zone sanitation, preventive tool calibration logs, apprentice safety supervision, and final quality audits.',
      sop: 'Enforce daily workstation sanitation, weekly precision tool re-calibration, and multi-point final quality verification on every completed job.',
      objectives: ['Organize a clean, hazard-free 4-zone workshop layout', 'Maintain weekly precision tool calibration logs', 'Supervise apprentice safety and quality assurance standards'],
      activities: ['Conduct full workshop hygiene and electrical safety audit', 'Perform weekly teardown, cleaning, and calibration of primary tools', 'Guide apprentices through a standardized quality control checklist'],
      checklist: ['Verify 4-zone workshop cleanliness and tool storage', 'Complete weekly tool teardown and calibration log', 'Inspect fire extinguisher, first-aid kit, and PPE stations', 'Sign off on final multi-point craftsmanship quality audit'],
    },
  ]

  return buildStructuredPackage('general', skillId, title, 'General', weeksData, [
    'Rigorous adherence to hygiene protocols and precision tool calibration builds lasting craftsmanship excellence.',
    'Regular preventive maintenance and dry storage prevent equipment downtime in humid tropical environments.',
  ])
}

function buildStructuredPackage(
  slug: string,
  skillId: number,
  title: string,
  category: string,
  weeks: Array<{
    week: number
    title: string
    desc: string
    sop: string
    objectives: string[]
    activities: string[]
    checklist: string[]
  }>,
  bayelsaInsights: string[]
): StructuredTrackData {
  const chapters: ChapterData[] = weeks.map((w, idx) => ({
    id: skillId * 100 + w.week,
    skill_id: skillId,
    week_number: w.week,
    start_time: (w.week - 1) * 60,
    title: w.title,
    description: w.desc,
    stream_url: '',
    video_url: '',
    is_completed: false,
    diagram_url: '',
    reading_material: `## Week ${w.week}: ${w.title}

### Overview & Core Theory
${w.desc}

### Standard Operating Procedure (SOP)
> **SOP Standard:** ${w.sop}

### Core Learning Objectives
${w.objectives.map((obj, i) => `${i + 1}. **${obj}**`).join('\n')}

### Hands-On Workshop Practical Tasks
${w.activities.map((act) => `- ${act}`).join('\n')}

### Bayelsa & Niger Delta Industry Insight
> ${bayelsaInsights[idx % bayelsaInsights.length] || bayelsaInsights[0]}
`,
    sop: w.sop,
    checklist_items: w.checklist.map((item, cIdx) => ({
      id: skillId * 1000 + w.week * 10 + cIdx,
      order_index: cIdx + 1,
      text: item,
      is_checked: false,
    })),
  }))

  const roadmap: RoadmapData = {
    skill_id: skillId,
    skill_title: title,
    category,
    total_weeks: weeks.length,
    weeks: weeks.map((w, idx) => ({
      week: w.week,
      title: w.title,
      objectives: w.objectives,
      activities: w.activities,
      resource: `Week ${w.week} Technical Guide`,
      bayelsa_insight: bayelsaInsights[idx % bayelsaInsights.length] || bayelsaInsights[0],
    })),
    bayelsa_insights: bayelsaInsights,
  }

  const curriculum: CurriculumData = {
    skill_id: skillId,
    skill_title: title,
    category,
    bayelsa_focus: true,
    total_weeks: weeks.length,
    weeks: weeks.map((w) => ({
      week: w.week,
      title: w.title,
      objectives: w.objectives,
      activities: w.activities,
      resource: `Week ${w.week} Technical Guide`,
    })),
    bayelsa_section: {
      headline: `${title} in Bayelsa & Niger Delta`,
      description: `Tailored practical curriculum for regional workshops, enterprise standards, and technical employment in Bayelsa State.`,
      workshops: [
        { name: 'Yenagoa Central Vocational Workshop', type: 'Primary Training Center', location: 'Yenagoa, Bayelsa' },
        { name: 'Niger Delta Technical Skills Hub', type: 'Field Demonstration Lab', location: 'Swali, Bayelsa' },
      ],
      tip: bayelsaInsights[0] || 'Master safety and precision calibration for high-standard workshop operations.',
    },
    generated_by: 'EduMinds Structured Vocational Curriculum Engine',
  }

  const fieldGuide: FieldGuideData = {
    track_slug: slug,
    id: `${slug}-field-guide`,
    title: `${title} On-The-Job Field Reference Guide`,
    description: `Actionable pocket reference checklist for on-site workshop operations, diagnostic calibration, and safety compliance.`,
    steps: [
      `Inspect work area, verify safety clearance, and equip required PPE for ${title}.`,
      `Review task specifications, blueprints, and tolerance guidelines before starting work.`,
      `Execute calibration and pre-operational testing on all specialized equipment.`,
      `Follow step-by-step Standard Operating Procedures (SOP) without bypassing quality checkpoints.`,
      `Verify finished workpiece or system against dimensional and operational standards.`,
      `Clean, sanitize, and secure tools in organized toolboxes, and log completed work in the service register.`,
    ],
    available: true,
  }

  return {
    slug,
    title,
    category,
    chapters,
    roadmap,
    curriculum,
    fieldGuide,
  }
}

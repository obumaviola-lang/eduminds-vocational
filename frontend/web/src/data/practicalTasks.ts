/**
 * frontend/web/src/data/practicalTasks.ts
 *
 * Reusable track/week Practical Assessment configuration map for all EduMinds
 * vocational courses starting at week_number >= 2.
 *
 * Keyed by canonical `course_slug` and `week_number`, providing:
 *  - `task_title`
 *  - `task_instructions`
 *  - `proof_guidance`
 *
 * Includes explicit entries for:
 *  - `barbing-modern-grooming`
 *  - `marine-engine-repair`
 *  - `sustainable-aquaculture`
 *  - `welding`
 * plus automatic fallback defaults for any additional or future vocational track.
 */

export const MIN_PRACTICAL_WEEK = 2

export interface PracticalTaskDefinition {
  task_title: string
  task_instructions: string
  proof_guidance: string
}

export interface ResolvedPracticalTaskConfig extends PracticalTaskDefinition {
  course_slug: string
  course_title: string
  week_number: number
  is_fallback: boolean
}

export interface PracticalSubmissionRecord {
  id: number
  user_id: number
  learner_id: number
  learner_username: string
  learner_email: string
  course_slug: string
  course_title: string
  week_number: number
  task_title: string
  task_instructions: string
  proof_guidance: string
  proof_url: string
  learner_notes: string | null
  status: 'pending' | 'approved' | 'needs_revision' | string
  trainer_feedback: string | null
  reviewed_by_id: number | null
  reviewed_at: string | null
  created_at: string | null
  updated_at: string | null
}

export const PRACTICAL_TRACK_DISPLAY_NAMES: Record<string, string> = {
  'barbing-modern-grooming': 'Barbing & Modern Grooming',
  'marine-engine-repair': 'Marine Engine Repair',
  'sustainable-aquaculture': 'Sustainable Aquaculture',
  welding: 'Welding & Fabrication',
}

const COURSE_SLUG_ALIASES: Record<string, string> = {
  // Barbing & Modern Grooming
  'barbing-modern-grooming': 'barbing-modern-grooming',
  barbing: 'barbing-modern-grooming',
  barbering: 'barbing-modern-grooming',
  'modern-grooming': 'barbing-modern-grooming',
  'barbing-grooming': 'barbing-modern-grooming',
  'professional-barbing': 'barbing-modern-grooming',
  'professional-barbing-modern-grooming': 'barbing-modern-grooming',
  // Marine Engine Repair
  'marine-engine-repair': 'marine-engine-repair',
  'marine-engine': 'marine-engine-repair',
  'marine-engine-maintenance': 'marine-engine-repair',
  marine: 'marine-engine-repair',
  'outboard-mechanics': 'marine-engine-repair',
  // Sustainable Aquaculture
  'sustainable-aquaculture': 'sustainable-aquaculture',
  aquaculture: 'sustainable-aquaculture',
  'aquaculture-fish-farming': 'sustainable-aquaculture',
  'sustainable-aquaculture-fish-farming': 'sustainable-aquaculture',
  'fish-farming': 'sustainable-aquaculture',
  // Welding
  welding: 'welding',
  'welding-fabrication': 'welding',
  'welding-metal-fabrication': 'welding',
  'welding-industrial-fabrication': 'welding',
  fabrication: 'welding',
}

/**
 * Reusable track/week configuration map keyed by course_slug -> week_number (>= 2).
 */
export const PRACTICAL_TASK_CONFIG: Record<string, Record<number, PracticalTaskDefinition>> = {
  'barbing-modern-grooming': {
    2: {
      task_title: 'Cranial Topography, 4C Curl Prep & Clipper Guard Control',
      task_instructions:
        'Perform a pre-service scalp inspection, map the parietal ridge and occipital bone, stretch 4C hair evenly with an Afro pick, and establish a symmetrical baseline guideline with controlled C-scoop wrist motion.',
      proof_guidance:
        'Upload a clear well-lit photo collage or 30–60s video link showing: (1) frontal hairline and left/right temporal baseline symmetry, (2) rear occipital guideline curve, and (3) sanitized, oiled clippers and guards laid out at your workstation.',
    },
    3: {
      task_title: 'Zero-Gap Blade Calibration & Skin-Safe Trimmer Verification',
      task_instructions:
        'Calibrate your detailer/trimmer blade to a safe 0.3mm–0.5mm setback behind the stationary guard plate, tighten torque screws evenly, oil the teeth, and complete a forearm skin-drag check.',
      proof_guidance:
        'Submit a close-up photo or short video showing parallel blade alignment, the safe setback gap, and a clean irritation-free outline test.',
    },
    4: {
      task_title: 'Seamless Low/Mid Drop Fade & Guard Stepping Execution',
      task_instructions:
        'Execute a complete 0mm-to-6mm drop fade using lever-open/half/closed transitions and sequential guard stepping with zero harsh weight lines around the temporal and occipital zones.',
      proof_guidance:
        'Provide 3 clear angles (left profile, right profile, rear occipital drop) or a slow 360° walk-around clip in bright natural lighting.',
    },
    5: {
      task_title: 'Scissor-Over-Comb Crown Blending & Texture Leveling',
      task_instructions:
        'Level and blend the crown transition using a 45° comb ascent, still-thumb shear control, and a consistent traveling guide to create a balanced silhouette.',
      proof_guidance:
        'Submit a 30–60s clip showing your still-thumb shear technique plus front and side photos of the finished crown silhouette.',
    },
    6: {
      task_title: '30-Degree Straight Razor Line-Up & Sharps Disposal Protocol',
      task_instructions:
        'Execute a crisp center-out frontal hairline and 90° temple bars using a fresh single-edge blade at a 30° angle with taut skin stretching, then safely dispose of the used blade in a sharps box.',
      proof_guidance:
        'Share sharp close-up photos of the frontal hairline, both temple bars, and the sealed sharps disposal container after service.',
    },
  },
  'marine-engine-repair': {
    2: {
      task_title: 'Outboard Lower Unit Inspection, Gear Oil Check & Compression Baseline',
      task_instructions:
        'Safely isolate the outboard ignition lanyard, drain and inspect lower-unit gear lube for water emulsification or metal shavings, and record cylinder-by-cylinder compression gauge readings.',
      proof_guidance:
        'Submit a clear photo or 30–60s video showing the compression gauge dial readings for each cylinder, the drained gear oil sample in a clean container, and your written tolerance log.',
    },
    3: {
      task_title: 'Water Pump Impeller Tear-Down & Cooling Passage Flush',
      task_instructions:
        'Drop the lower unit, inspect the impeller vanes, wear plate, and housing cup for heat scoring, reinstall with correct drive-key orientation and rotational vane set, and verify tell-tale water flow.',
      proof_guidance:
        'Provide before/after photos of the impeller housing and vanes plus a short clip of steady cooling water discharge from the tell-tale port.',
    },
    4: {
      task_title: 'Carburetor Disassembly, Jet Cleaning & Float Height Calibration',
      task_instructions:
        'Disassemble the carburetor bowl, clean main and pilot jets with compressed air (no wire reaming), set float height to factory specification, and synchronize throttle linkage.',
      proof_guidance:
        'Upload photos of the organized disassembled carburetor components, float height measurement, and a short idle/throttle-response video after reassembly.',
    },
    5: {
      task_title: 'CDI Ignition Spark Testing & Stator/Trigger Resistance Diagnostics',
      task_instructions:
        'Measure stator charge coil, pulser/trigger coil, and ignition coil primary/secondary resistance using a digital multimeter and verify strong blue spark jump across an adjustable spark tester.',
      proof_guidance:
        'Submit photos of your multimeter resistance readings alongside your diagnostic chart and a short video of the spark gap test.',
    },
  },
  'sustainable-aquaculture': {
    2: {
      task_title: 'Pond Water Quality Testing (pH, Dissolved Oxygen & Ammonia) & Remediation Log',
      task_instructions:
        'Collect morning and late-afternoon water samples from your pond or tank at mid-depth, measure pH, dissolved oxygen (DO), temperature, and total ammonia nitrogen (TAN), and document corrective aeration or water-exchange actions.',
      proof_guidance:
        'Upload clear photos of your test kit color readings or digital meter display, water clarity/Secchi check, and a completed water-quality parameter log sheet.',
    },
    3: {
      task_title: 'Fingerling Grading, Stocking Density Calculation & Biosecurity Setup',
      task_instructions:
        'Weigh a representative fish sample to calculate average body weight, verify safe stocking density for your pond volume, and prepare a disinfected footbath and net-sanitation station.',
      proof_guidance:
        'Share photos of your weighing scale reading, stocking-density calculation sheet, and active biosecurity footbath/equipment dip station.',
    },
    4: {
      task_title: 'Feed Ration Calibration, FCR Tracking & Feeding Response Observation',
      task_instructions:
        'Compute daily feed weight as a percentage of total biomass, select appropriate pellet size, broadcast feed evenly while observing vigor, and calculate your weekly Feed Conversion Ratio (FCR).',
      proof_guidance:
        'Submit a photo of weighed feed rations, a 30s video of active surface feeding response, and your biomass/FCR calculation log.',
    },
    5: {
      task_title: 'Pond Drainage Hygiene, Liming & Plankton Bloom Conditioning',
      task_instructions:
        'Inspect pond embankments and inlet/outlet screens, apply agricultural lime at the calculated rate for acidic Bayelsa soil/water conditions, and verify healthy green phytoplankton turbidity.',
      proof_guidance:
        'Provide photos of screened inlet/outlet pipes, lime application log, and post-conditioning water color/transparency check.',
    },
  },
  welding: {
    2: {
      task_title: 'SMAW Arc Striking, Amperage Setup & Flat Position Stringer Beads',
      task_instructions:
        'Don full welding PPE (auto-darkening helmet, leather gloves, apron, boots), prepare clean mild-steel plate, select appropriate E6013/E7018 amperage, and run three parallel flat-position stringer beads with consistent travel speed and arc length.',
      proof_guidance:
        'Upload sharp close-up photos of your slag-free wire-brushed weld beads (top view + end profile) alongside a photo of your welding machine amperage setting and PPE setup.',
    },
    3: {
      task_title: '90-Degree T-Joint Tack Fit-Up & Horizontal Fillet Weld (2F)',
      task_instructions:
        'Square two mild-steel plates into a 90° T-joint using proper tack welds, maintain a 45° work angle and 10°–15° drag angle, and deposit a uniform fillet weld free of undercut or slag inclusions.',
      proof_guidance:
        'Submit clear photos of the tacked joint alignment, cleaned fillet weld face, and a fillet gauge or ruler check showing equal leg lengths.',
    },
    4: {
      task_title: 'Butt-Joint Root Gap Preparation & Full-Penetration Pass',
      task_instructions:
        'Bevel and fit up a mild-steel butt joint with consistent root opening and landing, execute a full-penetration root pass followed by a clean cap pass, and visually inspect both root and face.',
      proof_guidance:
        'Upload close-up photos of the prepared bevel fit-up, back-side root penetration profile, and finished wire-brushed cap bead.',
    },
    5: {
      task_title: 'Vertical-Up (3F) Weave Control & Visual NDT Defect Audit',
      task_instructions:
        'Execute a vertical-up fillet weld using controlled Z-weave pauses at the toes to prevent centerline crowning, then perform a visual weld inspection documenting any porosity or undercut.',
      proof_guidance:
        'Share clear photos of the cleaned vertical-up weld face and toes plus your written self-audit checklist.',
    },
  },
}

/**
 * Normalize any EduMinds course slug or display title to a canonical `course_slug`.
 */
export function normalizePracticalCourseSlug(rawSlugOrTitle?: string | null): string {
  const cleaned = (rawSlugOrTitle || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

  if (!cleaned) return 'general-vocational'
  if (COURSE_SLUG_ALIASES[cleaned]) return COURSE_SLUG_ALIASES[cleaned]

  if (cleaned.includes('barb') || cleaned.includes('groom')) return 'barbing-modern-grooming'
  if (cleaned.includes('marine') || cleaned.includes('outboard')) return 'marine-engine-repair'
  if (cleaned.includes('aqua') || cleaned.includes('fish')) return 'sustainable-aquaculture'
  if (cleaned.includes('weld') || cleaned.includes('fabricat')) return 'welding'

  return cleaned
}

export function formatPracticalCourseTitle(courseSlug: string, explicitTitle?: string | null): string {
  if (explicitTitle && explicitTitle.trim()) return explicitTitle.trim()
  const canonical = normalizePracticalCourseSlug(courseSlug)
  if (PRACTICAL_TRACK_DISPLAY_NAMES[canonical]) {
    return PRACTICAL_TRACK_DISPLAY_NAMES[canonical]
  }
  return canonical
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

/**
 * Resolve task_title, task_instructions, and proof_guidance for any course_slug
 * and week_number >= 2, with automatic fallback defaults for new tracks or weeks.
 */
export function getPracticalTaskConfig(
  courseSlug: string,
  weekNumber: number,
  explicitCourseTitle?: string | null
): ResolvedPracticalTaskConfig {
  const canonicalSlug = normalizePracticalCourseSlug(courseSlug)
  const effectiveWeek = Math.max(MIN_PRACTICAL_WEEK, Number(weekNumber) || MIN_PRACTICAL_WEEK)
  const courseTitle = formatPracticalCourseTitle(canonicalSlug, explicitCourseTitle)

  const configured = PRACTICAL_TASK_CONFIG[canonicalSlug]?.[effectiveWeek]
  if (configured) {
    return {
      course_slug: canonicalSlug,
      course_title: courseTitle,
      week_number: effectiveWeek,
      ...configured,
      is_fallback: false,
    }
  }

  return {
    course_slug: canonicalSlug,
    course_title: courseTitle,
    week_number: effectiveWeek,
    task_title: `Week ${effectiveWeek} Applied Practical Assessment — ${courseTitle}`,
    task_instructions: `Complete the core Week ${effectiveWeek} hands-on workshop exercise for ${courseTitle}. Follow all trade safety protocols, prepare your tools and workspace to industry standard, and document each key execution milestone from setup to final inspection.`,
    proof_guidance: `Upload a clear photo or share a direct link (image, PDF work log, or 30–60s video) showing your completed Week ${effectiveWeek} ${courseTitle} practical work, workstation/tool setup, and final quality check.`,
    is_fallback: true,
  }
}

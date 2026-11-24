/**
 * src/lib/firebase.ts
 *
 * Firebase Web App ("EduMinds Web" — eduminds-vocational-ai) initialization,
 * Firebase App Check (Fraud Defense / reCAPTCHA Enterprise), and
 * Firebase AI Logic / Gemini 2.5 Flash vocational curriculum, video production package,
 * and 5-question certification quiz generator.
 */

import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app'
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
  getToken as getAppCheckToken,
  type AppCheck,
} from 'firebase/app-check'
import {
  BARBING_FULL_CHAPTERS,
  getStructuredTrackSyllabus,
  resolveCanonicalTrackSlug,
} from '../data/vocationalCurricula'
import { getWeeklyQuiz } from '../data/quizzes/trackQuizzes'

const metaEnv = (import.meta as unknown as { env?: Record<string, string> })?.env || {}

export const FIREBASE_CONFIG = {
  apiKey: metaEnv.VITE_FIREBASE_API_KEY || 'AIzaSyDQokwCla95DelsCXkARx9SSpeDuVRt2hk',
  authDomain: metaEnv.VITE_FIREBASE_AUTH_DOMAIN || 'eduminds-vocational-ai.firebaseapp.com',
  projectId: metaEnv.VITE_FIREBASE_PROJECT_ID || 'eduminds-vocational-ai',
  storageBucket: metaEnv.VITE_FIREBASE_STORAGE_BUCKET || 'eduminds-vocational-ai.firebasestorage.app',
  messagingSenderId: metaEnv.VITE_FIREBASE_MESSAGING_SENDER_ID || '343696609826',
  appId: metaEnv.VITE_FIREBASE_APP_ID || '1:343696609826:web:de85806e626c2f79df707b',
}

export const RECAPTCHA_ENTERPRISE_SITE_KEY =
  metaEnv.VITE_RECAPTCHA_ENTERPRISE_SITE_KEY ||
  'PASTE_YOUR_FRAUD_DEFENSE_SITE_KEY'

export const APPCHECK_DEBUG_TOKEN =
  metaEnv.VITE_FIREBASE_APPCHECK_DEBUG_TOKEN || ''

let firebaseAppInstance: FirebaseApp | null = null
let appCheckInstance: AppCheck | null = null

/**
 * Initialize or retrieve the singleton Firebase App instance.
 */
export function getFirebaseApp(): FirebaseApp {
  if (firebaseAppInstance) return firebaseAppInstance
  firebaseAppInstance = getApps().length > 0 ? getApp() : initializeApp(FIREBASE_CONFIG)
  return firebaseAppInstance
}

/**
 * Initialize Firebase App Check with ReCaptchaEnterpriseProvider ("Fraud Defense").
 * Enables debug token automatically on localhost or when VITE_FIREBASE_APPCHECK_DEBUG_TOKEN is configured.
 */
export function initFirebaseAppCheck(): AppCheck | null {
  if (typeof window === 'undefined') return null
  if (appCheckInstance) return appCheckInstance

  try {
    const app = getFirebaseApp()
    const isLocalhost =
      window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'

    if (
      isLocalhost ||
      (APPCHECK_DEBUG_TOKEN && APPCHECK_DEBUG_TOKEN !== 'PASTE_YOUR_DEBUG_TOKEN')
    ) {
      ;(self as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean | string }).FIREBASE_APPCHECK_DEBUG_TOKEN =
        APPCHECK_DEBUG_TOKEN && APPCHECK_DEBUG_TOKEN !== 'PASTE_YOUR_DEBUG_TOKEN'
          ? APPCHECK_DEBUG_TOKEN
          : true
    }

    if (
      RECAPTCHA_ENTERPRISE_SITE_KEY &&
      RECAPTCHA_ENTERPRISE_SITE_KEY !== 'PASTE_YOUR_FRAUD_DEFENSE_SITE_KEY'
    ) {
      appCheckInstance = initializeAppCheck(app, {
        provider: new ReCaptchaEnterpriseProvider(RECAPTCHA_ENTERPRISE_SITE_KEY),
        isTokenAutoRefreshEnabled: true,
      })
    }
    return appCheckInstance
  } catch (err) {
    console.warn('[Firebase AppCheck] Initialization skipped or deferred:', err)
    return null
  }
}

/**
 * Retrieve a fresh App Check token header for backend / AI requests when available.
 */
export async function getFirebaseAppCheckHeader(): Promise<Record<string, string>> {
  try {
    const ac = appCheckInstance || initFirebaseAppCheck()
    if (!ac) return {}
    const tokenResult = await getAppCheckToken(ac, false)
    if (tokenResult?.token) {
      return { 'X-Firebase-AppCheck': tokenResult.token }
    }
  } catch {
    // Non-blocking fallback when site key is placeholder or offline
  }
  return {}
}

// ── Vocational Course & Video Production Package Types ───────────────────────

export interface VideoSceneShot {
  sceneNumber: number
  timestamp: string
  shotType: string
  visualDirection: string
  narrationScriptEn: string
  narrationScriptPidgin: string
  onScreenCallout: string
}

export interface PackageQuizQuestion {
  id: string
  question: string
  options: [string, string, string, string]
  correctIndex: 0 | 1 | 2 | 3
  explanation: string
}

export interface VocationalProductionPackage {
  packageId: string
  trackSlug: string
  courseTitle: string
  category: string
  weekNumber: number
  lessonTitle: string
  targetDuration: string
  videoSpecs: {
    resolution: string
    codec: string
    audio: string
    container: string
  }
  learningObjectives: string[]
  toolsAndMaterials: string[]
  safetyProtocolSop: string
  scenes: VideoSceneShot[]
  veoPrompt: string
  practicalChecklist: string[]
  quizQuestions: PackageQuizQuestion[]
  bayelsaMarketNote: string
}

export type VideoProductionPackage = VocationalProductionPackage

/**
 * Format a full Leadde.ai / Video Voiceover Script (English + Nigerian Pidgin + Scene Cues)
 * for one-click copying and MP4 video generation.
 */
export function formatLeaddeVoiceoverScript(pkg: VocationalProductionPackage): string {
  const lines: string[] = [
    `====================================================================`,
    `EDUMINDS VOCATIONAL VIDEO PRODUCTION & VOICEOVER SCRIPT (LEADDE.AI)`,
    `Course: ${pkg.courseTitle} (${pkg.category}) — Week ${pkg.weekNumber}`,
    `Lesson: ${pkg.lessonTitle}`,
    `Format: ${pkg.videoSpecs.resolution} | ${pkg.videoSpecs.codec} | ${pkg.videoSpecs.audio}`,
    `====================================================================`,
    ``,
    `[VEO / AI VIDEO PROMPT]`,
    pkg.veoPrompt,
    ``,
  ]

  for (const scene of pkg.scenes) {
    lines.push(
      `--------------------------------------------------------------------`,
      `SCENE ${scene.sceneNumber} (${scene.timestamp}) — ${scene.shotType}`,
      `Visual Direction: ${scene.visualDirection}`,
      `On-Screen Callout: ${scene.onScreenCallout}`,
      ``,
      `[Voiceover - English (EN)]:`,
      `"${scene.narrationScriptEn}"`,
      ``,
      `[Voiceover - Nigerian Pidgin (PCM)]:`,
      `"${scene.narrationScriptPidgin}"`,
      ``
    )
  }

  lines.push(
    `--------------------------------------------------------------------`,
    `[SAFETY PROTOCOL SOP]`,
    pkg.safetyProtocolSop,
    ``,
    `[TECHNICAL CRAFTSMANSHIP & HYGIENE STANDARD]`,
    pkg.bayelsaMarketNote
  )

  return lines.join('\n')
}

export const INITIAL_VOCATIONAL_VIDEO_PACKAGES: VocationalProductionPackage[] = [
  {
    packageId: 'pkg-barbing-w1',
    trackSlug: 'barbing',
    courseTitle: 'Professional Barbing & Modern Grooming',
    category: 'Personal Services',
    weekNumber: 1,
    lessonTitle: 'Week 1: Hospital-Grade Clipper Sanitation, Zero-Gap Calibration & Bald Fade Foundations',
    targetDuration: '12:00 (1080p @ 30fps)',
    videoSpecs: {
      resolution: '1920x1080 (1080p @ 30fps)',
      codec: 'H.264 High Profile 4.1 (+faststart)',
      audio: 'AAC Stereo 48kHz (-14 LUFS)',
      container: 'MP4 (HTML5 Progressive / HLS)',
    },
    learningObjectives: [
      'Execute the 5-step hospital-grade clipper and shear disinfection cycle using Barbicide and 5-in-1 spray.',
      'Align and calibrate adjustable clipper blades to a safe surgical zero-gap without skin biting.',
      'Establish a clean, symmetrical first bald guideline and blend the transition using lever control.',
    ],
    toolsAndMaterials: [
      'Cordless adjustable fade clipper & detail trimmer',
      'Immersion jar with hospital-grade Barbicide solution',
      '5-in-1 cooling/disinfectant spray & clipper blade oil',
      'Phillips screwdriver for blade alignment',
      'Clean neck strips, barber cape, and fade brush',
    ],
    safetyProtocolSop:
      'SOP-BARB-01: Never apply an unsterilized blade to client skin. Always test zero-gapped trimmers on your inner forearm before touching the client hairline or nape.',
    scenes: [
      {
        sceneNumber: 1,
        timestamp: '00:00 - 02:15',
        shotType: 'Macro Top-Down Workbench Shot',
        visualDirection:
          'Close-up of barber station in Yenagoa studio. Instructor brushes hair debris from clipper teeth, sprays 5-in-1 disinfectant from 15cm away, and submerges combs in blue Barbicide jar.',
        narrationScriptEn:
          'Welcome to EduMinds Professional Barbing. Before any fade begins, client safety comes first. Brush away loose hair, apply 5-in-1 disinfectant spray, and immerse non-porous combs in Barbicide for a full 10 minutes.',
        narrationScriptPidgin:
          'Welcome to EduMinds Barbing Workshop. Before you touch customer head, clean work na number one. Brush comot hair from clipper teeth, spray your 5-in-1 disinfectant, come soak your comb inside Barbicide for ten minutes.',
        onScreenCallout: 'STEP 1: 10-Minute Barbicide Immersion & 5-in-1 Spray',
      },
      {
        sceneNumber: 2,
        timestamp: '02:15 - 06:30',
        shotType: 'Extreme Macro Side-Profile Blade Shot',
        visualDirection:
          'Split-screen diagram and live macro lens showing the cutting blade teeth positioned 0.2mm behind the stationary guard blade while tightening the two housing screws.',
        narrationScriptEn:
          'Loosen the two back screws slightly. Push the moving cutting blade close to the top edge of the still blade, ensuring the moving teeth stay 0.2 millimeters behind the guard edge so you never cut the client.',
        narrationScriptPidgin:
          'Loose the two screw for back small. Push the blade wey dey move near the top edge, make sure say e stay 0.2 millimeter behind the flat blade so e no go bite customer skin.',
        onScreenCallout: 'CLEARANCE TOLERANCE: 0.2mm Setback + 3 Drops Clipper Oil',
      },
      {
        sceneNumber: 3,
        timestamp: '06:30 - 12:00',
        shotType: '45-Degree Over-the-Shoulder Live Model Shot',
        visualDirection:
          'Instructor sets the first bald guideline 1 inch above the ear arch, opens the taper lever halfway, and uses a C-scoop flicking motion upward.',
        narrationScriptEn:
          'With the lever closed, set your symmetrical base guideline around the head. Open the lever fully to create a half-inch transition band, then close it halfway and use a C-scoop wrist motion to erase the line.',
        narrationScriptPidgin:
          'Close your lever take draw correct guideline round the head. Open am full take climb half-inch, come put am for middle use C-scoop hand movement wipe the line comot clean.',
        onScreenCallout: 'TECHNIQUE: C-Scoop Flicking Motion (Lever Closed → Half → Open)',
      },
    ],
    veoPrompt:
      'Cinematic 1080p instructional vocational training video in a modern Nigerian barber studio in Yenagoa. Macro shot of a master barber disinfecting gold cordless clippers, oiling the blade with 3 drops, and executing a precision skin fade with a C-scoop motion under warm studio lighting.',
    practicalChecklist: [
      'Disinfect clipper blades and submerge combs in Barbicide for 10 minutes',
      'Calibrate blade gap to 0.2mm clearance and apply 3 drops of clipper oil',
      'Perform forearm bite-test and execute symmetrical C-scoop guideline blend',
    ],
    quizQuestions: [
      {
        id: 'barb-w1-q1',
        question: 'How long must non-porous barber combs and shears be submerged in hospital-grade Barbicide solution for complete disinfection?',
        options: [
          '10 full minutes after brushing away hair debris',
          '30 seconds of quick dipping',
          'Only wiped with a dry towel between clients',
          '2 hours in plain tap water',
        ],
        correctIndex: 0,
        explanation: 'Hospital-grade Barbicide requires a full 10-minute contact immersion time on clean tools to eliminate fungal, bacterial, and viral pathogens.',
      },
      {
        id: 'barb-w1-q2',
        question: 'When calibrating a clipper blade for a safe surgical zero-gap, what is the required setback clearance between the moving cutting teeth and the stationary guard edge?',
        options: [
          '0.2 mm behind the stationary guard blade edge',
          '1.5 mm protruding past the stationary blade',
          '3.0 mm gap on the left side only',
          'Flush and overlapping the stationary guard edge',
        ],
        correctIndex: 0,
        explanation: 'Keeping the moving cutting blade 0.2 mm behind the stationary guard blade prevents skin biting or nicks while delivering a crisp zero-gap cut.',
      },
      {
        id: 'barb-w1-q3',
        question: 'How many drops of clipper blade oil should be applied across the teeth and heel rails after disinfecting and aligning the blade?',
        options: [
          '3 drops across the teeth and 1 drop on each side rail with the motor running',
          'No oil is needed if 5-in-1 spray was used',
          'Half a bottle of heavy automotive grease',
          'Water droplets to cool the metal',
        ],
        correctIndex: 0,
        explanation: 'Applying 3 drops across the blade teeth (plus side rails) reduces friction, lowers blade heat, and prevents premature motor wear.',
      },
      {
        id: 'barb-w1-q4',
        question: 'Which lever position and wrist technique are used to erase the transition line between a closed-lever bald guideline and an open-lever band?',
        options: [
          'Taper lever halfway open using an upward C-scoop flicking wrist motion',
          'Taper lever fully closed digging straight into the scalp at 90 degrees',
          'Removing the stationary blade while the clipper is running',
          'Pressing hard downward against the grain without moving the lever',
        ],
        correctIndex: 0,
        explanation: 'Setting the taper lever halfway open and using a C-scoop flicking motion feathers the hair graduate smoothly without creating a new harsh line.',
      },
      {
        id: 'barb-w1-q5',
        question: 'Why must a professional barber perform an inner-forearm bite-test and keep disinfected tools in a closed UV or covered clean-zone tray in humid climates?',
        options: [
          'To confirm zero skin-scratching before client contact and prevent tropical humidity corrosion or airborne re-contamination',
          'To warm up the clipper motor before submerging it in tap water',
          'Because blade alignment and clean storage have no effect on client scalp safety',
          'To dull the cutting teeth before fading',
        ],
        correctIndex: 0,
        explanation: 'Testing zero-gapped blades on the inner forearm verifies epidermal safety, while dry covered storage prevents moisture oxidation and microbial re-contamination.',
      },
    ],
    bayelsaMarketNote:
      'Consistent 10-minute Barbicide immersion, 0.2mm blade clearance calibration, and dry corrosion-free tool storage protect client scalp health and preserve clipper motor longevity in humid coastal workshops.',
  },
  {
    packageId: 'pkg-solar-w1',
    trackSlug: 'solar',
    courseTitle: 'Solar Energy & Hybrid Inverter Installation',
    category: 'Energy',
    weekNumber: 1,
    lessonTitle: 'Week 1: Daily Watt-Hour Load Auditing, MPPT Sizing & 48V LiFePO4 Battery Bank Wiring',
    targetDuration: '14:30 (1080p @ 30fps)',
    videoSpecs: {
      resolution: '1920x1080 (1080p @ 30fps)',
      codec: 'H.264 High Profile 4.1 (+faststart)',
      audio: 'AAC Stereo 48kHz (-14 LUFS)',
      container: 'MP4 (HTML5 Progressive / HLS)',
    },
    learningObjectives: [
      'Audit household and small-business AC appliances to calculate total Daily Watt-Hours (Wh/day) and peak surge load.',
      'Size a 48V LiFePO4 battery bank with 80% Depth of Discharge (DoD) and match PV array open-circuit voltage (Voc) to MPPT limits.',
      'Wire DC MCCB breakers, surge protection devices (SPD), and battery busbars following strict polarity and torque specs.',
    ],
    toolsAndMaterials: [
      'True-RMS AC/DC Digital Clamp Multimeter (1000V DC rated)',
      '5kVA 48V Hybrid Pure Sine Wave Inverter & 100A MPPT Controller',
      '48V 100Ah LiFePO4 Rack Battery & 35mm² pure copper DC cables',
      '125A DC MCCB Battery Breaker, DC Surge Arrestor (SPD), and MC4 crimper',
      'Insulated 1000V VDE torque screwdriver set & safety gloves',
    ],
    safetyProtocolSop:
      'SOP-SOLAR-01: Always verify 0V with a DC multimeter before touching busbars. Cover solar panels or open the PV isolator breaker before terminating MC4 connectors—DC arcs do not self-extinguish.',
    scenes: [
      {
        sceneNumber: 1,
        timestamp: '00:00 - 03:30',
        shotType: 'Interactive Whiteboard & Clamp Meter Demonstration',
        visualDirection:
          'Instructor measures running current of a freezer and ceiling fans with a clamp meter, then writes the Wh/day formula on screen with animated graphic overlays.',
        narrationScriptEn:
          'Every reliable solar installation starts with an accurate load audit. Multiply each appliance wattage by its daily runtime hours. For a 3,200 Watt-hour daily load, we add a 25% system loss buffer to size our battery and PV array.',
        narrationScriptPidgin:
          'Every correct solar work dey start with load audit. Multiply the watt of each appliance by how many hour e dey work per day. If house dey use 3,200 Watt-hour, add 25 percent extra so battery no go die for night.',
        onScreenCallout: 'FORMULA: Total Wh/day × 1.25 ÷ (48V × 0.80 DoD) = Required Battery Ah',
      },
      {
        sceneNumber: 2,
        timestamp: '03:30 - 09:00',
        shotType: 'Close-Up Distribution Board & Busbar Wiring',
        visualDirection:
          'Camera focuses on crimping 35mm² copper lugs and torquing connections onto the 125A DC MCCB breaker between the 48V LiFePO4 battery and hybrid inverter.',
        narrationScriptEn:
          'Keep your DC battery cables under 1.5 meters using 35-millimeter-squared pure copper wire. Crimp the lugs tightly and install a 125-Amp DC breaker on the positive line before connecting to the inverter busbar.',
        narrationScriptPidgin:
          'Make sure say your battery cable no pass 1.5 meter and na original 35mm pure copper wire. Crimp the lug tight well-well because loose wire dey cause fire, come put 125-Amp DC breaker for positive line.',
        onScreenCallout: 'TORQUE & CABLE SPEC: 35mm² Copper + 125A DC MCCB Breaker',
      },
      {
        sceneNumber: 3,
        timestamp: '09:00 - 14:30',
        shotType: 'Commissioning & Multimeter Live Polarity Check',
        visualDirection:
          'Instructor probes PV+ and PV- terminals at the DC combiner box showing 185V DC, switches on battery breaker first, then PV breaker, and configures LiFePO4 bulk charge voltage (56.4V) on the LCD.',
        narrationScriptEn:
          'Always power up in sequence: turn on the 48V battery breaker first so the MPPT logic boots safely, verify PV polarity with your multimeter, and then engage the solar array breaker.',
        narrationScriptPidgin:
          'Follow the normal arrangement when you wan on am: on the 48V battery breaker first make the inverter brain wake up, check your solar wire positive and negative with meter, before you on the solar breaker.',
        onScreenCallout: 'BOOT SEQUENCE: 1. Battery Breaker ON → 2. Verify PV Polarity → 3. PV Breaker ON',
      },
    ],
    veoPrompt:
      'High-definition 1080p technical training video inside a clean solar engineering workshop in Bayelsa, Nigeria. An electrical engineer in insulated gloves uses a digital clamp multimeter to test a 48V LiFePO4 lithium battery bank wired to a 5kVA hybrid solar inverter with neat copper conduits.',
    practicalChecklist: [
      'Complete daily Watt-Hour (Wh) load audit sheet including 1.25x safety factor',
      'Verify PV string Open-Circuit Voltage (Voc) and polarity using a 1000V DC multimeter',
      'Terminate 35mm² battery cables through a 125A DC MCCB and boot Battery before PV',
    ],
    quizQuestions: [
      {
        id: 'solar-w1-q1',
        question: 'When calculating required battery capacity from a client’s 3,200 Wh/day appliance load audit, why do we multiply by a 1.25x buffer factor?',
        options: [
          'To account for inverter conversion efficiency, wiring losses, and battery reserve margin',
          'To reduce the number of solar panels needed on the roof',
          'Because AC appliances consume zero power at night',
          'To bypass the MPPT charge controller entirely',
        ],
        correctIndex: 0,
        explanation: 'A 25% (1.25x) system loss buffer compensates for DC-to-AC inverter conversion losses, cable resistance, and battery aging.',
      },
      {
        id: 'solar-w1-q2',
        question: 'What cable cross-section and protective breaker rating are required between a 48V LiFePO4 battery bank and a 5kVA hybrid inverter?',
        options: [
          '35 mm² pure copper DC cable (under 1.5m) protected by a 125A DC MCCB breaker',
          '1.5 mm² lighting wire with no breaker',
          'Aluminum coaxial TV cable connected directly to AC mains',
          '2.5 mm² flexible cord with a 10A AC wall switch',
        ],
        correctIndex: 0,
        explanation: 'A 5kVA 48V inverter draws over 100A DC under full load, requiring 35 mm² pure copper cables and a 125A DC-rated MCCB breaker to prevent overheating and DC arc fires.',
      },
      {
        id: 'solar-w1-q3',
        question: 'What is the mandatory safe commissioning boot sequence when powering up a hybrid solar inverter system?',
        options: [
          '1. Turn ON 48V Battery Breaker first → 2. Verify PV polarity with multimeter → 3. Turn ON PV Solar Breaker',
          '1. Turn ON PV Solar Breaker first with battery disconnected → 2. Connect bare battery wires live',
          '1. Turn ON AC output load first → 2. Short-circuit the MPPT terminals',
          'Connect solar panels directly to the AC distribution board',
        ],
        correctIndex: 0,
        explanation: 'Booting the 48V battery bank first stabilizes the MPPT controller logic and system voltage recognition before high-voltage PV solar power is introduced.',
      },
      {
        id: 'solar-w1-q4',
        question: 'Why must you never unplug MC4 solar connectors under live load without first opening the PV isolator breaker?',
        options: [
          'High-voltage DC current has no zero-crossing point and creates a sustained, non-self-extinguishing plasma arc',
          'MC4 connectors only carry 1.5V and cannot spark',
          'Unplugging under load increases solar panel efficiency',
          'It resets the battery Depth of Discharge to 100%',
        ],
        correctIndex: 0,
        explanation: 'Unlike AC power, high-voltage DC strings do not cross zero volts, meaning unplugging live MC4 connectors draws a dangerous arc that can melt connectors and start a roof fire.',
      },
      {
        id: 'solar-w1-q5',
        question: 'Using the formula (Total Wh/day × 1.25) ÷ (48V × 0.80 DoD), approximately how many Amp-hours (Ah) at 48V are needed for a 3,200 Wh/day load?',
        options: [
          'Approximately 104 Ah (satisfied by a 48V 100Ah–150Ah LiFePO4 battery bank)',
          '12 Ah at 12V',
          '1,500 Ah at 240V',
          '5 Ah motorcycle battery',
        ],
        correctIndex: 0,
        explanation: '3,200 Wh × 1.25 = 4,000 Wh; divided by (48V × 0.80 DoD = 38.4) equals 104.17 Ah at 48V.',
      },
    ],
    bayelsaMarketNote:
      'Properly torqued 35mm² pure copper battery lugs, 125A DC MCCB overcurrent protection, and moisture-sealed combiner boxes prevent high-resistance heating and ensure reliable 24/7 clean power.',
  },
  {
    packageId: 'pkg-catering-w1',
    trackSlug: 'catering',
    courseTitle: 'Professional Catering & Commercial Culinary Arts',
    category: 'Hospitality',
    weekNumber: 1,
    lessonTitle: 'Week 1: HACCP Food Safety, Commercial Knife Precision & 100-Cover Party Jollof Scaling',
    targetDuration: '13:15 (1080p @ 30fps)',
    videoSpecs: {
      resolution: '1920x1080 (1080p @ 30fps)',
      codec: 'H.264 High Profile 4.1 (+faststart)',
      audio: 'AAC Stereo 48kHz (-14 LUFS)',
      container: 'MP4 (HTML5 Progressive / HLS)',
    },
    learningObjectives: [
      'Enforce HACCP temperature danger zone rules (5°C to 60°C) and color-coded chopping board cross-contamination prevention.',
      'Master the chef claw grip and execute uniform 3mm julienne and brunoise knife cuts.',
      'Scale smoky Nigerian Party Jollof Rice and Niger Delta Banga/Seafood base ratios for a 100-guest commercial banquet.',
    ],
    toolsAndMaterials: [
      '8-inch forged German/Japanese chef knife & honing steel',
      'HACCP color-coded HDPE chopping boards (Red, Green, Blue, Yellow)',
      'Digital instant-read food probe thermometer',
      'Heavy-gauge commercial stainless steel stockpot & perforated steamer pans',
      'Measured tomato-tatashe-shombo roasted puree, long-grain parboiled rice, and aromatics',
    ],
    safetyProtocolSop:
      'SOP-CAT-01: Sanitize prep tables with 200ppm food-grade chlorine solution. Never use the same board for raw poultry/seafood and ready-to-eat garnishes. Hot holding must stay at or above 63°C.',
    scenes: [
      {
        sceneNumber: 1,
        timestamp: '00:00 - 03:45',
        shotType: 'Overhead Commercial Prep Station Shot',
        visualDirection:
          'Chef demonstrates the 4 color-coded boards (Red for meat, Blue for Bayelsa fresh fish/seafood, Yellow for poultry, Green for vegetables) and tests chicken core temp at 75°C with a digital thermometer.',
        narrationScriptEn:
          'In commercial catering, food safety protects your guests and your brand. Keep cold foods below 5 degrees Celsius and hot banquet chafing dishes above 63 degrees. Use dedicated color-coded boards to eliminate cross-contamination.',
        narrationScriptPidgin:
          'For big catering business, clean food safety na im dey protect your customers and your name. Cold food must stay under 5 degrees, and hot party food inside warmer must pass 63 degrees. Use different color chopping board for fish, meat, and vegetable.',
        onScreenCallout: 'HACCP RULE: Danger Zone 5°C–60°C | Poultry Core Temp ≥ 75°C',
      },
      {
        sceneNumber: 2,
        timestamp: '03:45 - 07:30',
        shotType: '45-Degree Macro Knife Technique Shot',
        visualDirection:
          'Close-up of guide hand curled in a protective "claw grip" while the 8-inch chef knife glides in a smooth forward rolling motion to produce uniform 3mm cubes.',
        narrationScriptEn:
          'Pinch the blade bolster with your thumb and index finger, curl your guide-hand fingertips inward into a claw, and use a smooth rocking motion so every dice cooks at the exact same rate.',
        narrationScriptPidgin:
          'Hold the knife base firm with your thumb and first finger, bend your second hand finger enter inside like crab claw make knife no cut you, come slice am equal-equal so everything go done together.',
        onScreenCallout: 'KNIFE MASTERY: Pinch Grip + Protective Claw Guide Hand',
      },
      {
        sceneNumber: 3,
        timestamp: '07:30 - 13:15',
        shotType: 'Commercial Stove & Steam-Lock Banquet Pot Shot',
        visualDirection:
          'Chef reduces roasted red bell pepper (tatashe), plum tomato, and habanero base in infused onion oil, folds in washed parboiled rice at a 1:1.25 stock-to-rice volume ratio, and seals the rim with foil for steam cooking.',
        narrationScriptEn:
          'To scale Party Jollof for 100 guests without mushy grain, fry your reduced tatashe-tomato paste until the oil separates, use a strict 1-to-1.25 stock-to-rice ratio, and seal the lid tight so steam—not excess water—cooks the grain.',
        narrationScriptPidgin:
          'When you dey cook Party Jollof for 100 people make e no soak water, fry your tatashe and tomato paste sotey oil float for top, use 1 cup stock to 1 cup rice ratio, come cover the pot tight with foil make hot steam cook am.',
        onScreenCallout: '100-COVER SCALING: 12.5kg Rice | 1:1.25 Stock Ratio | Foil Steam-Lock',
      },
    ],
    veoPrompt:
      'Cinematic 1080p culinary instructional video in a gleaming stainless-steel commercial kitchen in Nigeria. A professional chef in a crisp white jacket demonstrates precision claw-grip knife cuts on a green HACCP board and seals a large commercial pot of vibrant smoky Nigerian Jollof rice.',
    practicalChecklist: [
      'Set up HACCP color-coded boards and calibrate digital probe thermometer',
      'Demonstrate pinch grip + claw grip to cut 200g of uniform 3mm brunoise aromatics',
      'Calculate 100-cover Jollof ingredient weights and execute the 1:1.25 steam-lock method',
    ],
    quizQuestions: [
      {
        id: 'cat-w1-q1',
        question: 'Under HACCP commercial catering standards, what is the Temperature Danger Zone where bacteria multiply rapidly, and what minimum temperature is required for hot holding?',
        options: [
          'Danger Zone: 5°C–60°C | Hot banquet holding: ≥ 63°C (Poultry core ≥ 75°C)',
          'Danger Zone: -18°C–0°C | Hot holding: 25°C',
          'Danger Zone: 100°C–150°C | Hot holding: 15°C',
          'Temperature control is only needed for desserts',
        ],
        correctIndex: 0,
        explanation: 'Pathogens multiply fastest between 5°C and 60°C. Cold storage must be <5°C, hot holding in chafing dishes ≥63°C, and cooked poultry must reach ≥75°C internally.',
      },
      {
        id: 'cat-w1-q2',
        question: 'Which HACCP color-coded chopping boards must be used for raw fresh fish/seafood versus washed vegetables to prevent cross-contamination?',
        options: [
          'Blue board for raw fish/seafood and Green board for washed vegetables/fruits',
          'Red board for everything in the kitchen',
          'Yellow board for vegetables and Green board for raw chicken',
          'Wooden unsealed board for both raw poultry and ready-to-eat salad',
        ],
        correctIndex: 0,
        explanation: 'Standard HACCP color coding assigns Blue to raw fish/seafood, Yellow to raw poultry, Red to raw red meat, and Green to fresh vegetables/fruits.',
      },
      {
        id: 'cat-w1-q3',
        question: 'How does the protective "claw grip" paired with a blade bolster "pinch grip" improve commercial kitchen prep?',
        options: [
          'Fingertips curl inward away from the blade edge while knuckles guide uniform 3mm cuts for even cooking',
          'Fingers are spread flat in front of the knife edge',
          'Holding the knife by the tip of the blade',
          'Chopping with eyes closed at maximum speed',
        ],
        correctIndex: 0,
        explanation: 'Curling the guide-hand fingertips inward into a claw keeps soft tissue behind the knuckle plane while the pinch grip controls blade balance.',
      },
      {
        id: 'cat-w1-q4',
        question: 'When scaling smoky Nigerian Party Jollof Rice for 100 banquet covers (12.5 kg long-grain parboiled rice), what stock-to-rice ratio and cooking method prevent soggy, mushy rice?',
        options: [
          '1 : 1.25 stock-to-rice volume ratio with a tight aluminum foil rim seal so trapped steam cooks the grain',
          '4 : 1 water-to-rice ratio boiled uncovered on high heat with continuous stirring',
          'Adding raw un-fried tomato juice directly to dry unwashed rice',
          'Soaking the cooked rice in cold water before serving',
        ],
        correctIndex: 0,
        explanation: 'Frying the tatashe-tomato base until oil separates and using a 1:1.25 liquid ratio under a foil steam-lock cooks parboiled rice through vapor pressure rather than excess water.',
      },
      {
        id: 'cat-w1-q5',
        question: 'What chlorine sanitizer concentration is required by SOP-CAT-01 for disinfecting stainless-steel commercial prep tables before service?',
        options: [
          '200 ppm food-grade chlorine sanitizer solution',
          'Undiluted engine degreaser',
          'Plain warm water without soap or sanitizer',
          '5,000 ppm industrial bleach poured directly onto food',
        ],
        correctIndex: 0,
        explanation: 'A 200 ppm food-grade chlorine solution effectively sanitizes food-contact surfaces without leaving toxic chemical residue.',
      },
    ],
    bayelsaMarketNote:
      'Strict HACCP temperature monitoring (cold <5°C, hot holding ≥63°C), dedicated color-coded prep boards, and foil steam-lock moisture control ensure consistent food safety and uniform grain texture.',
  },
]

/**
 * Bespoke, authentic technical Week 2–8 blueprints for Barbing & Modern Grooming
 * (Cranium topography & 4C shrinkage, Electromagnetic/Rotary 0.5mm blade tuning,
 * Low/Mid/High Fade guard progression, Scissor-over-comb 45° shear mechanics,
 * 30° Straight Razor & Three-Point Skin Stretch, Airbrush/Keratin fibers & Curl Sponging,
 * and Barbershop Hygiene Operations, Client Consultation & Workshop Standards).
 */
const BARBING_WEEKS_2_TO_8_BLUEPRINTS: Record<
  number,
  {
    weekTitle: string
    sop: string
    learningObjectives: string[]
    toolsAndMaterials: string[]
    practicalChecklist: string[]
    scenes: VideoSceneShot[]
    veoPrompt: string
    bayelsaInsight: string
    extraQuizQuestion: PackageQuizQuestion
  }
> = {
  2: {
    weekTitle: 'Scalp Anatomy, Hair Follicle Dynamics & 4C Texture Analysis',
    sop: 'SOP-BARB-02: Perform a 60-second visual and tactile cranial audit under direct LED lighting to map the Occipital Bone, Parietal Ridge, and Crown Vortex before touching clippers to the scalp. Never shave against the grain on the lower neckline of clients prone to Pseudofolliculitis Barbae.',
    learningObjectives: [
      'Locate and palpate the Occipital Bone, Parietal Ridge, Apex, and Temple Peaks to anchor symmetrical fade guidelines.',
      'Analyze coiled 4C hair follicle growth angles and account for 40%–70% curl shrinkage through dry Afro-pick stretching before cutting.',
      'Map the spiral Crown Vortex (cowlick) and prevent Pseudofolliculitis Barbae (razor bumps) using directional grain cutting.',
    ],
    toolsAndMaterials: [
      'High-CRI LED overhead inspection lamp & magnifying scalp mirror',
      'Carbon-fiber Afro lifting pick & wide-tooth detangling comb',
      'Warm damp microfiber towel & alcohol-free scalp conditioning sheen',
      'Anatomical cranial landmark mannequin head (Occipital & Parietal markers)',
      'Disposable gloves for preliminary scalp health & folliculitis screening',
    ],
    practicalChecklist: [
      'Palpate the Occipital Bone and Parietal Ridge to map the client cranial transition zones',
      'Comb and stretch dry 4C coils with an Afro pick to measure 40%–70% shrinkage and crown vortex direction',
      'Screen the nape and jawline for keloids or Pseudofolliculitis Barbae before selecting cutting grain direction',
    ],
    scenes: [
      {
        sceneNumber: 1,
        timestamp: '00:00 - 03:45',
        shotType: 'Macro 3D Cranial Landmark Palpation Shot',
        visualDirection:
          'Instructor places thumb on the protruding Occipital Bone at the base of the skull and traces the Parietal Ridge horizontally toward the temples on a live model in the Yenagoa studio.',
        narrationScriptEn:
          'Welcome to Week 2: Scalp Anatomy and 4C Texture Analysis. Every great haircut is built on bone structure. Locate the occipital bone at the back of the skull and trace the parietal ridge along the side—this ridge is where your fade wall transitions into the crown bulk.',
        narrationScriptPidgin:
          'Welcome to Week 2: Head Anatomy and 4C Hair Work. Correct haircut dey follow head bone. Touch that bone wey comot for back head wey dem dey call Occipital Bone, come trace the Parietal Ridge for corner—na there your fade go join the top hair.',
        onScreenCallout: 'CRANIAL MAP: Occipital Bone Anchor + Parietal Ridge Weight Line',
      },
      {
        sceneNumber: 2,
        timestamp: '03:45 - 08:15',
        shotType: 'Extreme Close-Up 4C Coil Shrinkage & Crown Vortex Shot',
        visualDirection:
          'Split-screen macro lens showing tight 4C zig-zag coils lifted with a carbon Afro pick, illustrating 40% to 70% curl shrinkage and radial combing around the spiral crown cowlick.',
        narrationScriptEn:
          'Nigerian 4C hair experiences 40 to 70 percent shrinkage when dry. Always lift and stretch the coils with an Afro pick before setting your guard length, and comb strictly in the clockwise or counter-clockwise direction of the crown vortex so you never gouge a bald patch.',
        narrationScriptPidgin:
          'Our 4C coiled hair dey shrink 40 to 70 percent when e dry. Make sure say you use Afro comb pick am stretch am well before you cut, and follow how the center crown swirl dey turn so clipper no go chop hole for middle head.',
        onScreenCallout: '4C DYNAMICS: 40%–70% Coil Shrinkage + Radial Crown Vortex Combing',
      },
      {
        sceneNumber: 3,
        timestamp: '08:15 - 12:30',
        shotType: 'Nape Follicle Angle & Anti-Bump Consultation Shot',
        visualDirection:
          'Instructor inspects the lower nape and beard line under LED light, demonstrating with-the-grain (WTG) bulk reduction to prevent curved 4C tips from re-entering the epidermis.',
        narrationScriptEn:
          'Elliptical 4C follicles grow at sharp angles to the skin. When cutting sensitive necklines, cut with the grain rather than digging against the grain—this prevents sharp curved hair tips from curling back into the skin and causing shaving bumps.',
        narrationScriptPidgin:
          '4C hair root dey bend near skin. For person wey dey quick get bump for back neck, follow the way the hair take lie down cut am—no scrape am against the grain make the sharp hair tip no curve enter skin cause bump.',
        onScreenCallout: 'SOP-BARB-02: Prevent Pseudofolliculitis Barbae (Cut With-The-Grain on Sensitive Napes)',
      },
    ],
    veoPrompt:
      'Cinematic 1080p barbershop instructional video in Yenagoa, Nigeria. Macro shot of a master barber palpating the occipital bone and parietal ridge on a client with dense 4C coiled hair, stretching the crown vortex with a carbon Afro pick under studio LED lighting.',
    bayelsaInsight:
      'Pseudofolliculitis Barbae (razor bumps) is prevented by mapping 4C follicle exit angles under direct LED illumination, stretching dry coils gently with a carbon pick, and cutting with the grain on sensitive nape zones.',
    extraQuizQuestion: {
      id: 'barb-w2-q5',
      question: 'According to SOP-BARB-02, why must a barber palpate the Occipital Bone and inspect the scalp under direct LED lighting before starting a cut?',
      options: [
        'To map cranial drop/flat spots, identify moles or keloids, and anchor fade guidelines to the client’s bone geometry',
        'To heat up the client’s scalp before applying bleach',
        'Because clippers only work under LED lighting',
        'To shave the crown completely bald on every client',
      ],
      correctIndex: 0,
      explanation: 'A 60-second cranial and scalp audit identifies occipital protrusions, parietal ridges, cowlick swirls, and sensitive skin bumps before any blade touches the head.',
    },
  },
  3: {
    weekTitle: 'Clipper Anatomy, Electromagnetic Motors & Guard Calibration',
    sop: 'SOP-BARB-03: Disconnect power before loosening blade housing screws. Align moving cutting teeth 0.3mm–0.5mm behind the stationary guard blade edge with strictly parallel tines, and perform an inner-wrist glide test before client contact.',
    learningObjectives: [
      'Differentiate Electromagnetic (7,200 SPM high-speed dry tapering), Rotary (constant high-torque wet/coarse bulk), and Pivot motor clippers.',
      'Execute surgical 0.3mm–0.5mm zero-gap blade alignment ensuring zero moving-blade overhang and parallel tooth geometry.',
      'Master the taper lever micro-graduation range (0.5mm closed #000 to 2.4mm open #1/2) and magnetic guard numbering intervals.',
    ],
    toolsAndMaterials: [
      'Electromagnetic taper clipper (7,200 SPM) & Cordless Rotary fade clipper',
      'Precision #2 Phillips alignment screwdriver & blade alignment magnifier',
      'Full magnetic guard system (#0.5 / 1.5mm, #1 / 3mm, #1.5 / 4.5mm, #2 / 6mm, #3 / 10mm, #4 / 13mm)',
      ' Brass tooth-cleaning brush, 5-in-1 coolant spray, and synthetic clipper blade oil',
      '240V AC voltage stabilizer for tuning electromagnetic power screws',
    ],
    practicalChecklist: [
      'Disassemble stationary and moving blades, clean hair carbon buildup, and inspect tines for chips',
      'Calibrate moving blade to a 0.3mm–0.5mm parallel setback behind the stationary guard and torque screws evenly',
      'Tune electromagnetic power screw for stable 240V operation and pass the inner-forearm zero-bite skin test',
    ],
    scenes: [
      {
        sceneNumber: 1,
        timestamp: '00:00 - 04:00',
        shotType: 'Macro Side-by-Side Motor Teardown & Comparison Shot',
        visualDirection:
          'Open-chassis comparison of an Electromagnetic vibrating armature clipper beside a high-torque Cordless Rotary motor clipper on a technician mat.',
        narrationScriptEn:
          'Welcome to Week 3: Clipper Anatomy and Guard Calibration. Electromagnetic motors run at 7,200 strokes per minute for crisp dry tapering, while rotary motors deliver high torque that powers through thick 4C bulk without bogging down.',
        narrationScriptPidgin:
          'Welcome to Week 3: Clipper Engine and Blade Setting. Electromagnetic clipper dey vibrates fast-fast at 7,200 strokes per minute for clean dry shading, while rotary motor get heavy power wey dey clear thick 4C hair without slowing down.',
        onScreenCallout: 'MOTOR PHYSICS: Electromagnetic (7,200 SPM Speed) vs. Rotary (High-Torque Bulk)',
      },
      {
        sceneNumber: 2,
        timestamp: '04:00 - 08:45',
        shotType: 'Extreme Macro Blade Setback & Parallel Screw Torque Shot',
        visualDirection:
          'Macro lens showing the two rear housing screws loosened 1.5 turns, moving teeth set 0.3mm–0.5mm behind the static blade edge, and alternate screw tightening.',
        narrationScriptEn:
          'Loosen both blade screws 1.5 turns. Position the moving teeth 0.3 to 0.5 millimeters behind the stationary blade—never let the moving teeth overhang. Hold the blade flat, tighten the left and right screws alternately so the gap stays parallel, and test on your inner wrist.',
        narrationScriptPidgin:
          'Loose the two back screw small. Set the teeth wey dey move make e stay 0.3 to 0.5 millimeter behind the flat blade—make e never pass the flat blade front! Tighten the two screw small-small turn-by-turn make one side no bend, come test am for your wrist skin.',
        onScreenCallout: 'SAFETY TOLERANCE: 0.3mm–0.5mm Parallel Setback + Inner-Wrist Glide Test',
      },
      {
        sceneNumber: 3,
        timestamp: '08:45 - 12:45',
        shotType: 'Taper Lever Travel & Power Screw Voltage Tuning Shot',
        visualDirection:
          'Instructor cycles the thumb taper lever from 0.5mm closed to 2.4mm open and adjusts the side power screw 1/4 turn counter-clockwise after chatter threshold.',
        narrationScriptEn:
          'Your thumb taper lever shifts the cutting length from 0.5 millimeters closed to 2.4 millimeters open without any guard. When local power fluctuates, turn the side power screw clockwise until it chatters, then back it off a quarter turn for quiet maximum torque.',
        narrationScriptPidgin:
          'That taper lever for side dey change blade cut from 0.5mm when e close reach 2.4mm when e open without comb guard. If light current change, turn the power screw until e make loud noise, come turn am back quarter-turn make e sound smooth with full power.',
        onScreenCallout: 'LEVER RANGE: 0.5mm (#000 Closed) → 2.4mm (#1/2 Open) + Power Screw Tuning',
      },
    ],
    veoPrompt:
      'High-definition 1080p technical barbing workshop video. Extreme macro shot of a master technician calibrating a gold zero-gap clipper blade to 0.4mm setback with a precision screwdriver, oiling the running teeth, and organizing numbered magnetic guards.',
    bayelsaInsight:
      'Voltage swings can cause electromagnetic clipper armatures to chatter; backing the side power screw off 1/4 turn from the chatter threshold and maintaining a 0.3mm–0.5mm parallel blade setback ensures cool, quiet, bite-free operation.',
    extraQuizQuestion: {
      id: 'barb-w3-q5',
      question: 'When voltage fluctuations cause an electromagnetic corded clipper to chatter loudly in a Bayelsa salon, how do you calibrate the side power tuning screw?',
      options: [
        'Turn clockwise until it chatters, then turn counter-clockwise 1/4 turn until it runs smoothly with full torque',
        'Remove the power screw completely and throw it away',
        'Pour water into the motor housing to cool the coil',
        'Overtighten the blade screws until the motor stops moving',
      ],
      correctIndex: 0,
      explanation: 'Backing the power screw off 1/4 turn from the magnetic chatter threshold balances armature stroke width against the local AC voltage supply.',
    },
  },
  4: {
    weekTitle: 'Tapering Mechanics, Low/Mid/High Fades & Guideline Blending',
    sop: 'SOP-BARB-04: Establish symmetrical baseline guidelines on both sides before blending. Use the C-scoop outward wrist flick and corner-blade detailing (outer 3–4 teeth) to erase weight lines, verifying gradient symmetry in the station mirror.',
    learningObjectives: [
      'Place accurate baseline anchors for Low Fades (1–2cm above ear, dipping below occipital), Mid Fades (temple peak), and High Fades (parietal crest).',
      'Execute the 4-Step Fade Formula: Bald Baseline → #1 Guard Open 1-inch band → Half-lever no-guard C-scoop → #0.5 Guard closed-to-open transition.',
      'Apply corner-blade detailing (outer 3–4 teeth) and 2-meter mirror reflection checks to eliminate dark shadow spots without gouging.',
    ],
    toolsAndMaterials: [
      'Cordless adjustable fade clipper with click-lever detents',
      'Half-guards (#0.5 / 1.5mm and #1.5 / 4.5mm) & standard #1 (3mm) and #2 (6mm) guards',
      'Boar-bristle fade brush for continuous follicle clearing between passes',
      'Detail trimmer for bottom bald zone clearing',
      'Dual-angle barbershop station wall mirror & hand check mirror',
    ],
    practicalChecklist: [
      'Set a symmetrical closed-lever bald baseline tailored to Low, Mid, or High fade placement',
      'Create a 1-inch open-lever guideline band and blend the transition using half-lever C-scoop flicks',
      'Bridge the #0.5 to #1.5 guard zones using corner-blade detailing and verify 2D gradient balance in the mirror',
    ],
    scenes: [
      {
        sceneNumber: 1,
        timestamp: '00:00 - 04:00',
        shotType: 'Profile Head Geometry Shot (Low vs. Mid vs. High Fade Placement)',
        visualDirection:
          'Animated laser guidelines overlay the model’s side profile showing Low Fade curving around the ear arch, Mid Fade at the temple peak, and High Fade near the parietal ridge.',
        narrationScriptEn:
          'Welcome to Week 4: The Flawless Fade and Taper Blueprint. Fade height changes the entire silhouette. A Low Fade hugs the ear arch and dips below the occipital bone, a Mid Fade starts at the temple peak, and a High Fade anchors near the upper parietal ridge.',
        narrationScriptPidgin:
          'Welcome to Week 4: How to Burst Clean Fade and Taper. Where you start your line na im dey show whether na Low, Mid, or High Fade. Low Fade dey curve near ear go under back bone, Mid Fade dey start for temple corner, and High Fade dey climb near top ridge.',
        onScreenCallout: 'FADE ARCHITECTURE: Low (Ear Arch) | Mid (Temple Peak) | High (Parietal Crest)',
      },
      {
        sceneNumber: 2,
        timestamp: '04:00 - 09:00',
        shotType: '45-Degree Close-Up Guard Stepping & C-Scoop Wrist Motion',
        visualDirection:
          'Instructor clears a 1-inch band with the #1 guard open, switches to the #0.5 guard halfway, and uses a rhythmic C-scoop wrist flick while brushing away cut hair with a boar fade brush.',
        narrationScriptEn:
          'Set your bald line with the lever closed, then open the lever to create your first half-inch band. Attach the #1 guard open for a one-inch band above it, then drop to the #0.5 guard and use an outward C-scoop wrist motion to erase the line seamlessly.',
        narrationScriptPidgin:
          'Use closed lever draw your clean bottom line, come open the lever climb half-inch. Put number 1 guard open take climb one inch, come use your half-guard (#0.5) with C-scoop hand flick wipe that middle line comot sotey e blend like smoke.',
        onScreenCallout: '4-STEP FORMULA: Closed Bald → Open Lever → #1 Open → #0.5 C-Scoop Blend',
      },
      {
        sceneNumber: 3,
        timestamp: '09:00 - 13:00',
        shotType: 'Over-the-Shoulder Mirror Reflection & Corner-Blade Detailing Shot',
        visualDirection:
          'Barber views the fade in the station wall mirror from 2 meters back, tilts the clipper to use only the outer 3 teeth on a dark spot, and feathers it out.',
        narrationScriptEn:
          'Never trust direct eye view alone—check your fade in the mirror reflection to spot 2D contrast shadows. Tilt your clipper and use only the outer 3 to 4 corner teeth to tap away dark spots without digging a hole into your gradient.',
        narrationScriptPidgin:
          'No just look the head direct—use your big wall mirror check the fade because mirror dey show any dark shadow quick-quick. Bend your clipper corner use only the last three teeth pick any dark spot comot gently.',
        onScreenCallout: 'DETAILING SOP: Outer 3–4 Teeth Corner Work + 2-Meter Mirror Reflection Audit',
      },
    ],
    veoPrompt:
      'Cinematic 1080p barbershop masterclass video in Yenagoa. Close-up of a master barber executing a blurry mid drop-fade on 4C hair using a gold cordless clipper, boar-bristle fade brush, and corner-blade detailing in front of a lit station mirror.',
    bayelsaInsight:
      'Continuous brushing with a boar-bristle fade brush after every two passes clears trapped 4C clippings from the scalp, allowing accurate corner-blade detailing and seamless 2-meter mirror gradient checks.',
    extraQuizQuestion: {
      id: 'barb-w4-q5',
      question: 'In the Universal 4-Step Fade Formula, which guard bridges and erases the demarcation line between an open-lever no-guard band (2.4mm) and a #1 open guard band (4.5mm)?',
      options: [
        'The #0.5 half-guard (1.5mm) adjusted from closed to halfway open with C-scoop strokes',
        'A #4 bulk guard (13mm) pushed downward',
        'A straight razor held at 90 degrees',
        'Unplugged clippers with no blade attached',
      ],
      correctIndex: 0,
      explanation: 'The #0.5 guard (1.5mm base + lever range) sits directly between the open no-guard blade and the #1 guard, seamlessly bridging the mid-tone transition.',
    },
  },
  5: {
    weekTitle: 'Scissor-Over-Comb, Texturizing & Sectioning Geometry',
    sop: 'SOP-BARB-05: Anchor the stationary shear blade with the ring finger and move ONLY the thumb blade. Angle the barber comb at 45° off the parietal ridge in continuous upward motion; if shears are dropped, step back and let them fall—never attempt to catch falling shears.',
    learningObjectives: [
      'Master the ergonomic Japanese shear grip: ring finger in finger hole, pinky on tang, index/middle stabilizing the spine, and isolated thumb lever action.',
      'Section the upper crown into 4 clean quadrants using duckbill clips and execute 45° scissor-over-comb parietal ridge blending.',
      'Use 28–32 tooth texturizing (thinning) shears mid-shaft to remove 20%–30% of crown bulk without leaving visible step marks.',
    ],
    toolsAndMaterials: [
      '6.5-inch Japanese 440C/VG10 convex-edge barber shears',
      '28–32 tooth V-groove texturizing / thinning shears',
      'Flat-top Carbon Scissor-Over-Comb barber comb & tapered detail comb',
      '4 sectioned duckbill hair clips & fine-mist water spray bottle',
      'Chamois shear wiping cloth & tension adjustment key',
    ],
    practicalChecklist: [
      'Verify shear pivot screw tension (45° drop test) and demonstrate isolated thumb-only blade actuation',
      'Section the crown into 4 quadrants and blend the parietal ridge transition using 45° continuous scissor-over-comb',
      'Debulk dense top transitions mid-shaft using 28–32 tooth texturizing shears without cutting near the root',
    ],
    scenes: [
      {
        sceneNumber: 1,
        timestamp: '00:00 - 03:45',
        shotType: 'Macro Hand Ergonomics & Isolated Thumb-Pivot Drill',
        visualDirection:
          'Close-up of barber hand holding 6.5-inch convex shears: ring finger in upper ring, pinky on tang, still blade motionless while the thumb opens and closes the moving blade.',
        narrationScriptEn:
          'Welcome to Week 5: Scissor-Over-Comb and Shear Mechanics. Place your ring finger in the top ring and rest your pinky on the tang. Only your thumb moves—keeping the top blade completely still prevents carpal tunnel fatigue and guarantees laser-level cuts.',
        narrationScriptPidgin:
          'Welcome to Week 5: Scissors-Over-Comb and Crown Shaping. Put your ring finger inside the hole and rest your small finger for the hook. Na only your thumb finger must move—keep the top blade steady so your hand no go shake chop hair bend-bend.',
        onScreenCallout: 'SHEAR ERGONOMICS: Stationary Ring Finger + Isolated Thumb Fulcrum',
      },
      {
        sceneNumber: 2,
        timestamp: '03:45 - 08:30',
        shotType: '45-Degree Parietal Ridge Scissor-Over-Comb Motion Shot',
        visualDirection:
          'Instructor lifts hair at the parietal ridge with a flat-top carbon comb angled 45 degrees outward, gliding the comb smoothly upward while snipping rapidly across the comb spine.',
        narrationScriptEn:
          'Angle your cutting comb 45 degrees outward at the parietal ridge to connect the side fade into the crown. Keep the comb moving continuously upward while opening and closing the shears in rapid rhythm—never stop the comb mid-cut or you will leave a step.',
        narrationScriptPidgin:
          'Slant your comb 45 degrees for that parietal ridge corner where fade join top hair. Move the comb dey go up steady as your scissors dey cut fast-fast on top the comb back—no stop the comb for one place make staircase mark no show.',
        onScreenCallout: 'TECHNIQUE: 45° Outward Comb Pitch + Continuous Upward Glide',
      },
      {
        sceneNumber: 3,
        timestamp: '08:30 - 12:30',
        shotType: 'Crown Quadrant Sectioning & 30-Tooth Texturizing Shear Shot',
        visualDirection:
          'Top-down shot of 4 duckbill-clipped crown quadrants; instructor uses 30-tooth thinning shears midway up the hair shaft to soften a heavy weight line.',
        narrationScriptEn:
          'To soften heavy bulk without shortening the style, use 30-tooth texturizing shears midway up the hair shaft—never cut at the root. And remember our mandatory safety rule: if shears ever slip, step back and let them hit the floor rather than catching razor steel.',
        narrationScriptPidgin:
          'When top hair thick pass corner, use 30-teeth thinning scissors cut am for middle of the hair—no cut am near root. And remember our number one safety rule: if sharp scissors fall from your hand, shift leg comot make e land for ground, never try catch am!',
        onScreenCallout: 'BULK CONTROL: Mid-Shaft Texturizing (20%–30% Removal) + Drop-Shear Safety Rule',
      },
    ],
    veoPrompt:
      'Cinematic 1080p vocational barbering video. Close-up of a master barber executing precision 45-degree scissor-over-comb blending with Japanese stainless shears and a carbon comb along a client parietal ridge under dramatic rim lighting.',
    bayelsaInsight:
      'Keeping the ring-finger blade stationary while pivoting only the thumb at a 45° outward comb angle prevents step marks along the parietal ridge and produces a smooth, natural crown silhouette.',
    extraQuizQuestion: {
      id: 'barb-w5-q5',
      question: 'Why must 28–32 tooth texturizing (thinning) shears only be closed midway up the hair shaft rather than directly against the scalp root?',
      options: [
        'Cutting at the root creates short, spiky bristles that push longer hair up and cause visible holes in the crown',
        'Texturizing shears cannot cut hair near the middle of the shaft',
        'Cutting at the root makes the hair grow 10 inches overnight',
        'Thinning shears are only used for cutting paper neck strips',
      ],
      correctIndex: 0,
      explanation: 'Texturizing mid-shaft removes 20%–30% of internal bulk softly, whereas cutting at the root leaves stiff short stubs that poke through the silhouette.',
    },
  },
  6: {
    weekTitle: 'Precision Line-Ups, Temple Edges & Straight Razor Shaving',
    sop: 'SOP-BARB-06: Always snap a brand-new single-use half-blade into the straight razor holder in full view of the client. Apply the Three-Point Skin Stretch, hold the razor at a strict 30° angle to the epidermis, and eject used blades directly into a biohazard sharps container.',
    learningObjectives: [
      'Carve a mirror-symmetrical forehead line-up starting from the center anchor outward without pushing back the natural hairline.',
      'Align crisp 90° vertical temple bars with the outer eyebrow arch and sculpt balanced C-cup contours.',
      'Execute 30° straight razor finishing using hot-towel lather prep, Three-Point Skin Stretching, and biohazard sharps disposal.',
    ],
    toolsAndMaterials: [
      'Zero-gapped T-blade detail trimmer & stainless cut-throat shavette razor holder',
      'Individually wrapped single-use platinum double-edge razor blades',
      'Hot towel steamer cabinet, clear Peppermint/Aloe shaving gel & alum block',
      'Certified yellow puncture-proof biohazard sharps disposal container',
      'White barber symmetry mapping pencil & alcohol-free soothing aftershave balm',
    ],
    practicalChecklist: [
      'Tap the center forehead baseline anchor and work center-to-left and center-to-right without pushing the hairline back',
      'Load a fresh single-use blade in view of the client, apply clear shave gel, and stretch the skin using Three-Point tension',
      'Glide the straight razor at a 30° pitch along the perimeter and eject the used blade into the biohazard sharps box',
    ],
    scenes: [
      {
        sceneNumber: 1,
        timestamp: '00:00 - 04:00',
        shotType: 'Front-Facing Symmetry Grid & Center-Anchor Line-Up Shot',
        visualDirection:
          'Instructor taps the exact center of the forehead with a T-blade trimmer, works outward to the left temple, then matches the right temple and 90-degree vertical bars.',
        narrationScriptEn:
          'Welcome to Week 6: Precision Line-Ups and Straight Razor Safety. Never start a hairline from the far corner. Tap your anchor point dead center on the forehead, connect center-to-left, match center-to-right on the natural edge, and drop your vertical bars at 90 degrees.',
        narrationScriptPidgin:
          'Welcome to Week 6: Sharp Carving and Razor Work. No ever start carving from one corner! Touch the middle of the forehead first, carve go left, come carve go right make the two side equal without pushing customer front hair go back.',
        onScreenCallout: 'GEOMETRY RULE: Center Forehead Anchor → Left/Right Balance → 90° Vertical Bars',
      },
      {
        sceneNumber: 2,
        timestamp: '04:00 - 08:30',
        shotType: 'Extreme Macro 30-Degree Straight Razor & Three-Point Skin Stretch',
        visualDirection:
          'Barber snaps a fresh platinum half-blade into the shavette in front of the client, stretches the temple skin taut with thumb and index finger, and glides the razor at a 30-degree angle.',
        narrationScriptEn:
          'Snap a fresh single-use blade into your holder while the client is watching. Apply clear shaving gel so you see the line, pull the skin taut behind the stroke using a three-point stretch, and glide the razor at a strict 30-degree angle.',
        narrationScriptPidgin:
          'Break new razor blade put inside holder make customer see am with im eye. Rub clear shaving gel, use your second hand stretch the skin tight well-well, come lie the razor for 30-degree angle glide am softly.',
        onScreenCallout: 'RAZOR SOP: 30° Blade Pitch + Three-Point Skin Stretch + Fresh Single-Use Blade',
      },
      {
        sceneNumber: 3,
        timestamp: '08:30 - 12:15',
        shotType: 'Biohazard Sharps Ejection & Alum/Aftershave Finish Shot',
        visualDirection:
          'Instructor ejects the used blade directly into a yellow biohazard sharps box without touching the edge, applies an alum block and soothing aftershave balm.',
        narrationScriptEn:
          'Immediately after the final stroke, eject the used blade directly into your puncture-proof biohazard sharps container—never reuse a blade or toss it in open trash. Finish with a cool towel, antiseptic alum block, and alcohol-free aftershave balm.',
        narrationScriptPidgin:
          'As you finish carving, comot the used blade throway straight inside yellow sharps container—never use one blade for two people! Wipe the face with cool towel, rub alum block and soothing aftershave balm make bump no commot.',
        onScreenCallout: 'BIOHAZARD COMPLIANCE: Immediate Sharps Box Disposal + Antiseptic Aftercare',
      },
    ],
    veoPrompt:
      'Cinematic 1080p macro barbershop instructional video. A master Nigerian barber in black nitrile gloves stretches a client temple skin taut and glides a gleaming stainless straight razor at a 30-degree angle along a laser-sharp C-cup hairline.',
    bayelsaInsight:
      'Snapping a fresh single-use blade in full view of the client, maintaining a 30° blade angle with Three-Point Skin Stretch, and ejecting used blades immediately into a biohazard sharps container guarantees surgical hygiene and zero razor burn.',
    extraQuizQuestion: {
      id: 'barb-w6-q5',
      question: 'Why do professional barbers use transparent (clear) shaving gel rather than thick white foam when razor-edging a hairline and beard contour?',
      options: [
        'Clear gel lubricates the epidermis while keeping the underlying T-trimmer guideline 100% visible for surgical accuracy',
        'White foam permanently dyes the skin white',
        'Clear gel dulls the razor blade so it cannot cut hair',
        'Clear gel eliminates the need to stretch the skin',
      ],
      correctIndex: 0,
      explanation: 'Transparent gel reduces blade drag and softens hair follicles while allowing the barber to see the exact millimeter boundary of the hairline beneath the blade.',
    },
  },
  7: {
    weekTitle: 'Advanced Styling, Hair Enhancements & Chemical Relaxer Care',
    sop: 'SOP-BARB-07: Enhancements must accentuate—never mask—a precision cut. Hold the airbrush nozzle 2–3 inches from the enhancement shield card in light bursts. For chemical texturizers/relaxers, apply a petroleum barrier base around the hairline/ears and neutralize until indicator lather turns pure white.',
    learningObjectives: [
      'Apply natural-looking airbrush dye and electro-static keratin hair fibers using a stencil card at a 2–3 inch atomization distance.',
      'Sculpt defined 4C coil twists using unidirectional circular curl-sponge friction with shea/curl pudding.',
      'Execute safe chemical texturizer/relaxer protocols: scalp barrier basing, 12-minute max timing, and colour-indicating pH neutralization.',
    ],
    toolsAndMaterials: [
      'Cordless barber airbrush compressor gun & semi-permanent vegetable dye',
      'Electro-static keratin hair building fibers, applicator pump & bevel stencil card',
      'Dual-sided 4C twist curl sponge, curl defining pudding & wave compression brush',
      'Petroleum protective base cream, mild botanical texturizer & pH color-indicator neutralizing shampoo',
      'Ionic hair dryer with cool-shot diffuser nozzle & alcohol-free holding spray',
    ],
    practicalChecklist: [
      'Shield the forehead with a bevel card and mist airbrush/keratin enhancement from 2–3 inches away, locking with cool air',
      'Apply curl balm and rotate the twist sponge in a strict single clockwise direction for 2 minutes to form defined 4C coils',
      'Demonstrate protective hairline basing and pH neutralizing shampoo verification (pink-to-white lather test)',
    ],
    scenes: [
      {
        sceneNumber: 1,
        timestamp: '00:00 - 04:15',
        shotType: 'Macro Airbrush Atomization & Stencil Card Edge Shot',
        visualDirection:
          'Barber holds a bevel enhancement card flush with the razor line-up and mists semi-permanent pigment from 2.5 inches away in short feathering bursts.',
        narrationScriptEn:
          'Welcome to Week 7: Advanced Styling, Enhancements, and Chemical Care. Enhancements are the icing on the cake—never a cover-up for a poor cut. Hold your airbrush nozzle 2 to 3 inches from the stencil card and mist in light bursts so the hairline looks natural, never painted on.',
        narrationScriptPidgin:
          'Welcome to Week 7: Styling, Spray Enhancement, and Chemical Care. Enhancement na to make sharp cut fine pass before, no be to hide bad fade. Hold your airbrush gun 2 to 3 inches from the card, spray am light-light make e look natural.',
        onScreenCallout: 'AIRBRUSH RULE: 2–3 Inch Nozzle Distance + Short Feathering Bursts + Cool-Shot Lock',
      },
      {
        sceneNumber: 2,
        timestamp: '04:15 - 08:15',
        shotType: 'Overhead Unidirectional 4C Curl Sponge Texturizing Shot',
        visualDirection:
          'Instructor works shea curl pudding into the crown and rotates a perforated curl sponge in steady clockwise circles without pressing down or reversing direction.',
        narrationScriptEn:
          'When sponge-twisting 4C hair, apply curl pudding evenly and rotate the sponge in one direction only—clockwise—with light hover pressure. Never reverse direction midway or you will unravel the coil clusters you just formed.',
        narrationScriptPidgin:
          'When you wan use sponge twist 4C hair, rub curl cream first, come turn the sponge round-round follow only one hand direction. No turn am go front come turn am go back, otherwise the twist wey don form go scatter.',
        onScreenCallout: '4C SPONGE SOP: Unidirectional Circular Rotation (Never Reverse Direction)',
      },
      {
        sceneNumber: 3,
        timestamp: '08:15 - 12:30',
        shotType: 'Shampoo Bowl pH Indicator Neutralization Demonstration Shot',
        visualDirection:
          'Instructor applies petroleum barrier cream along a model’s ears and hairline, then washes at the basin showing pink lather turning pure white with neutralizing shampoo.',
        narrationScriptEn:
          'For chemical texturizers or S-curl wave services, coat the hairline and ears with petroleum barrier base first and never exceed 12 minutes processing. Rinse thoroughly and shampoo with a color-indicator neutralizer until the lather turns from pink to pure snow white.',
        narrationScriptPidgin:
          'Anytime you dey apply relaxer or texturizer, rub vaseline base round the ear and hairline first make chemical no burn skin. When you wash am, use neutralizing shampoo wash am sotey the foam change from pink color turn pure white.',
        onScreenCallout: 'CHEMICAL SAFETY: Petroleum Base Barrier + Color-Indicator Neutralizer (Pink → White)',
      },
    ],
    veoPrompt:
      'Cinematic 1080p Nigerian grooming studio video. A master barber uses a cordless precision airbrush and bevel stencil card to mist a subtle natural enhancement along a sharp beard and temple line-up, followed by clockwise 4C curl sponging.',
    bayelsaInsight:
      'Feathering semi-permanent pigment from 2–3 inches behind a bevel stencil card, rotating the curl sponge in a single clockwise direction, and neutralizing chemical services until indicator lather turns pure white protects both hairline definition and scalp pH.',
    extraQuizQuestion: {
      id: 'barb-w7-q5',
      question: 'When neutralizing a chemical hair relaxer or texturizer at the wash basin, how do you verify that all alkaline chemical residue has been safely removed?',
      options: [
        'Use a color-indicating pH neutralizing shampoo until the lather turns from pink completely to pure white',
        'Stop rinsing after 5 seconds of plain cold water',
        'Dry the chemical into the hair with a hot blowdryer',
        'Apply clipper oil over the unwashed relaxer cream',
      ],
      correctIndex: 0,
      explanation: 'Color-indicator neutralizing shampoos contain phenolphthalein or pH dyes that foam pink in alkaline residue and turn pure white only when the hair returns to its safe acidic pH (4.5–5.5).',
    },
  },
  8: {
    weekTitle: 'Barbershop Hygiene Operations, Client Consultation & Workshop Standards',
    sop: 'SOP-BARB-08: Segregate every workstation into Clean Storage, Active Service, and Decontamination zones. Conduct a 4-point pre-service scalp and style consultation, log client guard and skin-sensitivity notes, and perform weekly clipper blade teardown and deep ultrasonic/solvent cleaning.',
    learningObjectives: [
      'Organize a 4-zone hygienic barbershop layout (Used Tool Tray, Washing/Cleaning Sink, Barbicide/UV Disinfection Island, and Enclosed Clean Storage) with clean 2.5kVA solar inverter backup power.',
      'Execute a structured 4-point client intake consultation covering cranial shape, scalp sensitivity, follicle grain direction, and guard preferences.',
      'Perform weekly preventive equipment teardown: removing blade brackets, clearing internal hair felt, checking cord/battery contacts, and logging sterilization cycles.',
    ],
    toolsAndMaterials: [
      '4-Zone Color-Coded Workstation Trays, UV-C Sterilizer Cabinet & fresh Barbicide immersion jars',
      '2.5kVA Pure Sine Wave Hybrid Solar Inverter & LiFePO4 battery bank for fume-free, quiet workshop power',
      'Client Scalp & Style Consultation Record Cards (guard sizes, cowlick map, skin sensitivity notes)',
      'Precision screwdriver, brass blade brush, blade wash solvent & ultrasonic cleaning tray',
      'First-aid blood-spill biohazard kit, dry-chemical fire extinguisher & freshly laundered microfiber capes',
    ],
    practicalChecklist: [
      'Audit the 4-zone sanitation workflow, verify fresh 1:16 Barbicide dilution, and check UV-C cabinet and solar inverter battery status',
      'Complete a structured 4-point client consultation card documenting cranial landmarks, scalp health, and exact guard numbers',
      'Execute a complete weekly clipper blade teardown, solvent wash, tension spring inspection, and 0.3mm–0.5mm re-calibration',
    ],
    scenes: [
      {
        sceneNumber: 1,
        timestamp: '00:00 - 04:15',
        shotType: 'Wide Ergonomic Barbershop Floor & 4-Zone Sterilization Island Shot',
        visualDirection:
          'Camera pans across a clean, quiet, solar-powered 4-chair barbershop studio in Yenagoa showing hydraulic chairs spaced 1.5m apart, a central Barbicide and UV-C sterilization island, and an organized clean-tool drawer.',
        narrationScriptEn:
          'Welcome to Week 8: Barbershop Hygiene Operations, Client Consultation, and Workshop Standards. A master workshop separates used tools from disinfected tools across four clear zones and uses clean solar inverter backup so the studio stays quiet, well-lit, and fume-free.',
        narrationScriptPidgin:
          'Welcome to Week 8: Barbershop Clean Operations, Customer Consultation, and Workshop Standards. Correct barbershop dey divide table into four clean zones so dirty tool and clean tool no go jam, and solar inverter dey keep the shop quiet and bright without smoke.',
        onScreenCallout: 'WORKSHOP ARCHITECTURE: 4-Zone Sterilization Island + Quiet Fume-Free Solar Power',
      },
      {
        sceneNumber: 2,
        timestamp: '04:15 - 08:30',
        shotType: 'Eye-Level Mirror Consultation & Scalp Assessment Card Shot',
        visualDirection:
          'Barber stands behind the seated client, makes eye contact in the station mirror, palpates the occipital bone, inspects the nape skin, and logs the client’s preferred guard sizes and scalp notes.',
        narrationScriptEn:
          'Before switching on a clipper, conduct a 4-point consultation through the front mirror. Confirm the desired fade height, check the scalp and nape for razor-bump sensitivity, note cowlick direction, and record the exact guard numbers on the client care card.',
        narrationScriptPidgin:
          'Before you on clipper at all, look the customer inside front mirror do proper consultation. Confirm the fade style wey im want, check im back neck whether im skin dey quick get bump, come write im exact comb guard size inside im record card.',
        onScreenCallout: '4-POINT CONSULTATION: Style Goal → Cranial Shape → Scalp Sensitivity → Guard Record',
      },
      {
        sceneNumber: 3,
        timestamp: '08:30 - 12:30',
        shotType: 'Macro Weekly Clipper Teardown & Preventive Maintenance Audit Shot',
        visualDirection:
          'Instructor unscrews the stationary and moving blades, removes compacted hair felt from the cam follower cavity, soaks the detached metal blades in blade-wash solvent, dries, re-aligns to 0.4mm, and oils.',
        narrationScriptEn:
          'At the end of the week, perform a full preventive teardown. Remove both blades, clear trapped hair felt from the cam follower, degrease the metal blades in blade wash, dry thoroughly, re-align to a 0.4-millimeter setback, and log your station hygiene audit.',
        narrationScriptPidgin:
          'Every week end, loose your clipper blade comot do full service. Brush comot the hair wey pack inside the engine mouth, wash the iron blade inside blade-wash liquid, dry am well, set the 0.4mm gap back, come oil am make e run like brand new.',
        onScreenCallout: 'WEEKLY TEARDOWN SOP: Cam Cavity Clean + Blade Wash + 0.4mm Re-Alignment',
      },
    ],
    veoPrompt:
      'Cinematic 1080p instructional video of a modern, spotless barbershop workshop in Yenagoa, Bayelsa State. A master barber conducts a mirror consultation with a client, inspects the sterilization island with blue Barbicide jars and UV cabinet, and performs a macro weekly clipper blade teardown.',
    bayelsaInsight:
      'Strict 4-zone workstation hygiene, thorough pre-cut scalp consultations, and weekly clipper blade teardowns prevent cross-contamination and keep equipment running cool and reliable year-round in humid tropical conditions.',
    extraQuizQuestion: {
      id: 'barb-w8-q5',
      question: 'During the weekly preventive clipper teardown (SOP-BARB-08), what must be cleared from the internal cam-follower cavity after removing the stationary and moving blades?',
      options: [
        'Compacted hair felt and grease buildup that restrict blade stroke oscillation and overheat the motor',
        'The copper motor windings and battery cells',
        'The side taper lever thumb bracket',
        'Nothing—blades should never be unscrewed for cleaning',
      ],
      correctIndex: 0,
      explanation: 'Compacted hair felt inside the cam-follower cavity creates drag, reduces blade speed (SPM), and causes the clipper head to overheat if not cleared during weekly teardowns.',
    },
  },
}

/**
 * Resolve the exact curriculum week title, SOP, reading material, objectives, tools, scenes,
 * and checklist for any track and week number (Week 1 through Week 8).
 */
export function resolveCurriculumWeekSpec(
  trackSlug: string,
  courseTitle: string,
  weekNumber: number
): {
  weekTitle: string
  lessonTitle: string
  sop: string
  readingMaterial: string
  learningObjectives: string[]
  toolsAndMaterials: string[]
  practicalChecklist: string[]
  scenes: VideoSceneShot[]
  veoPrompt: string
  bayelsaInsight: string
} {
  const wk = Math.max(1, Math.min(Number(weekNumber) || 1, 12))
  const canonicalSlug = resolveCanonicalTrackSlug(courseTitle || trackSlug)
  const isBarbing = canonicalSlug === 'modern-grooming' || trackSlug.toLowerCase().includes('barb')

  if (isBarbing) {
    if (wk === 1) {
      const w1 = INITIAL_VOCATIONAL_VIDEO_PACKAGES[0]
      const barbCh1 = BARBING_FULL_CHAPTERS[0]
      const cleanW1Title = barbCh1.title.replace(/^Week\s+\d+\s*:\s*/i, '').trim()
      return {
        weekTitle: cleanW1Title,
        lessonTitle: `Week 1: ${cleanW1Title}`,
        sop: w1.safetyProtocolSop,
        readingMaterial: barbCh1.reading_material || '',
        learningObjectives: w1.learningObjectives,
        toolsAndMaterials: w1.toolsAndMaterials,
        practicalChecklist: w1.practicalChecklist.slice(0, 3),
        scenes: w1.scenes,
        veoPrompt: w1.veoPrompt,
        bayelsaInsight: w1.bayelsaMarketNote,
      }
    }

    const blueprint = BARBING_WEEKS_2_TO_8_BLUEPRINTS[wk] || BARBING_WEEKS_2_TO_8_BLUEPRINTS[2]
    const barbCh =
      BARBING_FULL_CHAPTERS.find((c) => Number(c.week_number) === wk) ||
      BARBING_FULL_CHAPTERS[wk - 1] ||
      BARBING_FULL_CHAPTERS[1]

    return {
      weekTitle: blueprint.weekTitle,
      lessonTitle: `Week ${wk}: ${blueprint.weekTitle}`,
      sop: blueprint.sop,
      readingMaterial: barbCh?.reading_material || barbCh?.description || '',
      learningObjectives: blueprint.learningObjectives,
      toolsAndMaterials: blueprint.toolsAndMaterials,
      practicalChecklist: blueprint.practicalChecklist.slice(0, 3),
      scenes: blueprint.scenes,
      veoPrompt: blueprint.veoPrompt,
      bayelsaInsight: blueprint.bayelsaInsight,
    }
  }

  // Non-barbing tracks: check if Week 1 matches Solar or Catering flagship preset
  const exactW1Preset =
    wk === 1
      ? INITIAL_VOCATIONAL_VIDEO_PACKAGES.find(
          (p) => p.trackSlug === trackSlug || p.trackSlug === canonicalSlug
        )
      : undefined

  const structured = getStructuredTrackSyllabus(canonicalSlug, 1, courseTitle)
  const ch =
    structured.chapters.find((c) => Number(c.week_number) === wk) ||
    structured.chapters[wk - 1] ||
    structured.chapters[0]
  const rw =
    structured.roadmap.weeks.find((w) => Number(w.week) === wk) ||
    structured.roadmap.weeks[wk - 1] ||
    structured.roadmap.weeks[0]

  if (exactW1Preset && wk === 1) {
    const cleanW1 = (ch?.title || exactW1Preset.lessonTitle).replace(/^Week\s+\d+\s*:\s*/i, '').trim()
    return {
      weekTitle: cleanW1,
      lessonTitle: exactW1Preset.lessonTitle,
      sop: exactW1Preset.safetyProtocolSop,
      readingMaterial: ch?.reading_material || '',
      learningObjectives: exactW1Preset.learningObjectives,
      toolsAndMaterials: exactW1Preset.toolsAndMaterials,
      practicalChecklist: exactW1Preset.practicalChecklist.slice(0, 3),
      scenes: exactW1Preset.scenes,
      veoPrompt: exactW1Preset.veoPrompt,
      bayelsaInsight: exactW1Preset.bayelsaMarketNote,
    }
  }

  const cleanTitle = (ch?.title || rw?.title || `${courseTitle} Practical Module`)
    .replace(/^Week\s+\d+\s*:\s*/i, '')
    .trim()
  const sopCode = `SOP-${(trackSlug || canonicalSlug).slice(0, 4).toUpperCase()}-0${wk}`
  const rawSop = ch?.sop || `Verify PPE, calibrate tools, and follow step-by-step safety procedures for ${cleanTitle}.`
  const formattedSop = rawSop.startsWith('SOP-') ? rawSop : `${sopCode}: ${rawSop}`

  const objectives =
    rw?.objectives && rw.objectives.length >= 3
      ? rw.objectives.slice(0, 3)
      : [
          `Master ${cleanTitle} technical workflow and safety tolerances`,
          `Execute calibrated hands-on practical exercises for Week ${wk}`,
          `Verify finished output against Bayelsa industry standards`,
        ]

  const activities = rw?.activities && rw.activities.length >= 3 ? rw.activities.slice(0, 3) : objectives
  const checklist =
    ch?.checklist_items && ch.checklist_items.length >= 3
      ? ch.checklist_items.map((c) => c.text).slice(0, 3)
      : [
          `Inspect and calibrate tools and PPE for ${cleanTitle}`,
          `Execute Week ${wk} hands-on practical procedure: ${activities[0]}`,
          `Perform final quality verification and log measurements for ${cleanTitle}`,
        ]

  const tools = [
    `Calibrated primary instruments & gauges for ${cleanTitle}`,
    `Week ${wk} workshop consumables & reference schematic (${courseTitle})`,
    `Certified personal protective equipment (PPE) & digital inspection log`,
    `Bayelsa field service toolkit for ${cleanTitle}`,
  ]

  const bayelsaInsight =
    rw?.bayelsa_insight ||
    structured.roadmap.bayelsa_insights[wk % structured.roadmap.bayelsa_insights.length] ||
    `Consistent adherence to Week ${wk} (${cleanTitle}) calibration tolerances, hygiene protocols, and preventive tool maintenance ensures durable, high-precision craftsmanship.`

  const scenes: VideoSceneShot[] = [
    {
      sceneNumber: 1,
      timestamp: '00:00 - 03:45',
      shotType: 'Macro Workbench & Safety Calibration Shot',
      visualDirection: `In the Yenagoa workshop, instructor lays out the specialized tools for Week ${wk} (${cleanTitle}) and demonstrates pre-check task: "${checklist[0]}".`,
      narrationScriptEn: `Welcome to Week ${wk} of ${courseTitle}: ${cleanTitle}. Before we begin our practical operation, we enforce ${formattedSop} Start by completing your first checkpoint: ${checklist[0]}.`,
      narrationScriptPidgin: `Welcome to Week ${wk} for ${courseTitle}: ${cleanTitle}. Before we touch work today, make we follow our safety rule: ${formattedSop} First thing, make sure say you do: ${checklist[0]}.`,
      onScreenCallout: `WEEK ${wk} SETUP (${sopCode}): ${checklist[0]}`,
    },
    {
      sceneNumber: 2,
      timestamp: '03:45 - 08:45',
      shotType: '45-Degree Close-Up Practical Execution Shot',
      visualDirection: `Camera zooms in on the instructor performing "${activities[0]}" and "${activities[1] || checklist[1]}" with real-time measurement callouts.`,
      narrationScriptEn: `In Scene 2, we execute the core technical procedure for ${cleanTitle}: ${objectives[0]}. Watch the alignment and tolerances closely as we perform ${activities[0]} and verify ${checklist[1]}.`,
      narrationScriptPidgin: `For this second part, make we do the main practical work for ${cleanTitle}: ${objectives[0]}. Watch the gauge and hand positioning well as we dey do ${activities[0]} and confirm ${checklist[1]}.`,
      onScreenCallout: `CORE TECHNIQUE (WEEK ${wk}): ${checklist[1]}`,
    },
    {
      sceneNumber: 3,
      timestamp: '08:45 - 13:00',
      shotType: 'Quality Assurance & Craftsmanship Verification Shot',
      visualDirection: `Instructor performs final diagnostic check ("${checklist[2]}") on the completed Week ${wk} assembly and verifies technical tolerances and tool care standards.`,
      narrationScriptEn: `Finally, complete our third quality checkpoint: ${checklist[2]}. ${bayelsaInsight}`,
      narrationScriptPidgin: `To wrap up Week ${wk} practical, cross-check our number three step: ${checklist[2]}. ${bayelsaInsight}`,
      onScreenCallout: `FINAL QA & CRAFTSMANSHIP STANDARD: ${checklist[2]}`,
    },
  ]

  const veoPrompt = `Cinematic 1080p vocational training video in a modern Nigerian technical workshop in Yenagoa, Bayelsa State. Master instructor demonstrating ${courseTitle} — Week ${wk}: ${cleanTitle}, performing "${activities[0]}" and "${checklist[1]}" with calibrated tools.`

  return {
    weekTitle: cleanTitle,
    lessonTitle: `Week ${wk}: ${cleanTitle}`,
    sop: formattedSop,
    readingMaterial: ch?.reading_material || ch?.description || '',
    learningObjectives: objectives,
    toolsAndMaterials: tools,
    practicalChecklist: checklist,
    scenes,
    veoPrompt,
    bayelsaInsight,
  }
}

export function buildWeekQuizQuestions(
  trackSlug: string,
  courseTitle: string,
  weekNumber: number,
  weekTopicTitle?: string,
  presetQuestions?: PackageQuizQuestion[]
): PackageQuizQuestion[] {
  const wk = Math.max(1, Math.min(Number(weekNumber) || 1, 12))
  if (wk === 1 && presetQuestions && presetQuestions.length >= 5) {
    return presetQuestions.slice(0, 5)
  }

  const canonicalSlug = resolveCanonicalTrackSlug(courseTitle || trackSlug)
  const isBarbing = canonicalSlug === 'modern-grooming' || trackSlug.toLowerCase().includes('barb')

  // Check if trackQuizzes has week-specific questions (e.g., Barbing Weeks 1-8)
  const weeklyQuiz = getWeeklyQuiz(isBarbing ? 'barbing' : trackSlug, wk)
  const mappedFromWeekly: PackageQuizQuestion[] = (weeklyQuiz?.questions || [])
    .filter((q) => !q.id.startsWith('gen-'))
    .map((q, idx) => {
      const opts = [...q.options]
      while (opts.length < 4) {
        opts.push(`Unverified procedure option ${opts.length + 1}`)
      }
      return {
        id: `${trackSlug}-w${wk}-q${idx + 1}`,
        question: q.question,
        options: [opts[0], opts[1], opts[2], opts[3]],
        correctIndex: (q.correctIndex >= 0 && q.correctIndex <= 3 ? q.correctIndex : 0) as 0 | 1 | 2 | 3,
        explanation: q.explanation,
      }
    })

  // For Barbing Weeks 2-8, append our bespoke 5th technical question so all 5 questions (Q1-Q5) are 100% authentic and trade-specific
  if (isBarbing && wk >= 2 && BARBING_WEEKS_2_TO_8_BLUEPRINTS[wk]) {
    const combined = [...mappedFromWeekly, BARBING_WEEKS_2_TO_8_BLUEPRINTS[wk].extraQuizQuestion]
    if (combined.length >= 5) {
      return combined.slice(0, 5).map((q, i) => ({
        ...q,
        id: `barb-w${wk}-q${i + 1}`,
      }))
    }
  }

  const spec = resolveCurriculumWeekSpec(trackSlug, courseTitle, wk)
  const topicLabel = weekTopicTitle || spec.weekTitle

  const weekSpecificPool: PackageQuizQuestion[] = [
    ...mappedFromWeekly,
    {
      id: `${trackSlug}-w${wk}-q-sop`,
      question: `In Week ${wk} (${topicLabel}), what mandatory safety and calibration rule is enforced by ${spec.sop.split(':')[0] || 'the module SOP'}?`,
      options: [
        spec.sop,
        'Bypass tool calibration and operate without protective barriers',
        'Skip pre-operation inspection to double workshop speed',
        'Use uncalibrated equipment outside rated tolerances',
      ],
      correctIndex: 0,
      explanation: `Week ${wk} strictly enforces: ${spec.sop}`,
    },
    {
      id: `${trackSlug}-w${wk}-q-obj1`,
      question: `Which of the following is the primary technical competency required in Week ${wk}: ${topicLabel}?`,
      options: [
        spec.learningObjectives[0] || `Master ${topicLabel} technical execution`,
        'Skip measurement verification and rely on guesswork',
        'Disregard manufacturer torque and clearance tolerances',
        'Omit safety isolation checks before energizing equipment',
      ],
      correctIndex: 0,
      explanation: `Week ${wk} focuses on: ${spec.learningObjectives[0]}.`,
    },
    {
      id: `${trackSlug}-w${wk}-q-chk1`,
      question: `During the Week ${wk} practical lab for "${topicLabel}", which hands-on task must be verified on the checklist?`,
      options: [
        `${spec.practicalChecklist[0]} — followed by: ${spec.practicalChecklist[1]}`,
        'Leave tools uncleaned and uncalibrated after the session',
        'Skip the middle calibration step to save materials',
        'Hand over the project without running a quality test',
      ],
      correctIndex: 0,
      explanation: `Students must complete both "${spec.practicalChecklist[0]}" and "${spec.practicalChecklist[1]}" during the Week ${wk} workshop.`,
    },
    {
      id: `${trackSlug}-w${wk}-q-chk3`,
      question: `Before signing off on the Week ${wk} (${topicLabel}) practical deliverable, what final quality assurance check is required?`,
      options: [
        spec.practicalChecklist[2] || spec.learningObjectives[2] || `Verify final tolerances for ${topicLabel}`,
        'No final quality inspection is necessary',
        'Skip testing and pack tools while damp',
        'Disconnect safety ground or sanitation barriers during operation',
      ],
      correctIndex: 0,
      explanation: `Final Week ${wk} quality sign-off requires: ${spec.practicalChecklist[2] || spec.learningObjectives[2]}.`,
    },
    {
      id: `${trackSlug}-w${wk}-q-bayelsa`,
      question: `Why is Week ${wk} (${topicLabel}) critical for technicians and entrepreneurs operating in Yenagoa and the Niger Delta?`,
      options: [
        spec.bayelsaInsight,
        'Local environmental conditions and client expectations have no impact on service quality',
        'Clients in Bayelsa do not care about safety or durability',
        'High humidity eliminates the need for preventive tool maintenance',
      ],
      correctIndex: 0,
      explanation: spec.bayelsaInsight,
    },
  ]

  return weekSpecificPool.slice(0, 5).map((q, i) => ({
    ...q,
    id: `${trackSlug}-w${wk}-q${i + 1}`,
  }))
}

/**
 * Synchronously build a complete, authentic week-specific VocationalProductionPackage
 * for any trackSlug and weekNumber (Week 1 through Week 8). Never falls back to Week 1
 * Barbicide scenes when weekNumber > 1.
 */
export function buildCuratedWeekProductionPackage(params: {
  trackSlug: string
  courseTitle: string
  category: string
  weekNumber: number
  customTopic?: string
}): VocationalProductionPackage {
  const { trackSlug, courseTitle, category, weekNumber, customTopic } = params
  const wk = Math.max(1, Math.min(Number(weekNumber) || 1, 12))
  const canonicalSlug = resolveCanonicalTrackSlug(courseTitle || trackSlug)

  const exactW1Preset =
    wk === 1
      ? INITIAL_VOCATIONAL_VIDEO_PACKAGES.find(
          (p) => p.trackSlug === trackSlug || p.trackSlug === canonicalSlug
        )
      : undefined

  if (exactW1Preset && wk === 1) {
    return exactW1Preset
  }

  const weekSpec = resolveCurriculumWeekSpec(trackSlug, courseTitle, wk)
  const cleanCustom = (customTopic || '').replace(/^Week\s+\d+\s*:\s*/i, '').trim()
  const isGenericOrWeek1Leak =
    !cleanCustom ||
    cleanCustom.toLowerCase().includes('week 1') ||
    cleanCustom.toLowerCase().includes('practical workshop') ||
    (wk > 1 && cleanCustom.toLowerCase().includes('barbicide'))

  const effectiveWeekTopic = isGenericOrWeek1Leak ? weekSpec.weekTitle : cleanCustom
  const effectiveLessonTitle = `Week ${wk}: ${effectiveWeekTopic}`

  return {
    packageId: `pkg-${trackSlug}-w${wk}`,
    trackSlug,
    courseTitle,
    category,
    weekNumber: wk,
    lessonTitle: effectiveLessonTitle,
    targetDuration: '12:30 (1080p @ 30fps)',
    videoSpecs: {
      resolution: '1920x1080 (1080p @ 30fps)',
      codec: 'H.264 High Profile 4.1 (+faststart)',
      audio: 'AAC Stereo 48kHz (-14 LUFS)',
      container: 'MP4 (HTML5 Progressive / HLS)',
    },
    learningObjectives: weekSpec.learningObjectives.slice(0, 3),
    toolsAndMaterials: weekSpec.toolsAndMaterials,
    safetyProtocolSop: weekSpec.sop,
    scenes: weekSpec.scenes,
    veoPrompt: weekSpec.veoPrompt,
    practicalChecklist: weekSpec.practicalChecklist.slice(0, 3),
    quizQuestions: buildWeekQuizQuestions(trackSlug, courseTitle, wk, effectiveWeekTopic),
    bayelsaMarketNote: weekSpec.bayelsaInsight,
  }
}

/**
 * Generate a customized Vocational Course & Video Production Package (including 5 Q1–Q5
 * certification quiz questions, 3-step hands-on checklist, SOP, study guide notes, and Leadde.ai script)
 * strictly isolated to the target weekNumber (Week 1 through Week 8).
 */
export async function generateVocationalProductionPackage(params: {
  trackSlug: string
  courseTitle: string
  category: string
  weekNumber: number
  customTopic?: string
  backendOrigin: string
  authToken?: string | null
}): Promise<VocationalProductionPackage> {
  const { trackSlug, courseTitle, category, weekNumber, customTopic, backendOrigin, authToken } = params
  const wk = Math.max(1, Math.min(Number(weekNumber) || 1, 12))

  // Build authentic curated week package first (guarantees Week 2-8 never use Week 1 Barbicide scenes)
  const curatedPkg = buildCuratedWeekProductionPackage({
    trackSlug,
    courseTitle,
    category,
    weekNumber: wk,
    customTopic,
  })

  const appCheckHeaders = await getFirebaseAppCheckHeader()
  const prompt = `Generate a complete 1080p Vocational Video Production Package in JSON for "${courseTitle}" — "${curatedPkg.lessonTitle}" (Week ${wk}) tailored for Bayelsa State, Nigeria.
Include:
1. Lesson title ("${curatedPkg.lessonTitle}") & 3 measurable learning objectives specific to Week ${wk}
2. Required workshop tools & Week ${wk} SOP safety rule
3. 3 timestamped video scenes with camera shot types, visual direction, English narration, and Nigerian Pidgin narration for Week ${wk}
4. Veo 1080p video generation prompt & 3-step hands-on practical checklist for Week ${wk}
5. quizQuestions: Exactly 5 certification multiple-choice quiz questions (Q1 to Q5) strictly testing Week ${wk} (${curatedPkg.lessonTitle}), each with "question" (string), "options" (array of 4 strings A-D), "correctIndex" (0, 1, 2, or 3), and "explanation" (string).`

  if (authToken) {
    try {
      const response = await fetch(`${backendOrigin}/api/v1/ai/tutor`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
          ...appCheckHeaders,
        },
        body: JSON.stringify({
          question: prompt,
          topic: curatedPkg.lessonTitle,
          week_number: wk,
          trade_category: category,
          mode: 'general',
        }),
      })

      if (response.ok) {
        const data = await response.json()
        return {
          ...curatedPkg,
          learningObjectives:
            Array.isArray(data.practical_tips) && data.practical_tips.length >= 3
              ? data.practical_tips.slice(0, 3)
              : curatedPkg.learningObjectives,
          toolsAndMaterials:
            Array.isArray(data.tools_required) && data.tools_required.length >= 3
              ? data.tools_required
              : curatedPkg.toolsAndMaterials,
          safetyProtocolSop: data.safety_warning || curatedPkg.safetyProtocolSop,
        }
      }
    } catch (err) {
      console.warn('[Firebase/Gemini Package Generator] Using curated week-specific production package:', err)
    }
  }

  return curatedPkg
}

export const generateCourseProductionPackage = generateVocationalProductionPackage
export const generateCourseVideoPackageWithGemini = generateVocationalProductionPackage

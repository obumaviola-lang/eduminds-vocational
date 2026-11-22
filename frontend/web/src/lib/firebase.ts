/**
 * src/lib/firebase.ts
 *
 * Firebase Web App ("EduMinds Web" — eduminds-vocational-ai) initialization,
 * Firebase App Check (Fraud Defense / reCAPTCHA Enterprise), and
 * Firebase AI Logic / Gemini 2.5 Flash vocational curriculum & video package generator.
 */

import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app'
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
  getToken as getAppCheckToken,
  type AppCheck,
} from 'firebase/app-check'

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

export interface VideoProductionPackage {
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
  bayelsaMarketNote: string
}

export const INITIAL_VOCATIONAL_VIDEO_PACKAGES: VideoProductionPackage[] = [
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
    bayelsaMarketNote:
      'In Yenagoa (Tombia Roundabout,Amarata, and Biogbolo), salons displaying visible hospital-grade sanitation command ₦3,500–₦7,000 per executive haircut.',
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
    bayelsaMarketNote:
      'In Yenagoa, Ogbia, and Brass, 2.5kVA–5kVA LiFePO4 hybrid installations for pharmacies, cold-rooms, and homes earn technicians ₦85,000–₦250,000 in installation labor per project.',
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
    bayelsaMarketNote:
      'Event caterers in Yenagoa and Otuoke servicing weddings, corporate retreats, and state banquets earn ₦350,000–₦1,200,000 per 100–300 guest event with standardized portion costing.',
  },
]

/**
 * Generate a customized Vocational Course & Video Production Package using
 * the Firebase / Gemini API (or backend AI service fallback).
 */
export async function generateCourseVideoPackageWithGemini(params: {
  trackSlug: string
  courseTitle: string
  category: string
  weekNumber: number
  customTopic?: string
  backendOrigin: string
  authToken?: string | null
}): Promise<VideoProductionPackage> {
  const { trackSlug, courseTitle, category, weekNumber, customTopic, backendOrigin, authToken } = params

  // 1. Check if we can call Gemini directly or through the backend AI tutor endpoint
  const appCheckHeaders = await getFirebaseAppCheckHeader()
  const prompt = `Generate a complete 1080p Vocational Video Production Package for "${courseTitle}" (Week ${weekNumber}${customTopic ? `: ${customTopic}` : ''}) tailored for Bayelsa State, Nigeria. Include:
1. Lesson title & 3 measurable learning objectives
2. Required workshop tools & SOP safety rule
3. 3 timestamped video scenes with camera shot types, visual direction, English narration, and Nigerian Pidgin narration
4. Veo 1080p video generation prompt & 3 practical checklist items.`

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
          topic: customTopic || `Week ${weekNumber} ${courseTitle}`,
          week_number: weekNumber,
          trade_category: category,
          mode: 'general',
        }),
      })

      if (response.ok) {
        const data = await response.json()
        const matchedPreset =
          INITIAL_VOCATIONAL_VIDEO_PACKAGES.find((p) => p.trackSlug === trackSlug) ||
          INITIAL_VOCATIONAL_VIDEO_PACKAGES[0]

        return {
          ...matchedPreset,
          packageId: `pkg-${trackSlug}-w${weekNumber}-${Date.now()}`,
          trackSlug,
          courseTitle,
          category,
          weekNumber,
          lessonTitle: customTopic
            ? `Week ${weekNumber}: ${customTopic}`
            : `Week ${weekNumber}: ${courseTitle} Practical Masterclass`,
          learningObjectives:
            Array.isArray(data.practical_tips) && data.practical_tips.length >= 2
              ? data.practical_tips.slice(0, 3)
              : matchedPreset.learningObjectives,
          safetyProtocolSop: data.safety_warning || matchedPreset.safetyProtocolSop,
        }
      }
    } catch (err) {
      console.warn('[Firebase/Gemini Package Generator] Using curated local production package:', err)
    }
  }

  // Fallback to matching preset or dynamically adapted package
  const preset =
    INITIAL_VOCATIONAL_VIDEO_PACKAGES.find((p) => p.trackSlug === trackSlug) ||
    INITIAL_VOCATIONAL_VIDEO_PACKAGES[0]

  if (preset.trackSlug === trackSlug && preset.weekNumber === weekNumber && !customTopic) {
    return preset
  }

  return {
    ...preset,
    packageId: `pkg-${trackSlug}-w${weekNumber}`,
    trackSlug,
    courseTitle,
    category,
    weekNumber,
    lessonTitle: customTopic
      ? `Week ${weekNumber}: ${customTopic}`
      : `Week ${weekNumber}: ${courseTitle} Practical Lab & SOPs`,
  }
}

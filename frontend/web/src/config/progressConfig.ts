/**
 * progressConfig.ts
 *
 * Single-source-of-truth configuration for the EduMinds Vocational
 * Progress Tracker, Sequential Locking, and Anti-Skip Guardrail.
 *
 * Adjust MIN_SECTION_READ_SECONDS here to change the countdown globally
 * across all vocational tracks, weeks, and modules.
 */

/** Minimum active seconds a student must spend on a section before "Mark Section Complete" unlocks. */
export const MIN_SECTION_READ_SECONDS = 30

/** Minimum percentage of an HTML5 video that must be watched to unlock the video section automatically. */
export const MIN_VIDEO_WATCH_PERCENT = 80

/** Minimum quiz pass mark (%) required to complete a week and unlock the next week. */
export const PASSING_QUIZ_PERCENT = 75

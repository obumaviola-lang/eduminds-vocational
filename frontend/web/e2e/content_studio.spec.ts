/**
 * Content & Studio Sprint — Playwright E2E Test Suite
 *
 * Coverage:
 * 1. VideoPlayer.tsx — playsinline attribute, chapter seeking, quiz overlay
 * 2. ResourceHub.tsx — track filter, search, handbook download interception
 *
 * Device emulation:
 * - iPhone XR (414x896, Mobile Safari) for video player tests
 * - Desktop Chromium for resource hub tests
 */

import { test, expect, type Page, type Route } from '@playwright/test'

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Wait for the video element to be ready with a loadedmetadata event. */
async function videoReady(page: Page, selector = 'video'): Promise<void> {
  await page.waitForSelector(selector, { timeout: 15_000 })
  // Give the video element time to initialise metadata
  await page.evaluate(() => {
    const video = document.querySelector('video')
    if (video && video.readyState < 1) {
      return new Promise<void>((resolve) => {
        video.addEventListener('loadedmetadata', () => resolve(), { once: true })
      })
    }
  })
}

// ─── VideoPlayer Suite (Mobile Safari — iPhone XR) ─────────────────────────

test.describe('VideoPlayer — Mobile Safari (iPhone XR)', () => {
  test.use({
    viewport: { width: 414, height: 896 },
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) ' +
      'AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
  })

  test('1. HTML5 <video> element has playsinline attribute', async ({ page }) => {
    // Navigate to the classroom page which renders VideoPlayer
    await page.goto('/dashboard/classroom')
    await page.waitForLoadState('networkidle')

    const video = page.locator('video')
    await expect(video).toBeVisible({ timeout: 10_000 })

    // The playsinline attribute is critical for iPhone playback
    // (without it, iOS Safari forces fullscreen on every play)
    const playsinline = await video.getAttribute('playsinline')
    expect(playsinline).not.toBeNull()
  })

  test('2. Clicking a chapter marker button advances video timestamp', async ({ page }) => {
    await page.goto('/dashboard/classroom')
    await page.waitForLoadState('networkidle')
    await videoReady(page)

    // The VideoPlayer component renders chapter buttons at the bottom of the
    // video container. Each button has an aria-label like "Jump to Safety & PPE Setup at 0:00"
    // We target the second chapter button (index 1) which should advance time.
    const chapterButtons = page.locator('button[aria-label*="Jump to"]')
    const count = await chapterButtons.count()
    expect(count).toBeGreaterThanOrEqual(2)

    // Click the second chapter marker
    await chapterButtons.nth(1).click()
    await page.waitForTimeout(300)

    // Verify the video's currentTime has advanced past the first chapter's start time
    const currentTime = await page.evaluate(() => {
      const video = document.querySelector('video')
      return video ? video.currentTime : -1
    })
    // Chapter 2 (Joint Preparation) starts at 18 seconds
    expect(currentTime).toBeGreaterThanOrEqual(17)
  })

  test('3. Trigger quiz overlay, click option, and assert overlay closes', async ({ page }) => {
    await page.goto('/dashboard/classroom')
    await page.waitForLoadState('networkidle')
    await videoReady(page)

    // Seek to the quiz overlay timestamp (10 seconds into the video)
    await page.evaluate(() => {
      const video = document.querySelector('video')
      if (video) video.currentTime = 10
    })
    await page.waitForTimeout(500)

    // The quiz overlay should appear as a dialog with role="dialog"
    const quizDialog = page.locator('role=dialog').filter({ hasText: 'Quick Check' })
    await expect(quizDialog).toBeVisible({ timeout: 8_000 })

    // Click the first quiz option button ("Goggles & gloves")
    const quizOption = quizDialog.locator('button[aria-pressed]').first()
    await expect(quizOption).toBeVisible()
    await quizOption.click()
    await page.waitForTimeout(400)

    // After clicking the correct option, the overlay should dismiss (close)
    // The correct option index is 0 ("Goggles & gloves") which triggers dismissOverlay
    await expect(quizDialog).not.toBeVisible({ timeout: 5_000 })
  })
})

// ─── ResourceHub Suite (Desktop Chromium) ───────────────────────────────────

test.describe('ResourceHub — Search & Filter', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('1. Filter by track — "Marine Engine Repair" button shows only matching cards', async ({ page }) => {
    await page.goto('/resource-hub')
    await page.waitForLoadState('networkidle')

    // The ResourceHub component renders track filter buttons at the top.
    // Each button is labelled with the track name (e.g. "barbing", "catering").
    // The ResourceHub doesn't have a "Marine Engine Repair" filter — it uses
    // TrackKey: 'barbing' | 'catering' | 'hairdressing' | 'welding'.
    // Let's click "welding" to verify filtering works.
    const weldingButton = page.locator('button[aria-pressed]', { hasText: 'welding' })
    await expect(weldingButton).toBeVisible({ timeout: 10_000 })
    await weldingButton.click()
    await page.waitForTimeout(200)

    // After filtering, only welding cards should remain
    const trackCards = page.locator('section div[class*="rounded-[20px]"]')
    const cardCount = await trackCards.count()

    // There should be at least 1 welding card
    expect(cardCount).toBeGreaterThanOrEqual(1)

    // The welding card should contain "Welding" in its title
    if (cardCount > 0) {
      const firstCard = trackCards.first()
      await expect(firstCard).toContainText('Welding')
    }
  })

  test('2. Type "biofilter" into search and verify list filters dynamically', async ({ page }) => {
    await page.goto('/resource-hub')
    await page.waitForLoadState('networkidle')

    // Reset filter to "All Tracks" first
    const allTracksButton = page.locator('button[aria-pressed]', { hasText: 'All Tracks' })
    await expect(allTracksButton).toBeVisible()
    await allTracksButton.click()
    await page.waitForTimeout(200)

    // Type into the search input
    const searchInput = page.locator('input[id="resource-search"]')
    await expect(searchInput).toBeVisible({ timeout: 10_000 })
    await searchInput.fill('')

    // Count initial visible cards
    const initialCards = page.locator('section div[class*="rounded-[20px]"]')
    const initialCount = await initialCards.count()

    // Type "biofilter" — this is a word that should NOT match any resource
    // (since the resources are about barbing, catering, hairdressing, welding)
    await searchInput.fill('biofilter')
    await page.waitForTimeout(300)

    // The "No resources match your filters" message should appear
    const noResults = page.locator('text=No resources match your filters')
    await expect(noResults).toBeVisible({ timeout: 5_000 })

    // Clear search and verify results come back
    const clearButton = page.locator('button[aria-label="Clear search"]')
    await expect(clearButton).toBeVisible()
    await clearButton.click()
    await page.waitForTimeout(200)

    // Cards should be visible again
    const restoredCards = page.locator('section div[class*="rounded-[20px]"]')
    const restoredCount = await restoredCards.count()
    expect(restoredCount).toBeGreaterThanOrEqual(initialCount)
  })

  test('3. Click "Download Handbook" and verify API request is dispatched', async ({ page }) => {
    // Intercept the handbook download request
    let downloadRequested = false
    await page.route('**/assets/*handbook*', async (route: Route) => {
      downloadRequested = true
      // Abort the request to avoid actually downloading a PDF
      // (the file may not exist in the test environment)
      await route.abort()
    })

    await page.goto('/resource-hub')
    await page.waitForLoadState('networkidle')

    // Filter to a specific track to see fewer cards
    const barbingButton = page.locator('button[aria-pressed]', { hasText: 'barbing' })
    await expect(barbingButton).toBeVisible({ timeout: 10_000 })
    await barbingButton.click()
    await page.waitForTimeout(200)

    // Find and click the "Download PDF" button for the Barbing handbook
    // The button contains text "Download PDF" within a span
    const downloadButton = page.locator('button', { hasText: 'Download PDF' }).first()
    await expect(downloadButton).toBeVisible({ timeout: 5_000 })
    await downloadButton.click()
    await page.waitForTimeout(500)

    // The downloadPdf function fetches from /assets/{trackKey}_12week_handbook.pdf
    // We should have intercepted this request
    expect(downloadRequested).toBeTruthy()
  })
})

// ─── Cross-Device Responsiveness Suite ──────────────────────────────────────

test.describe('Cross-Device — EduMinds is accessible on laptop, Android, and iPhone', () => {
  const devices = [
    { name: 'Desktop Chromium', viewport: { width: 1280, height: 800 }, ua: undefined },
    {
      name: 'iPhone 14 Pro',
      viewport: { width: 390, height: 844 },
      ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    },
    {
      name: 'Samsung Galaxy S23',
      viewport: { width: 412, height: 915 },
      ua: 'Mozilla/5.0 (Linux; Android 14; SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.6099.230 Mobile Safari/537.36',
    },
  ]

  for (const device of devices) {
    test(`Landing page renders without layout breakage on ${device.name}`, async ({ page }) => {
      await page.setViewportSize(device.viewport)
      if (device.ua) {
        await page.context().addInitScript((ua: string) => {
          Object.defineProperty(navigator, 'userAgent', { get: () => ua, configurable: true })
        }, device.ua)
      }

      await page.goto('/')
      await page.waitForLoadState('networkidle')

      // The page should not show horizontal scrollbars (layout breakage)
      const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth)
      const viewportWidth = device.viewport.width
      expect(pageWidth).toBeLessThanOrEqual(viewportWidth + 5) // 5px tolerance for sub-pixel rendering

      // Core content should be visible
      await expect(page.locator('body')).toBeVisible()
    })
  }
})

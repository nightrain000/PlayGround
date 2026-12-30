#!/usr/bin/env bash
set -euo pipefail
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR for capture output}"
/usr/bin/time -p mkdir -p "$CAPTURE_DIR"
if [[ "$(uname -s)" == Linux && -z "${DISPLAY:-}" ]]; then
  PLAYWRIGHT_DISPLAY="$HOME/.local/share/omgithub-playwright/display"
  if [[ ! -r "$PLAYWRIGHT_DISPLAY" ]]; then
    printf 'Playwright display configuration is unavailable: %s\\n' "$PLAYWRIGHT_DISPLAY" >&2
    exit 75
  fi
  DISPLAY=":$(/usr/bin/time -p cat "$PLAYWRIGHT_DISPLAY")"
  export DISPLAY
fi
CAPTURE_URL="$CAPTURE_URL" CAPTURE_DIR="$CAPTURE_DIR" RUNTIME_DIR="${RUNTIME_DIR:-/home/runner/work/_temp/omgithub-runtime}" /usr/bin/time -p node --input-type=module <<'NODE'
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

const runtime = join(process.env.HOME, '.local/share/omgithub-playwright')
const require = createRequire(join(runtime, 'package.json'))
let chromium
try {
  ;({ chromium } = require('playwright'))
} catch (error) {
  console.error(`Browser automation dependency unavailable: ${error.message}`)
  process.exit(75)
}
const config = JSON.parse(await (await import('node:fs/promises')).readFile(join(runtime, 'linux.json'), 'utf8'))
const output = process.env.CAPTURE_DIR
const url = process.env.CAPTURE_URL
mkdirSync(output, { recursive: true })
let browser
let exitCode = 0
try {
  try {
    browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 })
  } catch (error) {
    console.error(`Temporary browser launch failure: ${error.message}`)
    process.exitCode = 75
  }
  if (browser) for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    let page
    try {
      page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
      page.setDefaultTimeout(30000)
      const pageErrors = []
      page.on('pageerror', error => pageErrors.push(error.message))
      let response
      try {
        response = await page.goto(url, { waitUntil: 'load', timeout: 45000 })
      } catch (error) {
        console.error(`Temporary navigation failure (${name}): ${error.message}`)
        process.exitCode = 75
        throw error
      }
      if (!response || !response.ok()) {
        const status = response?.status()
        console.error(`Preview navigation returned HTTP ${status ?? 'no response'}`)
        process.exitCode = !status || [408, 429, 500, 502, 503, 504].includes(status) ? 75 : 1
        throw new Error(`Preview returned HTTP ${status ?? 'no response'}`)
      }
      await page.waitForFunction(() => {
        const canvas = document.querySelector('canvas')
        const body = document.body
        if (!canvas || !body || canvas.width < 2 || canvas.height < 2) return false
        const style = getComputedStyle(body)
        if (style.visibility === 'hidden' || style.display === 'none' || body.getBoundingClientRect().width === 0) return false
        try {
          const c = canvas.getContext('2d')
          if (!c) return false
          const pixels = c.getImageData(0, 0, canvas.width, canvas.height).data
          for (let i = 0; i < pixels.length; i += Math.max(4, Math.floor(pixels.length / 2000 / 4) * 4)) {
            if (pixels[i] || pixels[i + 1] || pixels[i + 2]) return true
          }
        } catch {}
        return false
      }, { timeout: 20000 })
      await page.waitForTimeout(700)
      await page.screenshot({ path: join(output, `final-${name}.png`), fullPage: false, timeout: 30000 })
      if (pageErrors.length) {
        console.error(`Application JavaScript error (${name}): ${pageErrors.join('; ')}`)
        process.exitCode = 1
        throw new Error('Application emitted browser errors')
      }
      console.log(`Saved ${join(output, `final-${name}.png`)}`)
    } catch (error) {
      if (!process.exitCode) {
        console.error(`Capture/rendering defect (${name}): ${error.message}`)
        process.exitCode = 1
      }
      break
    } finally {
      await page?.close().catch(() => { process.exitCode ||= 75 })
    }
  }
} finally {
  await browser?.close().catch(error => { console.error(`Browser close failed: ${error.message}`); process.exitCode ||= 75 })
}
NODE

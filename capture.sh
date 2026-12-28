#!/usr/bin/env bash
set -euo pipefail

: "${CAPTURE_URL:?Set CAPTURE_URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR}"

/usr/bin/time -p bash -n capture.sh
/usr/bin/time -p mkdir -p "$CAPTURE_DIR"

runtime="$HOME/.local/share/omgithub-playwright"
config="$runtime/linux.json"

/usr/bin/time -p node <<'NODE'
const fs = require('fs')
const path = require('path')
const { createRequire } = require('module')

const url = process.env.CAPTURE_URL
const output = process.env.CAPTURE_DIR
const runtime = path.join(process.env.HOME, '.local/share/omgithub-playwright')
const playwrightRequire = createRequire(path.join(runtime, 'package.json'))
let chromium
try {
  ;({ chromium } = playwrightRequire('playwright'))
} catch (error) {
  console.error(`Browser infrastructure error: ${error.message}`)
  process.exit(75)
}

const config = JSON.parse(fs.readFileSync(path.join(runtime, 'linux.json'), 'utf8'))
if (process.platform === 'linux') process.env.DISPLAY ||= ':' + fs.readFileSync(path.join(runtime, 'display'), 'utf8').trim()

let browser
async function timed(label, fn) {
  const started = Date.now()
  try { return await fn() }
  catch (error) {
    error.message = `${label}: ${error.message}`
    throw error
  }
  finally { console.log(`${label}: ${Date.now() - started}ms`) }
}

;(async () => {
  try {
    try {
      browser = await timed('Browser launch', () => chromium.launch({
        ...config.browser.launchOptions,
        timeout: 30000
      }))
    } catch (error) {
      error.exitCode = 75
      throw error
    }

    for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
      let page
      try {
        page = await timed(`${name} page setup`, () => browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 }))
      } catch (error) {
        error.exitCode = 75
        throw error
      }
      page.setDefaultTimeout(30000)

      const pageErrors = []
      page.on('pageerror', error => pageErrors.push(error.message))

      let response
      try {
        response = await timed(`${name} navigation`, () => page.goto(url, { waitUntil: 'networkidle', timeout: 45000 }))
      } catch (error) {
        error.exitCode = 75
        throw error
      }
      if (!response || !response.ok()) {
        const status = response?.status() || 0
        const error = new Error(`HTTP ${status} loading ${url}`)
        error.exitCode = [408, 429, 500, 502, 503, 504].includes(status) ? 75 : 1
        throw error
      }

      await timed(`${name} rendered content`, () => page.locator('#title-screen .title-menu #title-play').waitFor({ state: 'visible', timeout: 30000 }))
      await timed(`${name} fonts`, () => page.waitForFunction(() => document.fonts.status === 'loaded', null, { timeout: 30000 }))
      await timed(`${name} stabilize`, () => page.waitForTimeout(1200))

      if (pageErrors.length) throw new Error(`Rendering defect: ${pageErrors.join('; ')}`)

      await timed(`${name} screenshot`, () => page.screenshot({
        path: path.join(output, `final-${name}.png`),
        timeout: 30000,
        fullPage: true
      }))
      await page.close()
    }
  } catch (error) {
    if (!error.exitCode) error.exitCode = 1
    console.error(error.message)
    process.exitCode = error.exitCode
  } finally {
    if (browser) {
      try { await browser.close() } catch (error) { console.error(`Browser close failed: ${error.message}`); process.exitCode ||= 75 }
    }
  }
})()
NODE

code=$?
/usr/bin/time -p true
exit "$code"

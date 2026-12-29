// Opens the test page in the Chrome that is installed, for the checks in this folder.
import fs from 'node:fs'
import http from 'node:http'
import { chromium } from 'playwright-core'

const file = new URL('../index.html', import.meta.url)

// Runs in the page.
function tools() {
  // The page decodes its sounds in the order of DATA. Keep them, to know later which one is played.
  const { decodeAudioData } = BaseAudioContext.prototype
  const decoded = []
  let waiting = 0
  BaseAudioContext.prototype.decodeAudioData = function (bytes) {
    const i = waiting++
    return decodeAudioData.call(this, bytes).then(buffer => (decoded[i] = buffer))
  }
  const clips = () => Object.values(DATA).flatMap(icon => icon.clips).flatMap(clip => (clip.back ? [clip, clip.back] : [clip]))
  window.lab = {
    ready: () => clips().every((_, i) => decoded[i]),
    buffer: clip => decoded[clips().indexOf(clip)],
    ways: id => (DATA[id].clips[0].back ? ['there', 'back'] : ['']),
    wait: ms => new Promise(done => setTimeout(done, ms)),
    button: id => document.querySelector(`[data-icon="${id}"]`),
    // Clicks and holds the motion, so that any moment can be looked at.
    hold(id) {
      const svg = lab.button(id).querySelector('svg')
      for (const animation of svg.getAnimations({ subtree: true })) animation.cancel()
      lab.button(id).click()
      const all = svg.getAnimations({ subtree: true })
      for (const animation of all) animation.pause()
      const total = all[0].effect.getTiming().duration
      return { svg, total, at: t => all.forEach(a => (a.currentTime = Math.min(total - 0.01, t))), done: () => all.forEach(a => a.cancel()) }
    },
    // The drawing as it looks now. The box is the visible area, the icon itself is 0 0 24 24.
    async picture(svg, size, box) {
      const copy = svg.cloneNode(true)
      const now = [...svg.querySelectorAll('*')]
      ;[...copy.querySelectorAll('*')].forEach((el, i) => {
        if (!el.dataset.part) return
        const { transformOrigin, transform, opacity, strokeDasharray, strokeDashoffset } = getComputedStyle(now[i])
        Object.assign(el.style, { transformOrigin, transform, opacity, strokeDasharray, strokeDashoffset })
      })
      for (const [key, value] of Object.entries({ viewBox: box, width: size, height: size, xmlns: 'http://www.w3.org/2000/svg' })) copy.setAttribute(key, value)
      const image = new Image()
      image.src = `data:image/svg+xml,${encodeURIComponent(copy.outerHTML)}`
      await image.decode()
      return image
    },
    // How strongly each point is covered, for 40 units from -8 to 32.
    size: 200,
    async look(svg) {
      const { size } = lab
      const image = await lab.picture(svg, size, '-8 -8 40 40')
      const pen = (lab.pen ??= new OffscreenCanvas(size, size).getContext('2d', { willReadFrequently: true }))
      pen.clearRect(0, 0, size, size)
      pen.drawImage(image, 0, 0)
      return pen.getImageData(0, 0, size, size).data.filter((_, i) => i % 4 === 3)
    },
    other: (a, b) => a.reduce((n, v, i) => n + (Math.abs(v - b[i]) > 60), 0),
  }
}

// Nothing: the Chrome that is installed. 1: the browser of Playwright. A path: that browser.
const browserOf = value => (!value ? { channel: 'chrome' } : value.includes('/') ? { executablePath: value } : {})

export async function open({ init, ...options } = {}) {
  if (!fs.existsSync(file)) throw new Error('Run npm run build first')
  // Reading the audio output needs http, a file is not enough.
  const server = http.createServer((_, answer) => answer.setHeader('content-type', 'text/html').end(fs.readFileSync(file))).listen(0, '127.0.0.1')
  await new Promise(ready => server.once('listening', ready))
  const browser = await chromium.launch(browserOf(process.env.PLAYWRIGHT_CHROMIUM)) // without Chrome: 1, or the path of a browser that is installed
  const page = await (await browser.newContext({ viewport: { width: 1300, height: 1700 }, ...options })).newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.addInitScript(tools)
  if (init) await page.addInitScript(init)
  await page.goto(`http://127.0.0.1:${server.address().port}`)
  await page.waitForFunction(() => lab.ready()).catch(() => errors.push('Sounds did not load'))
  return { page, errors, close: () => Promise.all([browser.close(), server.close()]) }
}

export function fail(problems) {
  console.log(problems.length ? `\nPROBLEMS ${problems.length}\n${problems.join('\n')}` : '\nNo problems')
  if (problems.length) process.exitCode = 1
}

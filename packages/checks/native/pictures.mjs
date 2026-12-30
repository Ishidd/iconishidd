import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { chromium } from 'playwright-core'
import { PNG } from 'pngjs'
import { catalog } from '../../../site/catalog.mjs'
import { motions } from '../../../lab/motions.js'
import { states } from '../../../lab/states.js'
import { cache } from './device.mjs'

const cell = 112
const columns = 9
const capacity = columns * 14
const width = columns * cell
const height = capacity / columns * cell
const styles = ['outline', 'solid', 'tonal']
const pages = []
for (const step of ['rest', 'there', 'on', 'back']) {
  const cells = catalog.flatMap(({ two }, i) => !two && ['on', 'back'].includes(step) ? [] : styles.map(style => [i, style]))
  for (let i = 0; i < cells.length; i += capacity)
    pages.push({ step, id: step + i, cells: cells.slice(i, i + capacity) })
}
const file = name => path.join(cache, name + '.png')

export async function reference() {
  const lab = fs.readFileSync('../../../lab/index.html', 'utf8')
  const start = lab.indexOf('const DATA = ') + 13
  const data = JSON.parse(lab.slice(start, lab.indexOf('</script>', start)))
  const browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM ? {} : { channel: 'chrome' })
  try {
    const page = await browser.newPage({ viewport: { width, height } })
    await page.addScriptTag({ content: fs.readFileSync('../../../lab/player.js', 'utf8').replaceAll('export ', '') })
    for (const { step, id, cells } of pages) {
      const list = cells.map(([index, variant]) => {
        const { id, two } = catalog[index]
        return { art: data[id].art[variant], moves: two ? states[id].map(f => f()) : [motions[id]()] }
      })
      await page.evaluate(([step, list]) => {
        document.body.style.cssText = 'margin:0;display:grid;grid-template-columns:repeat(9,112px);grid-auto-rows:112px;color:#1c274c'
        document.body.replaceChildren()
        for (const [i, { art, moves }] of list.entries()) {
          const tile = document.createElement('div')
          tile.style.cssText = 'width:64px;height:64px;padding:24px'
          tile.innerHTML = art.replace(/( id="|url\(#)/g, '$1i' + i + '-')
          document.body.append(tile)
          const svg = tile.firstChild
          svg.setAttribute('width', 64)
          svg.setAttribute('height', 64)
          svg.style.display = 'block'
          if (step === 'on' || step === 'back') hold(svg, moves[0])
          if (step === 'there' || step === 'back') play(svg, moves[Number(step === 'back')], { stay: moves.length === 2 })
          for (const animation of svg.getAnimations({ subtree: true })) {
            animation.pause()
            animation.currentTime = animation.effect.getTiming().duration * 0.4
            // Rasterize the paused vector, not a scaled compositor bitmap.
            animation.commitStyles()
            animation.cancel()
          }
        }
      }, [step, list])
      await page.screenshot({ path: file('lab-' + id) })
    }
  } finally {
    await browser.close()
  }
}

function crop(app) {
  const screen = app.shot()
  const png = new PNG({ width, height })
  PNG.bitblt(screen, png, 0, app.top, width, height, 0, 0)
  return png
}

async function settle(app, avoid) {
  let previous = crop(app)
  for (let i = 0; i < 15; i++) {
    await wait(400)
    const next = crop(app)
    if (next.data.equals(previous.data) && (!avoid || !next.data.equals(avoid.data))) return next
    previous = next
  }
  return previous
}

export async function capture(app) {
  for (const page of pages) {
    if (process.env.SHEETS && !process.env.SHEETS.split(',').includes(page.id)) continue
    assert.equal(await app.ask(page), 'ready')
    // Wait until native views finish mounting and painting before pressing or capturing.
    let png = await settle(app)
    if (page.step === 'there' || page.step === 'back') {
      assert.equal(await app.ask('animate'), 'ready')
      png = await settle(app, png)
    }
    app.save('android-' + page.id, png)
    console.log(page.id, page.cells.length)
  }
}

// An icon that gets another style or color has to look like one that was drawn with it from the start.
export async function change(app) {
  const wrong = new Set()
  const only = process.env.SHEETS?.split(',')
  for (const page of pages.filter(({ step, id }) => step === 'rest' && (!only || only.includes(id)))) {
    assert.equal(await app.ask({ ...page, id: page.id + 'fresh' }), 'ready')
    const fresh = await settle(app)
    for (const before of [1, 2, 'color']) {
      assert.equal(await app.ask({ ...page, id: page.id + before, before }), 'ready')
      const old = await settle(app)
      assert(!old.data.equals(fresh.data))
      assert.equal(await app.ask('change'), 'ready')
      const now = await settle(app, old)
      for (const [i, [index, style]] of page.cells.entries()) {
        let most = 0
        for (let y = 0; y < cell; y++) {
          const from = ((Math.floor(i / columns) * cell + y) * width + i % columns * cell) * 4
          for (let j = from; j < from + cell * 4; j++) most = Math.max(most, Math.abs(now.data[j] - fresh.data[j]))
        }
        if (most > 8) wrong.add(`${catalog[index].name} ${style} after ${before === 'color' ? 'another color' : styles[(styles.indexOf(style) + before) % 3]}`)
      }
    }
    console.log(page.id, wrong.size, 'wrong so far')
  }
  assert.deepEqual([...wrong], [])
}

// Edge coverage can be any mix of the neighbouring colours.
// Count only the part outside that range, in both directions.
function excess(source, target, j) {
  let error = 0
  for (let channel = j; channel < j + 3; channel++) {
    let low = 255
    let high = 0
    for (let y = -1; y <= 1; y++) {
      const row = channel + y * width * 4
      for (let x = -4; x <= 4; x += 4) {
        const value = target[row + x] ?? 255
        low = Math.min(low, value)
        high = Math.max(high, value)
      }
    }
    error = Math.max(error, source[channel] - high, low - source[channel])
  }
  return error
}

export function compare() {
  const scores = []
  for (const { id, cells } of pages) {
    const [a, b] = ['lab-', 'android-'].map(prefix => PNG.sync.read(fs.readFileSync(file(prefix + id))))
    assert.equal(a.width, width)
    assert.equal(a.height, height)
    assert.equal(b.width, width)
    assert.equal(b.height, height)
    for (const [i, [index, style]] of cells.entries()) {
      let difference = 0
      let ink = 0
      let strong = 0
      const left = i % columns * cell
      const top = Math.floor(i / columns) * cell
      for (let y = top; y < top + cell; y++) {
        for (let x = left; x < left + cell; x++) {
          const j = (y * width + x) * 4
          const gap = Math.max(Math.abs(a.data[j] - b.data[j]), Math.abs(a.data[j + 1] - b.data[j + 1]), Math.abs(a.data[j + 2] - b.data[j + 2]))
          ink += 255 - a.data[j]
          if (gap) difference += Math.max(excess(a.data, b.data, j), excess(b.data, a.data, j))
          if (gap > 112) strong++
        }
      }
      assert(ink > 1000, `Blank reference for ${catalog[index].name} ${style} on ${id}`)
      const error = Math.round(10000 * difference / ink) / 100
      scores.push({ name: catalog[index].name, style, id, error, strong, left, top })
    }
  }
  const expected = (catalog.length * 2 + catalog.filter(c => c.two).length * 2) * styles.length
  assert.equal(scores.length, expected)
  scores.sort((a, b) => b.error - a.error)
  fs.writeFileSync(path.join(cache, 'scores.json'), JSON.stringify(scores))
  const limit = 1.2
  const maxStrong = Math.max(...scores.map(s => s.strong))
  console.log(`${scores.length} comparisons, tolerance: error <= ${limit}% and strong (>112/255) <= 12, worst error ${scores[0].error}% (${scores[0].name} ${scores[0].style} ${scores[0].id}), worst strong ${maxStrong}`)
  const different = scores.filter(s => s.error > limit || s.strong > 12)
  console.log(different.length, 'outside tolerance', [...new Set(different.map(s => s.name))].join(', '))
  assert.equal(different.length, 0)
}

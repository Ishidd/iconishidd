// npm run film -- outline home lock toggleState
// Draws 12 moments of each motion into lab/.cache/film-outline.png. Icons with two states get a row per direction.
// The thin square is the 24 unit frame, the red one is how the icon stays.
import fs from 'node:fs'
import { open } from './browser.mjs'

const [style, ...ids] = process.argv.slice(2)
if (!['outline', 'solid', 'tonal'].includes(style) || !ids.length) throw new Error('Use: npm run film -- <outline|solid|tonal> <icon> ...')
const { page, errors, close } = await open()
await page.click('#sound')
await page.click(`[value=${style}]`)
const image = await page.evaluate(async ids => {
  const [moments, size, left] = [12, 112, 90]
  const rows = ids.flatMap(id => lab.ways(id).map(way => [id, way]))
  const canvas = Object.assign(document.createElement('canvas'), { width: left + moments * (size + 2), height: rows.length * (size + 16) })
  const pen = canvas.getContext('2d')
  pen.fillStyle = '#fff'
  pen.fillRect(0, 0, canvas.width, canvas.height)
  pen.font = '11px sans-serif'
  for (const [row, [id, way]] of rows.entries()) {
    const y = row * (size + 16)
    const motion = lab.hold(id)
    pen.fillStyle = '#000'
    pen.fillText(id, 2, y + 40)
    pen.fillText(way, 2, y + 56)
    for (let i = 0; i < moments; i++) {
      const last = i === moments - 1
      const t = (motion.total * 0.9 * i) / (moments - 2)
      last ? motion.done() : motion.at(t)
      const x = left + i * (size + 2)
      const unit = size / 36
      pen.drawImage(await lab.picture(motion.svg, size * 2, '-6 -6 36 36'), x, y, size, size)
      pen.strokeStyle = last ? '#e33' : '#d5d5e5'
      pen.strokeRect(x + 6 * unit, y + 6 * unit, 24 * unit, 24 * unit)
      pen.fillStyle = '#777'
      pen.fillText(last ? 'stays' : Math.round(t), x + 26, y + size + 10)
    }
  }
  return canvas.toDataURL()
}, ids)
const file = new URL(`../.cache/film-${style}.png`, import.meta.url)
fs.writeFileSync(file, Buffer.from(image.split(',')[1], 'base64'))
console.log(`lab/.cache/film-${style}.png, page errors ${errors.length} ${errors[0] ?? ''}`)
await close()

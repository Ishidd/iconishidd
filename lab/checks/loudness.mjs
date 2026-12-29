// npm run loudness            every sound that stands out
// npm run loudness -- home    these icons, whatever they measure
// Compares the loudest 50 ms and 400 ms of each sound with the middle one of all, the way the ear weighs them (ITU-R BS.1770).
// The approved sounds lie between -4 and +4 dB. Shrill sounds seem louder than they measure, so listen as well.
import fs from 'node:fs'
import { fail } from './browser.mjs'

const wanted = process.argv.slice(2)
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const begin = html.indexOf('const DATA = ') + 13
const icons = JSON.parse(html.slice(begin, html.indexOf('</script>', begin)))

const filter = (x, [b0, b1, b2, a1, a2]) => {
  let [x1, x2, y1, y2] = [0, 0, 0, 0]
  return x.map(v => {
    const y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
    ;[x2, x1, y2, y1] = [x1, v, y1, y]
    return y
  })
}
// The two filters of the standard, for 48 kHz.
const weigh = x => filter(filter(x, [1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585]), [1, -2, 1, -1.99004745483398, 0.99007225036621])
function loudest(channels, ms) {
  const length = ms * 48
  let [sum, top] = [0, 0]
  for (let i = 0; i < channels[0].length; i++) {
    for (const x of channels) sum += x[i] ** 2 - (i >= length ? x[i - length] ** 2 : 0)
    top = Math.max(top, sum)
  }
  return 10 * Math.log10(top / length)
}
const rows = Object.entries(icons).flatMap(([id, { clips: [clip] }]) => [[id, clip], [`${id} back`, clip.back]].filter(([, sound]) => sound).map(([name, { wav }]) => {
  const bytes = Buffer.from(wav, 'base64')
  const channels = [44, 46].map(from => weigh(Float64Array.from({ length: (bytes.length - 44) / 4 }, (_, i) => bytes.readInt16LE(from + i * 4) / 32768)))
  return { id, name, short: loudest(channels, 50), long: loudest(channels, 400) }
}))
const problems = []
for (const key of ['short', 'long']) {
  const middle = rows.map(row => row[key]).sort((a, b) => a - b)[rows.length >> 1]
  for (const row of rows) row[key] -= middle
}
const text = ({ name, short, long }) => `${name.padEnd(20)} 50 ms ${short.toFixed(1).padStart(5)} dB, 400 ms ${long.toFixed(1).padStart(5)} dB`
for (const row of rows) {
  if (wanted.includes(row.id)) console.log(text(row))
  if (Math.max(Math.abs(row.short), Math.abs(row.long)) > 4 && (!wanted.length || wanted.includes(row.id))) problems.push(text(row))
}
console.log(`${rows.length} sounds measured`)
fail(problems)

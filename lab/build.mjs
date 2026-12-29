// Turns motions and recordings into sounds, takes the drawings apart and writes everything into one file: lab/index.html
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import { doodle, motions, scribble } from './motions.js'
import { toKeyframes } from './player.js'
import { score } from './score.js'
import { states } from './states.js'
import { levels, materials, recipes, stateRecipes } from './recipes.js'
import { loudest, RATE, render, snippet } from './synth.js'

const here = new URL('./', import.meta.url)
const read = name => fs.readFileSync(new URL(name, here), 'utf8')
const clips = JSON.parse(read('clips.json'))
// Where each recording comes from. This file is private and not in git. Without it the build is silent, for people who build a motion.
const silent = !fs.existsSync(new URL('sources.json', here))
const sources = silent ? {} : JSON.parse(read('sources.json'))
const solar = JSON.parse(read('../node_modules/@iconify-json/solar/icons.json')).icons

// ---- sound

const db = x => 20 * Math.log10(x + 1e-9)

async function source({ id }) {
  const from = sources[id]
  if (!from) throw new Error(`${id} is missing in lab/sources.json`)
  const file = new URL(`.cache/${from.id}.mp3`, here)
  if (!fs.existsSync(file)) {
    const answer = await fetch(from.preview)
    if (!answer.ok) throw new Error(`${id} answered ${answer.status}`)
    fs.mkdirSync(new URL('.cache/', here), { recursive: true })
    fs.writeFileSync(file, Buffer.from(await answer.arrayBuffer()))
  }
  const bytes = fs.readFileSync(file)
  const sha256 = createHash('sha256').update(bytes).digest('hex')
  if (from.sha256 !== sha256) throw new Error(`${id} is not the file that was checked`)
  return bytes
}

// Bass that small speakers cannot play only makes the rest quieter. The heartbeat is all bass, so it keeps it.
function decode(bytes, bass) {
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', '-', '-ac', '1', '-ar', RATE, '-af', `highpass=f=${bass ? 40 : 130}`, '-f', 'f32le', '-'], { input: bytes, maxBuffer: 1 << 28 })
  return new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))
}

function cut(all, start, length) {
  const x = all.slice(Math.max(0, Math.round(start * RATE)), Math.round((start + length) * RATE))
  const fadeIn = 0.002 * RATE
  const fadeOut = Math.min(0.4 * x.length, 0.25 * RATE)
  for (let i = 0; i < x.length; i++) x[i] *= Math.min(1, i / fadeIn) * Math.min(1, (x.length - 1 - i) / fadeOut) ** 2
  if (!loudest(x)) throw new Error('silent cut')
  return x
}

// First moment within 10 dB of the loudest 2 ms.
export function onsetOf(x) {
  const step = 96
  const level = Array.from({ length: Math.floor(x.length / step) }, (_, i) => Math.hypot(...x.subarray(i * step, (i + 1) * step)))
  const top = Math.max(...level)
  return (level.findIndex(v => v > top * 0.316) * step) / RATE
}

function wav([left, right]) {
  const size = left.length * 4
  const out = Buffer.alloc(44 + size)
  out.write('RIFF', 0)
  out.writeUInt32LE(36 + size, 4)
  out.write('WAVEfmt ', 8)
  out.writeUInt32LE(16, 16)
  out.writeUInt16LE(1, 20)
  out.writeUInt16LE(2, 22)
  out.writeUInt32LE(RATE, 24)
  out.writeUInt32LE(RATE * 4, 28)
  out.writeUInt16LE(4, 32)
  out.writeUInt16LE(16, 34)
  out.write('data', 36)
  out.writeUInt32LE(size, 40)
  for (let i = 0; i < left.length; i++) {
    out.writeInt16LE(Math.round(left[i] * 32767), 44 + i * 4)
    out.writeInt16LE(Math.round(right[i] * 32767), 46 + i * 4)
  }
  return out
}

// ---- drawings

// The elements of an icon body, each with the attributes of the group around it.
function elements(body) {
  const found = []
  const open = []
  for (const [tag, close, name, attributes, self] of body.matchAll(/<(\/?)(\w+)([^>]*?)(\/?)>/g)) {
    if (name === 'g') close ? open.pop() : open.push(attributes)
    else if (!close) found.push(`<g${open.join('')}>${self ? tag : tag.replace('>', '/>')}</g>`)
  }
  return found
}
// Solar has no solid paper plane.
const instead = { 'plain-bold': 'plain-bold-duotone' }
const drawing = name => elements(solar[instead[name] ?? name].body.replaceAll('stroke-width="1.5"', 'stroke-width="1.6216"')) // 1.5 after scaling
const part = (name, pivot, ...content) => `<g data-part="${name}"${/^(ripple|fx)/.test(name) ? ' opacity="0"' : ''} style="transform-origin:${pivot[0]}px ${pivot[1]}px">${content.join('')}</g>`
const opaque = list => list.map(e => e.replace(/ opacity="[^"]*"/, ''))
const TICK = 'd="M8.5 12.5L10.5 14.5L15.5 9.5" fill="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" pathLength="1"'

// l, b, t: elements of the outline (linear), solid (bold) and tonal (bold duotone) drawing.
const single = pivot => (...styles) => styles.map(art => part('all', pivot, ...art))
// Holes are cut with a mask, so that they can move.
const punch = (id, body, holes) =>
  `<mask id="${id}-cut" maskUnits="userSpaceOnUse" x="-12" y="-12" width="48" height="48"><rect x="-12" y="-12" width="48" height="48" fill="#fff"/>${holes.replaceAll('currentColor', '#000')}</mask><g mask="url(#${id}-cut)">${body}</g>`
const punched = (id, body, holes) => punch(id, opaque([body])[0], holes)
const clip = (id, d, content) => `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${content}</g>`
// One of the shapes inside a path.
const sub = (element, i) => element.replace(/ d="([^"]+)"/, (_, d) => ` d="${d.split(/(?=M)/)[i]}"`)

// Extras, our own drawings. They only show during a motion.
const LINE = 'fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"'
// The same line for something that stays: as thick as the outline drawing.
const BOLD = LINE.replace('1.5', '1.6216')
const SHAPE = 'fill="currentColor" stroke="currentColor" stroke-width=".8" stroke-linejoin="round"'
const star = (points, big, small) => `<path ${SHAPE} d="M${Array.from({ length: points * 2 }, (_, i) => [i % 2 ? small : big, (i * Math.PI) / points]).map(([r, a]) => `${(r * Math.sin(a)).toFixed(2)} ${(-r * Math.cos(a)).toFixed(2)}`).join('L')}z"/>`
const STAR = star(5, 2.3, 1.05)
const HEART = `<path ${SHAPE} d="M0 2C-3.4-.4-2.4-2.2-1.2-2.2C-.5-2.2 0-1.7 0-1.2C0-1.7.5-2.2 1.2-2.2C2.4-2.2 3.4-.4 0 2z"/>`
const at = (x, y, shape) => `<g transform="translate(${x} ${y})">${shape}</g>`
const spark = (name, x, y) => part(name, [x, y], at(x, y, star(4, 2.4, 0.7)))
const rays = (name, [x, y], from, to, angles) =>
  part(name, [x, y], `<path ${LINE} d="${angles.map(a => [from, to].map(r => `${(x + r * Math.cos((a * Math.PI) / 180)).toFixed(2)} ${(y + r * Math.sin((a * Math.PI) / 180)).toFixed(2)}`)).map(([a, b]) => `M${a}L${b}`).join('')}"/>`)
const dot = (name, x, y, r) => part(name, [x, y], `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor"/>`)
const waves = (y, inset = 0) => [['fxLeft', inset - 1.2, inset - 2.8], ['fxRight', 25.2 - inset, 26.8 - inset]].map(([name, x, far]) => part(name, [x, y], `<path ${LINE} d="M${x} ${y - 3.5}Q${far} ${y} ${x} ${y + 3.5}"/>`)).join('')
const ripples = ([x, y]) => ['ripple', 'ripple2'].map(name => part(name, [x, y], `<ellipse cx="${x}" cy="${y}" rx="9" ry="2.2" fill="none" stroke="currentColor" stroke-width="1.4"/>`)).join('')

const zed = (name, x, y, r) => part(name, [x, y], `<path ${LINE.replace('1.5', '1.4')} d="M${x - r / 1.4} ${y - r / 1.4}H${x + r / 1.4}L${x - r / 1.4} ${y + r / 1.4}H${x + r / 1.4}"/>`)
// A line that gets drawn, and leaves again.
const stroke = (name, d, look = LINE) => `<path data-part="${name}" opacity="0" ${look} pathLength="1" d="${d}"/>`
// Crosses something out, with a gap beside the line.
const slash = (id, art) => {
  const line = look => stroke('fxSlash', 'M2.6 2.6L21.4 21.4', look)
  return punch(id, art, line(LINE.replace('1.5', '4.8'))) + line()
}
// A line drawing at the size that the solid and tonal ones have.
const inset = art => `<g transform="matrix(.925 0 0 .925 .9 .9)">${art}</g>`
const outlineOf = element => element.match(/ d="([^"]+)"/)[1]
// The other way round, for a solid drawing in the outline style.
const outset = art => `<g transform="matrix(1.08108 0 0 1.08108 -.97297 -.97297)">${art}</g>`
// Shows only what lies under some shapes, which can move.
const reveal = (id, art, shapes) => `<mask id="${id}-show" maskUnits="userSpaceOnUse" x="-12" y="-12" width="48" height="48">${shapes.replaceAll('currentColor', '#fff')}</mask><g mask="url(#${id}-show)">${art}</g>`
// An empty icon that fills up: the line, and the filled drawing as far as the shapes show it.
const fills = (id, line, solid, tonal, shapes) => [part('fade', [12, 12], line) + reveal(`${id}-line`, outset(solid), shapes), part('fade', [12, 12], inset(line)) + reveal(`${id}-solid`, solid, shapes), part('fade', [12, 12], inset(line)) + reveal(`${id}-tone`, tonal, shapes)]
const eyes = (l, b, t) => [l[0] + part('pupil', [12, 12], l[1]), punched('eye', t[0], part('pupil', [12, 12], t[1])), t[0] + part('pupil', [12, 12], t[1])]

// A sign on a disc. In the solid style the sign is a hole.
const badge = (id, l, t, marks) => [l[0] + marks(l.slice(1)), punched(id, t[0], marks(t.slice(1))), t[0] + marks(t.slice(1))].map(all => part('disc', [12, 12], all))

// A chevron that pushes a page away. side: 1 for the right, -1 for the left.
const flick = (side, styles) => styles.map((art, i) => part('fxPage', [12 + 8.6 * side, 12], `<rect ${i ? SHAPE : LINE} opacity="${i === 2 ? 0.5 : 1}" x="${9.3 + 8.6 * side}" y="7.4" width="5.4" height="9.2" rx="1.2"/>`) + part('arrow', [12, 12], ...art))

const parts = {
  bell(l, b, t) {
    const make = (body, clapper) => part('clapper', [12, 2], clapper) + part('body', [12, 2], body) + waves(9)
    return [make(l[0], l[1]), make(b[1], b[0]), make(t[0], t[1])]
  },
  lock(l, b, t) {
    const make = ([body, shackle]) => part('all', [12, 12], part('fxLeg', [6, 10], `<path ${LINE} stroke-linecap="butt" d="M6 6.5V10.2"/>`.replace(' stroke-linecap="round"', '')), part('shackle', [6, 10], shackle), part('body', [12, 22], body)) + rays('fxClick', [12, 8], 8.2, 10.2, [-135, -90, -45])
    return [make(l), make(opaque(t)), make(t)]
  },
  scissors(l, b, t) {
    const strip = (name, x) => part(name, [x, 5], `<path ${LINE} d="M${x} 5H12"/>`)
    const make = ([left, right]) => strip('fxLeft', -1) + strip('fxRight', 25) + part('both', [12, 12.67], part('left', [12, 12.67], left), part('right', [12, 12.67], right))
    return [make(l), make(opaque(t)), make(t)]
  },
  trash(l, b, t) {
    // Below the rim the ball is inside the can.
    const ball = clip('trash-rim', 'M-12-12h48V7.6H-12z', part('fxBall', [9.6, 11], at(9.6, 11, star(7, 2, 1.55))))
    const make = (lid, can) => ball + part('can', [12, 21], ...can) + part('lid', [20.5, 6], ...lid)
    return [make(l.slice(0, 2), l.slice(2)), make([b[0]], [b[1]]), make([t[2]], [t[3], t[0], t[1]])]
  },
  camera(l, b, t) {
    // The solid lens is a disc inside a hole, so it can shrink by itself.
    const [shell, hole, disc, flash] = b[0].match(/ d="([^"]+)"/)[1].split(/(?=M)/)
    const solid = d => b[0].replace(/ d="[^"]+"/, ` d="${d}"`)
    const heart = at(12, -1.4, HEART)
    const sheet = 'M7.4 3V-4Q7.4 -5.2 8.6 -5.2H15.4Q16.6 -5.2 16.6 -4V3'
    const photo = art => clip('camera-top', 'M-6-12h36V1.6H-6z', part('fxPhoto', [12, 2], art))
    const full = photo(punched('camera-photo', `<path fill="currentColor" d="${sheet}z"/>`, heart))
    const make = (body, lens, y, print) => part('all', [12, 21], print, ...body, part('lens', [12, y], lens)) + spark('fxFlash', 22, 2.5)
    return [make([l[1], l[2]], l[0], 13, photo(`<path ${LINE} d="${sheet}"/>${heart}`)), make([solid(shell + hole + flash)], solid(disc), 13.36, full), make([t[0], t[1]], t[2], 13.36, full)]
  },
  download(l, b, t) {
    const tick = part('fxTick', [12, 11], '').replace(/<g(.*)><\/g>/, `<path$1 ${LINE.replace('1.5', '1.7')} pathLength="1" d="M7 10.8L10.6 14.4L17.4 6.8"/>`)
    const make = (tray, arrow) => part('tray', [12, 21], tray) + part('arrow', [12, 16], arrow) + tick
    return [make(l[0], l[1]), make(b[1], b[0]), make(t[0], t[1])]
  },
  gear(l) {
    // Solar's solid gear is off center and not quite even, so a turned tooth would not fit. The outline is.
    const teeth = l[1].match(/ d="([^"]+)"/)[1]
    const shape = d => `<path fill="currentColor" d="${d}"/>`
    const hub = art => part('hub', [12, 12], art)
    const hole = hub(shape('M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6Z'))
    // The same gear, smaller.
    const small = art => part('fxGear', [21.4, 21.4], `<g transform="translate(21.4 21.4) scale(.38) translate(-12 -12)">${art}</g>`)
    const line = small(`<path ${LINE.replace('1.5', '4')} d="${teeth}"/>`)
    const full = small(punch('gear-small', shape(teeth), '<circle cx="12" cy="12" r="3.4" fill="#000"/>'))
    return [l[1] + hub(l[0]), punched('gear', shape(teeth), hole), `<g opacity=".5">${shape(teeth)}</g>` + hole].map((all, i) => part('gear', [12, 12], all) + (i ? full : line))
  },
  heart: (...styles) => styles.map(all => part('heart', [12, 12], ...all) + part('fxHeart0', [22, 4], at(22, 4, HEART)) + part('fxHeart1', [2, 4], at(2, 4, HEART))),
  drop: (...styles) => styles.map(all => part('drop', [12, 12], ...all) + ripples([12, 20.5]) + dot('fxSplash0', 11, 19.5, 0.9) + dot('fxSplash1', 12, 19.5, 1.4) + dot('fxSplash2', 13, 19.5, 1.1)),
  fire: (...styles) => styles.map(([outer, inner]) => part('flare', [12, 22], part('outer', [12, 22], outer), inner ? part('inner', [11.5, 22], inner) : '') + dot('fxEmber0', 5, 6, 1) + dot('fxEmber1', 19, 7, 1.1) + dot('fxEmber2', 15.5, 2, 0.9)),
  check(l, b, t) {
    const tick = color => `<path data-part="tick" ${TICK} stroke="${color}"/>`
    const cut = `<mask id="tick-cut"><path fill="#fff" d="M0 0h24v24H0z"/>${tick('#000')}</mask><circle cx="12" cy="12" r="10" fill="currentColor" mask="url(#tick-cut)"/>`
    const done = part('fxDone', [12, 12], Array.from({ length: 8 }, (_, i) => `<circle cx="${(12 + 14.6 * Math.cos((i * Math.PI) / 4)).toFixed(2)}" cy="${(12 + 14.6 * Math.sin((i * Math.PI) / 4)).toFixed(2)}" r="${i % 2 ? 0.8 : 1.1}" fill="currentColor"/>`).join(''))
    return [part('disc', [12, 12], l[0], tick('currentColor').replace('"1.5"', '"1.6216"')), part('disc', [12, 12], cut), part('disc', [12, 12], t[0], tick('currentColor'))].map(disc => disc + done)
  },
  wifi(l, b, t) {
    const dot = [12.02, 19.46]
    const make = (arcs, end) => part('dot', dot, end) + arcs.map((e, i) => part(`arc${i + 1}`, dot, e)).join('')
    return [make(l.slice(0, 3), l[3]), make(b.slice(1), b[0]), make(t.slice(0, 3), t[3])]
  },
  key: (...styles) => styles.map(art => `<g transform="rotate(-45 12 12)">${part('key', [12, 12], `<g transform="rotate(45 12 12)">${art.join('')}</g>`)}</g>` + rays('fxClick', [2, 22], 2.6, 4.4, [85, 135, 185])),
  toggle(l, b, t, x = 16) {
    const make = (track, knob) => part('switch', [12, 12], part('track', [12, 12], track), knob)
    const knob = shape => part('knob', [x, 12], shape)
    return [make(l[0], knob(l[1])), make(punched('toggle', t[0], knob(t[1])), ''), make(t[0], knob(t[1]))]
  },
  gift(l, b, t) {
    const make = (lid, box) => part('gift', [12, 22], part('fxStar', [13, 10], at(13, 10, STAR)), box, part('lid', [2.4, 12], lid))
    const split = (art, id) => {
      const half = (name, y) => clip(`${id}-${name}`, `M0 ${y}h24v12.75H0z`, art.join(''))
      return make(half('lid', 0), half('box', 12.65))
    }
    return [split(l, 'gift-line'), make(b[0] + b.slice(3).join(''), b[1] + b[2]), split(t, 'gift-tone')]
  },
  pin(l, b, t) {
    const dot = shape => part('dot', [12, 10], shape)
    const make = (...body) => part('pin', [12, 22], ...body) + ripples([12, 22.3])
    return [make(l[0], dot(l[1])), make(punched('pin', sub(b[0], 0), dot(t[1]))), make(t[0], dot(t[1]))]
  },
  home(l, b, t) {
    const step = shape => part('step', [12, 18], shape)
    return [l[0] + step(l[1]), punched('home', sub(b[0], 0), step(sub(b[0], 1))), t[0] + step(t[1])].map(all => part('house', [12, 22], all))
  },
  letter(l, b, t) {
    // The sheet is two halves with a fold between them. It comes out of the envelope, then the upper half opens.
    const text = (y, end) => `<path ${LINE} d="M9 ${y}H${end}"/>`
    const sheet = (low, high) => clip('letter-out', 'M-6-12h36V2.3H-6z', part('fxSheet', [12, 0], low, part('fold', [12, -1.2], high)))
    const lines = sheet(`<path ${LINE} d="M5.8 4V-1.2H18.2V4"/>`, `<path ${LINE} d="M5.8 -1.2V-5Q5.8 -6.2 7 -6.2H17Q18.2 -6.2 18.2 -5V-1.2"/>` + text(-3.7, 13))
    const block = (id, d, line) => punched(`letter-${id}`, `<path fill="currentColor" d="${d}"/>`, line)
    const full = sheet(block('low', 'M5 4V-1.3H19V4z', text(0.6, 15)), block('high', 'M5 -1.2V-5Q5 -7 7 -7H17Q19 -7 19 -5V-1.2z', text(-2.8, 13)))
    const flap = shape => part('flap', [12, 4], shape)
    return [part('letter', [12, 20], l[0], flap(l[1]), lines), part('letter', [12, 20], punched('letter', sub(b[0], 0), flap(sub(b[0], 1))), full), part('letter', [12, 20], t[0], flap(t[1]), full)]
  },
  clapper(l, b, t) {
    const make = (board, ...arm) => part('clapper', [12, 22], board, part('arm', [2.1, 8], ...arm)) + rays('fxClap', [21.5, 7.5], 2.6, 4.8, [-50, -5, 40])
    const line = d => l[1].replace(/ d="[^"]+"/, ` d="${d}"`)
    const base = line('M2.1 8H21.9Q22 9 22 12C22 21 21 22 12 22S2 21 2 12Q2 9 2.1 8Z')
    const top = line('M2.1 8C2.4 2.5 4 2 12 2S21.6 2.5 21.9 8Z')
    return [make(base, top, l[2], l[3]), make(b[1], b[0], ...b.slice(2)), make(t[3], ...t.slice(0, 3))]
  },
  disk(l, b, t) {
    // Below the slot the disk is inside the drive.
    const make = (...art) => clip('disk-slot', 'M-6-12h36V22.85H-6z', part('disk', [12, 22], ...art)) + part('fxSlot', [12, 24.4], `<path ${LINE} d="M1 24.4H23"/>`)
    return [make(l[0], l[1], l[2]), make(...b), make(...t)]
  },
  crop(l, b, t) {
    const make = (inner, outer, square) => part('inner', [12, 12], ...inner) + part('outer', [12, 12], outer) + part('square', [12, 12], square)
    const [corner, stubs] = [/M2 5H5M19 19V22/, /M8 5H.*(?=M2 5)/].map(rest => l[1].replace(rest, ''))
    const tonal = t => make([t[0], t[2], t[4]], t[3], t[1])
    return [make([l[0], stubs], corner, l[2]), tonal(opaque(t)), tonal(t)]
  },
  unlink(l, b, t) {
    const make = (upper, lower, marks) => part('upper', [16, 8], upper) + part('lower', [9, 16], lower) + part('marks', [7, 9], ...marks)
    return [make(l[2], l[3], l.slice(0, 2)), make(b[0], b[3], b.slice(1, 3)), make(t[0], t[1], t.slice(2))]
  },
  clock(l, b, t) {
    const hands = width => `<g stroke="currentColor" stroke-linecap="round" stroke-width="${width}">${part('hour', [12, 12], '<path d="M12 12l2.5 2.5"/>')}${part('minute', [12, 12], '<path d="M12 12V8"/>')}</g>`
    return [l[0] + hands(1.6216), punched('clock', t[0], hands(1.5)), t[0] + hands(1.5)].map(all => part('clock', [12, 12], all) + rays('fxDing', [12, 12], 12.2, 14.4, [-90, -45, 0, 45, 90, 135, 180, 225]))
  },
  refresh: single([12, 12]),
  alarm: (...styles) => styles.map((art, i) => {
    // The filled bells have a wider gap to cross as they stretch down.
    const y = i ? -5.5 : 3.25
    return part('alarm', [12, 22], ...art.slice(0, -2), part('left', [5.5, y], art.at(-2)), part('right', [18.5, y], art.at(-1))) + waves(13)
  }),
  trophy(l, b, t) {
    const make = (star, ...cup) => part('cup', [12, 22], ...cup, star) + spark('fxLeft', 1.5, 1) + spark('fxRight', 22.8, 2.4)
    const star = shape => part('star', [12, 8.6], shape)
    return [make(star(l[3]), ...l.slice(0, 3), ...l.slice(4)), make('', b[0], b[1], punched('trophy', sub(b[2], 0), star(sub(b[2], 1)))), make(star(t[6]), ...t.slice(0, 6))]
  },
  search(l, b, t) {
    const find = part('fxFind', [11.5, 11.5], at(11.5, 11.5, STAR))
    return [part('glass', [12, 12], ...l, find), part('glass', [12, 12], punched('search', b[0], find)), part('glass', [12, 12], ...t, find)]
  },
  like(l, b, t) {
    const make = (cuff, hand) => part('cuff', [3.4, 22], ...cuff) + part('hand', [7, 22], ...hand) + rays('fxCheer', [9.4, 2.4], 3.4, 5.4, [-145, -100, -55])
    return [make(l.slice(0, 2), l.slice(2)), make([b[0]], [b[1]]), make([t[1]], [t[0]])]
  },
  bookmark(l, b, t) {
    const heart = part('fxHeart', [12, 12], at(12, 12, HEART))
    const make = (...art) => clip('bookmark-edge', 'M-6 1.15h36V30H-6z', part('mark', [12, 2], ...art)) + part('fxEdge', [12, 1], `<path ${LINE} d="M1 1.2H23"/>`)
    return [make(...l, heart), make(punched('bookmark', sub(b[0], 0), sub(b[0], 1) + heart)), make(...t, heart)]
  },
  chat(l, b, t) {
    const dots = [7.4, 12, 16.6].map((x, i) => part(`fxDot${i}`, [x, 12.2], `<circle cx="${x}" cy="12.2" r="1.35" fill="currentColor"/>`)).join('')
    return [part('bubble', [3, 21], l[0], dots), part('bubble', [3, 21], punched('chat', b[0], dots)), part('bubble', [3, 21], punch('chat', t.join(''), dots))]
  },
  balloon(l, b, t) {
    const make = (balloon, knot) => part('knot', [12, 18.5], ...knot) + part('balloon', [12, 18.5], ...balloon) + rays('fxBurst', [12, 10], 6.5, 10, [-90, -45, 0, 35, 145, 180, 225])
    return [make(l.slice(0, 2), [l[2]]), make([b[1]], [b[0]]), make([t[1], t[3]], [t[0], t[2]])]
  },
  bolt: (...styles) => styles.map(art => part('bolt', [10.5, 22], ...art) + rays('fxStrike', [10.5, 22.6], 3.4, 6, [-28, 8, 172, 208])),
  rocket: (...styles) => styles.map(art => [[4.5, 19.5, 1.9], [6, 20.5, 1.6], [4, 20, 1.5]].map(([x, y, r], i) => dot(`fxPuff${i}`, x, y, r)).join('') + part('rocket', [12, 12], ...art)),
  pen: (...styles) => styles.map(art => `<path data-part="ink" opacity="0" ${LINE} pathLength="1" d="M${scribble.map(p => p.map(v => v.toFixed(2)).join(' ')).join('L')}"/>` + part('pen', [2.4, 21.6], ...art)),
  document(l, b, t) {
    const lines = width => [8, 12, 16].map((y, i) => `<path data-part="line${i}" d="M8 ${y}H${i === 2 ? 13 : 16}" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" pathLength="1"/>`).join('')
    // Two halves that share a small strip, so no gap shows between them.
    const halves = body => clip('document-low', 'M0 11.6h24V24H0z', body) + part('fold', [12, 12], clip('document-high', 'M0 0h24v12.4H0z', body))
    const flat = halves(opaque([t[0]])[0])
    const crease = part('fxCrease', [12, 12], `<path ${LINE} d="M3 12H21"/>`)
    return [halves(l[0]) + crease + lines(1.6216), punch('document', flat, lines(1.5)), `<g opacity=".5">${flat}</g>` + lines(1.5)].map(all => part('sheet', [12, 22], all))
  },
  volume: (...styles) => styles.map(([body, far, near], i) => part('speaker', [9, 12], body) + part('near', [18, 12], near) + part('far', [20, 12], far) + part('fxWide', [23, 12], `<path ${LINE} opacity="${i === 2 ? 0.5 : 1}" d="M22.8 3.6C22.8 3.6 25 6.4 25 12S22.8 20.4 22.8 20.4"/>`)),
  chart(l, b, t) {
    // The bars come up from behind the base line.
    const make = (y, base, bars) => clip('chart-base', `M0-12h24V${y}H0z`, bars.map((bar, i) => part(`bar${i}`, [12, y], bar)).join('')) + base + rays('fxTop', [12, 1.4], 1.8, 3.8, [-140, -90, -40])
    const filled = shade => {
      const bar = (x, y) => `<g opacity="${shade}"><rect fill="currentColor" x="${x}" y="${y}" width="4.5" height="${21.5 - y}" rx=".75"/></g>`
      return make(20.5, `<rect fill="currentColor" opacity="${shade}" x="1" y="20.5" width="21.5" height="1.5" rx=".75"/>`, [bar(15.5, 13), bar(3.5, 8), t[0]])
    }
    return [make(22, l[0], [l[1], l[3], l[2]]), filled(1), filled(0.5)]
  },
  down: (...styles) => styles.map(art => part('arrow', [12, 12], ...art) + [13.4, 17.6, 21.8].map((y, i) => part(`fxItem${i}`, [12, y], `<path ${LINE} d="M6 ${y}H18"/>`)).join('')),
  help(l, b, t) {
    const small = at => `<g transform="translate(${at}) scale(.55) translate(-12 -12)">${l.slice(1).join('').replaceAll('"1.6216"', '"2.8"')}</g>`
    const asks = part('fxAsk0', [21.6, 2.4], small('21.6 2.4')) + part('fxAsk1', [2.4, 3.4], small('2.4 3.4'))
    return badge('help', l, t, ([hook, dot]) => part('hook', [12, 13], hook) + part('dot', [12, 16], dot)).map(disc => disc + asks)
  },
  plus: (l, b, t) => badge('plus', l, t, ([cross]) => part('cross', [12, 12], cross)).map(disc => disc + part('fxOne', [20.8, 2], `<path ${LINE} d="M17.8 2H21M19.4 .4V3.6M22.8 .9L24 .2V3.8"/>`)),
  menu(l, b, t) {
    // Turned by 45 degrees around these points, the outer lines meet in the middle as a cross.
    const lines = ([top, middle, bottom], gap) => {
      const x = 12 - (gap / 2) * (1 + Math.SQRT2)
      return part('middle', [12, 12], middle) + part('top', [x, 12 - gap / 2], top) + part('bottom', [x, 12 + gap / 2], bottom)
    }
    return [lines(l, 5), punched('menu', t[0], lines(t.slice(1), 4)), t[0] + lines(t.slice(1), 4)].map(all => part('menu', [12, 12], all))
  },
  close(l, b, t) {
    const slash = (name, d, width) => `<path data-part="${name}" d="${d}" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" pathLength="1"/>`
    const cross = width => () => slash('slash0', 'M9.5 9.5L14.5 14.5', width) + slash('slash1', 'M14.5 9.5L9.5 14.5', width)
    const [line, solid, tonal] = [cross(1.6216), cross(1.5), cross(1.5)].map((marks, i) => badge('close', l, t, marks)[i])
    return [line, solid, tonal].map(disc => disc + rays('fxCut', [12, 12], 11.4, 14, [45, 135, 225, 315]))
  },
  users(l, b, t) {
    // The friend from the right looks out on the left, so it is mirrored around the person in front.
    const make = (friend, body, head) => part('friend', [15, 20], ...friend) + part('fxFriend', [3, 20], `<g transform="translate(18 0) scale(-1 1)">${friend.join('')}</g>`) + part('front', [9, 21], body, part('head', [9, 10], head))
    return [make([l[1], l[3]], l[2], l[0]), make([b[1], b[3]], b[0], b[2]), make([t[0], t[1]], t[2], t[3])]
  },
  phone: (...styles) => styles.map(art => part('phone', [12, 12], ...art) + part('fxNear', [11, 13], `<path ${LINE} d="M14.2 5.6C14.2 5.6 15.2 5.8 16.7 7.3C18.2 8.8 18.4 9.8 18.4 9.8"/>`) + part('fxFar', [11, 13], `<path ${LINE} d="M14 2C14 2 16.2 2.2 19 5C21.8 7.8 22 10 22 10"/>`)),
  user(l, b, t) {
    const hat = part('fxHat', [12, 3], '<path fill="currentColor" d="M8.8 3V-.2Q8.8 -1.8 10.4 -1.8H13.6Q15.2 -1.8 15.2 -.2V3z"/>', `<path ${LINE} d="M6.8 3H17.2"/>`)
    const make = (head, body) => part('user', [12, 22], part('body', [12, 22], body), part('head', [12, 10], head, hat))
    return [make(l[0], l[1]), make(b[1], b[0]), make(t[0], t[1])]
  },
  upload(l, b, t) {
    const cloud = look => part('fxCloud', [12, 8.4], `<path ${look} d="M7 8.4C4.8 8.4 3.4 7 3.4 5.2C3.4 3.4 4.8 2.2 6.5 2.1C7.2 -.4 9.3 -1.9 12 -1.9C15 -1.9 17 .1 17.4 2.4C19.3 2.5 20.6 3.8 20.6 5.5C20.6 7.2 19.3 8.4 17.4 8.4Z"/>`)
    const make = (tray, arrow, look) => part('tray', [12, 21], tray) + part('arrow', [12, 9.5], arrow) + cloud(look)
    return [make(l[0], l[1], LINE), make(b[1], b[0], SHAPE), make(t[0], t[1], SHAPE)]
  },
  alert: (l, b, t) => badge('alert', l, t, ([bar, dot]) => part('bar', [12, 13], bar) + part('dot', [12, 17], dot)).map(disc => disc + rays('fxAlarm', [12, 12], 11.8, 14.4, [-135, -90, -45])),
  warning: (l, b, t) => badge('warning', l, t, ([bar, dot]) => part('mark', [12, 8], bar, dot)).map(sign =>
    // It can stand on either corner.
    part('onLeft', [3.4, 21], part('onRight', [20.6, 21], sign)) + rays('fxWarn', [12, 5], 5.6, 7.8, [-138, -90, -42])),
  play(l, b, t) {
    const bars = (look, first = 1) => part('fxPause', [12, 12], ...[3.8, 14.2].map((x, i) => `<rect ${look} opacity="${i ? 1 : first}" x="${x}" y="3" width="6" height="18" rx="2.2"/>`))
    return [part('play', [12, 12], ...l) + bars(LINE), part('play', [12, 12], ...b) + bars('fill="currentColor"'), part('play', [12, 12], ...t) + bars('fill="currentColor"', 0.5)]
  },
  info(l, b, t) {
    const marks = ([stem, dot]) => part('stem', [12, 17], stem) + part('dot', [12, 8], dot)
    // In the solid style the dot is a hole. Outside the disc a black dot takes over.
    const outside = clip('info-air', 'M-12-12H36V36H-12zM12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20z', part('dot', [12, 8], t[2]))
    return [part('disc', [12, 12], l[0], marks(l.slice(1))), part('disc', [12, 12], punched('info', t[0], marks(t.slice(1))), outside), part('disc', [12, 12], t[0], marks(t.slice(1)))]
  },
  star: (...styles) => styles.map(art => [0, 1, 2].map(i => part(`fxStar${i}`, [12, 11], at(12, 11, STAR))).join('') + part('star', [12, 12.4], ...art)),
  tag(l, b, t) {
    const hole = [8.607, 8.879]
    const line = width => `<path data-part="price" d="M11.54 18.5L18.52 11.52" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" pathLength="1"/>`
    const string = part('fxString', hole, `<path ${LINE} d="M8.6 8.9V-.4"/>`)
    return [l[0] + l[1] + line(1.6216), punched('tag', t[0], t[1] + line(1.5)), t[0] + t[1] + line(1.5)].map(all => string + part('tag', hole, all))
  },
  right: (...styles) => styles.map(art => part('arrow', [20.6, 12], ...art) + part('fxWall', [24.8, 12], `<path ${LINE} d="M24.8 4.5V19.5"/>`) + rays('fxHit', [22.6, 12], 7.6, 9.8, [-106, 106])),
  minus: (l, b, t) => badge('minus', l, t, ([bar]) => part('bar', [12, 12], bar)).map(disc => [[4.6, 18.6, 1.3], [19.4, 18.6, 1.5], [12, 21.4, 1.2]].map(([x, y, r], i) => dot(`fxBit${i}`, x, y, r)).join('') + disc),
  eye: (...styles) => eyes(...styles).map(all => part('eye', [12, 12], all) + part('fxShut', [12, 12], `<path ${LINE} d="M2.6 11.4C6.4 16 17.6 16 21.4 11.4M12 14.9V18.2M6.7 13.8L5 16.6M17.3 13.8L19 16.6"/>`)),
  dollar: (l, b, t) => badge('dollar', l, t, marks => marks.join('')).map(coin => ripples([12, 22]) + part('toss', [12, 12], coin) + spark('fxShine', 20.4, -0.6)),
  logout(l, b, t) {
    const line = part('fxGate', [9, 7], `<path ${LINE} d="M9 7V17"/>`)
    const fill = part('fxGate', [13.5, 7.9], '<path fill="currentColor" d="M9.375 7.9H17.7V16.1H9.375z"/>')
    const make = (door, gate, arrow) => part('door', [22, 12], door, gate) + part('arrow', [8, 12], arrow) + dot('fxPuff0', 6.8, 17.6, 1.6) + dot('fxPuff1', 4, 18.4, 1.1) + dot('fxPuff2', 5.6, 15.4, 0.8)
    return [make(l[0], line, l[1]), make(b[1], fill, b[0]), make(t[0], line, t[1])]
  },
  cart(l, b, t) {
    // Below the rim the goods are inside the basket.
    const goods = rim => clip('cart-rim', `M-6-12h36V${rim}H-6z`, part('fxBox', [10, 6], `<rect ${LINE} x="7.4" y=".6" width="5.4" height="8" rx=".9"/>`) + part('fxBall', [16.3, 6], `<circle ${LINE} cx="16.3" cy="3.9" r="2.3"/>`))
    const make = (rim, left, right, ...body) => part('cart', [12, 21], part('body', [7.5, 19.5], goods(rim), ...body), part('wheel0', [7.5, 21], left), part('wheel1', [16.5, 21], right))
    return [make(5.2, l[1], l[2], l[0], l[3]), make(6.2, b[1], b[2], b[0]), make(6, t[0], t[1], t[2], t[3])]
  },
  card(l, b, t) {
    const dashes = (long, short) => part('dash0', [8, 16], long) + part('dash1', [13.2, 16], short)
    const arcs = [[19.6, 3, 1.5], [22.2, 4.7, 2.2], [24.8, 6.4, 2.8]].map(([x, h, w], i) => part(`fxArc${i}`, [17, 12], `<path ${LINE} d="M${x} ${12 - h}Q${x + w} 12 ${x} ${12 + h}"/>`)).join('')
    return [l[0] + l[3] + dashes(l[1], l[2]), b[1] + punched('card', sub(b[0], 0), dashes(t[1], t[2])), t[0] + t[3] + dashes(t[1], t[2])].map(all => part('card', [12, 12], all) + arcs)
  },
  calendar(l, b, t) {
    const days = list => list.map((day, i) => part(`day${i}`, [7 + 5 * (i % 3), i < 3 ? 12.75 : 16.77], day)).join('') + `<circle data-part="fxRing" opacity="0" cx="17" cy="16.77" r="2.5" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" pathLength="1"/>`
    const page = look => part('fxPage', [12, 3.4], `<path ${look} d="M4.6 3.4V-2.4Q4.6 -3.6 5.8 -3.6H18.2Q19.4 -3.6 19.4 -2.4V3.4"/>`)
    const full = days([4, 5, 6, 1, 2, 3].map(i => t[i]))
    return [page(LINE) + l[0] + l[1] + l[8] + l[9] + days([4, 3, 2, 7, 6, 5].map(i => l[i])), page(SHAPE) + b[1] + punched('calendar', sub(b[0], 0), full), page(SHAPE) + t[0] + t[7] + full].map(all => part('calendar', [12, 22], all))
  },
  image(l, b, t) {
    // The sun is only seen above the hills.
    const sky = `${l[2].match(/ d="([^"]+)"/)[1]}V2H2z`
    const sun = (art, y = 0) => `<g transform="translate(0 ${y})">${clip('image-sky', sky, part('sun', [16, 8], art))}</g>`
    const more = spark('fxStar0', 7.6, 6.4) + part('fxStar1', [12.6, 5], at(12.6, 5, star(4, 1.6, 0.5))) + rays('fxRays', [16, 8], 3.2, 4.2, [0, 45, 90, 135, 180, 225, 270, 315])
    return [l[0] + l[2] + sun(l[1]), b[1] + sun(b[0]), t[1] + t[2] + sun(t[0])].map(all => part('image', [12, 22], all, more))
  },
  book(l, b, t) {
    const cover = look => part('fxCover', [4, 9], `<path ${look} d="M4 16.4V7Q4 2 9 2H15Q20 2 20 7V16Z"/>`)
    const words = [6.6, 9.4, 12.2].map((y, i) => part(`fxWord${i}`, [8, y], `<path ${LINE} pathLength="1" d="M8 ${y}H${i === 2 ? 13 : 16}"/>`)).join('')
    const title = (...art) => part('title', [4, 9], ...art)
    const make = (body, look) => part('book', [4, 22], cover(look), body)
    return [
      make(l[0] + l[1] + title(l[2], l[3]) + words, LINE),
      make(punched('book', sub(b[0], 0), title(sub(b[0], 1), sub(b[0], 2)) + words) + b[1], SHAPE),
      make(t[3] + t[0] + title(t[1], t[2]) + words, `${SHAPE} opacity=".5"`),
    ]
  },
  laptop(l, b, t) {
    const prompt = part('fxPrompt', [9, 10], `<path ${LINE} pathLength="1" d="M8 7.6L10.6 9.9L8 12.2"/>`) + part('fxCursor', [14, 12], `<path ${LINE} d="M12.8 12.2H16"/>`)
    const make = (lid, ...base) => part('base', [12, 21], ...base) + part('lid', [12, 15.4], lid)
    return [
      make(sub(l[0], 1) + l[2] + prompt, sub(l[0], 0), sub(l[0], 2), l[1]),
      make(punched('laptop', t[0], t[2] + prompt), t[1]),
      make(t[0] + t[2] + prompt, t[1]),
    ]
  },
  code(l, b, t) {
    const snap = rays('fxSnap', [12, 12.3], 12, 14.4, [-145, -35, 35, 145])
    const make = (left, right, slash) => part('left', [3, 12.3], left) + part('right', [21, 12.3], right) + part('slash', [12, 12.4], slash) + snap
    return [make(l[2], l[0], l[1]), make(b[2], b[1], b[0]), make(t[1], t[0], t[2])]
  },
  brain(l, b, t) {
    const idea = part('fxIdea', [12, 0], at(12, 0, star(4, 3, 1))) + rays('fxShine', [12, 0], 4.4, 6, [-160, -20])
    const halves = (left, right) => part('left', [12, 22], ...left) + part('right', [12, 22], ...right) + idea
    const folds = [0, 1, 2, 3].map(i => sub(l[2], i))
    const half = (id, x) => clip(`brain-${id}`, `M${x}-6h16V30H${x}z`, b[0])
    return [halves([l[0], folds[0], folds[1]], [l[1], folds[2], folds[3]]), halves([half('left', -3.9)], [half('right', 11.9)]), halves([t[0], t[2], t[3]], [t[1], t[4], t[5]])]
  },
  bot(l, b, t) {
    const signal = part('fxNear', [12, 3.5], `<path ${LINE} d="M8.4 1.6Q7.4 3.5 8.4 5.4M15.6 1.6Q16.6 3.5 15.6 5.4"/>`) + part('fxFar', [12, 3.5], `<path ${LINE} d="M5.6 .2Q3.8 3.5 5.6 6.8M18.4 .2Q20.2 3.5 18.4 6.8"/>`)
    const eyes = (...art) => part('eyes', [12, 13.5], ...art)
    const mouth = art => part('mouth', [12, 18.4], art)
    const make = (antenna, ...head) => part('head', [12, 22], part('antenna', [12, 9], ...antenna), ...head, signal)
    return [
      make([l[3], l[4]], l[0], l[1], l[2], eyes(l[6], l[7]), mouth(l[5])),
      make([t[4]], punched('bot', t[0], eyes(t[2], t[3]) + mouth(t[1]))),
      make([t[4]], t[0], eyes(t[2], t[3]), mouth(t[1])),
    ]
  },
  target(l, b, t) {
    const lock = rays('fxLock', [12, 12], 11.8, 14, [-135, -45, 45, 135])
    const marks = (up, right, down, left, ...cross) => part('up', [12, 4], up) + part('right', [20, 12], right) + part('down', [12, 20], down) + part('left', [4, 12], left) + part('cross', [12, 12], ...cross)
    const full = marks(t[5], t[4], t[1], t[3], t[2])
    return [part('ring', [12, 12], l[0]) + marks(l[4], l[2], l[3], l[1], l[5], l[6]) + lock, part('ring', [12, 12], punched('target', t[0], full)) + lock, part('ring', [12, 12], t[0]) + full + lock]
  },
  dumbbell(l, b, t) {
    // One line runs around everything. It is cut where the bar enters the weights.
    const cut = (style, art) => {
      const piece = (name, from, to) => clip(`dumbbell-${style}-${name}`, `M${from}-12H${to}V36H${from}z`, art)
      return part('all', [12, 17], piece('bar', 8, 16), part('left', [8.7, 12], piece('left', -12, 8.75)), part('right', [15.3, 12], piece('right', 15.25, 36)))
    }
    const dust = dot('fxPuff0', 1.6, 18.4, 1.3) + dot('fxPuff1', 22.4, 18.4, 1.3)
    return [cut('line', l[0]), cut('solid', b[0]), part('all', [12, 17], t[1], part('left', [8, 12], sub(t[0], 1)), part('right', [16, 12], sub(t[0], 0)))].map(all => all + dust)
  },
  medal(l, b, t) {
    const make = (ribbon, disc) => part('ribbon', [12, 2], ribbon) + part('medal', [12, 5], disc) + spark('fxLeft', 1.6, 6.4) + spark('fxRight', 22.4, 18)
    const shine = art => part('star', [12, 13.4], art)
    const [shell, hole] = [0, 1].map(i => sub(t[1], i))
    return [make(l[0], l[1] + shine(l[2])), make(b[1], punched('medal', sub(b[0], 0), shine(sub(b[0], 1)))), make(t[0], punched('medal-tone', shell, shine(hole)))]
  },
  bulb(l, b, t) {
    const make = (x, ...art) => part('bulb', [x, 22], ...art) + rays('fxTry', [x, 9.5], 10, 11.6, [-150, -90, -30]) + rays('fxLight', [x, 9.5], 10, 12.8, [-180, -150, -120, -90, -60, -30, 0])
    const wire = (x, ...art) => part('wire', [x, 15], ...art)
    return [make(12, l[0], wire(12, l[1], l[2])), make(11.5, punched('bulb', t[0], wire(11.5, t[1]) + t[2])), make(11.5, t[0], wire(11.5, t[1]), t[2])]
  },
  sparkles: (l, b, t) => [[l[0], l[1], 9, 17], [b[1], b[0], 8.5, 17.5], [t[0], t[1], 8.5, 17.5]].map(([big, small, x, y]) => part('big', [x, x], big) + part('small', [y, y], small) + part('fxThird', [19.6, 4.6], at(19.6, 4.6, star(4, 2.8, 0.9)))),
  sun(l, b, t) {
    const make = (disc, straight, slanted) => part('rays', [12, 12], part('beams0', [12, 12], ...straight), part('beams1', [12, 12], ...slanted)) + part('disc', [12, 12], disc)
    return [make(l[0], l.slice(1, 5), l.slice(5)), make(t[0], [t[1]], opaque(t.slice(2))), make(t[0], [t[1]], t.slice(2))]
  },
  moon: (...styles) => styles.map(art => part('moon', [12, 22], ...art) + [[14.4, 9.6, 1.5], [17.6, 6.6, 2], [21, 3, 2.5]].map((place, i) => zed(`fxSnore${i}`, ...place)).join('')),
  headphones(l, b, t) {
    const note = (name, x, y) => part(name, [x, y], `<path ${LINE.replace('1.5', '1.4')} d="M${x + 1.3} ${y + 1.6}V${y - 3}L${x + 3.4} ${y - 2}"/><ellipse cx="${x}" cy="${y + 1.8}" rx="1.7" ry="1.4" fill="currentColor"/>`)
    const make = (band, left, right) => part('all', [12, 21], part('band', [12, 17], band), part('left', [5.5, 16.5], ...left), part('right', [18.5, 16.5], ...right)) + note('fxNote0', 10.4, 13) + note('fxNote1', 12, 13)
    return [make(l[0], [l[2], l[3]], [l[1], l[4]]), make(opaque([t[0]])[0], [t[1]], [t[2]]), make(t[0], [t[1]], [t[2]])]
  },
  database(l, b, t) {
    // Below the rim the record is inside.
    const record = clip('database-rim', 'M-6-12h36V6.6H-6z', part('fxRecord', [12, 8], '<circle cx="12" cy="8" r="2" fill="currentColor"/>'))
    const make = (low, middle, ...lid) => part('stack', [12, 22], record, part('low', [12, 20], ...low), part('middle', [12, 14], ...middle), ...lid)
    const lid = shape => part('lid', [4, 6], shape)
    const [upper, whole, lower] = [t[1], t[0], t[2]]
    return [make([l[4], l[0], l[1]], [l[3]], l[2], part('fxLid', [4, 6], l[2])), make([b[0]], [b[1]], lid(b[2])), make([whole], [lower], lid(upper))]
  },

  left(l, b, t) {
    // The shaft reaches under the head, so no gap shows between them.
    const make = (shaft, head) => part('shaft', [20.75, 12], shaft) + part('head', [10, 12], head)
    const bar = shade => `<path fill="currentColor" opacity="${shade}" d="M20 11.25H9V12.75H20a.75 .75 0 0 0 0-1.5z"/>`
    return [make(sub(l[0], 0), sub(l[0], 1)), make(bar(1), t[1]), make(bar(0.5), t[1])]
  },
  next: (...styles) => flick(1, styles),
  prev: (...styles) => flick(-1, styles),
  up: (...styles) => styles.map(art => [13.4, 17.6, 21.8].map((y, i) => part(`fxItem${i}`, [12, y], `<path ${LINE} d="M6 ${y}H18"/>`)).join('') + part('arrow', [12, 12], ...art)),
  delivery(l, b, t) {
    const make = (box, ...truck) => part('truck', [8.05, 18.1], ...truck, part('box', [14.6, 13.6], box)) + dot('fxPuff0', 4, 20.4, 1.2) + dot('fxPuff1', 12, 20.8, 0.9)
    return [make(l[0], l[1], l[2], l[3]), make(b[0], b[1]), make(t[1], t[0])]
  },
  globe(l) {
    // Meridians slide over the disc and get narrow at its edge. A second pair follows the first.
    const round = 'M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20z'
    const lands = art => part('land', [12, 12], art) + part('fxLand', [12, 12], art)
    const oval = (look, rx, ry) => `<ellipse cx="12" cy="12" rx="${rx}" ry="${ry}" ${look}/>`
    const disc = `<path fill="currentColor" d="${round}"/>`
    const equator = `<path ${LINE} d="M1 12H23"/>`
    const solid = punch('globe', disc, lands(oval(LINE, 4.2, 9.3)) + equator)
    const inner = clip('globe-round', round, `<g opacity=".5">${punch('globe-inner', lands(oval('fill="currentColor"', 3.4, 8.6)), equator)}</g>`)
    return [l[0] + l[2] + clip('globe-line', round, lands(l[1])), solid, punch('globe-tone', disc, lands(oval('fill="currentColor"', 5, 10)) + equator) + inner].map(all => part('globe', [12, 12], all))
  },
  verified(l, b, t) {
    const ring = part('fxRing', [12, 12], `<path ${LINE.replace('1.5', '1.1')} d="${outlineOf(l[0])}"/>`)
    const tick = art => part('tick', [12, 12], art)
    return [l[0] + tick(l[1]), punched('verified', t[0], tick(t[1])), t[0] + tick(t[1])].map(all => ring + part('badge', [12, 12], all))
  },
  smile(l, b, t) {
    const laugh = look => part('fxLaugh', [12, 14], `<path ${look} d="M7.6 14H16.4C16.4 16.8 14.4 18.6 12 18.6S7.6 16.8 7.6 14Z"/>`)
    const make = (mouth, look, ...eyes) => part('eyes', [12, 10.5], ...eyes) + part('mouth', [12, 16], mouth) + laugh(look)
    const full = make(t[1], SHAPE, t[2], t[3])
    return [l[0] + make(l[1], LINE, l[2], l[3]), punched('smile', t[0], full), t[0] + full].map(all => part('face', [12, 22], all))
  },
  // Each dot hangs on a thread that nobody sees.
  dots: (l, b, t) => [l.map((art, i) => part('fit', [5 + 7 * i, 12], art)), b, [t[0], t[2], t[1]]].map(all => all.map((art, i) => part(`dot${i}`, [5 + 7 * i, 0], art)).join('')),
  filter(l, b, t) {
    const make = (id, rim, spout, ...art) =>
      clip(`filter-in-${id}`, `M-6-12h36V${rim}H-6z`, [[7.4, 1.5], [16.2, 1.8], [11.6, 1.4]].map(([x, r], i) => dot(`fxBall${i}`, x, 5.5, r)).join('')) +
      clip(`filter-out-${id}`, `M-6 ${spout}h36V36H-6z`, dot('fxDrop', 12, 18, 1.8)) +
      part('funnel', [12, 21], ...art)
    return [make('line', 2.3, 21.6, l[0]), make('solid', 3, 20.9, b[0]), make('tone', 3, 20.9, ...t)]
  },
  dashboard(l, b, t) {
    const make = (...tiles) => tiles.map((art, i) => part(`tile${i}`, [i % 2 ? 17.5 : 6.5, i < 2 ? 6.5 : 17.5], art)).join('')
    return [make(l[0], l[3], l[2], l[1]), make(b[2], b[3], b[0], b[1]), make(t[1], t[3], t[2], t[0])]
  },
  list(l, b, t) {
    const typed = (width, shade) => `<g opacity="${shade}">${stroke('fxType', 'M4 17H20', LINE.replace('1.5', width))}</g>` + part('fxCursor', [11.6, 17], `<path ${LINE} d="M11.6 15V19"/>`)
    const make = (top, middle, bottom, line) => part('top', [4, 7], top) + part('middle', [4, 12], middle) + part('bottom', [4, 17], bottom) + line
    return [make(...l, typed('1.6216', 1)), make(sub(b[0], 0), sub(b[0], 1), sub(b[0], 2), typed('1.5', 1)), make(t[0], t[2], t[1], typed('1.5', 0.5))]
  },
  copy(l, b, t) {
    // The new sheet hides what is below it and keeps a gap around itself.
    const make = (id, front, back) => {
      const gap = part('fxGap', [13.5, 13.5], `<path fill="currentColor" stroke="currentColor" stroke-width="3" d="${outlineOf(front)}"/>`)
      return part('pile', [12, 22], punch(`copy-${id}`, part('back', [12, 22], back) + front, gap), part('fxSheet', [13.5, 13.5], front))
    }
    return [make('line', l[0], l[1]), make('solid', b[0], b[1]), make('tone', t[0], t[1])]
  },
  login(l, b, t) {
    const arrow = art => part('arrow', [9, 12], art)
    const gate = x => part('fxGate', [x, 12], `<path ${LINE} d="M${x} 7V17"/>`)
    const gap = `<path ${LINE.replace('1.5', '4.5')} d="M2 12H15.4M11.9 15L15.4 12L11.9 9"/>`
    return [l[1] + gate(9) + arrow(l[0]), punch('login', `<g transform="translate(.375 0)">${opaque([t[0]])[0]}</g>`, arrow(gap) + gate(13)) + arrow(b[0]), t[0] + gate(9.7) + arrow(t[1])]
      .map(all => part('door', [22, 12], all) + rays('fxIn', [22, 12], 2.6, 4.6, [-40, 0, 40]))
  },
  send(l, b, t) {
    // Solar has no solid plane. Ours is the tonal one in full black with the fold cut out.
    return [l.join(''), punched('send', t.join(''), l[1]), t.join('')].map(all => part('plane', [12, 12], all))
  },
  share(l, b, t) {
    const make = (r, lower, upper, end1, start, end0) => lower + upper + part('start', [7, 12], start) + part('end0', [17, 5.5], end0) + part('end1', [17, 18.5], end1) + dot('fxPulse0', 7, 12, r) + dot('fxPulse1', 7, 12, r)
    return [make(1.3, l[3], l[4], l[1], l[2], l[0]), make(2, ...opaque(t)), make(2, ...t)]
  },
  external(l, b, t) {
    const arrow = part('arrow', [12, 12], t[1])
    // In the solid style the arrow is a hole. Outside the box a black one takes over.
    const outside = clip('external-air', `M-12-12H36V36H-12z${outlineOf(t[0])}`, arrow)
    const gap = part('arrow', [12, 12], `<path ${LINE.replace('1.5', '4.5')} d="M9 15L15 9M15 13.5V9H10.5"/>`)
    return [punch('external-line', l[1], gap) + part('arrow', [12, 12], l[0]), punched('external', t[0], arrow) + outside, t[0] + arrow].map(all => part('box', [12, 12], all))
  },
  school(l, b, t) {
    const make = (base, board, x, y, end, width = '1.5') => part('cap', [12, 12], base, part('board', [12, 12], board, part('tassel', [x, y], `<path ${LINE.replace('1.5', width)} d="M${x} ${y}V${end}"/>`)))
    const board = `<path fill="currentColor" d="${outlineOf(l[0])}"/>`
    return [make(l[2], l[0], 2, 8.5, 14, '1.6216'), make(b[1], board, 3, 9, 14.5), make(t[1], board, 3, 9, 14.5)]
  },
  bag(l, b, t) {
    const make = ([body, handle]) => part('bag', [12, 2], part('handle', [12, 6], handle), part('body', [12, 22], body))
    return [make(l), make(opaque(t)), make(t)]
  },
  history(l, b, t) {
    const hands = width => `<g stroke="currentColor" stroke-linecap="round" stroke-width="${width}">${part('hour', [12, 12], '<path d="M12 12l2.5 2.5"/>')}${part('minute', [12, 12], '<path d="M12 12V8"/>')}</g>`
    const ring = art => part('ring', [12, 12], art)
    return [ring(l[1]) + hands(1.6216), ring(t[0]) + hands(1.5), ring(t[0]) + `<g opacity=".5">${hands(1.5)}</g>`]
  },
  userPlus(l, b, t) {
    const make = (body, head, [x, y], from, ...badge) => part('person', [10, 22], body, part('head', [12, 10], head)) + part('badge', [x, y], ...badge) + rays('fxSnap', [x, y], from, from + 2, [-55, -5, 45])
    // The whole body is there, and the plus cuts its place out of it.
    const whole = look => `<path ${look} d="M20 17.5C20 19.99 20 22 12 22S4 19.99 4 17.5S7.58 13 12 13S20 15.01 20 17.5Z"/>`
    const body = (id, look, pivot, hole) => punch(`user-plus-${id}`, whole(look), part('badge', pivot, `<path fill="currentColor" stroke="currentColor" ${hole}/>`))
    const square = 'd="M16.5 15C18.15 15 18.97 15 19.49 15.51C20 16.03 20 16.85 20 18.5C20 20.15 20 20.97 19.49 21.49C18.97 22 18.15 22 16.5 22C14.85 22 14.03 22 13.51 21.49C13 20.97 13 20.15 13 18.5C13 16.85 13 16.03 13.51 15.51C14.03 15 14.85 15 16.5 15Z"'
    return [
      make(body('line', LINE.replace('1.5', '1.6216'), [18, 16], 'stroke-width="0" d="M18 12a4 4 0 1 0 0 8a4 4 0 1 0 0-8z"'), l[0], [18, 16], 6, l[3], l[1], l[2]),
      make(body('solid', 'fill="currentColor"', [16.5, 18.5], `stroke-width="3" ${square}`), b[2], [16.5, 18.5], 5.8, b[1]),
      make(body('tone', 'fill="currentColor" opacity=".5"', [16.5, 18.5], `stroke-width="0" ${square}`), t[1], [16.5, 18.5], 5.8, t[0]),
    ]
  },
  shield(l, b, t) {
    const tick = art => part('tick', [12, 12], art)
    return [l[0] + tick(l[1]), punched('shield', t[0], tick(t[1])), t[0] + tick(t[1])].map(all => part('shield', [12, 22], all) + dot('fxBall', 0.9, 10, 1.7) + rays('fxHit', [3, 10], 3, 4.8, [-120, 120]))
  },
  link: (...styles) => styles.map(([upper, lower]) => part('upper', [16, 8], upper) + part('lower', [8, 16], lower) + rays('fxPull', [12, 12], 7, 9.4, [25, 65, 205, 245])),
  building(l, b, t) {
    const lines = width => [14, 11, 8].map((y, i) => `<path data-part="floor${i}" d="M6 ${y}H12" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" pathLength="1"/>`).join('')
    const more = x => [14, 11, 8].map((y, i) => part(`fxFloor${i}`, [x, y], `<path ${LINE} d="M${x - .5} ${y}h1"/>`)).join('')
    // The filled drawings have their windows in one path with the walls.
    const walls = (element, d = outlineOf(element).split(/(?=M)/)) => element.replace(/ d="[^"]+"/, ` d="${d[0] + d[4]}"`)
    return [
      l[0] + part('back', [18, 22], l[1], more(18)) + part('front', [9, 22], l[2], l[3], lines(1.6216)),
      part('front', [9, 22], punch('building', walls(b[0]), lines(1.5) + more(18.75))),
      part('back', [18, 22], punch('building-back', t[1], more(18))) + part('front', [9, 22], punch('building-tone', walls(t[0]), lines(1.5))),
    ]
  },

  // Icons with two states. What only belongs to the second one starts with fx.
  toggleState: (...styles) => parts.toggle(...styles, 8).map(art => art + rays('fxOn', [16, 12], 9.2, 11.2, [-70, -35, 0, 35, 70])),
  lockState: (...styles) => parts.lock(...styles).map(art => art + rays('fxOpen', [18.6, 5.6], 2.4, 4.4, [-65, -30, 5])),
  eyeState: (...styles) => eyes(...styles).map((art, i) => part('eye', [12, 13], art) + part('fxLid', [12, 11], ...drawing(`eye-closed-${['linear', 'bold', 'bold-duotone'][i]}`))),
  volumeState: (...styles) => styles.map(([body, far, near]) => part('speaker', [9, 12], body) + part('near', [18, 12], near) + part('far', [20, 12], far) + stroke('fxCross0', 'M18 9.7L22.6 14.3') + stroke('fxCross1', 'M22.6 9.7L18 14.3')),
  playState: (...styles) => styles.map((art, i) => {
    const look = i ? 'fill="currentColor"' : LINE
    const bars = [3.8, 14.2].map((x, side) => part(`bar${side}`, [x + 3, 21], `<rect ${look} opacity="${i === 2 && !side ? 0.5 : 1}" x="${x}" y="3" width="6" height="18" rx="2.2"/>`))
    return part('fxRush', [2, 12], `<path ${LINE} d="M.4 7.6H-2M.4 12H-3.6M.4 16.4H-2"/>`) + part('play', [12, 12], ...art) + part('fxPause', [12, 12], ...bars)
  }),
  bellState(l, b, t) {
    const make = (id, body, clapper) => slash(id, part('clapper', [12, 2], clapper) + part('body', [12, 2], body)) + waves(9) + zed('fxZ0', 19.8, 6, 1.5) + zed('fxZ1', 23.4, 1.6, 2)
    return [make('line', l[0], l[1]), make('solid', b[1], b[0]), make('tone', t[0], t[1])]
  },
  micState: (...styles) => styles.map((art, i) => slash(`mic${i}`, part('mic', [12, 22], ...art)) + waves(9, 2)),
  heartState(l, b, t) {
    const disc = 'M12-3a15 15 0 0 1 0 30'
    const half = opacity => `<path fill="currentColor" opacity="${opacity}" d="${disc}z" transform="matrix(-1 0 0 1 24 0)"/>`
    const full = `<path fill="currentColor" d="${disc}a15 15 0 0 1 0-30z"/>`
    const make = (id, line, [silhouette], fill) => part('heart', [12, 12], line, clip(id, outlineOf(silhouette), part('fxFill', [12, 12], fill)))
    const more = part('fxHeart0', [22, 4], at(22, 4, HEART)) + part('fxHeart1', [2, 4], at(2, 4, HEART)) + dot('fxDrip', 12, 21.6, 1.3)
    return [make('line', l[0], l, full), make('solid', inset(l[0]), b, full), make('tone', part('fade', [12, 12], inset(l[0])), b, half(0.5) + `<path fill="currentColor" d="${disc}z"/>`)].map(art => art + more)
  },
  bookmarkState(l, b, t) {
    const [page, hole] = [0, 1].map(i => sub(b[0], i))
    const fill = (id, silhouette, opacity) => clip(id, outlineOf(silhouette), part('fxFill', [12, 1], `<path fill="currentColor" opacity="${opacity}" d="M0 0h24v24H0z"/>`))
    const make = (...art) => part('mark', [12, 2], ...art) + spark('fxSpark0', 23, 6) + spark('fxSpark1', 1, 15)
    const label = part('label', [12, 6], l[1])
    return [make(l[0], label, punch('line', fill('line-page', l[0], 1), l[1])), make(inset(l[0] + label), punch('solid', fill('solid-page', page, 1), hole)), make(part('fade', [12, 12], inset(l[0])), fill('tone-page', page, 0.5), t[1])]
  },
  checkState(l, b, t) {
    const tick = (color, width = 1.5) => stroke('fxTick', 'M8.5 12.5L10.5 14.5L15.5 9.5', LINE.replace('currentColor', color).replace('1.5', width))
    const box = art => part('fxFill', [12, 12], art)
    const dots = Array.from({ length: 8 }, (_, i) => [(i * Math.PI) / 4, i % 2 ? 1.1 : 0.8, i % 2 ? 15.4 : 13.8]).map(([a, r, far]) => `<circle cx="${(12 + far * Math.cos(a)).toFixed(2)}" cy="${(12 + far * Math.sin(a)).toFixed(2)}" r="${r}" fill="currentColor"/>`)
    const make = (...art) => part('box', [12, 12], ...art) + part('fxDone', [12, 12], ...dots) + dot('fxCrumb0', 10, 13.4, 0.8) + dot('fxCrumb1', 12.4, 13, 1) + dot('fxCrumb2', 14.4, 12, 0.7)
    return [make(l[0], tick('currentColor', 1.6216)), make(inset(l[0]), punch('box', box(opaque([t[0]])[0]), tick('#000'))), make(part('fade', [12, 12], inset(l[0])), box(t[0]), tick('currentColor'))]
  },
  themeState(l, b, t) {
    // Below the horizon nothing is seen.
    const make = (style, disc, rays) => clip(`horizon-${style}`, 'M-6-12h36V24.4H-6z', part('sun', [12, 12], part('rays', [12, 12], ...rays), disc) + part('fxMoon', [12, 12], ...drawing(`moon-${style}`))) + spark('fxStar0', 16.6, 7.6) + part('fxStar1', [21.6, 3], at(21.6, 3, star(4, 1.8, 0.6)))
    return [make('linear', l[0], l.slice(1)), make('bold', b[0], [b[1]]), make('bold-duotone', t[0], t.slice(1))]
  },
  menuState: (...styles) => parts.menu(...styles),
  starState(l, b, t) {
    // Five wedges, one per point. They reach a little into each other, so that no line shows between them.
    const at = (r, a) => [12 + r * Math.cos((a * Math.PI) / 180), 12.4 + r * Math.sin((a * Math.PI) / 180)].map(v => v.toFixed(2)).join(' ')
    const wedges = [0, 1, 2, 3, 4].map(i => part(`fxWedge${i}`, [12, 12.4], `<path fill="currentColor" d="M${at(1, i * 72 + 90)}L${at(18, i * 72 - 128)}L${at(18, i * 72 - 52)}z"/>`)).join('')
    return fills('star', l[0], b[0], t.join(''), wedges).map(art => part('star', [12, 12.4], art))
  },
  likeState(l, b, t) {
    const color = '<rect data-part="fxFill" opacity="0" style="transform-origin:2px 12px" fill="currentColor" x="0" y="-6" width="26" height="36"/>'
    const cuffs = fills('like-cuff', l[0] + l[1], b[0], t[1], color)
    return fills('like-hand', l.slice(2).join(''), b[1], t[0], color).map((hand, i) => part('cuff', [3.4, 22], cuffs[i]) + part('hand', [7, 22], hand))
  },
  copyState(l, b, t) {
    const tick = stroke('fxTick', 'M10.3 13.9L12.7 16.2L16.9 11.2', LINE.replace('1.5', '1.6216'))
    // The front sheet hides what is below it.
    const make = (id, front, back, edge, gap) => punch(`copied-${id}`, part('back', [12, 22], back), part('front', [13.5, 22], `<path fill="currentColor" stroke="currentColor" stroke-width="${gap}" d="${outlineOf(edge)}"/>`)) + part('front', [13.5, 22], front)
    return [make('line', l[0] + clip('copied-edge', outlineOf(l[0]), tick), l[1], l[0], 0), make('solid', punch('copied', b[0], tick), b[1], b[0], 2.4), make('tone', punch('copied-page', t[0], tick), t[1], t[0], 0)]
  },
  followState(l, b, t) {
    const whole = look => `<path ${look} d="M20 17.5C20 19.99 20 22 12 22S4 19.99 4 17.5S7.58 13 12 13S20 15.01 20 17.5Z"/>`
    // The two bars of the plus turn into the two arms of the tick.
    const make = (id, look, head, [x, y], gap, disc, bar, width) => {
      const line = LINE.replace('1.5', width)
      const plus = part('upright', [x, y], `<path ${line} d="M${x} ${y - bar}V${y + bar}"/>`) + part('across', [x, y], `<path ${line} d="M${x - bar} ${y}H${x + bar}"/>`)
      const hole = part('badge', [x, y], `<path fill="currentColor" stroke="currentColor" stroke-width="${gap}" d="${outlineOf(disc)}"/>`)
      return part('person', [10, 22], punch(`follow-${id}`, whole(look), hole), part('head', [12, 10], head)) + part('badge', [x, y], id === 'line' ? disc + plus : punch(`follow-${id}-sign`, disc, plus)) + rays('fxYes', [x, y], 5.8, 7.8, [-60, -10, 40])
    }
    return [
      make('line', LINE.replace('1.5', '1.6216'), l[0], [18, 16], 0, l[3], 1.333, '1.6216'),
      make('solid', 'fill="currentColor"', b[2], [16.5, 18.5], 3, sub(b[1], 0), 1.5, '1.17'),
      make('tone', 'fill="currentColor" opacity=".5"', t[1], [16.5, 18.5], 0, sub(t[0], 0), 1.5, '1.17'),
    ]
  },
  expandState(l, b, t) {
    // The outline has two arms that turn. The filled ones are triangles that turn over.
    const arm = (name, x, d) => part(name, [x, 12], `<path ${LINE.replace('1.5', '1.6216')} d="${d}"/>`)
    return [arm('left', 8.5, 'M5 9L12 15') + arm('right', 15.5, 'M19 9L12 15'), part('flap', [12, 12], b[0]), part('flap', [12, 12], ...t)].map(art => part('chevron', [12, 12], art))
  },
  fullscreenState(l, b, t) {
    // Turned by half around its own middle, a corner points inwards.
    const make = (...corners) => corners.map((art, i) => part(`corner${i}`, [i % 2 ? 18 : 6, i < 2 ? 6 : 18], art)).join('')
    return [make(l[2], l[3], l[1], l[0]), make(...[0, 1, 2, 3].map(i => sub(b[0], i))), make(t[1], sub(t[0], 0), sub(t[0], 1), t[2])]
  },
  videoState(l, b, t) {
    const make = (id, body, lens) => slash(`film-${id}`, part('camera', [9.5, 20], part('lens', [17, 12], lens), body))
    return [make('line', l[0], l[1]), make('solid', clip('film-body', 'M-6-6H17.02V30H-6z', b[0]), clip('film-lens', 'M16.95-6H36V30H16.95z', b[0])), make('tone', t[0], t[1])]
  },
  pinState(l, b, t) {
    // Whatever is pushed past the tip of the needle is inside the wall.
    const fill = part('fxFill', [6, 18], '<circle cx="6" cy="18" r="26" fill="currentColor"/>')
    return fills('pinned', l[0], b[0], t.join(''), fill).map(art => clip('pinned-wall', 'M-16-16H36V58L-16 6z', part('pin', [2.4, 21.6], art)) + rays('fxPush', [2, 22], 3.1, 4.7, [80, 135, 190]))
  },
  callState: (...styles) => styles.map(art => part('phone', [12, 12], ...art) + rays('fxHung', [12, 14.5], 12, 13.8, [0, 22, 158, 180])),
  recordState(l, b, t) {
    const box = (look, edge = 4) => `<rect ${look} x="${edge}" y="${edge}" width="${24 - 2 * edge}" height="${24 - 2 * edge}" rx="4"/>`
    const make = (disc, stop) => part('disc', [12, 12], ...disc) + part('fxStop', [12, 12], stop)
    return [make(l, box(BOLD)), make(b, box('fill="currentColor"')), make(t, box('fill="currentColor" opacity=".5"', 6) + box(LINE.replace('1.5', 2.8), 5.4))]
  },
  repeatState(l, b, t) {
    const [one, , solid, tonal] = [drawing('repeat-one-linear')[2], 0, sub(drawing('repeat-one-bold')[0], 2), drawing('repeat-one-bold-duotone')[1]]
    const make = (first, second, sign) => part('loop', [12, 12], part('first', [12, 12], first), part('second', [12, 12], second)) + part('fxOne', [11.4, 12], sign)
    return [make(l[0], l[1], one), make(sub(b[0], 0), sub(b[0], 1), solid), make(t[0], t[1], opaque([tonal])[0])]
  },
  screenState(l, b, t) {
    const arrow = art => part('arrow', [14.5, 12], art)
    const cross = part('fxCross', [14.5, 12], `<path ${BOLD} d="M12.1 9.6L16.9 14.4M16.9 9.6L12.1 14.4"/>`)
    // In the filled screen the arrow is a hole. Outside of it, it is black.
    const full = (id, screen, back) => part('screen', [12, 22], back, punched(`cast-${id}`, sub(screen, 0), arrow(sub(screen, 1)) + cross)) + punch(`cast-out-${id}`, arrow(sub(screen, 1)), sub(screen, 0))
    return [part('screen', [12, 22], l[1], l[0]) + arrow(l[2]) + cross, full('solid', b[0], b[1]), full('tone', t[1], t[0])]
  },
  subtitleState(l, b, t) {
    const left = [6, 9.5, 14, 6, 12.5, 16.5]
    const words = list => list.map((art, i) => part(`word${i}`, [left[i], i < 3 ? 13 : 16], art)).join('')
    const make = (id, art) => slash(`words-${id}`, part('box', [12, 20], art))
    return [make('line', l[0] + words([l[6], l[4], l[2], l[1], l[3], l[5]])), make('solid', punched('words', sub(b[0], 0), words([2, 3, 4, 1, 5, 6].map(i => sub(b[0], i))))), make('tone', t[0] + words([t[6], t[4], t[2], t[1], t[3], t[5]]))]
  },
  pipState(l, b, t) {
    const back = art => part('fxBack', [11.2, 11.2], art)
    const small = art => part('window', [22, 21], art)
    const gap = small(b[0].replace('<path', '<path stroke="currentColor" stroke-width="2.4"'))
    // While the window is away, the frame is whole.
    const corner = `<path ${BOLD} d="M22 11V13C22 16.77 22 18.66 20.83 19.83C19.66 21 17.77 21 14 21H11"/>`
    const whole = art => part('fxWhole', [12, 21], art)
    return [
      part('frame', [12, 21], l[0], punch('pip-line', whole(corner), gap)) + back(drawing('quit-pip-linear')[2]) + small(l[1]),
      part('frame', [12, 21], punch('pip', b[1] + whole(opaque(t)[1]), gap + back(sub(drawing('quit-pip-bold')[0], 1)))) + small(b[0]),
      part('frame', [12, 21], t[1]) + back(drawing('quit-pip-bold-duotone')[2]) + small(t[0]),
    ]
  },
  handState(l, b, t) {
    // Below the desk nothing is seen.
    const make = (id, art, edge) => punch(`hand-${id}`, part('hand', [12, 22], ...art), part('fxCut', [12, 20], `<path fill="currentColor" d="M-6 ${edge}H30V36H-6z"/>`)) + part('fxDesk', [12, 20], `<path ${BOLD} d="M2.6 20H21.4"/>`)
    return [make('line', l, 20), make('solid', b, 17.8), make('tone', t, 17.8)]
  },
  wifiState(l, b, t) {
    const make = (id, arcs, end) => slash(`wifi-${id}`, part('dot', [12.02, 19.46], end) + arcs.map((art, i) => part(`arc${i + 1}`, [12.02, 19.46], art)).join(''))
    return [make('line', l.slice(0, 3), l[3]), make('solid', b.slice(1), b[0]), make('tone', t.slice(0, 3), t[3])]
  },
  bluetoothState: (...styles) => styles.map(art => part('sign', [12, 12], ...art) + dot('fxDot0', 2.7, 12, 1.6) + dot('fxDot1', 21.3, 12, 1.6)),
  chargeState(l, b, t) {
    const bolt = art => part('fxBolt', [13.2, 12], `<g transform="translate(2.4 0)">${art}</g>`)
    const bar = art => part('bar', [7, 12], art)
    const [line, solid, tonal] = [drawing('battery-charge-linear')[2], sub(drawing('battery-charge-bold')[0], 1), drawing('battery-charge-bold-duotone')[1]]
    const make = (body, pole, more = '') => part('battery', [11, 20], body, pole) + more + rays('fxFull', [18, 12], 7.4, 9.2, [-40, 0, 40])
    return [make(l[0] + bar(l[1]) + bolt(line), l[2]), make(punched('charge', t[0], bar(t[1]) + bolt(solid)), t[2], punch('charge-out', bolt(solid), opaque(t)[0])), make(t[0] + bar(t[1]) + bolt(tonal), t[2])]
  },
  lampState(l, b, t) {
    // The cord goes on behind the shade.
    const make = (base, stand, shade, cord) => part('lamp', [12, 22], base, stand, part('cord', [17.5, 14], cord), part('shade', [12, 15], shade)) + part('fxLight', [12, 14], `<path ${BOLD} d="M5.4 17.8L3.9 20.6M8.9 17.8L8.4 19.8M15.1 17.8L15.6 19.8M19.6 17.8L21.1 20.6"/>`)
    const solid = opaque(t)
    return [make(l[0], l[1], l[2], l[3]), make(solid[0], solid[2], solid[1], solid[3]), make(t[0], t[2], t[1], t[3])]
  },
  powerState(l, b, t) {
    // The gap at the top of the ring closes behind the line.
    const close = width => stroke('fxClose', 'M8.4 3.75A9 9 0 0 1 15.6 3.75', LINE.replace('1.5', width).replace('stroke-linecap="round"', 'stroke-linecap="butt"'))
    const make = (stick, ring, arc, shade = 1) => part('all', [12, 12], part('ring', [12, 12], `<g opacity="${shade}">${ring}${arc}</g>`), part('stick', [12, 4], stick)) + rays('fxOn', [12, 12], 12.4, 14.4, [-135, -45, 45, 135])
    return [make(l[0], l[1], close('1.6216')), make(b[0], b[1], close('1.5')), make(t[1], opaque(t)[0], close('1.5'), 0.5)]
  },
  incognitoState(l, b, t) {
    // The hat hides whatever is behind it, so the arms of the glasses vanish.
    const [hl, hb, ht] = ['linear', 'bold', 'bold-duotone'].map(style => drawing(`incognito-${style}`))
    const hat = art => part('fxHat', [12, 11], `<g transform="translate(0 -.9)">${art}</g>`)
    const make = (id, art, top, edge) => punch(`hat-${id}`, part('glasses', [12, 20], ...art), hat(`<path fill="currentColor" d="M-4-14H28V${edge}H-4z"/>`)) + hat(top)
    return [make('line', l, hl[1] + hl[2], 11), make('solid', b, hb[1], 13), make('tone', t, ht[2] + ht[4], 13)]
  },
  folderState(l, b, t) {
    const [ol, ob, ot] = ['linear', 'bold', 'bold-duotone'].map(style => drawing(`folder-open-${style}`))
    const make = (shut, back, front) => part('shut', [12, 22], ...shut) + part('fxBack', [12, 22], back) + part('fxFront', [12, 22], front)
    return [make(l, ol[0], ol[2] + ol[1]), make(b, ob[0], ob[1]), make(t, ot[1], ot[0])]
  },
  mailState(l, b, t) {
    const [ol, ob, ot] = ['linear', 'bold', 'bold-duotone'].map(style => drawing(`letter-opened-${style}`))
    // The sheet is seen as far as the fold.
    const sheet = (id, art, y) => clip(`mail-${id}`, `M-6-12H30V${10 + y}H18L15.84 ${11.8 + y}C14 ${13.33 + y} 13.09 ${14.1 + y} 12 ${14.1 + y}C10.91 ${14.1 + y} 10 ${13.33 + y} 8.16 ${11.8 + y}L6 ${10 + y}H-6z`, part('fxSheet', [12, 14], art))
    const flap = art => part('flap', [12, 7.6], art)
    const make = (shut, envelope, page) => part('shut', [12, 20], shut) + part('fxOpen', [12, 22], envelope, page)
    return [make(l[0] + flap(l[1]), ol[0] + ol[4], sheet('line', ol[3] + ol[1] + ol[2], 0)), make(punched('mail', sub(b[0], 0), flap(sub(b[0], 1))), ob[0], sheet('solid', ob[1], 0.2)), make(t[0] + flap(t[1]), ot[1], sheet('tone', ot[0], 0.2))]
  },
  cartState(l, b, t) {
    // Below the rim the box is inside the basket.
    const make = (look, rim, left, right, ...body) => part('cart', [12, 21], part('body', [7.5, 19.5], clip('basket', `M-6-12h36V${rim}H-6z`, part('fxBox', [13, 5], `<rect ${look} x="9.2" y="1" width="7.6" height="9" rx="1.2"/>`)), ...body), part('wheel0', [7.5, 21], left), part('wheel1', [16.5, 21], right))
    return [make(BOLD, 5.2, l[1], l[2], l[0], l[3]), make('fill="currentColor"', 4.6, b[1], b[2], b[0]), make('fill="currentColor"', 6, t[0], t[1], t[2], t[3])]
  },
  flagState(l, b, t) {
    const color = '<rect data-part="fxFill" opacity="0" style="transform-origin:5px 9px" fill="currentColor" x="-4" y="-20" width="36" height="64"/>'
    const [pole, cloth] = opaque(t)
    const poles = fills('flag-pole', sub(l[0], 0) + sub(l[0], 1) + sub(l[0], 3), pole, t[0], color)
    return fills('flag-cloth', sub(l[0], 2), cloth + '<path stroke="currentColor" stroke-width=".6" d="M6.5 4V13.8"/>', t[1], color).map((art, i) => part('pole', [5, 22], poles[i], part('cloth', [5, 9], art)))
  },
  gridState(l, b, t) {
    const [wl, wb, wt] = ['linear', 'bold', 'bold-duotone'].map(style => drawing(`widget-${style}`))
    const make = (rows, tiles) => rows.map((art, i) => part(`row${i}`, [4, 7 + 5 * i], art)).join('') + tiles.map((art, i) => part(`fxTile${i}`, [i % 2 ? 17.5 : 6.5, i < 2 ? 6.5 : 17.5], art)).join('')
    return [make(l, [wl[0], wl[3], wl[2], wl[1]]), make([0, 1, 2].map(i => sub(b[0], i)), [wb[2], wb[3], wb[0], wb[1]]), make([t[0], t[2], t[1]], [wt[1], wt[3], wt[2], wt[0]])]
  },
  sortState(l, b, t) {
    const make = (arrow, ...rows) => rows.map((art, i) => part(`row${i}`, [8.5, 8 + 5 * i], art)).join('') + part('arrow', [18, 12], arrow)
    return [make(l[3], l[0], l[1], l[2]), make(...[0, 1, 2, 3].map(i => sub(b[0], i))), make(t[0], t[1], t[3], t[2])]
  },
  linkState: (...styles) => styles.map(art => part('upper', [16, 8], art[0]) + part('lower', [8, 16], art[1]) + rays('fxGap', [12, 12], 6.4, 8.8, [22, 68, 202, 248]).replace(LINE, BOLD)),
  unreadState(l, b, t) {
    const hole = part('fxDot', [19, 5], '<circle cx="19" cy="5" r="4.6" fill="currentColor"/>')
    const make = (id, art, look) => punch(`unread-${id}`, part('bubble', [3, 21], ...art), hole) + part('fxDot', [19, 5], `<circle cx="19" cy="5" r="3" ${look}/>`)
    return [make('line', l, BOLD), make('solid', b, 'fill="currentColor"'), make('tone', t, 'fill="currentColor"')]
  },
  addState: (l, b, t) => badge('add', l, t, list => part('sign', [12, 12], ...list)),
  clearState(l, b, t) {
    const [disc, handle] = opaque(t)
    const stick = art => part('handle', [20.1, 20.1], art)
    // Once the handle has arrived, two equal bars take over.
    const bar = width => ['M8.9 8.9L14.1 14.1', 'M8.9 14.1L14.1 8.9'].map((d, i) => part(`fxBar${i}`, [11.5, 11.5], `<path ${LINE.replace('1.5', width)} d="${d}"/>`)).join('')
    const glass = (...art) => part('glass', [11.5, 11.5], ...art)
    return [glass(l[0]) + stick(l[1]) + bar(2), glass(punch('clear', disc, part('fxHandle', [20.1, 20.1], handle) + bar(1.9))) + punch('clear-out', stick(handle), '<circle cx="11.5" cy="11.5" r="9.2" fill="currentColor"/>'), glass(t[0]) + stick(t[1]) + bar(1.9)]
  },
  sidebarState(l, b, t) {
    const frame = look => `<path ${look} d="${outlineOf(l[0])}"/>`
    const code = art => part('code', [8, 16], art)
    const signs = code([2, 3, 4].map(i => sub(b[0], i)).join(''))
    const all = art => part('page', [12, 21], art)
    return [
      all(l[0] + code(l[2]) + part('panel', [15, 12], l[1])),
      all(punch('sidebar', frame('fill="currentColor"'), part('panel', [15, 12], '<path fill="currentColor" d="M14.25-6H15.75V30H14.25z"/>') + signs)),
      all(frame('fill="currentColor" opacity=".5"') + clip('sidebar-edge', outlineOf(l[0]), part('panel', [15, 12], '<path fill="currentColor" d="M15-6H36V30H15z"/>')) + code(t.slice(2).join(''))),
    ]
  },
  panelState(l, b, t) {
    // Closed, the panel is only a short handle at the edge.
    const edge = outlineOf(l[0])
    const panel = art => part('panel', [15, 12], art)
    const page = art => part('page', [12, 21], art)
    return [
      page(l[0] + panel(l[1])),
      page(punch('panel', `<path fill="currentColor" d="${edge}"/>`, panel('<rect fill="currentColor" x="14.25" y="2" width="1.5" height="20" rx=".75"/>'))),
      page(`<path fill="currentColor" opacity=".5" d="${edge}"/>` + clip('panel-edge', edge, panel('<rect fill="currentColor" x="15" y="2" width="20" height="20" rx="1"/>'))),
    ]
  },
  folder(l, b, t) {
    // The sheet stands behind the front, so it is cut off there. The back keeps a gap around it.
    const page = look => `<path ${look} d="M7 25V14Q7 12.6 8.4 12.6H15.6Q17 12.6 17 14V25"/>`
    const text = `<path ${LINE} d="M9.8 16H14.2M9.8 19H12.6"/>`
    const make = (id, edge, back, front, sheet) => {
      const show = art => clip(`folder-${id}`, `M-6-12H30V${edge}H-6z`, part('fxSheet', [12, 12.6], art))
      return part('folder', [12, 22], punch(`folder-gap-${id}`, back, show(page('fill="currentColor" stroke="currentColor" stroke-width="4"')).replaceAll(`folder-${id}"`, `folder-hole-${id}"`).replaceAll(`#folder-${id})`, `#folder-hole-${id})`)) + show(sheet), part('front', [12, 22], front))
    }
    const solid = punch('folder-text', page(SHAPE), text)
    return [make('line', 10.6, l[1], l[0], page(LINE) + text), make('solid', 9.25, sub(b[0], 0), sub(b[0], 1), solid), make('tone', 10, t[1], t[0], solid.replaceAll('folder-text', 'folder-text-tone'))]
  },
  wrench(l, b, t) {
    // The wrench turns around the nut that it holds.
    const nut = r => part('fxNut', [17.4, 6.6], `<path fill="currentColor" d="M${[-45, 15, 75, 135, 195, 255].map(a => `${(17.4 + r * Math.cos((a * Math.PI) / 180)).toFixed(2)} ${(6.6 + r * Math.sin((a * Math.PI) / 180)).toFixed(2)}`).join('L')}z"/>`)
    return [part('wrench', [17.4, 6.6], ...l) + nut(0.95), part('wrench', [17.4, 6.6], punched('wrench', t[0], t[1])) + nut(1.6), part('wrench', [17.4, 6.6], ...t) + nut(1.6)]
      .map(all => all + rays('fxClick', [17.4, 6.6], 7.6, 9.6, [-80, -45, -10]))
  },
  wallet(l, b, t) {
    // While the clasp is open, the body goes on behind it.
    const back = part('fxBack', [21, 12], '<path fill="currentColor" d="M12.8 6.4H20.95Q21.1 9 21.1 11.75T20.95 17.1H12.8Z"/>')
    const make = (body, ...clasp) => part('body', [12, 20], body) + part('clasp', [21.4, 12], ...clasp) + rays('fxSnap', [22, 12], 3, 5, [-45, 0, 45])
    return [make(l[2] + part('fxBack', [21, 12], `<path ${LINE} d="M20.965 9Q21.1 12 20.965 15"/>`) + l[0], l[1], l[3]), make(b[1] + back, b[0]), make(`<g opacity=".5">${opaque([t[2]])[0]}${back}</g>` + t[1], t[0])]
  },
  sliders(l, b, t) {
    // Each rail ends at its knob. Its outer end stays where it is, the rest comes along with the knob.
    const make = (id, width, shade, rows) => rows.map(([y, knob, left, leftEnd, rightEnd, right], i) => {
      const line = (from, to) => `<path ${LINE.replace('1.5', width)} d="M${from} ${y}H${to}"/>`
      const rail = (side, area, from, to, end) => line(end, end + 0.01) + clip(`sliders-${id}-${side}${i}`, area, part(`knob${i}`, [12, y], line(from, to)))
      return `<g opacity="${shade}">${rail('left', `M${left}-6H40V30H${left}z`, left - 12, leftEnd, left)}${rail('right', `M-16-6H${right}V30H-16z`, rightEnd, right + 12, right)}</g>` + part(`knob${i}`, [12, y], knob)
    }).join('')
    return [
      make('line', '1.6216', 1, [[6.9585, l[1], 2, 9, 20, 22], [16.9585, l[0], 2, 4, 15, 22]]),
      make('solid', '1.5', 1, [[6.9585, b[1], 1.75, 8.75, 19.75, 21.75], [16.9585, b[0], 1.75, 3.75, 14.75, 21.75]]),
      make('tone', '1.5', 0.5, [[6.9585, t[1], 1.75, 14.3, 14.3, 21.75], [16.9585, t[0], 1.75, 9.3, 9.3, 21.75]]),
    ]
  },
  printer(l, b, t) {
    const rows = [15, 18].map((y, i) => stroke(`fxRow${i}`, `M9.4 ${y}H${i ? 12.6 : 14.6}`)).join('')
    const make = (id, body, tray, page) => part('printer', [12, 18], part('tray', [12, 6], tray), body) + clip(`printer-${id}`, 'M-6 11.4H30V40H-6z', part('paper', [12, 12], page))
    return [make('line', l[2] + l[1], sub(l[0], 0), sub(l[0], 1) + rows), make('solid', b[1], b[2], punch('printer', b[0], rows)), make('tone', t[2], t[1], punch('printer-tone', t[0], rows))]
  },
  briefcase(l, b, t) {
    // The latch hangs on the flap and lifts with it.
    const join = (element, from) => element.replace(/ d="([^"]+)"/, (_, d) => ` d="${d.split(/(?=M)/).slice(from).join('')}"`)
    const make = (body, ...flap) => part('case', [12, 22], body, part('flap', [12, 5], ...flap))
    const latch = art => part('latch', [12, 12.6], art)
    return [make(l[0] + l[1], l[3], latch(l[2])), make(sub(b[0], 0), join(b[0], 2), latch(sub(b[0], 1))), make(t[0] + t[1], punch('briefcase', sub(t[2], 0), latch(opaque([sub(t[2], 1)])[0])))]
  },
  shop(l, b, t) {
    // Behind the rolled up awning the walls go on.
    const make = (walls, wall, ...cloth) => part('shop', [12, 22], walls, wall, ...cloth.map((art, i) => part(`cloth${i}`, [12, 2], art)))
    const block = part('fxWall', [12, 14], '<rect fill="currentColor" x="3.5" y="7.6" width="17" height="6.4"/>')
    // One shade for the walls, or they get darker where they overlap.
    const grey = `<g opacity=".5">${opaque([t[0]])[0]}${block}</g>`
    return [
      make(l[0] + l[4], part('fxWall', [12, 11.1], `<path ${LINE.replace('round', 'butt')} d="M3.5 11.1V5M20.5 11.1V5"/>`), l[2], l[1], l[3]),
      make(b[0], block, '', b[1], ''),
      // Solar draws both sides twice, which makes them darker than the walls.
      make(grey, t[1], t[3] + t[5], t[2], t[4] + t[6]),
    ]
  },
  trend(l, b, t) {
    const line = width => `<path data-part="line" ${LINE.replace('1.5', width)} pathLength="1" d="M7 14L9.29289 11.7071C9.68342 11.3166 10.3166 11.3166 10.7071 11.7071L12.2929 13.2929C12.6834 13.6834 13.3166 13.6834 13.7071 13.2929L17 10"/>` + part('head', [17, 10], `<path ${LINE.replace('1.5', width)} d="M14.5 10H17V12.5"/>`)
    return [l[0] + line('1.6216'), punched('trend', t[0], line('1.5')), t[0] + line('1.5')].map(all => part('frame', [12, 22], all) + rays('fxUp', [17, 7], 8.8, 10.4, [-80, -45, -10]))
  },
  video(l, b, t) {
    const make = (lens, body) => part('camera', [9.5, 20], part('lens', [17, 12], lens), body)
    const red = art => part('dot', [12.5, 8.5], art)
    return [make(l[0], l[2] + red(l[1])), make(t[0], punched('video', t[2], red(t[1]))), make(...t.filter((_, i) => i !== 1).map((art, i) => (i ? art + red(t[1]) : art)))]
      .map(all => all + rays('fxOn', [9.5, 12], 12.4, 14.4, [-116, -90, -64]))
  },
  smartphone(l, b, t) {
    const make = (body, bar) => body + part('bar', [12, 19], bar)
    return [make(l[0], l[1]), punched('smartphone', t[0], part('bar', [12, 19], t[1])), make(t[0], t[1])].map(all => part('phone', [12, 12], all) + waves(12, 1.6))
  },
  receipt(l, b, t) {
    // Torn along a zigzag. The halves overlap a little, or a thin gap shows.
    const edge = (y, high = 0.55) => `${Array.from({ length: 13 }, (_, i) => `L${21 - 1.5 * i} ${(y + (i % 2 ? high : -high)).toFixed(2)}`).join('')}`
    const make = (id, body, rows, shade = 1) => {
      const piece = (name, area, list) => [body, list].map((art, i) => part(name, [name === 'low' ? 4 : 12, name === 'low' ? 13 : 2], clip(`receipt-${id}-${name}${i}`, area, art)))
      const up = piece('up', `M-6-12H30V12.8${edge(12.8)}H-6z`, rows.slice(0, 4).join(''))
      const low = piece('low', `M-6 40H30V12.65${edge(12.65)}H-6z`, rows.slice(4).join(''))
      const torn = body.includes('fill="none"') ? [['up', 12.7], ['low', 12.8]].map(([name, y]) => part(name, [name === 'low' ? 4 : 12, name === 'low' ? 13 : 2], part('fxTorn', [12, y], `<path ${LINE.replace('1.5', '.9')} d="M21 ${y}${edge(y, 0.3)}"/>`))).join('') : ''
      return `<g opacity="${shade}">${up[0]}${low[0]}</g>` + up[1] + low[1] + torn
    }
    const holes = t.slice(1)
    const solid = make('solid', punched('receipt', t[0], holes.join('')), [])
    return [make('line', l[0], [l[3], l[5], l[2], l[1], l[4], l[6]]), solid, make('tone', opaque([t[0]])[0], holes, 0.5)]
  },
  box(l, b, t) {
    const dust = dot('fxPuff0', -0.2, 9.4, 1.2) + dot('fxPuff1', 0.2, 12.2, 0.7) + dot('fxPuff2', 24.2, 8.6, 0.9)
    const label = art => part('label', [12, 12], art)
    const make = (body, lid) => part('body', [12, 21], body) + part('lid', [21, 7], lid)
    return [make(l[1] + label(l[0]), l[2]), make(punch('box', sub(b[0], 0), label(sub(b[0], 1))), b[1]), make(punch('box-tone', sub(t[0], 0), label(sub(t[0], 1))), t[1])].map(all => all + dust)
  },
  piggy(l, b, t) {
    // The coin is in front of the back and gone below the slot. It keeps a gap around itself.
    const coin = (name, r) => clip(`piggy-${name}`, 'M-6-12H30V7.9H-6z', dot('fxCoin', 11.7, 9, r))
    const make = (id, tail, eye, ...body) => punch(`piggy-body-${id}`, part('pig', [12, 21], part('tail', [3.4, 11.3], tail), ...body, eye), coin(`gap-${id}`, 3.2)) + coin(id, 2)
    const eye = art => part('eye', [16.95, 10.5], art)
    return [make('line', l[1], eye(l[3]), l[0], l[2]), make('solid', t[1], '', punched('piggy', t[0], eye(t[2]) + t[3])), make('tone', t[1], eye(t[2]), t[0], t[3])]
  },
  map(l, b, t) {
    const make = (left, middle, right) => part('left', [9, 12], left) + part('right', [15, 12], right) + part('middle', [12, 12], middle)
    const third = (name, from, to) => clip(`map-${name}`, `M${from}-6H${to}V30H${from}z`, l[0])
    return [make(third('left', -6, 9), third('middle', 9, 15) + l[1] + l[2], third('right', 15, 30)), make(...b), make(t[0], t[2], t[1] + (t[3] ?? ''))].map(all => part('map', [12, 21], all))
  },
  megaphone(l, b, t) {
    const call = part('fxCall', [14, 10], `<path ${LINE} d="M22.4 3.4C25.4 5.8 26.2 10.6 24.2 13.8"/>`)
    const make = (wave, handle, ...horn) => part('horn', [9, 14], part('handle', [8, 14.5], handle), ...horn) + part('wave', [14, 10], wave) + call
    return [make(l[3], l[2], l[0], l[1]), make(b[3], b[0], b[1], b[2]), make(t[2], t[0], t[1], t[3])]
  },
  power(l, b, t) {
    const ring = width => `<path data-part="ring" ${LINE.replace('1.5', width)} pathLength=".98" d="${outlineOf(l[1])}"/>`
    const make = (circle, stick) => part('all', [12, 12], `<g data-part="fxDim" opacity="0">${circle.replace('data-part="ring"', '')}</g>`, circle, part('stick', [12, 2], stick)) + rays('fxOn', [12, 12], 13, 15, [-150, -30, 30, 90, 150])
    return [make(ring('1.6216'), l[0]), make(ring('1.5'), b[0]), make(`<g opacity=".5">${ring('1.5')}</g>`, t[1])]
  },
  restart(l, b, t) {
    // Drawn from the tail to the head, so that the head can lead the line around the middle.
    const arc = (width, end) => `<path data-part="arc" ${LINE.replace('1.5', width)} pathLength="1" d="M19.9377 12A8 8 0 1 1 17.657 7.343${end}"/>`
    const make = (line, head) => part('all', [12, 13], line, part('head', [12, 13], head))
    return [make(arc('1.6216', 'L18.364 8.05'), sub(l[0], 1)), make(arc('1.5', ''), t[1]), make(`<g opacity=".5">${arc('1.5', '')}</g>`, t[1])]
  },
  paw(l, b, t) {
    const places = [[3.7, 11.8], [8, 5], [16, 5], [20.3, 11.8]]
    const make = (pad, ...toes) => part('paw', [12, 21], part('pad', [12, 21], pad), ...toes.map((art, i) => part(`toe${i}`, places[i], art)))
    return [make(l[0], l[3], l[1], l[2], l[4]), make(b[0], b[3], b[1], b[2], b[4]), make(t[4], t[2], t[0], t[1], t[3])]
  },
  qr(l, b, t) {
    // In the outline the middle of a tile is a mask that cannot be taken apart, so its shape is filled instead.
    const fill = element => `<path fill="currentColor" d="${outlineOf(element)}"/>`
    const scan = look => part('fxScan', [12, 0], `<path ${look} d="M-1.6 0H25.6"/>`)
    const frame = part('fxFrame', [12, 12], `<path ${LINE} d="M-1.8 2.4V-1.8H2.4M21.6-1.8H25.8V2.4M25.8 21.6V25.8H21.6M2.4 25.8H-1.8V21.6"/>`)
    const make = (id, ...tiles) => punch(`qr-${id}`, tiles.map((art, i) => part(`tile${i}`, [i % 2 ? 17.5 : 6.5, i < 2 ? 6.5 : 17.5], art)).join(''), scan(LINE.replace('1.5', '3.4'))) + scan(LINE) + frame
    const line = l.filter(art => !art.includes('<mask'))
    return [
      make('line', line[7] + fill(line[9]), line[4] + fill(line[10]), line[3] + fill(line[8]), line[5] + line[6] + line[11]),
      make('solid', b[1], b[0], b[2], b.slice(3).join('')),
      make('tone', t[5] + t[9], t[6] + t[10], t[0] + t[8], t.slice(1, 5).join('') + t[7]),
    ]
  },
  compass(l, b, t) {
    const needle = art => part('needle', [12, 12], art)
    return [l[0] + needle(l[1]), punched('compass', t[0], needle(t[1])), t[0] + needle(t[1])].map(all => part('case', [12, 12], all) + rays('fxNorth', [12, 12], 13, 15, [-60, -45, -30]))
  },
  paperclip(l, b, t) {
    // The clip lies on top of the sheet and keeps a gap around itself.
    const page = look => `<path transform="rotate(45 11 12)" ${look} d="M3 13.6Q3 12.4 4.2 12.4H17.8Q19 12.4 19 13.6V24.4H3Z"/>`
    const gap = part('clip', [16, 7], `<path ${LINE.replace('1.5', '4.2').replace('none', 'currentColor')} d="${outlineOf(l[0])}"/>`)
    const make = (id, sheet, art) => punch(`paperclip-${id}`, part('fxSheet', [5, 18], sheet), gap) + part('clip', [16, 7], art)
    return [make('line', page(LINE), l[0]), make('solid', page(SHAPE), b[0]), make('tone', `<g opacity=".5">${page(SHAPE)}</g>`, t.join(''))]
  },
  hourglass(l, b, t) {
    const stream = dot('fxGrain0', 12, 13.2, 0.85) + dot('fxGrain1', 11.6, 13.2, 0.65) + dot('fxGrain2', 12.4, 13.2, 0.75)
    const glass = (...art) => part('glass', [12, 12], ...art)
    // Only the tonal style can show the sand. It sinks towards the neck and piles up below.
    const sand = `<g opacity=".5">${t[0]}</g>` + t[1] + part('sand', [12, 12], t[0]) + part('fxPile', [12, 22], ...opaque([t[1]]))
    return [glass(sub(l[0], 0), sub(l[0], 1)) + stream, punch('hourglass', glass(b[0]), stream), glass(sand)]
  },
  flag(l, b, t) {
    const make = (pole, cloth) => part('pole', [5, 22], pole, part('cloth', [5, 9], cloth))
    return [make(sub(l[0], 0) + sub(l[0], 1) + sub(l[0], 3), sub(l[0], 2)), make(opaque(t)[0], opaque(t)[1] + '<path stroke="currentColor" stroke-width=".6" d="M6.5 4V13.8"/>'), make(...t)]
  },
  car(l, b, t) {
    const light = (i, art) => part(`light${i}`, [i ? 18.5 : 5.5, 13], art)
    const make = (wheels, body, roof) => wheels + part('body', [12, 19], body, part('roof', [12, 9.5], roof)) + rays('fxBeam0', [5.5, 13], 6.8, 8.8, [158, 180, 202]) + rays('fxBeam1', [18.5, 13], 6.8, 8.8, [-22, 0, 22])
    return [make(l[0] + l[1], l[2] + light(0, l[3]) + light(1, l[4]), l[5]), make(b[0] + b[1], punched('car', sub(b[2], 0), light(0, sub(b[2], 1)) + light(1, sub(b[2], 2))), b[3]), make(t[0] + t[1], t[5] + light(0, t[2]) + light(1, t[3]), t[4])]
  },
  read(l, b, t) {
    const ticks = (width, ...lines) => lines.map((d, i) => `<path data-part="tick${i}" ${LINE.replace('1.5', width)} pathLength="1" d="${d}"/>`).join('')
    const filled = ticks('1.5', 'M6 13.2L8.2857 16L14 9', 'M12 15.5625L12.2857 16L18 9')
    return [ticks('1.6216', 'M4 12.9L7.14286 16.5L15 7.5', 'M11 16L11.4283 16.5625L20 7.5625'), punched('read', t[0], filled), t[0] + filled].map(all => part('card', [12, 12], all))
  },
  sort(l, b, t) {
    // What leaves at one end comes back in at the other.
    const make = (id, down, up) => clip(`sort-${id}`, 'M-6 0H30V24H-6z', part('down', [8, 12], down) + part('up', [16, 12], up))
    return [make('line', l[1], l[0]), make('solid', b[0], b[1]), make('tone', t[1], t[0])]
  },
  reply(l, b, t) {
    // Drawn from the tail to the head, so that the head can run along it.
    const make = (width, shade, head) => `<g opacity="${shade}"><path data-part="tail" ${LINE.replace('1.5', width)} pathLength="1" d="M19.5 17C19.5 13 16.1667 12 14.5 12H4.7"/></g>` + part('head', [4.5, 12], head)
    return [make('1.6216', 1, sub(l[0], 0)), make('1.5', 1, t[0]), make('1.5', 0.5, t[0])].map(all => part('arrow', [12, 12], all))
  },
  tap(l, b, t) {
    const make = (cursor, ...lines) => part('burst', [10.25, 10.25], ...lines) + part('cursor', [9.7, 9.7], cursor)
    return [make(...l), make(...b), make(t[5], ...t.slice(0, 5))]
  },
  calculator(l, b, t) {
    const keys = list => list.map((art, i) => part(`key${i}`, [8 + 4 * (i % 3), i < 3 ? 13 : 17], art)).join('')
    const answer = stroke('fxAnswer', 'M14.8 8H10.2', LINE.replace('1.5', '1.3'))
    const holes = [2, 3, 4, 7, 6, 5].map(i => sub(b[0], i))
    return [
      l[0] + l[1] + keys([0, 1, 2, 3, 4, 5].map(i => sub(l[i < 3 ? 2 : 3], i % 3))) + answer,
      punch('calculator', sub(b[0], 0), sub(b[0], 1) + keys(holes)) + answer,
      t[0] + punch('calculator-tone', t[1], answer) + keys([t[2], t[4], t[6], t[3], t[5], t[7]]),
    ].map(all => part('body', [12, 22], all))
  },
  cloudUpload(l, b, t) {
    const make = (cloud, arrow) => part('cloud', [12, 18], cloud) + part('arrow', [12, 18], arrow)
    return [make(...l), make(...b), make(...t)]
  },
  swatches(l, b, t) {
    // Three whole cards that turn around one pin. Each one hides what lies behind it.
    const short = outlineOf(l[0])
    // The card in the middle is a little longer.
    const long = short.replace(/V6(C.+?)V18/, (_, top) => `V3.59${top.replace(/([\d.]+) ([\d.]+)/g, (_, x, y) => `${x} ${(y - 2.41).toFixed(4)}`)}V18`)
    const shape = i => (i === 1 ? long : short)
    // Below the pin the turned cards are cut off, or their corners would look out at the left.
    const card = (i, look, id) => part(`card${i}`, [6, 18], `<g transform="rotate(${45 * i} 6 18)">${i ? clip(id, 'M-12-12H36V18H-12z', `<path ${look} d="${shape(i)}"/>`) : `<path ${look} d="${shape(i)}"/>`}</g>`)
    const make = (id, look, cover, shades, mark) => {
      const back = i => Array.from({ length: i }, (_, k) => card(k, cover, `swatches-${id}-${i}-${k}`)).join('')
      const show = i => `<g opacity="${shades[i]}">${card(i, look, `swatches-${id}-card${i}`)}</g>`
      return punch(`swatches-${id}-2`, show(2), back(2)) + punch(`swatches-${id}-1`, show(1), back(1)) + mark(show(0))
    }
    const fill = 'fill="currentColor"'
    const wide = `${fill} stroke="currentColor" stroke-width="3" stroke-linejoin="round"`
    return [
      make('line', LINE.replace('1.5', '1.6216'), fill, [1, 1, 1], all => all + part('card0', [6, 18], l[1])),
      make('solid', fill, wide, [1, 1, 1], all => punch('swatches-mark', all, part('card0', [6, 18], t[5]))),
      make('tone', fill, fill, [0.5, 0.75, 1], all => all + part('card0', [6, 18], t[5])),
    ]
  },
  live(l, b, t) {
    const far = shade => part('fxFar', [12, 12], `<path opacity="${shade}" ${LINE} d="M21.6 2.6A13.4 13.4 0 0 1 21.6 21.4M2.4 21.4A13.4 13.4 0 0 1 2.4 2.6"/>`)
    const make = (dot, near, wide, shade = 1) => part('wide', [12, 12], wide) + part('near', [12, 12], near) + part('dot', [12, 12], dot) + far(shade)
    return [make(l[2], l[1], l[0]), make(b[4], b[2] + b[3], b[0] + b[1]), make(t[0], t[3] + t[4], t[1] + t[2], 0.5)]
  },
  gamepad(l, b, t) {
    const places = [[17, 9], [18.5, 10.5], [17, 12], [15.5, 10.5]]
    const keys = (cross, ...buttons) => part('cross', [7.5, 10.5], cross) + buttons.map((art, i) => part(`button${i}`, places[i], art)).join('')
    const make = (body, all) => part('pad', [12, 19], body, all)
    return [make(l[0], keys(l[1], l[5], l[4], l[3], l[2])), part('pad', [12, 19], punched('gamepad', t[0], keys(t[2], t[1], t[3], t[5], t[4]))), make(t[0], keys(t[2], t[1], t[3], t[5], t[4]))]
  },
  speedometer(l, b, t) {
    const needle = (y, art) => part('needle', [12, y], art)
    return [l.slice(0, 8).join('') + needle(12, l[8]), punch('speedometer', sub(b[0], 0), needle(13, sub(b[0], 1))), t.filter((_, i) => i !== 2).join('') + needle(13, t[2])]
      .map(all => part('case', [12, 12], all))
  },
  ticket(l, b, t) {
    const hole = look => part('fxHole', [8.4, 12], `<circle ${look} cx="8.4" cy="12" r="2.1"/>`)
    const make = art => part('ticket', [12, 20], art) + dot('fxChip', 8.4, 12, 1.9)
    return [make(l[0] + l[1] + hole(LINE)), make(punch('ticket', b[0], hole('fill="currentColor"'))), make(punch('ticket-tone', t[0], hole('fill="currentColor"')) + t[1])]
  },
  fullscreen(l, b, t) {
    const make = (...corners) => corners.map((art, i) => part(`corner${i}`, [i % 2 ? 22 : 2, i < 2 ? 2 : 22], art)).join('')
    return [make(l[2], l[3], l[1], l[0]), make(...[0, 1, 2, 3].map(i => sub(b[0], i))), make(t[1], sub(t[0], 0), sub(t[0], 1), t[2])]
  },
  layers(l, b, t) {
    const make = (low, middle, top) => part('low', [12, 20], low) + part('middle', [12, 16], middle) + part('top', [12, 12], top)
    const solid = opaque(t)
    return [make(l[2], l[1], l[0]), make(solid[0], solid[1], b[0]), make(t[0], t[1] + t[2], t[3])]
  },
  battery(l, b, t) {
    const bars = list => list.map((art, i) => part(`bar${i}`, [7 + 3.5 * i, 15], art)).join('')
    const make = (body, pole) => part('body', [11, 20], body) + part('pole', [20, 12], pole) + rays('fxFull', [18, 12], 7.4, 9.2, [-40, 0, 40])
    return [make(l[0] + bars(l.slice(1, 4)), l[4]), make(punched('battery', t[0], bars(t.slice(1, 4))), t[4]), make(t[0] + bars(t.slice(1, 4)), t[4])]
  },
  bug(l, b, t) {
    const joints = [[6.2, 9.1], [17.8, 9.1], [5, 14], [19, 14], [6.2, 18.9], [17.8, 18.9]]
    const make = (body, head, horns, legs) => part('bug', [12, 14], ...legs.map((art, i) => part(`leg${i}`, joints[i], art)), ...horns.map((art, i) => part(`horn${i}`, [i ? 14.3 : 9.7, 3.6], art)), head, body)
    const solid = opaque(t)
    const pick = (list, ...ids) => ids.map(i => list[i])
    return [
      make(l[0] + l[9], l[1], pick(l, 5, 4), pick(l, 10, 7, 3, 2, 8, 6)),
      make(clip('bug-body', outlineOf(t[0]), b[1]), clip('bug-head', 'M7.4 7.5A4.6 4.6 0 0 1 16.6 7.5z', b[0]), pick(solid, 1, 2), pick(solid, 8, 9, 6, 7, 4, 5)),
      make(t[0] + t[3], t[10], pick(t, 1, 2), pick(t, 8, 9, 6, 7, 4, 5)),
    ]
  },
  coffee(l, b, t) {
    const make = (steam, ...cup) => steam.map((art, i) => part(`steam${i}`, [6.3 + 4 * i, 5], art)).join('') + part('cup', [10, 22], ...cup)
    return [make([0, 2, 1].map(i => sub(l[2], i)), l[0], l[1], l[3]), make(b.slice(2), b[0], b[1]), make(t.slice(1, 4), t[0], t[4])]
  },
  chef(l, b, t) {
    const steam = dot('fxPuff0', 1, 15.6, 1.4) + dot('fxPuff1', 23, 15.6, 1.2)
    const make = (y, top, ...band) => part('hat', [12, 22], ...band, part('top', [12, y], top)) + steam
    return [make(14.6, l[0] + l[2] + l[3], l[1], l[4]), make(17.2, b[0], b[1]), make(18, t[1], t[0])]
  },
  umbrella(l, b, t) {
    const drops = dot('fxDrop0', 1.2, 13.6, 1) + dot('fxDrop1', 22.8, 13.6, 1)
    const make = (stick, ...canopy) => part('umbrella', [12, 22], stick, part('canopy', [12, 2], ...canopy)) + drops
    const cut = (id, d) => clip(`umbrella-${id}`, d, b[2])
    return [make(sub(l[0], 1), sub(l[0], 0), l[1]), make(cut('low', 'M11.2 6H12.8V12H30V40H-6V12H11.2z'), b[0], b[1], cut('high', 'M-6-12H30V12H-6z')), make(t[1], t[0], t[2])]
  },
  music(l, b, t) {
    const make = (big, small) => part('small', [4.5, 13], small) + part('big', [9.5, 22], big)
    return [make(l.slice(0, 4).join(''), l.slice(4).join('')), make(...b), make(...t)]
  },
  tv(l, b, t) {
    // Two pictures of snow that take turns.
    const snow = [[[4.6, 9.4, 1.4], [8.6, 9.4, 3.4], [5.6, 12.6, 3.2], [11.8, 12.6, 1], [4.6, 15.8, 1], [8.2, 15.8, 4], [5, 19, 3.6], [11.4, 19, 1.2]], [[6.4, 9.4, 4], [12.4, 9.4, 0.4], [4.6, 12.6, 0.8], [8, 12.6, 3.6], [5.4, 15.8, 4], [12.2, 15.8, 0.6], [4.8, 19, 1], [8.2, 19, 3]]]
      .map((rows, i) => part(`fxSnow${i}`, [9, 14], `<path ${LINE.replace('1.5', '1.3')} d="${rows.map(([x, y, w]) => `M${x} ${y}h${w}`).join('')}"/>`)).join('')
    const make = (antenna, screen, ...knobs) => part('tv', [12, 22], part('antenna', [12, 5.5], antenna), screen, ...knobs.map((art, i) => part(`knob${i}`, [19, 12 + 4 * i], art)))
    const cut = (id, d) => clip(`tv-${id}`, d, b[1])
    return [
      make(l[1], l[0] + l[2] + snow, l[3], l[4]),
      part('tv', [12, 22], part('antenna', [12, 5.5], cut('high', 'M-6-6H30V5.9H-6z')), punch('tv', cut('low', 'M-6 5.85H30V30H-6z'), snow), punch('tv-panel', sub(b[0], 0), [1, 2].map(i => part(`knob${i - 1}`, [19, 8 + 4 * i], sub(b[0], i))).join(''))),
      make(t[4], punch('tv-tone', t[0], snow) + t[3], t[2], t[1]),
    ]
  },
  server(l, b, t) {
    const lights = (i, small, long) => part(`lamp${i}`, [7, i ? 17 : 6.5], small) + part(`row${i}`, [10.4, i ? 17 : 6.5], long)
    const unit = (i, art) => part(`unit${i}`, [12, i ? 21 : 10.5], art)
    const solid = (i, box, small, long) => unit(i, punched(`server-${i}`, box, lights(i, small, long)))
    return [
      unit(1, l[0] + lights(1, l[5], l[4])) + unit(0, l[1] + lights(0, l[3], l[2])),
      solid(1, t[0], t[5], t[4]) + solid(0, t[1], t[3], t[2]),
      unit(1, t[0] + lights(1, t[5], t[4])) + unit(0, t[1] + lights(0, t[3], t[2])),
    ]
  },
  wand(l, b, t) {
    const glitter = spark('fxSpark0', -1.2, 11) + spark('fxSpark1', 0.6, 1.6) + spark('fxSpark2', 11, -1)
    const make = (star, stick) => part('wand', [21, 21], stick, part('star', [10.5, 11.5], star)) + glitter
    // In the solid drawing star and stick are one piece.
    const star = punch('wand', b[0], `<path ${LINE.replace('1.5', '1.9')} stroke-linecap="butt" d="M16.5 16.5L23 23"/>`.replace(' stroke-linecap="round"', ''))
    return [make(...l), make(star, ...opaque([t[1]])), make(...t)]
  },
  pie(l, b, t) {
    const make = (rest, slice) => part('rest', [11, 13], rest) + part('slice', [14, 10], slice)
    return [make(...l), make(...b), make(...t)]
  },
  pill(l, b, t) {
    const seam = '16.8057 7.19434C16.8057 7.19434 16.2649 9.99999 13.1322 13.1327C9.99952 16.2653 7.19434 16.8057 7.19434 16.8057L-12 36'
    const half = (id, side, art) => clip(`pill-${id}-${side ? 'low' : 'high'}`, `M${side ? '36 36V-12L' : '-12 -12H36L'}${seam}z`, art)
    const grains = dot('fxGrain0', 10.6, 13.4, 1) + dot('fxGrain1', 13, 12, 0.9) + dot('fxGrain2', 12, 14.6, 0.8)
    const make = (high, low) => part('pill', [12, 12], part('low', [15, 15], low), part('high', [9, 9], high)) + grains
    return [make(half('line', 0, l[0]) + l[1], half('line', 1, l[0])), make(...b), make(half('tone', 0, t[0]) + t[1], half('tone', 1, t[0]))]
  },
  pause(l, b, t) {
    const run = part('fxRun', [-1, 12], `<path ${LINE} d="M-1.5 7.5H-3.1M-1.5 12H-3.7M-1.5 16.5H-2.7"/>`)
    return [l, b, t].map(art => part('left', [6, 22], art[0]) + part('right', [18, 22], art[1]) + run)
  },
  keyboard(l, b, t) {
    // The keys move in columns.
    const columns = pairs => pairs.map((pair, i) => part(`column${i}`, [6 + 3 * i, 13], ...pair)).join('')
    const space = art => part('space', [12, 16], art)
    const holes = [[1, 2], [4, 3], [5, 6], [7, 8], [9, 10]]
    return [
      l[0] + columns([2, 3, 4, 5, 6].map((i, k) => [l[i], l[11 - k]])) + space(l[1]),
      punched('keyboard', sub(b[0], 0), columns(holes.map(pair => pair.map(i => sub(b[0], i)))) + space(sub(b[0], 11))),
      t[0] + columns(holes.map(pair => pair.map(i => t[i]))) + space(t[11]),
    ].map(all => part('board', [12, 19], all))
  },
  bluetooth(l, b, t) {
    const dots = dot('fxDot0', 2.4, 12, 1.5) + dot('fxDot1', 20.8, 12, 1.5)
    const make = (loops, arms) => part('sign', [11, 12], part('arms', [11, 12], arms), part('loops', [11, 12], loops)) + dots
    return [make(l[0] + l[1], l[2] + l[3]), part('sign', [11, 12], b[0]) + dots, make(t[0], t[1])]
  },
  monitor(l, b, t) {
    const ball = dot('fxBall', 7, 6, 1.35)
    return [l.join('') + ball, b[0] + punch('monitor', b[1], ball), t[1] + punch('monitor-tone', t[0], ball)].map(all => part('monitor', [12, 22], all))
  },
  mouse(l, b, t) {
    // Solar's body has the slot cut out, so the whole one comes from the outline.
    const body = `<path fill="currentColor" d="${outlineOf(l[0])}"/>`
    const wheel = part('wire', [12, 2], '<rect fill="currentColor" x="11.25" y="-6" width="1.5" height="13"/>') + part('wheel', [12, 8], '<rect fill="currentColor" x="10.25" y="5.2" width="3.5" height="5.53" rx="1.75"/>')
    return [l[0] + clip('mouse-line', 'M0 2H24V24H0z', part('wire', [12, 2], `<path ${LINE.replace('1.5', '1.6216')} d="M12-6V7"/>`)) + part('wheel', [12, 9.5], l[1]), punch('mouse', body, wheel), punch('mouse-tone', `<g opacity=".5">${body}</g>`, wheel) + clip('mouse-wire', outlineOf(l[0]), wheel)]
      .map(all => part('mouse', [12, 22], all))
  },
  rain(l, b, t) {
    const places = [[10.5, 16.5], [15, 16.5], [6.5, 20], [16, 20], [11, 21]]
    const drops = list => list.map((art, i) => part(`drop${i}`, places[i], art)).join('')
    const solid = drops([0, 1, 2, 3, 4].map(i => sub(b[0], i)))
    // Around every drop the solid cloud keeps a gap.
    const gaps = drops(places.map(([x, y]) => `<path ${LINE.replace('1.5', '4.5')} d="M${x + 1} ${y - 1}L${x - 1} ${y + 1}"/>`))
    const cloud = art => part('cloud', [12, 18], art)
    return [cloud(l[0]) + drops([4, 2, 5, 1, 3].map(i => l[i])), punch('rain', cloud(opaque(t)[3]), gaps) + solid, cloud(t[3]) + drops([0, 1, 2, 3, 4].map(i => sub(t[0], i)))]
  },
  snowflake(l, b, t) {
    const make = (...axes) => part('flake', [12, 12], ...axes.map((art, i) => part(`axis${i}`, [12, 12], art)))
    // The two slanted axes are one shape in the filled drawings.
    const slanted = (id, art) => [clip(`snowflake-${id}-1`, 'M-6-6H12V12H30V30H12V12H-6z', art), clip(`snowflake-${id}-2`, 'M12-6H30V12H12V30H-6V12H12z', art)]
    const solid = opaque(t)
    return [make(...l), make(solid[0], ...slanted('solid', solid[1])), make(t[0], ...slanted('tone', t[1]))]
  },
  wind(l, b, t) {
    // Drawn from the tail to the curl, so that a gust can run along them.
    const line = (i, width, shade = 1) => `<g opacity="${shade}"><path data-part="line${i}" ${LINE.replace('1.5', width)} pathLength=".98" d="${outlineOf(l[[0, 2, 1][i]])}"/></g>`
    const make = (width, shade) => part('wind', [12, 12], line(0, width), line(1, width, shade), line(2, width, shade))
    return [make('1.6216', 1), make('1.5', 1), make('1.5', 0.5)]
  },
  temperature(l, b, t) {
    const make = (glass, column, bulb) => part('glass', [12, 22], glass, part('column', [12, 14.6], column), part('bulb', [12, 16.5], bulb))
    const inner = id => [clip(`temperature-${id}-column`, 'M8 0H16V14.8H8z', t[1]), clip(`temperature-${id}-bulb`, 'M8 14.3H16V24H8z', t[1])]
    const [column, bulb] = inner('solid')
    return [make(l[0], l[2], l[1]), part('glass', [12, 22], punched('temperature', t[0], part('column', [12, 14.6], column) + part('bulb', [12, 16.5], bulb))), make(t[0], ...inner('tone'))]
  },
  safe(l, b, t) {
    const bolts = (x, long) => part('fxBolts', [x, 12], `<path ${LINE} d="M${x} 9H${x + long}M${x} 15H${x + long}"/>`)
    const make = (wheel, long, ...box) => part('safe', [12, 22], ...box, part('wheel', [12, 12], wheel), long)
    return [make(l[3] + l[4] + l[5] + l[8], bolts(19.6, 1.8), l[0], l[1], l[2], l[6], l[7]), make(b[0] + b[1] + b[2], bolts(18, 1.9), b[3], b[4]), make(t[0] + t[1] + t[2], bolts(18, 2.4), t[3], t[4])]
  },
  crown(l, b, t) {
    const make = (places, body, pearls, tips) => part('crown', [12, 21], body, tips, ...pearls.map((art, i) => part(`pearl${i}`, places[i], art)))
    const places = [[4, 10.5], [12, 7], [20, 10.5]]
    // In the solid drawing the pearls and the crown are one piece.
    const round = [[3.58, 8.67, 1.68, 1.77], [12, 4.22, 2.2, 2.32], [20.42, 8.67, 1.68, 1.77]]
    const pearl = ([x, y, rx, ry], i) => clip(`crown-pearl${i}`, `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0z`, b[0])
    const holes = round.map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx + 0.12}" ry="${ry + 0.12}" fill="currentColor"/>`).join('')
    // While a pearl is in the air, its point is closed.
    const line = ['M4.018 10.5L5.136 9.98', 'M11.05 6.85L12 5.6L12.95 6.85', 'M19.982 10.5L18.864 9.98'].map((d, i) => part(`fxTip${i}`, places[i], `<path ${LINE.replace('1.5', '1.6216')} d="${d}"/>`)).join('')
    const points = '<path fill="currentColor" d="M3.65 11.4L3.62 10.2L4 9.6L4.7 9.7L6 11.3zM10.5 7.4L11.1 6.1L12 5.2L12.9 6.1L13.5 7.4zM20.35 11.4L20.38 10.2L20 9.6L19.3 9.7L18 11.3z"/>'
    return [
      make(places, l[1] + l[3] + l[5] + l[6], [l[2], l[4], l[0]], line),
      make(places, punch('crown', b[0], holes) + b[1], round.map(pearl), points),
      make(places, `<g opacity=".5">${opaque(t)[0]}<path fill="currentColor" d="M4.02 11.2V10.3L4.4 9.6L5.2 10L6.2 11.2zM10.9 7.3L12 5.2L13.1 7.3zM19.98 11.2V10.3L19.6 9.6L18.8 10L17.8 11.2z"/></g>` + t[1], [t[2], t[4], t[3]], ''),
    ]
  },
  atom(l, b, t) {
    const make = (id, orbits, core) => part('atom', [12, 12], punch(`atom-${id}`, orbits, dot('fxElectron', 12, 12, 2.7)), core, dot('fxElectron', 12, 12, 1.6))
    const core = part('core', [12, 12], '<circle cx="12" cy="12" r="2.5" fill="currentColor"/>')
    return [make('line', l[0], part('core', [12, 12], l[1])), make('solid', punch('atom-core', b.slice(0, 1).join('') + `<path fill="currentColor" d="${outlineOf(b[1]).split(/(?=M)/)[0]}"/>` + b.slice(2).join(''), core), ''), make('tone', t[0] + t[1], part('core', [12, 12], t[2]))]
  },
  testTube(l, b, t) {
    const bubbles = [[14.6, 3.6, 1.5], [13.4, 3, 1.1], [16.2, 4.2, 1.2]].map(([x, y, r], i) => part(`fxBubble${i}`, [x, y], `<circle ${LINE.replace('1.5', '1.3')} cx="${x}" cy="${y}" r="${r}"/>`)).join('')
    const make = (tube, drop) => bubbles + part('tube', [6.8, 18], tube) + part('drop', [20, 12.4], drop)
    return [make(...l), make(...b), make(t.slice(1).join(''), t[0])]
  },
  stethoscope(l, b, t) {
    const ring = part('fxRing', [19, 16], `<circle ${LINE} cx="19" cy="16" r="5.2"/>`)
    const make = (head, tube, chest) => part('tube', [9, 14.2], tube) + part('head', [8.86, 14.2], head) + part('chest', [19, 16], chest) + ring
    const solid = opaque(t)
    return [make(l[1] + l[3] + l[4], l[0], l[2]), make(solid[1], `<path ${LINE} d="${outlineOf(l[0])}L19 17"/>`, solid[0]), make(t[1], `<g opacity=".5"><path ${LINE} d="${outlineOf(l[0]).replace('M9 14.2354', 'M9 13.8')}L19 17"/></g>`, t[0])]
  },
  syringe(l, b, t) {
    // The plunger is cut off where it goes into the barrel.
    const outside = (id, art) => clip(`syringe-${id}`, 'M-3.4-12H36V27.4z', part('plunger', [16.4, 7.6], art))
    const pick = list => list.map(i => sub(l[0], i)).join('')
    const drops = dot('fxDrop0', 2.6, 21.4, 1.1) + dot('fxDrop1', 2.6, 21.4, 0.85)
    const barrel = (id, art) => clip(`syringe-${id}`, 'M-12-21.2V36H45.2z', art)
    const make = (plunger, body) => part('syringe', [12, 12], plunger, body) + drops
    return [make(outside('line', pick([6, 10, 11])), pick([0, 1, 2, 3, 4, 5, 7, 8, 9])), make(outside('solid', b[0]), barrel('body', b[0]) + b[1]), make(outside('tone', t[1] + t[6]), t[0] + t.slice(2, 6).join('') + barrel('neck', t[6]))]
  },
  plug(l, b, t) {
    const flash = rays('fxSpark', [12, 7.6], 3.1, 4.3, [-158, -90, -22])
    const plug = (...art) => part('plug', [12, 15], ...art)
    // This piece of cord stays, so that there is no gap when the plug goes up.
    const cord = '<rect fill="currentColor" x="11.25" y="15.5" width="1.5" height="6.5"/>'
    const disc = '<circle cx="12" cy="12" r="10" fill="currentColor"/>'
    return [l[0] + plug(l[1], l[2], l[3], `<path ${LINE.replace('1.5', '1.6216')} d="M12 15.2V19"/>`) + flash, punch('plug', disc, cord + plug(t[2]) + flash), `<g opacity=".5">${disc}</g>` + clip('plug-disc', 'M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0z', cord + plug(t[2])) + flash].map(all => part('disc', [12, 12], all))
  },
  usb(l, b, t) {
    const [left, right] = [outlineOf(l[3]), outlineOf(l[4])]
    const line = (d, width) => `<path ${LINE.replace('1.5', width)} d="${d}"/>`
    // The lines share one shade, or they would be darker where they cross.
    const make = (width, shade, ends, spine, head) => {
      const arm = (i, art) => part(`arm${i}`, [12, i ? 17 : 14], art)
      return part('usb', [12, 22], `<g opacity="${shade}">${arm(0, line(left, width))}${arm(1, line(right, width))}${spine}</g>`, arm(0, ends[0]), arm(1, ends[1]), ...head)
    }
    const port = part('fxPort', [12, 0], `<path ${LINE} d="M3.4 4.4V-1H20.6V4.4"/>`)
    const filled = width => [`<circle cx="6" cy="6" r="1.75" fill="currentColor"/>`, `<path fill="currentColor" stroke="currentColor" stroke-width="${width}" d="${outlineOf(l[5])}"/>`]
    return [
      make('1.6216', 1, [l[1], l[5]], '', [l[2], l[0]]),
      make('1.5', 1, filled('1.5'), line('M12 4V18', '1.5'), [t[3], '<circle cx="12" cy="20" r="2" fill="currentColor"/>']),
      make('1.5', 0.5, [t[2], t[1]], '<path fill="currentColor" d="M11.25 4.4L12 3.3L12.75 4.4V18.5H11.25z"/>', [t[3], t[0]]),
    ].map(all => all + port)
  },
  flashlight(l, b, t) {
    const beam = part('fxBeam', [12, 2], `<path ${LINE} d="M6.4-.4L5.2-2.9M12-.4V-3.2M17.6-.4L18.8-2.9"/>`)
    const button = art => part('button', [12, 14], art)
    return [l[0] + l[1] + l[3] + button(l[2]), b[0] + b[1] + punch('flashlight', sub(b[2], 0), button(sub(b[2], 1))), t[0] + t[1] + t[3] + button(t[2])].map(all => part('lamp', [12, 22], all) + beam)
  },
  siren(l, b, t) {
    const make = (dome, ...lights) => part('siren', [12, 22], dome) + lights.map((art, i) => part(`light${i}`, [[4.5, 6.5], [12, 5], [19.5, 6.5]][i], art)).join('')
    const shine = art => part('shine', [12, 11], art)
    return [
      make(l[0] + l[2] + l[6] + l[7] + shine(l[1]), l[5], l[3], l[4]),
      make(punched('siren', sub(b[0], 0), sub(b[0], 1) + shine(sub(b[0], 2))), b[1], b[3], b[2]),
      make(t[0] + t[1] + shine(t[2]), t[3], t[5], t[4]),
    ]
  },
  bus(l, b, t) {
    const wiper = look => part('fxWiper', [12, 12.4], `<path ${look} d="M12 12V6.7"/>`)
    const rain = [[7.6, 7.4], [10.2, 9.8], [13, 7.2], [16.2, 9]].map(([x, y], i) => dot(`fxRain${i}`, x, y, 0.8)).join('')
    const scene = wiper(LINE.replace('1.5', '1.3')) + rain
    const make = (body, mirrors) => part('bus', [12, 22], body, ...mirrors.map((art, i) => part(`mirror${i}`, [i ? 20 : 4, 11], art)))
    return [make(l.slice(0, 6).join('') + l[8] + scene, [l[7], l[6]]), make(b[0] + scene, []), make(t.slice(0, 5).join('') + punch('bus', t[7], scene), [t[5], t[6]])]
  },
  bicycle(l, b, t) {
    const wheels = width => [6, 18].map((x, i) => part(`wheel${i}`, [x, 21.8], `<circle ${LINE.replace('1.5', width)} cx="${x}" cy="18" r="3"/>`)).join('')
    const make = (behind, rider, head) => part('bike', [6, 21.8], behind, part('rider', [12, 18], rider, part('head', [15, 6], head)))
    return [make(wheels('1.6216'), l[3], l[0]), make(wheels('1.5'), sub(b[1], 0), b[0]), make(`<g opacity=".5">${wheels('1.5')}</g>`, t[1], t[0])]
  },
  suitcase(l, b, t) {
    // The rods of the handle are longer than what is seen. The case hides the rest.
    const handle = (id, art, width) => clip(`suitcase-${id}`, 'M-6-12H30V6H-6z', part('handle', [12, 6], art, `<path ${LINE.replace('1.5', width)} d="M8 5.6V11M16 5.6V11"/>`))
    const rivets = (...art) => art.map((one, i) => part(`rivet${i}`, [i ? 16 : 8, 9], one)).join('')
    return [handle('line', l[1], '1.6216') + l[0] + rivets(l[2], l[3]), handle('solid', t[3], '1.5') + punched('suitcase', t[0], rivets(t[1], t[2])), handle('tone', t[3], '1.5') + t[0] + rivets(t[1], t[2])].map(all => part('case', [12, 22], all))
  },
  basketball(l, b, t) {
    return [l[0] + part('seams', [12, 12], ...l.slice(1)), part('seams', [12, 12], ...b), part('seams', [12, 12], ...t)].map(all => part('ball', [12, 22], all))
  },
  speaker(l, b, t) {
    const cones = (high, low) => part('tweeter', [12, 7.5], high) + part('woofer', [12, 15.5], low)
    return [l[0] + cones(l[1], l[2]), punch('speaker', sub(b[2], 0), cones(sub(b[2], 1), sub(b[2], 2))) + cones(b[0], b[1]), t[0] + cones(t[1], t[2])].map(all => part('box', [12, 22], all))
  },
  undo: (...styles) => styles.map((art, i) => dot('fxStep', 8, 17, 1.9) + part('arrow', [12, 12], ...art)),
  redo: (...styles) => styles.map(art => dot('fxStep', 16, 17, 1.9) + part('arrow', [12, 12], ...art)),
  zoomIn(l, b, t) {
    const plus = art => part('plus', [11.5, 11.5], art)
    const make = (lens, handle) => part('glass', [22, 22], handle, part('lens', [11.5, 11.5], lens))
    // The solid one is a single piece.
    return [make(l[0] + plus(l[1]), l[2]), make(punched('zoom-in', sub(b[0], 0), plus(sub(b[0], 1))), ''), make(t[0] + plus(t[2]), t[1])]
  },
  swap: (...styles) => styles.map(art => part('upper', [12, 7], art[0]) + part('lower', [12, 17], art[1])),
  block(l, b, t) {
    // The bar turns around its lower end, like a barrier.
    const bar = art => part('bar', [5.2, 18.8], art)
    const disc = '<circle cx="12" cy="12" r="10" fill="currentColor"/>'
    const gap = bar('<path fill="none" stroke="currentColor" stroke-width="1.5" d="M20.2 3.8L3.8 20.2"/>')
    return [l[1] + bar(l[0]), punch('block', disc, gap), t[0] + bar(t[1])].map(all => part('ring', [12, 12], all))
  },
  fingerprint(l, b, t) {
    const make = (...ridges) => part('finger', [12, 12], ...ridges.map((art, i) => part(`ridge${i}`, [12, 12], art)))
    return [make(l[3], l[2], l[1], l[0] + l[4] + l[5] + l[6]), make(b[0], b[1], b[5], b[2] + b[3] + b[4] + b[6]), make(t[0], t[3], t[2], t[1] + t[4] + t[5] + t[6])]
  },
  task(l, b, t) {
    const make = (board, tick, clasp) => part('board', [12, 22], board, tick) + part('clasp', [8, 6], clasp)
    const tick = art => part('tick', [12, 13], art)
    return [make(l[0] + part('fxEdge', [12, 4], `<path ${LINE} d="M7.6 4H16.4"/>`), tick(l[1]), l[2]), make(punched('task', sub(b[1], 0), tick(sub(b[1], 1))), '', b[0]), make(t[0], tick(t[1]), t[2])]
  },
  inbox(l, b, t) {
    // The letter comes in below the upper edge and goes down behind the front of the tray.
    const front = 'C7.31 13.37 7.61 13.71 8.2 14.4L8.8 15.1C9.39 15.79 9.69 16.13 10.08 16.32C10.48 16.5 10.93 16.5 11.84 16.5H12.16C13.07 16.5 13.52 16.5 13.92 16.32C14.31 16.13 14.61 15.79 15.2 15.1L15.8 14.4C16.39 13.71 16.69 13.37 17.08 13.18'
    const inside = (id, top, side, up = 0) => (art => clip(`inbox-${id}`, `M${side} ${top}H${24 - side}V13H18.84C17.93 13 17.48 13 17.08 13.18C16.69 13.37 16.39 13.71 15.8 14.4L15.2 15.1C14.61 15.79 14.31 16.13 13.92 16.32C13.52 16.5 13.07 16.5 12.16 16.5H11.84C10.93 16.5 10.48 16.5 10.08 16.32C9.69 16.13 9.39 15.79 8.8 15.1L8.2 14.4C7.61 13.71 7.31 13.37 6.92 13.18C6.52 13 6.07 13 5.16 13H${side}z`, `<g transform="translate(0 ${up})">${art}</g>`))
    const drawn = part('fxMail', [12, 9], `<rect ${LINE} x="7.2" y="5.8" width="9.6" height="7" rx="1.2"/><path ${LINE} d="M7.6 6.6L12 9.8L16.4 6.6"/>`)
    const cut = '<path fill="none" stroke="#000" stroke-width="1.3" stroke-linejoin="round" d="M6.6 5.9L12 9.8L17.4 5.9"/>'
    const full = id => part('fxMail', [12, 9], punch(`inbox-mail-${id}`, '<rect fill="currentColor" x="6.8" y="5.4" width="10.4" height="7.8" rx="1.4"/>', cut))
    return [
      l[0] + inside('line', 2.8, 2.8)(drawn) + part('tray', [12, 22], l[1]),
      punch('inbox', b[1], `<g transform="translate(0 -1.7)">${inside('solid', 5.1, 3.4, 1.7)(full('solid'))}</g>`) + part('tray', [12, 22], b[0]),
      t[0] + inside('tone', 2, 2)(full('tone')) + t[1], // Here the tray is the lower half of the body, so it only moves with it.
    ].map(all => part('box', [12, 22], all))
  },
  edit(l, b, t) {
    const ink = (width, color = 'currentColor') => stroke('fxInk', doodle.path, LINE.replace('1.5', width).replace('currentColor', color))
    const pen = art => part('pen', [8.1, 15.9], art)
    // In the solid drawing the sheet keeps a gap around the pen.
    const sheet = '<path fill="currentColor" d="M12 22C7.28595 22 4.92893 22 3.46447 20.5355C2 19.0711 2 16.714 2 12C2 7.28595 2 4.92893 3.46447 3.46447C4.92893 2 7.28595 2 12 2C16.714 2 19.0711 2 20.5355 3.46447C22 4.92893 22 7.28595 22 12C22 16.714 22 19.0711 20.5355 20.5355C19.0711 22 16.714 22 12 22Z"/>'
    const gap = pen([b[0], b[1]].map(art => art.replace('<path', '<path stroke="currentColor" stroke-width="3"')).join(''))
    return [punch('edit-line', l[0], pen(outset(b[0] + b[1]))) + ink('1.5') + pen(l[1]), punch('edit', sheet, gap + ink('1.5')) + pen(b[0] + b[1]), t[0] + ink('1.5') + pen(t[1] + t[2])]
  },
  skip(l, b, t) {
    const make = (arrow, bar) => part('arrow', [9, 21.6], arrow) + part('bar', [22, 19.5], bar)
    return [make(...l), make(...b), make(t[1], t[0])]
  },
  shuffle(l, b, t) {
    // At rest it is Solar's drawing. While the lines uncross, straight ones take over.
    const lanes = (width, low, high, [from, a, z, to], head) => {
      const line = d => `<path ${LINE.replace('1.5', width)} d="${d}"/>`
      // Drawn as lanes. The motion turns them back into the cross.
      const ends = [[high, low], [low, high]].map(([y, start]) => `M${from} ${start}H${a}M${z} ${y}H${to}M${to - head} ${y - head}L${to} ${y}L${to - head} ${y + head}`)
      return part('fxLanes', [12, 12], line(ends.join('')) + part('fxUp', [a, low], line(`M${a} ${low}H${z}`)) + part('fxDown', [a, high], line(`M${a} ${high}H${z}`)))
    }
    const small = lanes('1.5', 15, 9.17, [6, 9.05, 14.95, 18], 1.2)
    const cross = art => part('cross', [12, 12], art)
    return [part('all', [12, 12], cross(l[0] + l[1]) + lanes('1.6216', 17, 7, [2, 7, 17, 22], 2)), part('all', [12, 12], punched('shuffle', sub(b[0], 0), cross([1, 2, 3].map(i => sub(b[0], i)).join('')) + small)), part('all', [12, 12], t[0] + cross(t[1] + t[2] + t[3]) + small)]
  },
  dislike(l, b, t) {
    const table = part('fxTable', [12, 25], `<path ${LINE} d="M4.5 25H19.5"/>`)
    const make = (cuff, hand) => part('cuff', [3.4, 2], ...cuff) + part('hand', [7, 2], ...hand) + table
    return [make(l.slice(0, 2), l.slice(2)), make([b[1]], [b[0]]), make([t[1]], [t[0]])]
  },
  gps(l, b, t) {
    const places = [[2, 12], [22, 12], [12, 2], [12, 22]]
    const marks = list => list.map((art, i) => part(`mark${i}`, places[i], art)).join('')
    const ping = (width, shade = 1) => part('fxPing', [12, 12], `<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="${width}" opacity="${shade}"/>`)
    const middle = art => part('dot', [12, 12], art)
    const ring = art => part('ring', [12, 12], art)
    // Solar's solid one is a single piece, so its marks are drawn again.
    const solid = marks(['M2.698 12H6', 'M21.302 12H18', 'M12 2.698V6', 'M12 21.302V18'].map(d => `<path ${LINE.replace('1.5', '1.395')} d="${d}"/>`))
    const disc = '<path fill="currentColor" fill-rule="evenodd" d="M12 4.557a7.443 7.443 0 1 0 0 14.886a7.443 7.443 0 1 0 0-14.886zM12 8.512a3.488 3.488 0 1 1 0 6.976a3.488 3.488 0 1 1 0-6.976z"/>'
    return [ping('1.5') + ring(l[0]) + marks(l.slice(2)) + middle(l[1]), ping('1.5') + solid + ring(disc) + middle(b[1]), ping('1.5') + ring(t[0]) + marks([t[3], t[4], t[5], t[1]]) + middle(t[2])]
  },
  messages(l, b, t) {
    const places = [[6.52, 14], [10.01, 14], [13.5, 14]]
    const dots = list => list.map((art, i) => part(`dot${i}`, places[i], art)).join('')
    // The one in front hides what is behind it.
    const make = (id, front, back, edge, gap) => punch(`messages-${id}`, part('back', [21.4, 14.2], back), part('front', [2.6, 21.4], `<path fill="currentColor" stroke="currentColor" stroke-width="${gap}" d="${outlineOf(edge)}"/>`)) + part('front', [2.6, 21.4], front)
    const holes = (id, art) => punched(id, sub(art, 0), dots([1, 2, 3].map(i => sub(art, i))))
    return [make('line', l[0] + dots([0, 1, 2].map(i => sub(l[2], i))), l[1], l[0], 0), make('solid', holes('messages', b[1]), b[0], sub(b[1], 0), 2.4), make('tone', holes('messages-dots', t[0]), t[1], sub(t[0], 0), 0)]
  },
  stopwatch(l, b, t) {
    const make = (disc, button) => part('button', [12, 4], button) + part('watch', [12, 22], disc)
    const hand = art => part('hand', [12, 13], art)
    return [make(l[0] + hand(l[1]), l[2]), make(punched('stopwatch', sub(b[0], 0), hand(t[1])), b[1]), make(t[0] + hand(t[1]), t[2])]
  },
  password(l, b, t) {
    const dots = list => list.map((art, i) => part(`dot${i}`, [8 + 4 * i, 16], art)).join('')
    const make = (body, shackle) => part('shackle', [12, 10], shackle) + part('body', [12, 22], body)
    return [make(l[0] + dots([0, 1, 2].map(i => sub(l[2], i))), l[1]), make(punched('password', t[0], dots(t.slice(1, 4))), t[4]), make(t[0] + dots(t.slice(1, 4)), t[4])]
  },
  cube(l, b, t) {
    // Three faces. In the outline each one keeps its own edges, so that they stay closed when they part.
    const [toRight, toLeft, down] = [0, 1, 2].map(i => sub(l[1], i))
    const faces = (id, art, [top, left, right], over) => part('left', [7, 14], clip(`cube-${id}-left`, `M-6 ${3 - over}L3 ${7.5 - over}L${12 + over} ${12 - over}V30H-6z`, art) + left) + part('right', [17, 14], clip(`cube-${id}-right`, `M30 ${3 - over}L21 ${7.5 - over}L${12 - over} ${12 - over}V30H30z`, art) + right) + part('top', [12, 7], clip(`cube-${id}-top`, `M-6-6H30V${3 + over}L12 ${12 + over}L-6 ${3 + over}z`, art) + top)
    const line = faces('line', l[0], [toRight + toLeft, toLeft + down, toRight + down], 0.3)
    const solid = part('left', [7, 14], b[2]) + part('right', [17, 14], b[1]) + part('top', [12, 7], b[0])
    const tonal = part('left', [7, 14], t[0]) + part('right', [17, 14], clip('cube-tone-right', 'M30 3L12 12V30H30z', t[1])) + part('top', [12, 7], clip('cube-tone-top', 'M-6-6H30V3L12 12L-6 3z', t[1]) + t[2])
    return [line, solid, tonal].map(all => part('cube', [12, 22], all))
  },
  openBook(l, b, t) {
    // One page is turned from the right side to the left. It covers what is below.
    const d = 'M12 5.6C14 4.4 17 3.7 20.6 3.6V16.8C17 17.2 14 18.4 12 19.9Z'
    const page = art => part('fxPage', [12, 12], art)
    const sides = (left, right) => part('left', [12, 20], left) + part('right', [12, 20], right)
    const make = (id, book, gap, art) => part('book', [12, 20], punch(`openBook-${id}`, book, page(`<path fill="currentColor" stroke="currentColor" stroke-width="${gap}" d="${d}"/>`)) + page(art))
    const [half, other] = [['left', 'M-6-6H12.2V30H-6z'], ['right', 'M11.8-6H30V30H11.8z']].map(([name, area]) => clip(`openBook-${name}`, area, l[0]))
    return [make('line', sides(half, other + l[1]), 0, `<path ${LINE} d="${d}"/>`), make('solid', sides(b[0], b[1]), 2.6, `<path fill="currentColor" d="${d}"/>`), make('tone', sides(t[0], t[1]), 2.6, `<path fill="currentColor" d="${d}"/>`)]
  },
  boxing(l, b, t) {
    const make = (fist, cuff) => part('arm', [12, 22], part('cuff', [12, 16.8], cuff) + part('fist', [12, 16.5], fist)) + rays('fxPunch', [12.6, 2], 2.6, 4.8, [-145, -90, -35])
    return [make(l[0] + l[1], l[2] + l[3]), make(b[1], b[0]), make(t[1] + t[3], t[0] + t[2])]
  },
  diploma(l, b, t) {
    // The seal comes from above, so it is large first. Around it the sheet keeps a gap.
    const seal = (disc, left, right) => part('seal', [12, 16], part('tail0', [11, 17], left) + part('tail1', [13, 17], right) + disc)
    // The ribbon needs a gap too while it is in the air.
    const wide = art => `<path fill="currentColor" stroke="currentColor" stroke-width="2.4" d="${outlineOf(art)}"/>`
    const gap = (left, right) => part('seal', [12, 16], '<circle cx="12" cy="16" r="4" fill="currentColor"/>' + part('fxRibbon', [12, 16], part('tail0', [11, 17], wide(left)) + part('tail1', [13, 17], wide(right))))
    const lines = (a, b) => part('line0', [12, 6], a) + part('line1', [12, 9.5], b)
    const make = (id, sheet, text, tails, all) => part('sheet', [12, 12], punch(`diploma-${id}`, sheet, gap(...tails)) + text) + all
    return [
      make('line', l[3], lines(l[4], l[5]), [l[1], l[2]], seal(l[0], l[1], l[2])),
      make('solid', punch('diploma-text', sub(b[0], 0), lines(sub(b[0], 1), sub(b[0], 2))), '', [b[3], b[4]], seal(b[1], b[3], b[4])),
      make('tone', t[0], lines(t[5], t[4]), [t[1], t[2]], seal(t[3], t[1], t[2])),
    ]
  },
  support: (l, b, t) => [[l[1], l[0]], b, t].map(([phone, bubble]) => part('phone', [10, 14], phone) + part('bubble', [13, 11.5], bubble)),
  drawers(l, b, t) {
    // The upper drawer comes towards the eye and covers the edge of the lower one.
    const hole = (shape, gap) => part('drawer', [12, 6.5], shape.replace('/>', ` stroke="currentColor" stroke-width="${gap}"/>`))
    const front = (id, body, back, shape, gap, top) => part('chest', [12, 22], punch(`drawers-${id}-back`, part('fxBack', [12, 6.5], back), hole(shape, gap || (id === 'line' ? 0 : 1.5))), punch(`drawers-${id}`, body, hole(shape, gap))) + part('drawer', [12, 6.5], top)
    const box = '<path fill="currentColor" d="M2 11V7Q2 2 8 2H16Q22 2 22 7V11z"/>'
    const handle = art => part('handle', [12, 6.5], art)
    return [
      front('line', clip('drawers-low', 'M-6 11h36V30H-6z', l[1]) + l[4] + l[2] + l[0], clip('drawers-cabinet', 'M-6-6h36V11H-6z', l[1]), box, 0, clip('drawers-high', 'M-6-6h36V11H-6z', l[1]) + l[4] + handle(l[3])),
      front('solid', b[1], sub(b[0], 0), sub(b[0], 0), 1.5, punched('drawers-handle', sub(b[0], 0), handle(sub(b[0], 1)))),
      front('tone', t[0], t[2], box, 0, t[2] + handle(t[1])),
    ]
  },
  armchair(l, b, t) {
    const pillow = look => part('fxPillow', [12, 10], `<rect ${look} x="8.4" y="6.8" width="7.2" height="6.4" rx="2.2"/>`)
    const make = (id, seat, back, look) => punch(`armchair-${id}`, part('back', [12, 21], back) + part('seat', [12, 22], seat), pillow(SHAPE.replace('.8', '3'))) + pillow(look)
    return [make('line', l[0] + l[1], l[2], LINE), make('solid', b[0], b[1], SHAPE), make('tone', t[0], t[1], SHAPE)]
  },
  sprout(l, b, t) {
    const make = (stem, ground, left, right) => ground + part('stem', [12, 20.9], stem) + part('leaf0', [12, 15.3], left) + part('leaf1', [12, 10.9], right)
    // The filled stem and the ground are one shape.
    const root = `<path ${LINE} d="${outlineOf(l[0])}"/>`
    const earth = `<path ${LINE} d="${outlineOf(l[3])}"/>`
    return [make(l[0], l[3], l[1], l[2]), make(root, earth, ...opaque(t.slice(1))), `<g opacity=".5">${part('stem', [12, 20.9], root)}${earth}</g>` + part('leaf0', [12, 15.3], t[1]) + part('leaf1', [12, 10.9], t[2])]
  },
  floorplan(l, b, t) {
    // The lower wall hangs on the wall across, and both go on behind the frame.
    const walls = look => part('across', [12, 9.5], `<path ${look} d="M-8 9.5H32"/>` + part('down', [9, 9.5], `<path ${look} d="M9 9.5V40"/>`))
    const inside = (id, art) => clip(`floorplan-${id}`, outlineOf(l[0]), art)
    const full = b.join('') + '<path fill="currentColor" d="M2.75 8.5h18.5v2H2.75zM8 10h2v11.24H8z"/>'
    const rooms = part('across', [12, 9.5], part('down', [9, 9.5], '<path fill="currentColor" opacity=".5" d="M-30 9.5H9V40H-30z"/><path fill="currentColor" d="M9 9.5H60V40H9z"/>'))
    return [l[0] + inside('line', walls(BOLD)), punch('floorplan', full, walls(LINE)), inside('tone', '<path fill="currentColor" opacity=".5" d="M0 0h24v24H0z"/>' + rooms)].map(all => part('plan', [12, 12], all))
  },
  move(l, b, t) {
    const make = (up, right, down, left) => [up, right, down, left].map((art, i) => part(`arrow${i}`, [12, 12], art)).join('')
    return [make(sub(l[1], 0) + sub(l[1], 1), sub(l[0], 0) + sub(l[0], 1), sub(l[1], 2) + sub(l[1], 3), sub(l[0], 2) + sub(l[0], 3)), make(b[3], b[2], b[0], b[1]), make(t[2] + t[6], t[1] + t[5], t[3] + t[7], t[0] + t[4])]
  },
  function(l, b, t) {
    // Both strokes are single lines here, so that a pen can draw them.
    // The length is a little below 1, or the browser ends the drawn line too early in such tight curves.
    const pen = look => ['M9 8C11 7 12 12 12 12C12 12 13 17 15 16', 'M17 8C14 9 12 12 12 12C12 12 10 15 7 16'].map((d, i) => `<path data-part="stroke${i}" ${look} pathLength=".95" d="${d}"/>`).join('')
    return [l[0] + pen(BOLD), punched('function', t[0], pen(LINE)), t[0] + pen(LINE)].map(all => part('tile', [12, 12], all))
  },
  bank(l, b, t) {
    const pillars = look => [5.999, 9.999, 13.999, 17.999].map((x, i) => part(`pillar${i}`, [x, 18.1], `<path ${look} d="M${x} 11.3394V18.09"/>`)).join('')
    const make = (base, look, roof) => part('bank', [12, 21.4], pillars(look), base) + part('roof', [12, 8.7], roof)
    const step = clip('bank-step', 'M0 18.08h24V24H0z', b[0])
    return [make(l[5], BOLD, l[0]), make(step, LINE, b[1]), `<g opacity=".5">${part('bank', [12, 21.4], pillars(LINE), step)}</g>` + part('roof', [12, 8.7], t[1])]
  },
  puzzle(l, b, t) {
    // The other piece has the same edge, only the other way round.
    const mate = 'M-1.9 7.5H3.3C2.7 8.3 2.8 9.1 3.09 10.64L3.386 12.2C4.518 11.504 5.989 11.735 6.852 12.746C7.716 13.756 7.716 15.244 6.852 16.255C5.989 17.265 4.518 17.496 3.386 16.8L2.5 18.3C2.5 19.8 2.5 20.6 3 21.5H-1.9C-3.2 21.5-3.7 20.9-3.7 19.7V9.3C-3.7 8.1-3.2 7.5-1.9 7.5Z'
    const near = (id, art) => clip(`puzzle-${id}-edge`, 'M-4.6-6H30V30H-4.6z', art)
    const make = (id, piece, look) => {
      const own = `<path fill="currentColor" stroke="currentColor" stroke-width="${id === 'line' ? 0 : 2.6}" d="${outlineOf(b[0])}"/>`
      return part('both', [12, 21], near(id, punch(`puzzle-${id}`, part('fxMate', [0, 14], `<path ${look} d="${mate}"/>`), part('piece', [12, 21], own))) + part('piece', [12, 21], piece))
    }
    return [make('line', l[0], LINE), make('solid', b[0], 'fill="currentColor"'), make('tone', t.join(''), 'fill="currentColor"')]
  },
  hammer(l, b, t) {
    // The nail goes into a board and gets shorter.
    const nail = id => clip(`hammer-${id}`, 'M-6-6H30V25H-6z', part('fxNail', [19.4, 21], `<path ${LINE} d="M17.2 20.6H21.6M19.4 20.6V29"/>`)) + part('fxBoard', [19.4, 25.6], `<path ${LINE} d="M15.6 25.6H23.2"/>`)
    const make = (id, pin, handle, head) => nail(id) + part('hammer', [3.6, 20.4], handle + part('head', [10, 14], pin + head)) + rays('fxHit', [19.4, 21.4], 4.4, 6.2, [-20, 200])
    return [make('line', ...[0, 1, 2].map(i => sub(l[0], i))), make('solid', b[2], b[0], b[1]), make('tone', t[2], t[1], t[0])]
  },
  terminal(l, b, t) {
    // The lines run behind the frame of the window.
    const line = (name, sign, cursor) => part(name, [12, 12], sign + part(name === 'line' ? 'cursor' : 'fxCursor', [12, 15], cursor))
    const text = (id, sign, cursor) => clip(`terminal-${id}`, 'M3 3.4h18V20.6H3z', line('line', sign, cursor))
    return [l[0] + text('line', l[2], l[1]), punched('terminal', t[0], text('solid', t[1], t[2])), t[0] + text('tone', t[1], t[2])].map(all => part('window', [12, 12], all))
  },
  stop(l, b, t) {
    // What is playing: three bars of sound, cut out of the square.
    const bars = look => [8, 12, 16].map((x, i) => part(`fxBar${i}`, [x, 12], `<path ${look} d="M${x} 8.4V15.6"/>`)).join('')
    return [l[0] + bars(LINE), punch('stop', b[0], bars(LINE)), punch('stop-tone', t.join(''), bars(LINE))].map(all => part('square', [12, 22], all))
  },
  fork(l, b, t) {
    // Each head takes its half of the line along. Halves are longer and cut off in the middle.
    const half = (id, look, i) => clip(`fork-${id}-${i}`, i ? 'M11.95-6H30V30H11.95z' : 'M-6-6H12.05V30H-6z', part(`rail${i}`, [12, 12], `<path ${look} d="${i ? 'M19 8C19 9.88562 19 10.8284 17.9749 11.4142C16.9497 12 15.2998 12 12 12H2' : 'M5 8C5 9.88562 5 10.8284 6.02513 11.4142C7.05025 12 8.70017 12 12 12H22'}"/>`))
    const lines = (id, look) => half(id, look, 0) + half(id, look, 1) + `<path ${look} d="${outlineOf(l[3])}"/>` + part('fxStem', [12, 12], `<path ${look} d="M12 8.6V12"/>`)
    const make = (id, all, left, right, root) => all + punch(`fork-${id}`, part('head0', [5, 5], left), part('head1', [19, 5], '<circle cx="19" cy="5" r="4.6" fill="currentColor"/>')) + part('head1', [19, 5], right) + part('root', [12, 19], root)
    return [make('line', lines('line', BOLD), l[0], l[1], l[2]), make('solid', lines('solid', LINE), t[2], t[3], t[1]), make('tone', `<g opacity=".5">${lines('tone', LINE)}</g>`, t[2], t[3], t[1])]
  },
  pullRequest(l, b, t) {
    const line = i => `<path ${LINE} d="${outlineOf(l[i])}"/>`
    const make = (trunk, arrow, top, bottom, right) => part('trunk', [5, 19.5], trunk + part('dot', [5, 5], top)) + part('base', [5, 19.5], bottom) + part('ask', [19, 19], arrow + right)
    return [make(l[2], l[4], l[0], l[1], l[3]), make(line(2), line(4), t[3], t[1], t[2]), make(`<g opacity=".5">${line(2)}</g>`, `<g opacity=".5">${line(4)}</g>`, t[3], t[1], t[2])]
  },
  commit(l, b, t) {
    // One line that runs through. It must not show inside the bead.
    const make = (id, look, bead) => punch(`commit-${id}`, `<path ${look} d="M2 12H22"/>`, part('bead', [12, 12], '<circle cx="12" cy="12" r="2.6" fill="currentColor"/>')) + part('bead', [12, 12], bead)
    return [make('line', BOLD, l[0]), make('solid', LINE, t[2]), make('tone', `opacity=".5" ${LINE}`, t[2])]
  },
  branch(l, b, t) {
    const curve = look => `<path data-part="twig" ${look} pathLength="1" d="${outlineOf(l[4])}"/>`
    const bud = art => part('bud', [17.7, 7.5], art)
    const ring = `<circle cx="17.683" cy="7.5" r="2.5" ${LINE}/>`
    return [curve(BOLD) + part('trunk', [6.5, 22], l[3] + l[0] + l[2]) + bud(l[1]), curve(LINE) + part('trunk', [6.5, 22], t[1]) + bud(ring), `<g opacity=".5">${curve(LINE)}${bud(ring)}</g>` + part('trunk', [6.5, 22], t[1])]
  },
  repeat: (l, b, t) => [l, opaque(t), t].map(([left, right]) => part('left', [12, 12], left) + part('right', [12, 12], right)),
  cpu(l, b, t) {
    // The pins go on under the body.
    const pins = (look, places, edge) => {
      const row = (name, line) => part(name, [12, 12], `<path ${look} d="${places.map(line).join('')}"/>`)
      const [near, far] = [edge, 24 - edge]
      return clip(`cpu-left-${edge}`, `M-9-9H${near}V33H-9z`, row('left', p => `M${edge === 4 ? 2 : 2.7} ${p}H7`)) + clip(`cpu-right-${edge}`, `M${far}-9H33V33H${far}z`, row('right', p => `M${edge === 4 ? 22 : 21.3} ${p}H17`)) + clip(`cpu-top-${edge}`, `M-9-9H33V${near}H-9z`, row('top', p => `M${p} ${edge === 4 ? 2 : 2.7}V7`)) + clip(`cpu-bottom-${edge}`, `M-9 ${far}H33V33H-9z`, row('bottom', p => `M${p} ${edge === 4 ? 22 : 21.3}V17`))
    }
    const core = art => part('core', [12, 12], art)
    const wide = LINE.replace('1.5', '1.3953')
    const body = id => clip(`cpu-body-${id}`, 'M5.47 5.47h13.06v13.06H5.47z', b[1])
    return [pins(BOLD, [9, 12, 15], 4) + l[1] + core(l[0]), pins(wide, [9.2093, 12, 14.7907], 5.6) + body('solid') + core(b[0]), pins(wide, [9.2093, 12, 14.7907], 5.61) + body('tone') + core(t[1])].map(all => part('chip', [12, 12], all))
  },
  cloud(l, b, t) {
    // The sun comes up behind the cloud, which keeps a gap around itself.
    const beams = [-90, -45, 0, 45, 225].map(a => [5.1, 6.7].map(r => `${(18.6 + r * Math.cos((a * Math.PI) / 180)).toFixed(2)} ${(6.4 + r * Math.sin((a * Math.PI) / 180)).toFixed(2)}`).join('L')).map(d => `M${d}`).join('')
    const sun = look => part('fxSun', [18.6, 6.4], `<circle cx="18.6" cy="6.4" r="3.1" ${look}/><path ${LINE} d="${beams}"/>`)
    const shade = gap => part('cloud', [12, 20], `<path fill="currentColor" stroke="currentColor" stroke-width="${gap}" d="${outlineOf(b[0])}"/>`)
    return [punch('cloud-line', sun(LINE), outset(shade(0))) + part('cloud', [12, 20], l[0]), punch('cloud-solid', sun(SHAPE), shade(3)) + part('cloud', [12, 20], b[0]), punch('cloud-tone', sun(SHAPE), shade(3)) + part('cloud', [12, 20], t.join(''))]
  },
  workflow(l, b, t) {
    const make = (first, rod, second) => part('rod', [10, 14], rod) + part('first', [6, 10], first) + part('second', [14, 18], second)
    return [make(l[0], l[2], l[1]), make(...opaque([t[2], t[0], t[1]])), make(t[2], t[0], t[1])]
  },
  balancer(l, b, t) {
    const sign = look => `<path ${look} d="M12 6.5V12.5"/>` + part('left', [12, 12.5], `<path ${look} d="M12 12.5C12 14.7091 10.2091 16.5 8 16.5H6M7.5 18L6 16.5L7.5 15"/>`) + part('right', [12, 12.5], `<path ${look} d="M12 12.5C12 14.7091 13.7909 16.5 16 16.5H18M16.5 18L18 16.5L16.5 15"/>`)
    return [l[0] + sign(BOLD), punched('balancer', t[0], sign(LINE)), t[0] + sign(LINE)].map(all => part('tile', [12, 12], all))
  },
  queue(l, b, t) {
    // The first one is darker in the tonal style and turns light at the end of the line.
    const box = i => [4.5 + 7.5 * i, 17.5]
    const make = (id, gap, arrow, first, second, third, lead = '') => punch(`queue-${id}`, part('arrow', [12, 15], arrow), part('fxGap', box(0), `<path fill="currentColor" stroke="currentColor" stroke-width="${gap}" d="${outlineOf(l[0])}"/>`)) + part('box1', box(1), second, lead && part('fxLead', box(1), lead)) + part('box2', box(2), third) + part('box0', box(0), first)
    // The first box is drawn like the others, without the end of the arrow, because the others take its place.
    const way = art => clip('queue-way', 'M-6-6h36V15.05H-6z', art)
    const plain = art => `<g transform="translate(-7.5 0)">${art}</g>`
    const tone = art => art.replaceAll('queue-', 'queue-tone-')
    return [make('line', 3.4, l[3], l[0], l[1], l[2]), make('solid', 2.6, way(b[0]), plain(b[1]), b[1], b[2]), make('tone', 2.6, tone(way(t[2])), part('tone', box(0), plain(opaque([t[0]])[0])), t[0], t[1], opaque([t[0]])[0])]
  },
  replica(l, b, t) {
    // The copy comes out from behind and keeps a gap to the first one.
    const shape = gap => `<path fill="currentColor" stroke="currentColor" stroke-width="${gap}" d="M4 6C4 3.8 7.6 2 12 2S20 3.8 20 6V18C20 20.2 16.4 22 12 22S4 20.2 4 18z"/>`
    const make = (id, gap, base, plus, copy) => punch(`replica-${id}`, part('fxCopy', [12, 12], copy), part('base', [12, 12], shape(gap))) + part('base', [12, 12], base + part('plus', [17.9, 19.9], plus))
    const [line, solid] = ['linear', 'bold'].map(style => drawing(`database-${style}`).join(''))
    return [make('line', 0, l.slice(0, 6).join(''), l[6] + l[7], line), make('solid', 2.6, b.slice(1).join(''), b[0], solid), make('tone', 2.6, t[0] + t[2], t[1], shape(0).replace('/>', ' opacity=".5"/>') + t[2])]
  },
  cdn(l, b, t) {
    const [top, right, left] = [[12, 6], [18.5, 18], [5.5, 18]]
    const make = (arcs, dots) => arcs.map((art, i) => part(`arc${i}`, [12, 13], art)).join('') + dots.map((art, i) => part(`dot${i}`, [top, right, left][i], art)).join('')
    return [make([2, 0, 1].map(i => sub(l[3], i)), [l[0], l[2], l[1]]), make([b[4], b[5], b[3]], [b[0], b[2], b[1]]), make([t[1], t[2], t[0]], [t[3], t[5], t[4]])]
  },
  router(l, b, t) {
    const make = (box, left, right, dot, near, far) => part('box', [12, 19.5], part('left', [7, 11.6], left), part('right', [17, 11.6], right)) + part('box', [12, 19.5], box) + part('dot', [12, 7.6], dot) + part('near', [12, 7.6], near) + part('far', [12, 7.6], far)
    const filled = t => make(t[0], t[2], t[3], t[1], t[4], t[5])
    return [make(l[0] + l[3] + l[7] + l[8], l[1], l[2], l[6], l[5], l[4]), filled(opaque(t)), filled(t)]
  },
  storage(l, b, t) {
    const lamps = art => art.map((e, i) => part(`lamp${i}`, [[10.5, 13, 15.5, 18][i], 17.6], e)).join('')
    const make = (top, front) => part('lid', [12, 15.5], top) + part('front', [12, 21], front)
    const holes = art => [4, 3, 2, 1].map(i => sub(art, i))
    return [make(sub(l[0], 0), sub(l[0], 1) + sub(l[0], 2) + lamps([4, 3, 2, 1].map(i => l[i]))), make(b[0], punched('storage', sub(b[1], 0), lamps(holes(b[1]).sort((p, q) => parseFloat(outlineOf(p).slice(1)) - parseFloat(outlineOf(q).slice(1)))))), make(t[0].replace(/C3\.04637.*?(?=Z)/, 'C3.3 14.9 4.2 14.7 5.5 14.7H18.5C19.8 14.7 20.7 14.9 21.5535 15.4813').replace(/M5\.50014 13\.5882H18\.5001C19\.8112 13\.5882 20\.9539 14\.3515 21\.5535 15\.4813/, 'M21.5535 15.4813'), punched('storage-tone', sub(t[1], 0), lamps(holes(t[1]))))].map(all => part('drive', [12, 21], all))
  },
  flask(l, b, t) {
    // The surface is a longer wave that leans inside the glass.
    const level = `M-8 15C-5.53 14.1-3.13 14.1-1.333 15S2.87 15.9 5.333 15C7.8 14.1 10.2 14.1 12 15C13.8 15.9 16.2 15.9 18.666 15C21.1 14.1 23.5 14.1 25.3 15`
    const inside = (id, art) => clip(`flask-${id}`, outlineOf(t[0]), art)
    const calm = 'M-8 15C-3.6 15.9 1.9 14.7 5.711 14.4326C8.8804 14.2051 10.4495 14.3408 11.6543 14.8418L12.3457 15.1582C13.6382 15.6957 15.3499 15.8127 19.0069 15.5117C22.3 15.24 26 14.4 30 15'
    const surface = look => part('water', [12, 15], `<path ${look} d="${level}"/>`)
    const bubble = (r = 0.81) => part('bubble', [10.2, 18.5], `<circle cx="10.2" cy="18.5" r="${r}" fill="currentColor"/>`)
    const make = (rim, body) => part('flask', [12, 22], part('rim', [12, 4.8], rim), body)
    return [
      make(l[0], l[1] + inside('line', surface(BOLD)) + bubble()),
      make(b[2], punch('flask', opaque([t[0]])[0], surface(LINE) + bubble(0.85))),
      make(t[2], t[0] + inside('tone', punch('flask-tone', part('water', [12, 15], `<path fill="currentColor" d="${calm}V40H-8z"/>`), bubble()))),
    ]
  },
  grip(l, b, t) {
    const make = order => art => order.map((n, i) => part(`dot${i}`, [i % 2 ? 15.5 : 8.5, 5 + 7 * (i >> 1)], art[n])).join('')
    return [make([5, 2, 4, 1, 3, 0])(l), make([4, 5, 2, 3, 0, 1])(b), make([2, 3, 4, 5, 0, 1])(t)].map(all => part('grip', [12, 12], all))
  },
}
const names = {
  toggleState: 'toggle-left', lockState: 'lock', eyeState: 'eye', volumeState: 'volume-loud', playState: 'play', bellState: 'bell', micState: 'microphone',
  heartState: 'heart', bookmarkState: 'bookmark', checkState: 'check-square', themeState: 'sun', menuState: 'hamburger-menu',
  trash: 'trash-bin-minimalistic', download: 'download-minimalistic', gear: 'settings', drop: 'waterdrop', check: 'check-circle', wifi: 'wi-fi',
  toggle: 'toggle-right', pin: 'map-point', clapper: 'clapperboard', disk: 'diskette', clock: 'clock-circle', trophy: 'cup-star',
  search: 'magnifier', chat: 'chat-round', document: 'document-text', volume: 'volume-loud',
  down: 'alt-arrow-down', help: 'question-circle', plus: 'add-circle', menu: 'hamburger-menu', close: 'close-circle', users: 'users-group-rounded',
  upload: 'upload-minimalistic', alert: 'danger-circle', warning: 'danger-triangle', info: 'info-circle', right: 'arrow-right', minus: 'minus-circle',
  dollar: 'dollar-minimalistic', logout: 'logout-2', cart: 'cart-large-2', image: 'gallery',
  left: 'arrow-left', next: 'alt-arrow-right', prev: 'alt-arrow-left', up: 'alt-arrow-up', globe: 'global', verified: 'verified-check', smile: 'smile-circle',
  dots: 'menu-dots', dashboard: 'widget', login: 'login-2', send: 'plain', external: 'square-arrow-right-up', school: 'square-academic-cap',
  userPlus: 'user-plus', shield: 'shield-check', building: 'buildings',
  folder: 'folder-2', wallet: 'wallet-2', sliders: 'tuning-2', printer: 'printer-minimalistic', briefcase: 'case', trend: 'graph-up', video: 'videocamera-record',
  receipt: 'bill-list', box: 'archive', piggy: 'piggy-bank', qr: 'qr-code',
  read: 'check-read', sort: 'sort-vertical', tap: 'cursor-click', cloudUpload: 'cloud-upload', swatches: 'palette', live: 'translation', speedometer: 'speedometer-middle',
  fullscreen: 'full-screen', layers: 'layers-minimalistic', battery: 'battery-full', coffee: 'cup-hot', chef: 'chef-hat', music: 'music-notes', wand: 'magic-wand-2', pie: 'pie-chart-2',
  medal: 'medal-star', bulb: 'lightbulb', sparkles: 'stars', headphones: 'headphones-round',
  starState: 'star', likeState: 'like', copyState: 'copy', followState: 'user-plus', expandState: 'alt-arrow-down', fullscreenState: 'full-screen', videoState: 'videocamera', pinState: 'pin',
  callState: 'phone-rounded', recordState: 'record', repeatState: 'repeat', screenState: 'screen-share', subtitleState: 'subtitles', pipState: 'pip', handState: 'hand', wifiState: 'wi-fi',
  bluetoothState: 'bluetooth', chargeState: 'battery-low', lampState: 'lamp', powerState: 'power', incognitoState: 'glasses', folderState: 'folder', mailState: 'letter', cartState: 'cart-large-2',
  flagState: 'flag', gridState: 'list', sortState: 'sort-from-bottom-to-top', linkState: 'link', unreadState: 'chat-round', addState: 'add-circle', clearState: 'magnifier', sidebarState: 'sidebar-code', panelState: 'panel-right',
  undo: 'undo-left-round', redo: 'undo-right-round', zoomIn: 'magnifier-zoom-in', swap: 'transfer-horizontal', block: 'forbidden-circle', task: 'clipboard-check', edit: 'pen-new-square',
  skip: 'skip-next', messages: 'dialog', password: 'lock-password',
  cube: 'box-minimalistic', openBook: 'notebook-minimalistic', boxing: 'boxing-glove', support: 'call-chat', drawers: 'bedside-table-3', floorplan: 'panels-top-left', function: 'variable-square', hammer: 'sledgehammer', terminal: 'programming',
  fork: 'git-fork', pullRequest: 'git-pull-request', commit: 'git-commit', branch: 'git-branch', balancer: 'branching-paths-down', queue: 'reorder-2', replica: 'database-plus', cdn: 'share-circle', router: 'wi-fi-router', storage: 'ssd-round', grip: 'grip-vertical',
  rain: 'cloud-rain', safe: 'safe-2', testTube: 'test-tube', plug: 'plug-circle', bicycle: 'bicycling',
}

function draw(id) {
  const name = names[id] ?? id
  const [outline, solid, tonal] = parts[id](drawing(`${name}-linear`), drawing(`${name}-bold`), drawing(`${name}-bold-duotone`))
  // Icons with two states share drawings with the others, so their masks need their own names.
  const own = states[id] ? art => art.replace(/( id="|url\(#)/g, `$1${id}-`) : art => art
  const svg = inner => `<svg viewBox="0 0 24 24" fill="none" overflow="visible" aria-hidden="true">${own(inner)}</svg>`
  return { outline: svg(inset(outline)), solid: svg(solid), tonal: svg(tonal) }
}

// ---- export

// npm run export -- outline ../app/icons.json home lock
// Writes the drawings and motions of some icons, silent, for an app that plays them with `element.animate(keyframes, total)`.
if (process.argv[2] === 'export') {
  const [style, file, ...ids] = process.argv.slice(3)
  const short = text => text.replace(/-?\d+\.\d{3,}/g, n => String(+(+n).toFixed(3)))
  // Values that a part never changes are left out. All frames of a part keep the same list, or the browser could not blend them.
  const rest = [/translate\(0px, 0px\) ?/, /rotate\(0deg\) ?/, /skewX\(0deg\) ?/, /skewY\(0deg\) ?/, / ?scale\(1, 1\)/]
  const trim = frames => rest.reduce((list, still) => (list.every(x => still.test(x.transform)) ? list.map(x => ({ ...x, transform: x.transform.replace(still, '') })) : list), frames)
    .map(({ transform, offset, ...more }) => ({ offset: +offset.toFixed(4), ...(transform && { transform }), ...more }))
  const icons = ids.map(id => {
    const make = states[id] ?? [motions[id]]
    if (!parts[id] || !make[0]) throw new Error(`There is no icon called ${id}`)
    const art = draw(id)[style]
    if (!art) throw new Error(`There is no style called ${style}`)
    const [first, back] = make.map(motion => {
      const { total, tracks } = motion()
      // Some parts only exist in the solid or tonal drawing.
      const used = Object.entries(tracks).filter(([name]) => art.includes(`data-part="${name}"`))
      return { total, tracks: Object.fromEntries(used.map(([name, frames]) => [name, trim(toKeyframes(frames, total))])) }
    })
    return [id, { svg: short(art), ...first, ...(back && { back }) }]
  })
  fs.writeFileSync(file, `{\n${icons.map(([id, icon]) => `${JSON.stringify(id)}: ${short(JSON.stringify(icon))}`).join(',\n')}\n}\n`)
  console.log(`${file}: ${ids.length} icons, ${style}`)
  process.exit()
}

// ---- page

// Every recording, starting 1 ms before it gets loud.
const events = new Map()
const whole = new Map()
for (const [id, clip] of silent ? [] : Object.entries(clips).flatMap(([id, list]) => list.map(clip => [id, clip]))) {
  const all = decode(await source(clip), id.startsWith('heart'))
  whole.set(clip.id, all)
  const event = cut(all, clip.start - 0.006, clip.length + 0.006)
  // Two icons may use different pieces of one recording, so the piece belongs to the clip and not to its id.
  events.set(clip, event.subarray(Math.max(0, Math.round((onsetOf(event) - 0.001) * RATE))))
}

for (const [name, [id, start]] of silent ? [] : Object.entries(materials)) events.set(name, start === undefined ? events.get(Object.values(clips).flat().find(clip => clip.id === id)) : whole.get(id).subarray(Math.round(start * RATE)))

// The recording of a clip, played by a recipe at the contacts of a motion.
function sound(plan, recipe, clip, level) {
  if (silent) return wav([0, 1].map(() => new Float32Array(Math.round((plan.total / 1000) * RATE)))).toString('base64')
  const layers = recipe.map(([contact, name, gain, length, { at = 0, pitch = 1, ...more } = {}]) => {
    const { t, v } = plan.hits[contact]
    const lead = name === 'lead'
    // Some recordings are too shrill for a small icon and play slower.
    const x = snippet(events.get(lead ? clip : name), { length, pitch: lead ? pitch * (clip.pitch ?? 1) : pitch, ...more })
    return { t: t + at * 1000, strength: v, gain, x }
  })
  return wav(render(plan, layers, level)).toString('base64')
}

const data = {}
for (const [id, list] of Object.entries(clips)) {
  const plans = (states[id] ?? [motions[id]]).map(make => score(make()))
  const [there, back] = states[id] ? stateRecipes[id] : [recipes[id]]
  data[id] = { art: draw(id), clips: [] }
  for (const plan of plans) console.log(id.padEnd(13), `${plan.total} ms, contacts`, plan.hits.map(hit => `${Math.round(hit.t)} (${hit.v.toFixed(2)})`).join(', '))
  for (const clip of list) {
    const make = (plan, recipe) => sound(plan, recipe, clip, levels[id])
    data[id].clips.push({ id: clip.id, wav: make(plans[0], there), ...(back && { back: { wav: make(plans[1], back) } }) })
  }
}

const module = name => read(name).replace(/^export /gm, '').replace(/^import .*$/gm, '')
const script = [module('player.js'), module('motions.js'), module('states.js'), module('page.js')].join('\n')
const html = read('page.html').replace('/*DATA*/', () => `const DATA = ${JSON.stringify(data).replaceAll('<', '\\u003c')}`).replace('/*SCRIPT*/', () => script)
fs.writeFileSync(new URL('index.html', here), html)
console.log(`lab/index.html ${(html.length / 1e6).toFixed(1)} MB${silent ? ', without sound, because lab/sources.json is missing' : ''}`)

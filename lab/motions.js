// Distances are Solar units on the 24 grid, times are ms, angles are degrees (positive turns clockwise).
// The pace: 800 to 1200 ms, first contact within 400 ms.
export const OUT = 'cubic-bezier(.2, .7, .3, 1)'
export const FALL = 'cubic-bezier(.55, 0, 1, .45)' // speeds up like something falling
const SOFT = 'cubic-bezier(.45, 0, .55, 1)'

// `e` is the easing from this frame to the next.
export const f = (t, pose = {}, e = SOFT) => ({ t, ...pose, e })

// A swing or shake that dies out around rest: one frame per turning point.
export const settle = (from, to, key, sizes) => sizes.map((size, i) => f(from + ((to - from) * (i + 1)) / (sizes.length + 1), { [key]: size }))

// The bell and its clapper are two pendulums. The clapper rings the bell when it has crossed its gap to the wall.
export function swingBell() {
  const lean = 30 // ms of wind-up
  const total = 1100
  const w = 2 * Math.PI * 2.6
  const zeta = 0.12
  const wc = 2 * Math.PI * 1.8
  const gap = 6
  const bounce = 0.35
  const dt = 0.0002
  let [body, bodyV, clap, clapV] = [-5, 220, -5, 245]
  const frames = { body: [f(0, {}, SOFT)], clapper: [f(0, {}, SOFT)] }
  const hits = []
  let first = 0
  let last = -1000
  for (let i = 0; i * dt * 1000 <= total - lean; i++) {
    const t = lean + i * dt * 1000
    if (i % 40 === 0) {
      const fade = Math.min(1, (total - t) / 400)
      frames.body.push(f(t, { r: body * fade }, 'linear'))
      frames.clapper.push(f(t, { r: clap * fade }, 'linear'))
    }
    bodyV += (-w * w * body - 2 * zeta * w * bodyV) * dt
    clapV += (-wc * wc * clap - 0.2 * wc * clapV) * dt
    body += bodyV * dt
    clap += clapV * dt
    const apart = clap - body
    const closing = clapV - bodyV
    if (Math.abs(apart) >= gap && apart * closing > 0) {
      clap = body + Math.sign(apart) * gap
      clapV = bodyV - bounce * closing
      const speed = Math.abs(closing)
      first ||= speed
      if (t - last > 150 && t < total - 400) {
        hits.push({ t, v: Math.min(1, speed / first) })
        last = t
      }
    }
  }
  frames.body.push(f(total))
  frames.clapper.push(f(total))
  return { total, hits, pan: ['body', 'r', -0.03], tracks: frames }
}

const flame = scale => {
  const lean = [0, 3.5, -4.5, 3.4, -2, 0.9, -0.3, 0]
  const tall = [1, 1.04, 0.97, 1.04, 0.985, 1.01, 0.998, 1]
  return [0, 110, 240, 380, 520, 660, 800, 1000].map((t, i) => f(t, { k: lean[i] * scale + 0, sy: tall[i] }))
}
const arc = (at, i) => [f(0, { o: 1 }), f(100, { o: 0.12, s: 0.92 }), f(at, { o: 0.12, s: 0.92 }, OUT), f(at + 170, { o: 1, s: 1.05 }), f(at + 290, { o: 1 }), f(690 + 40 * i, { o: 1 }), f(770 + 40 * i, { o: 1, s: 1.05 }), f(870 + 40 * i, { o: 1 }), f(1000, { o: 1 })]
const blade = way => [
  f(0),
  f(130, { r: -5 * way }, FALL),
  f(230, { r: 20 * way }),
  f(265, { r: 20 * way }),
  f(390, { r: -4 * way }, FALL),
  f(480, { r: 20 * way }),
  f(525, { r: 20 * way }),
  f(800),
]
const squeeze = [f(0), f(130, {}, FALL), f(230, { s: 0.93 }), f(265, { s: 0.93 }), f(390, {}, FALL), f(480, { s: 0.93 }), f(525, { s: 0.93 }), f(800)]

// Extras: parts whose name starts with "fx" are invisible at rest.
export const flash = (at, total, from = 0.45) => [f(0, { o: 0, s: from }, 'step-end'), f(at, { o: 1, s: from }, OUT), f(at + 130, { o: 1 }), f(at + 270, { o: 0, s: 1.12 }), f(total, { o: 0 })]
export const wave = (times, total, side) => [f(0, { o: 0 }, 'step-end'), ...times.flatMap(at => [f(at, { o: 1, x: -1.5 * side, s: 0.7 }, OUT), f(at + 120, { o: 1 }), f(at + 280, { o: 0, x: side }, 'step-end')]), f(total, { o: 0 })]
export const puff = (at, total, x, y) => [f(0, { o: 0, s: 0.3 }, 'step-end'), f(at, { o: 1, s: 0.3 }, OUT), f(at + 180, { o: 0.8, x: x / 2, y: y / 2 }), f(at + 420, { o: 0, x, y, s: 1.25 }), f(total, { o: 0 })]
const splash = (at, total, x, y, long) => [f(0, { o: 0 }, 'step-end'), f(at, { o: 1, s: 0.6 }, OUT), f(at + long / 2, { o: 1, x: x * 0.6, y }, FALL), f(at + long, { o: 0, x, y: 0.5, s: 0.7 }), f(total, { o: 0 })]
const ribbon = side => [f(0, { o: 0, x: -5 * side }, OUT), f(110, { o: 1 }), f(230, { o: 1 }, OUT), f(330, { o: 1, r: 20 * side }), f(500, { o: 0, r: 60 * side, y: 3 }), f(800, { o: 0 })]
const ripples = (at, total) => Object.fromEntries([[0, 1, 1], [80, 0.6, 0.75]].map(([late, o, s], i) => [i ? 'ripple2' : 'ripple', [f(0, { s: 0.15, o: 0 }, 'step-end'), f(at + late, { s: 0.15, o }, OUT), f(at + late + 400, { s, o: 0 }), f(total, { s, o: 0 })]]))
// Pops up, stays, and shrinks away.
export const pop = (at, out, total, r = 0) => [f(0, { o: 0, s: 0 }, 'step-end'), f(at, { o: 1, s: 0, r: -r }, OUT), f(at + 110, { o: 1, s: 1.18, r }), f(at + 190, { o: 1 }), f(out, { o: 1 }, FALL), f(out + 110, { o: 1, s: 0 }, 'step-end'), f(out + 115, { o: 0 }), f(total, { o: 0 })]

const linkHalf = sign => {
  const slide = (d, r = 0) => ({ x: sign * d, y: -sign * d, r: sign * r })
  return [f(0), f(110, slide(-0.7)), f(150, slide(-0.4, 3)), f(195, slide(-0.4, -3), FALL), f(250, slide(0.6), OUT), f(360, slide(2.5, 16)), f(560, slide(2.2, 10), FALL), f(700, slide(-0.6), OUT), f(780, slide(0.4, -3)), f(880, slide(-0.1, 1)), f(1000)]
}
// The gap between the two frames is 1.5, so they touch when each has moved half of it.
const frame = sign => {
  const slide = d => ({ x: sign * d, y: -sign * d })
  return [f(0), f(150, slide(-2.6), FALL), f(250, slide(0.78)), f(300, slide(0.78)), f(400, slide(-1.4), FALL), f(500, slide(0.78)), f(550, slide(0.78)), f(700, slide(-0.25)), f(900)]
}

// What the pen writes: points at equal distances along a wave.
const TIP = [2.4, 21.6]
export const scribble = (() => {
  const fine = Array.from({ length: 401 }, (_, i) => [3 + (i / 400) * 14, 20.4 - 1.7 * Math.sin((i / 400) * 6 * Math.PI) * (1 - i / 800)])
  const far = [0]
  for (let i = 1; i < fine.length; i++) far.push(far[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]))
  return Array.from({ length: 25 }, (_, k) => fine[far.findIndex(d => d >= (far.at(-1) * k) / 24 - 1e-9)])
})()

// What the pen of edit scribbles, and how far along the line each corner is.
export const doodle = (() => {
  const points = [[5.4, 15.4], [7, 18.8], [8.9, 15.4], [10.7, 18.8], [12.6, 15.4], [14.4, 18.8], [16, 16.8]]
  const far = [0]
  for (let i = 1; i < points.length; i++) far.push(far[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]))
  return { points, share: far.map(d => d / far.at(-1)), path: `M${points.map(p => p.join(' ')).join('L')}` }
})()

// The way through the arrow of undo, from its tail to its head, for a dot that starts at the tail. side: 1 for undo, -1 for redo.
const bend = side => [[0, 0], [7, 0], ...[60, 30, 0, -30, -60].map(a => [7 + 5 * Math.cos((a * Math.PI) / 180), -5 + 5 * Math.sin((a * Math.PI) / 180)]), [7, -10], [-3.4, -10]].map(([x, y]) => [x * side, y])
const along = (points, from, to) => {
  const far = [0]
  for (let i = 1; i < points.length; i++) far.push(far[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]))
  return points.map(([x, y], i) => [from + ((to - from) * far[i]) / far.at(-1), x, y])
}

// The chevron pulls back and pushes a page off to its side. side: 1 for the right, -1 for the left.
const flick = side => ({
  total: 850,
  hits: [{ t: 250, v: 1 }],
  pan: ['arrow', 'x', 0.1],
  tracks: {
    arrow: [f(0), f(130, { x: -2.6 * side, s: 0.94 }, FALL), f(250, { x: 1.6 * side }, OUT), f(320, { x: 2 * side }), f(460, { x: -1 * side }), f(570, { x: 0.4 * side }), f(670), f(850)],
    fxPage: [f(0, { o: 0, s: 0.6 }), f(40, { o: 0, s: 0.6 }, OUT), f(170, { o: 1 }), f(250, { o: 1 }, OUT), f(400, { o: 1, x: 3.2 * side, y: -1, r: 15 * side }), f(520, { o: 0, x: 4.4 * side, y: -0.4, r: 24 * side }), f(850, { o: 0 })],
  },
})

// hits: contacts, the only moments that make a sound. Their strength comes from how fast `part` moves there, unless `v` gives it.
// pan: [part, value, amount], so the sound moves sideways with that part.
// step: degrees after which the drawing looks the same.
export const motions = {
  bell: () => {
    const { tracks, ...swing } = swingBell()
    const [first, second, third] = swing.hits.map(hit => Math.round(hit.t))
    return { ...swing, tracks: { ...tracks, fxRight: wave([first, third], swing.total, 1), fxLeft: wave([second], swing.total, -1) } }
  },
  lock: () => ({
    total: 1100,
    hits: [{ t: 150, v: 0.6 }, { t: 700, v: 1 }],
    pan: ['all', 'r', 0.08],
    tracks: {
      all: [f(0), f(90, { sy: 0.96 }, OUT), f(180, { r: -2 }), f(560, { r: -2 }), f(620, { r: -2 }, FALL), f(700, {}, OUT), ...settle(700, 1080, 'r', [3.5, -2, 1, -0.4]), f(1100)],
      // Turned around its left leg, like a real one.
      shackle: [f(0), f(90, { y: 0.5 }, OUT), f(170, { y: -2.8 }), f(330, { y: -2.8, sx: -0.62 }), f(500, { y: -2.6, sx: -0.55 }), f(620, { y: -2.8 }, FALL), f(700, {}, OUT), f(760, { y: 0.6 }), f(860, { y: -0.15 }), f(960), f(1100)],
      body: [f(0), f(700, {}, OUT), f(760, { y: 0.6, sy: 0.96 }), f(860, { y: -0.15 }), f(960), f(1100)],
      fxLeg: [f(0, { o: 0 }, 'step-end'), f(130, { o: 1 }), f(660, { o: 1 }, 'step-end'), f(690, { o: 0 }), f(1100, { o: 0 })],
      fxClick: flash(700, 1100, 0.8),
    },
  }),
  scissors: () => ({
    total: 800,
    hits: [{ t: 230, part: 'left' }, { t: 480, part: 'left' }],
    tracks: { both: squeeze, left: blade(1), right: blade(-1), fxLeft: ribbon(1), fxRight: ribbon(-1) },
  }),
  trash: () => ({
    total: 1100,
    hits: [{ t: 350, v: 0.5 }, { t: 540, v: 1 }, { t: 675, v: 0.39 }, { t: 755, v: 0.16 }],
    tracks: {
      lid: [f(0), f(190, { r: 34 }), f(400, { r: 36 }, FALL), f(540, {}, OUT), f(610, { r: 5 }, FALL), f(675, {}, OUT), f(715, { r: 1.5 }, FALL), f(755), f(1100)],
      can: [f(0), f(90, { sy: 0.96 }), f(200), f(350, {}, OUT), f(395, { sx: 1.03, sy: 0.95 }), f(480), f(540, {}, OUT), f(590, { sx: 1.04, sy: 0.93 }), f(690, { sy: 1.02 }), f(790), f(1100)],
      fxBall: [f(0, { o: 0, x: -11, y: -8 }, 'step-end'), f(70, { o: 1, x: -11, y: -8, r: -200 }, OUT), f(200, { o: 1, x: -4.5, y: -13.5, r: -90 }, FALL), f(350, { o: 1 }, 'step-end'), f(400, { o: 0 }), f(1100, { o: 0 })],
    },
  }),
  camera: () => ({
    total: 1150,
    hits: [{ t: 180, part: 'lens' }, { t: 260, part: 'lens', v: 0.55 }],
    tracks: {
      all: [f(0), f(90, { s: 1.03 }, FALL), f(180, { s: 0.96 }), f(260, { s: 0.96 }, OUT), f(400, { s: 0.86 }), f(540, { s: 0.87 }), f(860, { s: 0.86 }), f(990, { s: 1.02 }), f(1150)],
      lens: [f(0), f(90, { s: 1.06 }, FALL), f(180, { s: 0.3 }), f(260, { s: 0.3 }, OUT), f(460, { s: 1.08 }), f(600), f(1150)],
      fxFlash: flash(180, 1150, 0.2),
      fxPhoto: [f(0, { o: 0, y: 9 }, 'step-end'), f(330, { o: 1, y: 9 }, OUT), f(500, { o: 1, y: -0.4 }), f(570, { o: 1 }), f(780, { o: 1 }, FALL), f(900, { o: 1, y: 9 }, 'step-end'), f(910, { o: 0 }), f(1150, { o: 0 })],
    },
  }),
  download: () => ({
    total: 1100,
    hits: [{ t: 310, v: 1 }, { t: 510, v: 0.61 }],
    tracks: {
      arrow: [f(0, { o: 1 }), f(180, { y: -1.6, o: 1 }, FALL), f(310, { y: 3.35, o: 1 }, OUT), f(410, { y: 3.35, s: 0.1, o: 1 }, 'step-end'), f(415, { y: -9, o: 0 }, 'step-end'), f(790, { y: -9, o: 0 }), f(920, { y: 0.9, o: 1 }), f(1010, { y: -0.2, o: 1 }), f(1100, { o: 1 })],
      tray: [f(0), f(310, {}, OUT), f(360, { y: 1.2, sy: 0.95 }), f(460), f(510, {}, OUT), f(560, { y: -0.7 }), f(660), f(900, {}, OUT), f(950, { y: 0.4 }), f(1030), f(1100)],
      fxTick: [f(0, { o: 0, d: 1.1 }, 'step-end'), f(400, { o: 1, d: 1 }), f(510, { o: 1, d: 0 }, OUT), f(570, { o: 1, d: 0, s: 1.14 }), f(660, { o: 1, d: 0 }), f(760, { o: 1, d: 0 }), f(850, { o: 0, d: 0, y: 3, s: 0.6 }), f(1100, { o: 0, d: 0 })],
    },
  }),
  gear: () => ({
    total: 1000,
    step: 60,
    clicks: { part: 'gear', every: 20 },
    hits: [{ t: 380, v: 1 }], // turned a little too far, a spring pulls it back into the notch
    tracks: {
      gear: [f(0), f(90, { r: -5, s: 0.9 }), f(380, { r: 63, s: 0.86 }), f(560, { r: 60, s: 0.86 }), f(740, { r: 60, s: 0.86 }), f(880, { r: 60, s: 1.03 }), f(1000, { r: 60 })],
      hub: [f(0), f(90, { s: 0.85 }), f(380, { s: 0.85 }, OUT), f(450, { s: 1.4 }), f(560, { s: 0.9 }), f(660), f(1000)],
      // A small gear meshes with the big one and turns the other way.
      fxGear: [f(0, { o: 0, s: 0 }, 'step-end'), f(30, { o: 1, s: 0, r: 60 }, OUT), f(130, { o: 1 }), f(380, { o: 1, r: -165 }), f(560, { o: 1, r: -157 }), f(720, { o: 1, r: -157 }, FALL), f(820, { o: 1, s: 0, r: -120 }, 'step-end'), f(825, { o: 0 }), f(1000, { o: 0 })],
    },
  }),
  heart: () => ({
    total: 1000,
    hits: [{ t: 160, v: 1 }, { t: 430, v: 0.6 }],
    tracks: {
      heart: [f(0), f(80, { s: 0.92 }, OUT), f(160, { s: 1.12, r: -3 }), f(330, { s: 0.97 }, OUT), f(430, { s: 1.08, r: 3 }), f(610, { s: 0.99 }), f(800), f(1000)],
      fxHeart0: puff(160, 1000, 1.5, -4), fxHeart1: puff(430, 1000, -1.5, -4),
    },
  }),
  drop: () => ({
    total: 1100,
    hits: [{ t: 370, part: 'drop', v: 1 }],
    tracks: {
      drop: [
        f(0, { o: 1 }),
        f(200, { s: 0.45, y: -3.5, o: 1 }),
        f(240, { s: 0.45, y: -3.5, o: 1 }, FALL),
        f(370, { s: 0.45, y: 6.5, o: 1 }, OUT),
        f(410, { sx: 0.75, sy: 0.1, y: 8.5, o: 0 }, 'step-end'),
        f(620, { s: 0.2, y: -4, o: 0 }, OUT),
        f(860, { sx: 0.96, sy: 1.08, o: 1 }),
        f(960, { sx: 1.03, sy: 0.97, o: 1 }),
        f(1100, { o: 1 }),
      ],
      ...ripples(370, 1100),
      fxSplash0: splash(370, 1100, -8, -4.5, 230), fxSplash1: splash(370, 1100, 1.5, -11, 380), fxSplash2: splash(370, 1100, 7.5, -7, 300),
    },
  }),
  fire: () => ({
    total: 1000,
    hits: [60, 175, 310, 450].map(t => ({ t, part: 'outer' })), // the tip is fastest half way through a flicker
    pan: ['outer', 'k', -0.07],
    tracks: {
      outer: flame(1),
      inner: flame(-1.3),
      // Nearly out, then it flares up.
      flare: [f(0), f(80, { sx: 0.9, sy: 0.72 }, OUT), f(190, { sx: 1.05, sy: 1.14 }), f(320, { sy: 0.94 }), f(460, { sy: 1.06 }), f(640), f(1000)],
      fxEmber0: puff(175, 1000, -2.5, -6), fxEmber1: puff(310, 1000, 3, -7), fxEmber2: puff(450, 1000, -1.5, -5),
    },
  }),
  check: () => ({
    total: 950,
    hits: [{ t: 120, v: 0.5 }, { t: 255, v: 0.8 }, { t: 480, v: 1 }], // pen down, long stroke, done
    pan: ['tick', 'd', -0.35],
    tracks: {
      // The short leg is 0.29 of the way. The pen slows down in the corner.
      tick: [f(0, { d: 0 }), f(85, { d: -1.1 }, 'step-end'), f(90, { d: 1.1 }), f(120, { d: 1.02 }), f(230, { d: 0.714 }), f(255, { d: 0.714 }), f(470, { d: 0 }), f(950, { d: 0 })],
      disc: [f(0), f(120, { s: 0.86, r: -8 }), f(255, { s: 0.88, r: -8 }), f(470, { s: 0.88, r: 4 }, OUT), f(570, { s: 1.09 }), f(690, { s: 0.98 }), f(800), f(950)],
      fxDone: flash(480, 950, 0.9),
    },
  }),
  wifi: () => ({
    total: 1000,
    hits: [{ t: 150, v: 0.7 }, { t: 265, v: 0.85 }, { t: 380, v: 1 }],
    tracks: {
      // Each time the dot lands, it sends out the next arc.
      dot: [f(0), f(60, { sx: 1.2, sy: 0.7 }, OUT), f(105, { y: -2.6 }, FALL), f(150, {}, OUT), f(170, { sx: 1.35, sy: 0.7 }, OUT), f(215, { y: -1.5 }, FALL), f(265, {}, OUT), f(285, { sx: 1.35, sy: 0.7 }, OUT), f(330, { y: -1.5 }, FALL), f(380, {}, OUT), f(420, { sx: 1.6, sy: 0.65 }), f(520, { s: 1.12 }), f(640), f(1000)],
      arc1: arc(150, 0),
      arc2: arc(265, 1),
      arc3: arc(380, 2),
    },
  }),
  key: () => ({
    total: 1000,
    hits: [{ t: 260, v: 0.55 }, { t: 430, v: 1 }],
    tracks: {
      // x runs along the key, and sy turns it around its own axis.
      key: [f(0), f(130, { x: 1.8 }, FALL), f(260, { x: -1.6 }), f(310, { x: -1.6 }, FALL), f(430, { x: -1.6, sy: -1 }, OUT), f(480, { x: -1.6, sy: -0.8 }), f(550, { x: -1.6, sy: -1 }), f(640, { x: -1.6, sy: -1 }), f(810, { x: 0.9 }), f(1000)],
      fxClick: flash(430, 1000),
    },
  }),
  toggle: () => ({
    total: 950,
    hits: [{ t: 180, v: 0.65 }, { t: 580, v: 1 }],
    pan: ['knob', 'x', 0.06],
    tracks: {
      switch: [f(0), f(180, {}, OUT), f(235, { x: -1.3 }), f(340), f(580, {}, OUT), f(635, { x: 1.3 }), f(740, { x: -0.4 }), f(950)],
      track: [f(0, { o: 1 }), f(110, { o: 1 }), f(200, { o: 0.4 }), f(500, { o: 0.4 }), f(590, { o: 1 }), f(950, { o: 1 })],
      knob: [f(0, {}, FALL), f(110, { x: -3.5, sx: 1.35, sy: 0.9 }, 'linear'), f(180, { x: -8 }, OUT), f(235, { x: -7.6, sx: 0.88 }), f(320, { x: -8 }), f(420, { x: -8 }, FALL), f(515, { x: -4.5, sx: 1.35, sy: 0.9 }, 'linear'), f(580, {}, OUT), f(635, { x: -0.4, sx: 0.88 }), f(740), f(950)],
    },
  }),
  gift: () => ({
    total: 1150,
    hits: [{ t: 250, v: 0.5 }, { t: 820, v: 1 }, { t: 950, v: 0.3 }],
    tracks: {
      gift: [f(0), f(75, { r: -4 }), f(155, { r: 4 }), f(235, { sx: 1.05, sy: 0.88 }, OUT), f(330, { sx: 0.98, sy: 0.98 }), f(480, { sy: 0.95 }), f(820, { sy: 0.95 }, OUT), f(875, { sx: 1.06, sy: 0.86 }), f(985, { sy: 1.03 }), f(1150)],
      lid: [f(0), f(240, {}, OUT), f(370, { r: -31 }), f(480, { r: -26 }), f(670, { r: -28 }, FALL), f(820, {}, OUT), f(885, { r: -5 }, FALL), f(950), f(1150)],
      fxStar: [f(0, { o: 0, s: 0.2 }, 'step-end'), f(270, { o: 1, s: 0.2 }, OUT), f(450, { o: 1, x: 8.5, y: -4.5, r: 150, s: 1.15 }), f(610, { o: 1, x: 8.5, y: -4, r: 200 }, FALL), f(770, { o: 1, y: 1, r: 330, s: 0.2 }, 'step-end'), f(775, { o: 0 }), f(1150, { o: 0 })],
    },
  }),
  pin: () => ({
    total: 1050,
    hits: [{ t: 380, v: 1 }, { t: 570, v: 0.28 }],
    tracks: {
      // One full turn in the air, seen from the front.
      pin: [f(0), f(100, { sx: 1.09, sy: 0.84 }, OUT), f(200, { y: -4.6, sx: -1 }, 'linear'), f(280, { y: -5.4 }, FALL), f(380, {}, OUT), f(425, { sx: 1.14, sy: 0.78 }), f(490, { y: -1.4, r: -7 }, FALL), f(570, { r: 6 }), f(670, { r: -4 }), f(770, { r: 2.2 }), f(870, { r: -0.9 }), f(1050)],
      dot: [f(0), f(380, {}, OUT), f(430, { y: 2 }), f(530, { y: -1.6 }), f(640, { y: 0.6 }), f(760), f(1050)],
      ...ripples(380, 1050),
    },
  }),
  // One hop. The step in front of the door springs out when the house lands.
  home: () => ({
    total: 800,
    hits: [{ t: 330, part: 'house' }],
    tracks: {
      house: [f(0), f(110, { sx: 1.02, sy: 0.94 }, OUT), f(215, { y: -2.4, sy: 1.02 }, FALL), f(330, {}, OUT), f(385, { sx: 1.03, sy: 0.94 }), f(490, { sy: 1.015 }), f(610), f(800)],
      step: [f(0), f(110, { sx: 1.08 }), f(215, { sx: 0.55 }), f(330, { sx: 0.55 }, OUT), f(440, { sx: 1.3 }), f(550, { sx: 0.95 }), f(660), f(800)],
    },
  }),
  letter: () => ({
    total: 1200,
    hits: [{ t: 230, v: 0.5 }, { t: 560, v: 1 }, { t: 1010, v: 0.5 }],
    tracks: {
      letter: [f(0), f(90, { sy: 0.95 }), f(230, { y: 1.5, s: 0.9 }), f(330, { y: 2, s: 0.88 }), f(560, { y: 2, s: 0.88 }, OUT), f(610, { y: 2.4, s: 0.88 }), f(780, { y: 2, s: 0.88 }), f(1010, {}, OUT), f(1060, { sy: 0.94 }), f(1200)],
      flap: [f(0, { o: 1 }), f(80, { o: 1 }, FALL), f(230, { o: 1, sx: 1.35, sy: 0.02 }, 'step-end'), f(235, { o: 0, sx: 1.35, sy: 0.02 }, 'step-end'), f(890, { o: 1, sx: 1.35, sy: 0.02 }, FALL), f(1010, { o: 1 }), f(1200, { o: 1 })],
      fxSheet: [f(0, { o: 0, y: 6 }, 'step-end'), f(230, { o: 1, y: 6 }, OUT), f(400, { o: 1 }), f(770, { o: 1 }, FALL), f(900, { o: 1, y: 6 }, 'step-end'), f(905, { o: 0 }), f(1200, { o: 0 })],
      fold: [f(0, { sy: -1 }), f(420, { sy: -1 }, FALL), f(560, {}, OUT), f(610, { sy: 0.86 }), f(680), f(720, {}, FALL), f(830, { sy: -1 }, 'step-end'), f(1200)],
    },
  }),
  clapper: () => ({
    total: 900,
    hits: [{ t: 330, v: 1 }, { t: 450, v: 0.25 }],
    tracks: {
      clapper: [f(0), f(200, { r: -3, s: 0.94 }), f(250, { r: -3.5, s: 0.94 }, FALL), f(330, { s: 0.97 }, OUT), f(380, { r: 3, sx: 1.03, sy: 0.9 }), f(480, { r: -1.6, sy: 1.02 }), f(590, { r: 0.7 }), f(900)],
      arm: [f(0), f(200, { r: -20 }), f(250, { r: -23 }, FALL), f(330, {}, OUT), f(390, { r: -5 }, FALL), f(450), f(900)],
      fxClap: flash(330, 900),
    },
  }),
  disk: () => ({
    total: 1050,
    hits: [{ t: 280, v: 1 }, { t: 560, v: 0.6 }],
    tracks: {
      disk: [f(0), f(140, { y: -2.4 }, FALL), f(280, { y: 11 }, OUT), f(330, { y: 10.2 }), f(400, { y: 10.6 }), f(510, { y: 10.6 }), f(560, { y: 11.2 }, OUT), f(700, { y: -2 }), f(810, {}, OUT), f(860, { sy: 0.95 }), f(1050)],
      fxSlot: [f(0, { o: 0, sx: 0.4 }, OUT), f(130, { o: 1 }), f(280, { o: 1 }, OUT), f(320, { o: 1, y: 0.8 }), f(420, { o: 1 }), f(800, { o: 1 }), f(960, { o: 0, sx: 0.4 }), f(1050, { o: 0 })],
    },
  }),
  crop: () => ({
    total: 900,
    hits: [{ t: 250, part: 'inner' }, { t: 500, part: 'inner', v: 0.7 }],
    tracks: {
      inner: frame(1),
      outer: frame(-1),
      square: [f(0), f(150, { s: 1.35 }, FALL), f(250, { s: 0.8 }), f(300, { s: 0.8 }), f(400, { s: 1.15 }, FALL), f(500, { s: 0.85 }), f(550, { s: 0.85 }), f(700, { s: 1.05 }), f(900)],
    },
  }),
  unlink: () => ({
    total: 1000,
    hits: [{ t: 250, v: 1 }, { t: 700, v: 0.65 }],
    tracks: {
      upper: linkHalf(1), lower: linkHalf(-1),
      marks: [f(0, { o: 1 }), f(110, { o: 1, s: 0.8, x: 0.6, y: 0.6 }), f(250, { o: 1, s: 0.8, x: 0.6, y: 0.6 }, OUT), f(330, { o: 1, x: -1.6, y: -1.6, s: 1.15 }), f(460, { o: 0, x: -2.4, y: -2.4, s: 1.15 }, 'step-end'), f(700, { o: 0, x: 1, y: 1, s: 0.5 }, OUT), f(820, { o: 1, s: 1.08 }), f(1000, { o: 1 })],
    },
  }),
  clock: () => ({
    total: 1000,
    step: 360,
    hits: [150, 260, 370, 490].map((t, i) => ({ t, v: [0.5, 0.58, 0.66, 1][i] })),
    tracks: {
      clock: [f(0), f(150, {}, OUT), f(185, { r: 2.5 }), f(260, {}, OUT), f(295, { r: 2.5 }), f(370, {}, OUT), f(405, { r: 2.5 }), f(490, { s: 0.95 }, OUT), f(570, { s: 1.07, r: -5 }), f(650, { r: 4 }), f(740, { r: -2 }), f(830, { r: 0.8 }), f(1000)],
      minute: [f(0), f(60, { r: -9 }, FALL), ...[150, 260, 370, 490].flatMap((t, i) => [f(t, { r: 90 * i + 97 }, OUT), f(t + 45, { r: 90 * i + 90 }, i === 3 ? 'step-end' : FALL)]), f(1000, { r: 360 })],
      hour: [f(0), f(150, {}, OUT), f(200, { r: 30 }), f(260, { r: 30 }, OUT), f(310, { r: 60 }), f(370, { r: 60 }, FALL), f(490, { r: -14 }), f(580, { r: 6 }), f(680), f(1000)],
      fxDing: flash(490, 1000),
    },
  }),
  refresh: () => ({
    total: 1000,
    step: 360,
    hits: [260, 330, 400, 560].map((t, i) => ({ t, v: [0.5, 0.58, 0.66, 1][i] })),
    tracks: { all: [f(0), f(130, { r: 24, s: 0.93 }, FALL), f(260, { r: -90, s: 0.88 }, 'linear'), f(330, { r: -180, s: 0.88 }, 'linear'), f(400, { r: -270, s: 0.9 }, OUT), f(560, { r: -378, s: 1.07 }), f(680, { r: -355 }), f(790, { r: -361 }), f(900, { r: -360 }), f(1000, { r: -360 })] },
  }),
  alarm: () => ({
    total: 1050,
    hits: [{ t: 130, v: 1 }, { t: 270, v: 0.74 }, { t: 410, v: 0.5 }],
    tracks: {
      alarm: [f(0), f(65, { r: -5, sy: 0.96 }, FALL), f(130, { y: -1.8, r: 11 }, OUT), f(200, { y: -2.6, r: 5 }, FALL), f(270, { y: -1.6, r: -11 }, OUT), f(340, { y: -2.4, r: -4 }, FALL), f(410, { y: -1, r: 9 }), f(500, { r: -7 }, OUT), f(545, { r: -5, sy: 0.93 }), ...settle(545, 1050, 'r', [4, -2.5, 1.2, -0.5]), f(1050)],
      left: [f(0), f(70, {}, FALL), f(130, { y: 1.4, sy: 1.1 }, OUT), f(190, { y: -1.4 }), f(340, {}, FALL), f(410, { y: 1.4, sy: 1.1 }, OUT), f(470, { y: -0.8 }), f(620), f(1050)],
      right: [f(0), f(205, {}, FALL), f(270, { y: 1.4, sy: 1.1 }, OUT), f(330, { y: -1.4 }), f(510), f(1050)],
      fxRight: wave([130, 415], 1050, 1),
      fxLeft: wave([270, 555], 1050, -1),
    },
  }),
  trophy: () => ({
    total: 1100,
    step: 360,
    hits: [{ t: 330, v: 1 }, { t: 490, v: 0.58 }, { t: 640, v: 0.32 }],
    tracks: {
      cup: [f(0), f(90, { sx: 1.05, sy: 0.88 }, OUT), f(220, { y: -4, r: -5, s: 0.95 }, FALL), f(330, { s: 0.97 }, OUT), f(380, { sx: 1.06, sy: 0.86 }), f(480, { sy: 1.03, r: 2.5 }), f(600, { r: -1.5 }), f(720, { r: 0.6 }), f(1100)],
      star: [f(0), f(330, {}, OUT), f(520, { s: 1.22, r: 230 }), f(680, { s: 1.08, r: 330 }), f(860, { r: 360 }), f(1100, { r: 360 })],
      fxLeft: flash(490, 1100, 0.2),
      fxRight: flash(640, 1100, 0.2),
    },
  }),
  search: () => ({
    total: 1100,
    hits: [{ t: 370, v: 1 }, { t: 520, v: 0.6 }, { t: 660, v: 0.35 }],
    pan: ['glass', 'x', 0.08],
    tracks: {
      glass: [f(0), f(100, { x: -3, y: -1, s: 0.8 }), f(180, { x: 0, y: -3, s: 0.8 }, 'linear'), f(260, { x: 3, y: -0.6, s: 0.8 }), f(370, { s: 0.84 }, OUT), f(450, { s: 1.07, r: -6 }), f(560, { s: 1.02, r: 4 }), f(680, { r: -1.5 }), f(1100)],
      // Seen through the glass, so it is large.
      fxFind: [f(0, { o: 0, s: 0 }, 'step-end'), f(350, { o: 1, s: 0, r: -90 }, OUT), f(460, { o: 1, s: 1.9, r: 10 }), f(520, { o: 1, s: 1.5, r: -6 }), f(590, { o: 1, s: 1.75, r: 4 }), f(660, { o: 1, s: 1.6 }), f(790, { o: 1, s: 1.6 }, FALL), f(920, { o: 1, s: 0, r: 60 }, 'step-end'), f(925, { o: 0 }), f(1100, { o: 0 })],
    },
  }),
  like: () => ({
    total: 950,
    hits: [{ t: 220, v: 1 }, { t: 470, v: 0.55 }],
    tracks: {
      hand: [f(0), f(120, { y: 0.4, r: 13, s: 0.93 }, OUT), f(220, { x: 1.7, y: -1, r: -13 }), f(300, { x: 1.2, y: -0.6, r: -9 }), f(390, { r: 5, s: 0.97 }, OUT), f(470, { x: 0.9, y: -0.4, r: -8 }), f(620, { r: 2 }), f(740, { r: -0.6 }), f(950)],
      cuff: [f(0), f(120, { r: 3, sy: 0.94 }, OUT), f(250, { r: -8, y: -0.6 }), f(410, { r: 2 }), f(500, { r: -5 }), f(660, { r: 0.8 }), f(950)],
      fxCheer: flash(220, 950),
    },
  }),
  bookmark: () => ({
    total: 1000,
    hits: [{ t: 340, v: 1 }, { t: 500, v: 0.55 }],
    tracks: {
      // Pulled up behind the edge of a page, then it drops out again.
      mark: [f(0), f(170, { y: -16 }), f(220, { y: -16 }, FALL), f(340, {}, OUT), f(395, { sx: 0.96, sy: 1.13 }), f(490, { sy: 0.94 }), f(590, { sy: 1.03 }), f(700), f(1000)],
      fxEdge: [f(0, { o: 0, sx: 0.4 }, OUT), f(110, { o: 1 }), f(560, { o: 1 }), f(720, { o: 0, sx: 0.6 }), f(1000, { o: 0 })],
      fxHeart: [f(0, { o: 0, s: 0 }, 'step-end'), f(380, { o: 1, s: 0 }, OUT), f(500, { o: 1, s: 1.75 }), f(590, { o: 1, s: 1.35 }), f(680, { o: 1, s: 1.5 }), f(780, { o: 1, s: 1.5 }, FALL), f(900, { o: 1, s: 0 }, 'step-end'), f(905, { o: 0 }), f(1000, { o: 0 })],
    },
  }),
  chat: () => {
    const typing = at => [f(0, { o: 0, s: 0 }, 'step-end'), f(at, { o: 1, s: 0 }, OUT), f(at + 100, { o: 1, y: -1.9, s: 1.1 }, FALL), f(at + 200, { o: 1 }), f(at + 260, { o: 1 }, OUT), f(at + 340, { o: 1, y: -1.3 }, FALL), f(at + 420, { o: 1 }), f(850, { o: 1 }), f(960, { o: 1, s: 0 }, 'step-end'), f(965, { o: 0 }), f(1100, { o: 0 })]
    return {
      total: 1100,
      hits: [{ t: 230, v: 1 }],
      tracks: {
        bubble: [f(0), f(130, { s: 0.3, r: 12 }, OUT), f(230, { s: 1.08, r: -4 }), f(330, { s: 0.96, r: 2 }), f(430, { s: 1.01, r: -0.6 }), f(560), f(1100)],
        fxDot0: typing(270), fxDot1: typing(340), fxDot2: typing(410),
      },
    }
  },
  balloon: () => ({
    total: 1200,
    hits: [{ t: 340, v: 1 }],
    tracks: {
      balloon: [f(0, { o: 1 }), f(90, { o: 1, s: 0.94 }, OUT), f(180, { o: 1, s: 1.1 }), f(230, { o: 1, s: 1.07 }, OUT), f(330, { o: 1, sx: 1.24, sy: 1.18 }, 'step-end'), f(340, { o: 0, s: 0.05 }, 'step-end'), f(600, { o: 1, s: 0.05 }, OUT), f(720, { o: 1, s: 0.6 }), f(780, { o: 1, s: 0.56 }, OUT), f(910, { o: 1, s: 1.07 }), f(1010, { o: 1, s: 0.98 }), f(1200, { o: 1 })],
      knot: [f(0), f(340, {}, OUT), f(400, { y: -1.6, r: 24 }), f(520, { y: 1, r: -14 }), f(640, { r: 7 }), f(760, { r: -4 }), f(900), f(1200)],
      fxBurst: flash(340, 1200, 0.6),
    },
  }),
  bolt: () => ({
    total: 950,
    hits: [{ t: 200, v: 1 }, { t: 300, v: 0.72 }, { t: 390, v: 0.5 }, { t: 510, v: 0.35 }],
    tracks: {
      bolt: [f(0, { o: 1 }, FALL), f(90, { y: -3, o: 0 }, 'step-end'), f(130, { x: 1.6, y: -4, sx: 0.8, sy: 1.12, o: 1 }, FALL), f(200, { sx: 0.95, sy: 1.04, o: 1 }, OUT), f(240, { sx: 1.12, sy: 0.88, o: 1 }), f(300, { o: 0.25 }, 'step-end'), f(345, { r: 4, o: 1 }), f(390, { r: -4, o: 0.4 }, 'step-end'), f(435, { r: 2, s: 1.05, o: 1 }), f(510, { o: 0.7 }), f(600, { s: 1.03, o: 1 }), f(950, { o: 1 })],
      fxStrike: flash(200, 950, 0.5),
    },
  }),
  rocket: () => ({
    total: 1150,
    hits: [{ t: 125, v: 1 }, { t: 195, v: 0.68 }, { t: 255, v: 0.55 }, { t: 440, v: 0.42 }],
    tracks: {
      rocket: [f(0, { o: 1 }, FALL), f(125, { x: -1, y: 1, s: 0.95, r: -3, o: 1 }), f(195, { x: -0.6, y: 0.6, s: 0.95, r: 3, o: 1 }), f(255, { x: -1.2, y: 1.2, s: 0.94, r: -2, o: 1 }), f(320, { x: -1.4, y: 1.4, s: 0.93, o: 1 }, FALL), f(440, { x: 3, y: -3, s: 0.9, o: 1 }, 'linear'), f(520, { x: 9, y: -9, s: 0.75, o: 0 }, 'step-end'), f(620, { x: -8, y: 8, s: 0.75, o: 0 }, OUT), f(700, { x: -4, y: 4, s: 0.85, o: 1 }), f(860, { x: 0.8, y: -0.8, s: 1.02, o: 1 }), f(970, { x: -0.3, y: 0.3, o: 1 }), f(1150, { o: 1 })],
      fxPuff0: puff(125, 1150, -2, 1), fxPuff1: puff(255, 1150, -0.5, 2.6), fxPuff2: puff(350, 1150, -3, 3),
    },
  }),
  pen: () => {
    const [down, done] = [160, 560]
    const hold = { r: -25, s: 0.68 }
    const over = (point, up = 0) => ({ x: point[0] - TIP[0], y: point[1] - TIP[1] - up, ...hold })
    const last = scribble.length - 1
    return {
      total: 1050,
      hits: [{ t: down, v: 0.5 }, { t: 340, v: 0.75 }, { t: done, v: 1 }],
      pan: ['pen', 'x', 0.03],
      tracks: {
        ink: [f(0, { o: 0, d: 1.1 }, 'step-end'), f(down, { o: 1, d: 1 }, 'linear'), f(done, { o: 1, d: 0 }), f(780, { o: 1, d: 0 }), f(930, { o: 0, d: 0 }), f(1050, { o: 0, d: 0 })],
        pen: [f(0), f(110, over(scribble[0], 2), FALL), ...scribble.map((point, i) => f(down + ((done - down) * i) / last, over(point), i === last ? OUT : 'linear')), f(640, over(scribble[last], 3)), f(730, over(scribble[last], 2.4)), f(910, { r: 3 }), f(1050)],
      },
    }
  },
  document: () => {
    const write = (from, to) => [f(0, { d: 0 }), f(100, { d: 1.2 }), f(from, { d: 1.2 }), f(to, { d: 0 }), f(1100, { d: 0 })]
    return {
      total: 1100,
      hits: [{ t: 390, v: 0.5 }, { t: 560, v: 0.75 }, { t: 720, v: 1 }],
      tracks: {
        sheet: [f(0), f(110, { sy: 0.97 }), f(240, { y: -2, r: -4 }), f(290, { y: -2, r: -4 }), f(390, {}, OUT), f(440, { sx: 0.98, sy: 1.04 }), f(540), f(1100)],
        // The upper half folds down over the lower one and opens again.
        fold: [f(0), f(100, {}, FALL), f(230, { sy: -1 }), f(280, { sy: -1 }, FALL), f(390, {}, OUT), f(440, { sy: 0.9 }), f(500, { sy: 1.02 }), f(560), f(1100)],
        fxCrease: [f(0, { o: 0 }, 'step-end'), f(110, { o: 1 }), f(380, { o: 1 }, 'step-end'), f(390, { o: 0 }), f(1100, { o: 0 })],
        line0: write(420, 540), line1: write(520, 630), line2: write(630, 720),
      },
    }
  },
  volume: () => {
    const out = at => [f(0, { o: 1 }), f(80, { o: 0, x: -3, s: 0.7 }), f(at - 40, { o: 0, x: -4, s: 0.6 }, OUT), f(at + 60, { o: 1, x: 1, s: 1.06 }), f(at + 160, { o: 1, x: -0.3 }), f(at + 260, { o: 1 }), f(1000, { o: 1 })]
    return {
      total: 1000,
      hits: [{ t: 170, v: 0.6 }, { t: 300, v: 0.76 }, { t: 430, v: 1 }],
      tracks: {
        speaker: [f(0), f(110, { s: 0.88 }, OUT), f(170, { s: 1.04 }), f(240, { s: 0.93 }, OUT), f(300, { s: 1.06 }), f(370, { s: 0.92 }, OUT), f(430, { s: 1.1 }), f(560, { s: 0.98 }), f(700), f(1000)],
        near: out(170),
        far: out(300),
        fxWide: [f(0, { o: 0, x: -4, s: 0.7 }), f(390, { o: 0, x: -4, s: 0.7 }, OUT), f(490, { o: 1, x: 0.5 }), f(640, { o: 1 }), f(820, { o: 0, x: 1.4 }), f(1000, { o: 0 })],
      },
    }
  },
  chart: () => {
    const rise = (at, depth) => [f(0), f(130, { y: depth }), f(at - 120, { y: depth }, OUT), f(at - 20), f(at + 40, { sy: 1.1 }), f(at + 130, { sy: 0.96 }), f(at + 220), f(1050)]
    return {
      total: 1050,
      hits: [{ t: 260, v: 0.6 }, { t: 390, v: 0.8 }, { t: 520, v: 1 }],
      tracks: { bar0: rise(260, 11), bar1: rise(390, 16), bar2: rise(520, 23), fxTop: flash(530, 1050) },
    }
  },
  down: () => {
    const item = i => [f(0, { o: 0 }, 'step-end'), f(190 + 60 * i, { o: 1, y: -5, sx: 0.2 }, OUT), f(320 + 60 * i, { o: 1, y: 0.5, sx: 1.06 }), f(400 + 60 * i, { o: 1 }), f(630 - 40 * i, { o: 1 }, FALL), f(730 - 40 * i, { o: 0, y: -4, sx: 0.3 }), f(1050, { o: 0 })]
    return {
      total: 1050,
      hits: [{ t: 170, v: 0.55 }, { t: 760, v: 1 }],
      tracks: {
        // The arrow points up while the list is open.
        arrow: [f(0), f(110, { y: 1.6, sy: 0.85 }, OUT), f(270, { y: -6.6, sy: -1 }), f(350, { y: -6, sy: -1 }), f(620, { y: -6, sy: -1 }, FALL), f(760, {}, OUT), f(815, { y: 1.6, sy: 0.86 }), f(900, { y: -0.5 }), f(970), f(1050)],
        fxItem0: item(0), fxItem1: item(1), fxItem2: item(2),
      },
    }
  },
  help: () => ({
    total: 1100,
    hits: [{ t: 230, v: 1 }],
    tracks: {
      disc: [f(0), f(120, { s: 0.94 }), f(230, { s: 0.9 }, OUT), f(300, { s: 0.86, y: 0.6 }), f(420, { s: 0.88 }), f(780, { s: 0.88 }), f(920, { s: 1.03 }), f(1010, { s: 0.99 }), f(1100)],
      // The dot jumps against the hook, and the hook does not know what to think of it.
      hook: [f(0), f(120, { y: -0.4 }), f(230, {}, OUT), f(310, { y: -2, r: -20 }), f(430, { y: -1, r: 16 }), f(560, { y: -0.4, r: -11 }), f(690, { r: 6 }), f(800, { r: -2.5 }), f(900), f(1100)],
      dot: [f(0), f(120, { sx: 1.25, sy: 0.7 }, OUT), f(230, { y: -1.3 }, FALL), f(330, {}, OUT), f(360, { sx: 1.25, sy: 0.75 }, OUT), f(440, { y: -1.1 }, FALL), f(530), f(1100)],
      fxAsk0: pop(260, 760, 1100, 14), fxAsk1: pop(400, 700, 1100, -14),
    },
  }),
  plus: () => ({
    total: 1000,
    step: 90,
    hits: [{ t: 120, v: 0.45 }, { t: 310, v: 1 }],
    tracks: {
      disc: [f(0), f(120, { s: 0.86 }), f(310, { s: 0.84 }, OUT), f(390, { s: 0.92 }), f(510, { s: 0.83 }), f(740, { s: 0.83 }), f(860, { s: 1.03 }), f(1000)],
      cross: [f(0), f(120, { r: -35, s: 0.75 }, FALL), f(310, { r: 180, s: 1.1 }, OUT), f(380, { r: 194, s: 1.25 }), f(470, { r: 176 }), f(560, { r: 180 }), f(1000, { r: 180 })],
      fxOne: [f(0, { o: 0 }, 'step-end'), f(310, { o: 1, x: -4, y: 4, s: 0.2 }, OUT), f(430, { o: 1, y: -0.6, s: 1.12 }), f(520, { o: 1 }), f(730, { o: 1 }, FALL), f(880, { o: 0, y: -3.6 }), f(1000, { o: 0 })],
    },
  }),
  menu: () => {
    const line = way => [f(0), f(110, { r: -5 * way }, FALL), f(240, { r: 45 * way }, OUT), f(300, { r: 52 * way }), f(380, { r: 42 * way }), f(460, { r: 45 * way }), f(610, { r: 45 * way }), f(680, { r: 49 * way }, FALL), f(790, {}, OUT), f(850, { r: -6 * way }), f(920, { r: 2 * way }), f(1000)]
    return {
      total: 1000,
      hits: [{ t: 240, v: 0.6 }, { t: 790, v: 1 }],
      tracks: {
        menu: [f(0), f(110, { s: 1.03 }), f(240, { s: 0.96 }, OUT), f(310, { s: 0.91 }), f(460, { s: 0.94 }), f(680, { s: 0.94 }), f(790, {}, OUT), f(850, { s: 1.05 }), f(930, { s: 0.99 }), f(1000)],
        top: line(1), bottom: line(-1),
        middle: [f(0), f(80, { sx: 1.08 }, FALL), f(210, { sx: 0 }), f(690, { sx: 0 }, OUT), f(810, { sx: 1.12 }), f(890, { sx: 0.96 }), f(1000)],
      },
    }
  },
  close: () => ({
    total: 950,
    hits: [{ t: 200, v: 0.65 }, { t: 400, v: 1 }],
    tracks: {
      disc: [f(0), f(110, { s: 0.92 }), f(200, { s: 0.92 }, OUT), f(250, { x: 1.3, y: 1.3, s: 0.88 }), f(340, { s: 0.93 }), f(400, { s: 0.92 }, OUT), f(450, { x: -1.5, y: 1.5, s: 0.85 }), f(570, { s: 1.05 }), f(680, { s: 0.98 }), f(780), f(950)],
      slash0: [f(0, { d: 0 }), f(70, { d: -1.1 }, 'step-end'), f(75, { d: 1.1 }), f(140, { d: 1.05 }, FALL), f(205, { d: 0 }), f(950, { d: 0 })],
      slash1: [f(0, { d: 0 }), f(90, { d: -1.1 }, 'step-end'), f(95, { d: 1.1 }), f(335, { d: 1.05 }, FALL), f(405, { d: 0 }), f(950, { d: 0 })],
      fxCut: flash(400, 950, 0.8),
    },
  }),
  users: () => ({
    total: 1150,
    hits: [{ t: 330, v: 0.6 }, { t: 840, v: 1 }],
    tracks: {
      friend: [f(0, { o: 1 }), f(110, { o: 1, x: 0.9 }, FALL), f(210, { o: 0, x: -4, s: 0.9 }), f(720, { o: 0, x: -4, s: 0.9 }, OUT), f(840, { o: 1, x: 1.4 }), f(930, { o: 1, x: -0.4 }), f(1010, { o: 1 }), f(1150, { o: 1 })],
      fxFriend: [f(0, { o: 0, x: 4, s: 0.9 }), f(230, { o: 0, x: 4, s: 0.9 }, OUT), f(330, { o: 1, x: -0.8 }), f(410, { o: 1 }), f(490, { o: 1, y: -1.1 }, FALL), f(570, { o: 1 }), f(630, { o: 1, x: -0.6 }, FALL), f(730, { o: 0, x: 4, s: 0.9 }), f(1150, { o: 0 })],
      front: [f(0), f(200, { x: -0.6 }), f(330, { x: 1.2, r: 4 }), f(630, { x: 1.2, r: 4 }), f(840, { x: -0.8, r: -4 }, OUT), f(900, { y: -1.4, r: -2 }, FALL), f(980, {}, OUT), f(1030, { sy: 0.96 }), f(1150)],
      head: [f(0), f(330), f(430, { x: -1.1, r: -10 }), f(640, { x: -1.1, r: -10 }), f(840, { x: 1, r: 8 }), f(1000, { x: 0.3 }), f(1150)],
    },
  }),
  phone: () => {
    const shake = (from, size) => size.map((r, i) => f(from + 42 * i, { r: i % 2 ? r : -r, s: 0.94 }))
    const call = late => [f(0, { o: 0 }, 'step-end'), ...[110, 540].flatMap(at => [f(at + late, { o: 1, s: 0.85 }, OUT), f(at + late + 110, { o: 1 }), f(at + late + 270, { o: 0, s: 1.14 }, 'step-end')]), f(1100, { o: 0 })]
    return {
      total: 1100,
      hits: [{ t: 110, v: 1 }, { t: 540, v: 0.9 }, { t: 760, v: 0.5 }],
      tracks: {
        phone: [f(0), f(70, { s: 0.92 }), ...shake(110, [11, 12, 12, 11, 10, 8, 5]), f(420, { s: 0.96 }), f(500, { s: 0.94 }), ...shake(540, [11, 12, 12, 11, 9, 7, 4]), f(860, { s: 1.03 }), f(960, { s: 0.99 }), f(1100)],
        fxNear: call(0), fxFar: call(80),
      },
    }
  },
  user: () => ({
    total: 1200,
    hits: [{ t: 240, v: 1 }, { t: 850, v: 0.7 }],
    tracks: {
      user: [f(0), f(120, { s: 0.92 }), f(240, { s: 0.92 }, OUT), f(295, { sx: 0.96, sy: 0.84 }), f(400, { sx: 0.91, sy: 0.94 }), f(480, { s: 0.92 }), f(600, { r: 5, sx: 0.93, sy: 0.88 }), f(730, { r: 5, sx: 0.93, sy: 0.88 }), f(850, { s: 0.92 }, OUT), f(900, { sx: 0.95, sy: 0.88 }), f(1000, { s: 0.94 }), f(1100, { s: 1.02 }), f(1200)],
      body: [f(0), f(480), f(600, { sx: 1.03, sy: 0.97 }), f(730, { sx: 1.03, sy: 0.97 }), f(850), f(1200)],
      head: [f(0), f(240, {}, OUT), f(300, { y: 1.1 }), f(410, { y: -0.4 }), f(490), f(600, { x: 0.8, y: 0.8, r: 10 }), f(730, { x: 0.8, y: 0.8, r: 10 }), f(850, {}, OUT), f(905, { y: 0.7 }), f(1000), f(1200)],
      // It lands, is lifted once to say hello, and is gone.
      fxHat: [f(0, { o: 0, y: -3.4 }, 'step-end'), f(90, { o: 1, y: -3.4, r: -14 }, FALL), f(240, { o: 1 }, OUT), f(300, { o: 1, sy: 0.8 }), f(400, { o: 1 }), f(480, { o: 1 }, OUT), f(600, { o: 1, x: 3, y: -2, r: 26 }), f(730, { o: 1, x: 3, y: -2, r: 26 }, FALL), f(850, { o: 1 }), f(960, { o: 1 }, FALL), f(1080, { o: 0, y: -3.4 }), f(1200, { o: 0 })],
    },
  }),
  upload: () => ({
    total: 1150,
    hits: [{ t: 320, v: 1 }],
    tracks: {
      arrow: [f(0, { o: 1 }), f(150, { o: 1, y: 3, sy: 0.88 }, FALL), f(320, { o: 1, y: -5, s: 0.45 }, 'step-end'), f(325, { o: 0, y: 8, s: 0.5 }, 'step-end'), f(760, { o: 0, y: 8, s: 0.5 }, OUT), f(900, { o: 1, y: -1.2 }), f(990, { o: 1, y: 0.4 }), f(1060, { o: 1 }), f(1150, { o: 1 })],
      tray: [f(0), f(150, { y: 1.2, sy: 0.92 }, OUT), f(230, { y: -0.8 }), f(330), f(760, {}, OUT), f(830, { y: 0.8 }), f(940), f(1150)],
      fxCloud: [f(0, { o: 0, s: 0.3 }), f(90, { o: 0, s: 0.3 }, OUT), f(230, { o: 1, s: 1.04 }), f(320, { o: 1 }, OUT), f(380, { o: 1, sx: 1.16, sy: 1.12, y: -0.6 }), f(480, { o: 1, sx: 0.96, sy: 0.94 }), f(570, { o: 1, s: 1.02 }), f(660, { o: 1 }), f(720, { o: 1 }, FALL), f(830, { o: 0, s: 0.5 }), f(1150, { o: 0 })],
    },
  }),
  alert: () => ({
    total: 1000,
    hits: [{ t: 230, v: 1 }, { t: 410, v: 0.8 }],
    tracks: {
      // The bar knocks on the dot, twice.
      bar: [f(0), f(130, { y: -2.2 }, FALL), f(230, { y: 1.2 }, OUT), f(320, { y: -1.8 }, FALL), f(410, { y: 1.2 }, OUT), f(520, { y: -0.6 }), f(620), f(1000)],
      dot: [f(0), f(230, {}, OUT), f(265, { sx: 1.35, sy: 0.6 }), f(350), f(410, {}, OUT), f(445, { sx: 1.35, sy: 0.6 }), f(540), f(1000)],
      disc: [f(0), f(130, { s: 0.9, y: -0.4 }), f(230, { s: 0.9 }, OUT), f(280, { s: 0.88, y: 1.6 }), f(370, { s: 0.9 }), f(410, { s: 0.9 }, OUT), f(460, { s: 0.88, y: 1.4 }), f(560, { s: 0.92, r: -7 }), f(640, { s: 0.95, r: 5 }), f(720, { s: 0.98, r: -3 }), f(810, { r: 1 }), f(1000)],
      fxAlarm: [f(0, { o: 0 }, 'step-end'), f(230, { o: 1, s: 0.8 }, OUT), f(310, { o: 1 }), f(400, { o: 0, s: 1.05 }, 'step-end'), f(410, { o: 1, s: 0.8 }, OUT), f(540, { o: 1 }), f(680, { o: 0, s: 1.12 }), f(1000, { o: 0 })],
    },
  }),
  warning: () => ({
    total: 1050,
    hits: [{ t: 300, v: 1 }, { t: 510, v: 0.55 }, { t: 650, v: 0.3 }],
    pan: ['onRight', 'r', -0.03],
    tracks: {
      onRight: [f(0), f(180, { r: 15 }, FALL), f(300), f(510, {}, OUT), f(580, { r: 3.5 }, FALL), f(650), f(1050)],
      onLeft: [f(0), f(300, {}, OUT), f(405, { r: -8 }, FALL), f(510), f(650, {}, OUT), f(700, { r: -1.2 }, FALL), f(750), f(1050)],
      mark: [f(0), f(180, { r: -16 }), f(300, { r: 4 }), f(400, { r: 15 }), f(530, { r: -10 }), f(650, { r: 6 }), f(760, { r: -3 }), f(870), f(1050)],
      fxWarn: flash(300, 1050, 0.6),
    },
  }),
  play: () => ({
    total: 1050,
    hits: [{ t: 120, v: 0.6 }, { t: 640, v: 1 }],
    tracks: {
      // Each press turns the button over: play, pause, play.
      play: [f(0), f(120, { s: 0.84 }, OUT), f(180, { s: 0.92 }, FALL), f(260, { sx: 0, sy: 0.92 }, 'step-end'), f(740, { sx: 0, sy: 0.92 }, OUT), f(840, { sx: 1.1, sy: 1.04 }), f(930, { s: 0.97 }), f(1050)],
      fxPause: [f(0, { o: 0, sx: 0 }, 'step-end'), f(260, { o: 1, sx: 0, sy: 0.92 }, OUT), f(360, { o: 1, sx: 1.1, sy: 1.04 }), f(450, { o: 1, s: 0.97 }), f(520, { o: 1 }), f(560, { o: 1 }), f(640, { o: 1, s: 0.84 }, OUT), f(680, { o: 1, s: 0.9 }, FALL), f(740, { o: 1, sx: 0, sy: 0.92 }, 'step-end'), f(745, { o: 0 }), f(1050, { o: 0 })],
    },
  }),
  info: () => ({
    total: 1050,
    hits: [{ t: 150, v: 1 }, { t: 560, v: 0.6 }],
    tracks: {
      disc: [f(0), f(150, { s: 0.94, y: 0.6 }, OUT), f(230, { s: 0.9, y: 1.2 }), f(360, { s: 0.92 }), f(560, { s: 0.92 }, OUT), f(610, { s: 0.9, y: 1 }), f(730, { s: 1.03 }), f(840, { s: 0.99 }), f(1050)],
      // The stem is a spring that shoots the dot up and catches it.
      stem: [f(0), f(150, { sx: 1.2, sy: 0.55 }, OUT), f(210, { sx: 0.9, sy: 1.25 }), f(290, { sy: 0.88 }), f(370, { sy: 1.05 }), f(450), f(560, {}, OUT), f(600, { sx: 1.15, sy: 0.72 }), f(680, { sy: 1.1 }), f(760, { sy: 0.96 }), f(840), f(1050)],
      dot: [f(0), f(150, { y: 2.8 }, OUT), f(370, { y: -10.4, s: 1.25 }, FALL), f(560, {}, OUT), f(600, { y: 1.6 }), f(690, { y: -2.2 }, FALL), f(780), f(1050)],
    },
  }),
  star: () => ({
    total: 1050,
    step: 360,
    hits: [{ t: 230, v: 1 }, { t: 480, v: 0.6 }, { t: 680, v: 0.4 }],
    tracks: {
      star: [f(0), f(130, { r: -30, s: 0.7 }, FALL), f(230, { r: 40, s: 1.05 }, OUT), f(480, { r: 270, s: 0.84 }), f(680, { r: 372, s: 0.98 }), f(790, { r: 354, s: 1.02 }), f(890, { r: 362 }), f(1050, { r: 360 })],
      fxStar0: splash(230, 1050, -13, -10, 430), fxStar1: splash(230, 1050, 3, -13, 500), fxStar2: splash(230, 1050, 14, -7, 360),
    },
  }),
  tag: () => {
    const hang = (t, r, y = -3, e) => f(t, { x: 3.4, y, r }, e)
    return {
      total: 1150,
      hits: [{ t: 120, v: 0.5 }, { t: 270, v: 1 }],
      pan: ['tag', 'x', 0.06],
      tracks: {
        // It falls into its string and swings around the hole.
        tag: [f(0), hang(140, 12, -3.8, FALL), hang(270, 62, -2.4, OUT), hang(410, 26), hang(530, 56), hang(640, 36), hang(730, 44), hang(780, 42), f(910, { r: -7 }), f(1000, { r: 3 }), f(1080, { r: -1 }), f(1150)],
        price: [f(0, { d: 0 }), f(80, { d: 0 }), f(140, { d: -1.1 }, 'step-end'), f(145, { d: 1.1 }), f(440, { d: 1.05 }), f(640, { d: 0 }), f(1150, { d: 0 })],
        fxString: [f(0, { o: 0, x: 3.4, y: -3.8 }), f(80, { o: 0, x: 3.4, y: -3.8 }), f(140, { o: 1, x: 3.4, y: -3.8 }, FALL), f(270, { o: 1, x: 3.4, y: -2.4 }, OUT), f(410, { o: 1, x: 3.4, y: -3 }), f(770, { o: 1, x: 3.4, y: -3 }), f(850, { o: 0, x: 3.4, y: -3.6 }), f(1150, { o: 0 })],
      },
    }
  },
  right: () => ({
    total: 1000,
    hits: [{ t: 300, v: 1 }],
    pan: ['arrow', 'x', 0.1],
    tracks: {
      // Shot into a wall, where it trembles around its tip.
      arrow: [f(0), f(190, { x: -4, sx: 0.84 }, FALL), f(300, { x: 3, sx: 1.05 }, OUT), f(335, { x: 3.2, sx: 0.9, r: 9 }), f(385, { x: 3, r: -8 }), f(435, { x: 3, r: 6 }), f(485, { x: 3, r: -4 }), f(535, { x: 3, r: 2.4 }), f(590, { x: 3, r: -1 }), f(650, { x: 3 }), f(730, { x: 3.4 }, OUT), f(840, { x: -1.2 }), f(920, { x: 0.4 }), f(1000)],
      fxWall: [f(0, { o: 0, sy: 0.3 }, OUT), f(150, { o: 1 }), f(300, { o: 1 }, OUT), f(340, { o: 1, x: 1.4 }), f(420, { o: 1, x: -0.5 }), f(500, { o: 1 }), f(740, { o: 1 }, FALL), f(870, { o: 0, sy: 0.3 }), f(1000, { o: 0 })],
      fxHit: flash(300, 1000, 0.5),
    },
  }),
  minus: () => {
    const bit = (at, x) => [f(0, { o: 0 }, 'step-end'), f(at, { o: 1, s: 0.6 }, OUT), f(at + 100, { o: 1, x: x * 0.6, y: -1.4 }, FALL), f(at + 300, { o: 0, x, y: 6 }), f(1050, { o: 0 })]
    const loss = (at, s, r) => [f(at, { s: s + 0.09 }, OUT), f(at + 50, { s: s - 0.03, r }), f(at + 110, { s })]
    return {
      total: 1050,
      hits: [{ t: 150, v: 0.7 }, { t: 290, v: 0.85 }, { t: 430, v: 1 }],
      tracks: {
        // Three pieces fall off, and it gets smaller each time.
        disc: [f(0), f(100, { s: 1.04 }), ...loss(150, 0.9, -4), ...loss(290, 0.81, 4), ...loss(430, 0.72, -3), f(660, { s: 0.7 }, OUT), f(810, { s: 1.05 }), f(910, { s: 0.98 }), f(1050)],
        bar: [f(0), f(150, {}, OUT), f(200, { sx: 1.25 }), f(290, {}, OUT), f(340, { sx: 1.25 }), f(430, {}, OUT), f(480, { sx: 1.3 }), f(660, { sx: 1.1 }), f(810, { sx: 1.1 }), f(910), f(1050)],
        fxBit0: bit(150, -3.4), fxBit1: bit(290, 3.4), fxBit2: bit(430, 1.4),
      },
    }
  },
  eye: () => ({
    total: 1150,
    hits: [{ t: 230, v: 1 }, { t: 470, v: 0.6 }],
    tracks: {
      eye: [f(0, { o: 1 }), f(110, { o: 1, sy: 1.08 }, FALL), f(230, { o: 1, sy: 0.12 }, 'step-end'), f(235, { o: 0, sy: 0.12 }, 'step-end'), f(470, { o: 1, sy: 0.12 }, OUT), f(570, { o: 1, sy: 1.12 }), f(660, { o: 1, sy: 0.96 }), f(740, { o: 1 }), f(1150, { o: 1 })],
      // Then it looks around, to see whether anybody noticed.
      pupil: [f(0), f(570), f(660, { x: -3.6 }), f(760, { x: -3.6 }), f(870, { x: 3.6 }), f(960, { x: 3.6 }), f(1060, { x: -0.4 }), f(1150)],
      fxShut: [f(0, { o: 0 }, 'step-end'), f(230, { o: 1, sy: 0.5 }, OUT), f(290, { o: 1, sy: 1.2 }), f(370, { o: 1 }), f(410, { o: 1 }, FALL), f(470, { o: 1, sy: 0.3 }, 'step-end'), f(475, { o: 0 }), f(1150, { o: 0 })],
    },
  }),
  dollar: () => ({
    total: 1150,
    hits: [{ t: 120, v: 0.7 }, { t: 540, v: 1 }, { t: 700, v: 0.4 }],
    tracks: {
      toss: [f(0), f(120, { y: 1.6, s: 0.9 }, OUT), f(330, { y: -8, s: 0.62 }, FALL), f(540, { y: 3.4, s: 0.62 }, OUT), f(620, { y: 0.8, s: 0.64 }, FALL), f(700, { y: 3.2, s: 0.66 }, OUT), f(860, { y: -0.6, s: 1.03 }), f(960, { s: 0.99 }), f(1150)],
      // Turns over and over while it is in the air.
      disc: [f(0), f(120), ...[-1, 1, -1, 1].map((sy, i) => f(225 + 105 * i, { sy })), f(620, { r: 12 }), f(700, { r: -6 }), f(800, { r: 3 }), f(900), f(1150)],
      fxShine: flash(330, 1150, 0.2),
      ...ripples(540, 1150),
    },
  }),
  logout: () => ({
    total: 1100,
    hits: [{ t: 170, v: 0.5 }, { t: 390, v: 1 }],
    pan: ['arrow', 'x', 0.05],
    tracks: {
      arrow: [f(0, { o: 1 }), f(140, { o: 1, x: 3.6 }, FALL), f(290, { o: 0, x: -5, sx: 1.15 }, 'step-end'), f(760, { o: 0, x: 7, s: 0.8 }, OUT), f(900, { o: 1, x: -1.2 }), f(990, { o: 1, x: 0.4 }), f(1100, { o: 1 })],
      // The gate falls shut behind it, and opens for the next one.
      fxGate: [f(0, { o: 0, sy: 0 }, 'step-end'), f(270, { o: 1, sy: 0 }, FALL), f(390, { o: 1 }), f(640, { o: 1 }), f(750, { o: 1, sy: 0 }, 'step-end'), f(755, { o: 0 }), f(1100, { o: 0 })],
      door: [f(0), f(140, { sx: 0.97 }), f(290), f(390, {}, OUT), f(440, { sx: 0.96, sy: 0.93, r: 1.5 }), f(530, { sy: 1.03, r: -1 }), f(620), f(1100)],
      fxPuff0: puff(220, 1100, -1, -0.6), fxPuff1: puff(270, 1100, -2.6, -1), fxPuff2: puff(320, 1100, -2, -2.6),
    },
  }),
  cart: () => {
    const wheel = [f(0), f(240, {}, OUT), f(285, { sx: 1.12, sy: 0.84 }), f(360), f(410, {}, OUT), f(450, { sx: 1.08, sy: 0.88 }), f(540), f(1150)]
    return {
      total: 1150,
      hits: [{ t: 240, v: 1 }, { t: 410, v: 0.75 }],
      tracks: {
        cart: [f(0), f(120, { x: -0.6 }), f(240), f(560), f(640, { x: -1.6 }), f(780, { x: 3 }), f(900, { x: -0.8 }), f(1000, { x: 0.3 }), f(1150)],
        body: [f(0), f(240, {}, OUT), f(290, { y: 1, r: -2 }), f(370), f(410, {}, OUT), f(455, { y: 0.8, r: 2.6 }), f(550, { r: -0.6 }), f(640, { r: 3 }), f(780, { r: -4 }), f(900, { r: 1.5 }), f(1000), f(1150)],
        wheel0: wheel, wheel1: wheel,
        fxBox: [f(0, { o: 0, y: -4.4 }, 'step-end'), f(90, { o: 0, y: -4.4, r: -24 }, FALL), f(240, { o: 1 }, OUT), f(300, { o: 1, y: 0.8 }), f(390, { o: 1 }), f(640, { o: 1, r: 5 }), f(780, { o: 1, r: -5 }), f(860, { o: 1 }, FALL), f(990, { o: 1, y: 7 }, 'step-end'), f(995, { o: 0 }), f(1150, { o: 0 })],
        fxBall: [f(0, { o: 0, y: -5 }, 'step-end'), f(260, { o: 0, y: -5 }, FALL), f(410, { o: 1 }, OUT), f(490, { o: 1, y: -2.6 }, FALL), f(570, { o: 1 }), f(780, { o: 1, x: -0.8 }), f(860, { o: 1 }, FALL), f(990, { o: 1, y: 5 }, 'step-end'), f(995, { o: 0 }), f(1150, { o: 0 })],
      },
    }
  },
  card: () => {
    const hop = at => [f(0), f(at, {}, OUT), f(at + 80, { y: -1.5 }, FALL), f(at + 160), f(1100)]
    return {
      total: 1100,
      hits: [{ t: 140, v: 0.45 }, { t: 290, v: 1 }],
      pan: ['card', 'x', 0.06],
      tracks: {
        card: [f(0), f(160, { x: -5, s: 0.72, r: -16 }, FALL), f(290, { x: -2.4, s: 0.76, r: 5 }, OUT), f(350, { x: -4, s: 0.73, r: -4 }), f(440, { x: -3.6, s: 0.74 }), f(740, { x: -3.6, s: 0.74 }), f(890, { x: 0.4, s: 1.04 }), f(990, { s: 0.99 }), f(1100)],
        dash0: hop(430), dash1: hop(490),
        fxArc0: pop(290, 690, 1100), fxArc1: pop(360, 660, 1100), fxArc2: pop(430, 630, 1100),
      },
    }
  },
  calendar: () => {
    const day = i => [f(0), f(110, { s: 0 }), f(210 + 72 * i, { s: 0 }, OUT), f(290 + 72 * i, { s: 1.5 }), f(370 + 72 * i), f(1150)]
    return {
      total: 1150,
      hits: [{ t: 140, v: 0.6 }, { t: 290, v: 0.55 }, { t: 435, v: 0.65 }, { t: 640, v: 1 }],
      tracks: {
        calendar: [f(0), f(100, { sy: 0.97 }), f(220, { y: 0.4 }), f(640, {}, OUT), f(690, { sx: 1.02, sy: 0.94 }), f(780, { sy: 1.02 }), f(860), f(1150)],
        // The old page goes up over the rings and down behind the calendar.
        fxPage: [f(0, { o: 0, sy: 0 }, 'step-end'), f(60, { o: 1, sy: 0 }, OUT), f(180, { o: 1 }), f(230, { o: 1 }, FALL), f(340, { o: 1, sy: 0 }, 'step-end'), f(345, { o: 0 }), f(1150, { o: 0 })],
        ...Object.fromEntries([0, 1, 2, 3, 4, 5].map(i => [`day${i}`, day(i)])),
        fxRing: [f(0, { o: 0, d: 1.1 }, 'step-end'), f(600, { o: 1, d: 1 }), f(740, { o: 1, d: 0 }), f(950, { o: 1, d: 0 }), f(1070, { o: 0, d: 0 }), f(1150, { o: 0, d: 0 })],
      },
    }
  },
  image: () => ({
    total: 1150,
    hits: [{ t: 270, v: 0.5 }, { t: 740, v: 1 }],
    tracks: {
      image: [f(0), f(270, {}, OUT), f(320, { sy: 0.96 }), f(420), f(740, {}, OUT), f(800, { sx: 0.98, sy: 1.04 }), f(890, { sy: 0.99 }), f(970), f(1150)],
      // Sunset, a short night, sunrise.
      sun: [f(0), f(90, { y: -0.8 }, FALL), f(270, { y: 10 }), f(600, { y: 10 }, OUT), f(740, { y: -1.2, s: 1.1 }), f(840, { y: 0.4 }), f(920), f(1150)],
      fxStar0: pop(290, 560, 1150, -30), fxStar1: pop(345, 545, 1150, 30),
      fxRays: flash(740, 1150, 0.7),
    },
  }),
  book: () => {
    // Past the spine the cover is seen from behind, so it shows on the other side.
    const cover = [f(130), f(300, { sx: -0.3, q: -14 }), f(370, { sx: -0.2, q: -10 }), f(580, { sx: -0.24, q: -12 }, FALL), f(720)]
    const word = at => [f(0, { o: 0, d: 1.2 }, 'step-end'), f(at, { o: 1, d: 1.2 }, OUT), f(at + 130, { o: 1, d: 0 }), f(630, { o: 1, d: 0 }, 'step-end'), f(690, { o: 0, d: 0 }), f(1050, { o: 0, d: 0 })]
    return {
      total: 1050,
      hits: [{ t: 170, v: 0.45 }, { t: 720, v: 1 }],
      tracks: {
        book: [f(0), f(110, { sx: 0.97 }), f(300, { r: 2 }), f(580, { r: 2 }), f(720, {}, OUT), f(770, { sx: 1.05, sy: 0.95, r: -2 }), f(860, { r: 1 }), f(950, { r: -0.4 }), f(1050)],
        title: [f(0), f(130), f(215, { sx: 0 }), f(660, { sx: 0 }), f(720), f(1050)],
        fxCover: [f(0, { o: 0 }, 'step-end'), ...cover.map(x => ({ ...x, o: 1 })), f(740, { o: 0 }), f(1050, { o: 0 })],
        fxWord0: word(260), fxWord1: word(340), fxWord2: word(420),
      },
    }
  },
  laptop: () => ({
    total: 1100,
    hits: [{ t: 230, v: 1 }, { t: 700, v: 0.6 }],
    tracks: {
      base: [f(0), f(230, {}, OUT), f(280, { y: 0.6, sy: 0.92 }), f(370), f(700, {}, OUT), f(745, { y: 0.4, sy: 0.96 }), f(840), f(1100)],
      lid: [f(0), f(90, { sy: 1.05 }, FALL), f(230, { sy: 0.05 }), f(300, { sy: 0.05 }, OUT), f(440, { sy: 1.08 }), f(520, { sy: 0.98 }), f(600), f(1100)],
      // Switched on: a prompt, then a cursor that blinks.
      fxPrompt: [f(0, { o: 0, d: 1.2 }, 'step-end'), f(480, { o: 1, d: 1.2 }, OUT), f(600, { o: 1, d: 0 }), f(880, { o: 1, d: 0 }), f(990, { o: 0, d: 0 }), f(1100, { o: 0, d: 0 })],
      fxCursor: [f(0, { o: 0 }, 'step-end'), f(700, { o: 1 }, 'step-end'), f(770, { o: 0 }, 'step-end'), f(830, { o: 1 }), f(890, { o: 1 }), f(990, { o: 0 }), f(1100, { o: 0 })],
    },
  }),
  code: () => {
    // The slash stands up straight and is a cursor for a moment.
    const up = { r: -15, sy: 0.72 }
    const bracket = side => [f(0), f(110, { x: -0.8 * side }, OUT), f(250, { x: 2.6 * side }), f(330, { x: 2.1 * side }), f(600, { x: 2.3 * side }), f(650, { x: 2.8 * side }, FALL), f(740, { x: -0.9 * side }, OUT), f(820, { x: 0.5 * side }), f(910, { x: -0.2 * side }), f(1050)]
    return {
      total: 1050,
      hits: [{ t: 240, v: 0.5 }, { t: 740, v: 1 }],
      tracks: {
        left: bracket(-1),
        right: bracket(1),
        slash: [f(0, { o: 1 }), f(110, { r: 6, o: 1 }, FALL), f(240, { ...up, o: 1 }, 'step-end'), f(340, { ...up, o: 0 }, 'step-end'), f(430, { ...up, o: 1 }, 'step-end'), f(530, { ...up, o: 0 }, 'step-end'), f(580, { ...up, o: 1 }), f(630, { ...up, o: 1 }, FALL), f(740, { r: 5, sy: 1.06, o: 1 }, OUT), f(820, { r: -3, o: 1 }), f(910, { r: 1, o: 1 }), f(1050, { o: 1 })],
        fxSnap: flash(740, 1050, 0.85),
      },
    }
  },
  brain: () => ({
    total: 1100,
    hits: [{ t: 170, v: 0.6 }, { t: 340, v: 0.7 }, { t: 540, v: 1 }],
    tracks: {
      // Left thinks, right thinks, and together they have it.
      left: [f(0), f(80, { s: 0.96 }, OUT), f(170, { s: 1.07, r: -2 }), f(290, { s: 0.99 }), f(420, { s: 0.93 }, FALL), f(540, { s: 1.06, r: -3 }, OUT), f(650, { s: 0.88 }), f(860, { s: 0.88 }), f(990, { s: 1.02 }), f(1100)],
      right: [f(0), f(170), f(250, { s: 0.96 }, OUT), f(340, { s: 1.07, r: 2 }), f(420, { s: 0.93 }, FALL), f(540, { s: 1.06, r: 3 }, OUT), f(650, { s: 0.88 }), f(860, { s: 0.88 }), f(990, { s: 1.02 }), f(1100)],
      fxIdea: pop(540, 880, 1100, 30),
      fxShine: flash(600, 1100, 0.6),
    },
  }),
  bot: () => ({
    total: 1100,
    hits: [{ t: 180, v: 0.6 }, { t: 420, v: 0.6 }, { t: 640, v: 1 }],
    tracks: {
      head: [f(0), f(180), f(330, { r: -5 }), f(500, { r: -5 }, SOFT), f(640, { y: 1, sy: 0.95 }, OUT), f(740, { y: -0.8, r: 2 }), f(850, { r: -1 }), f(950, { r: 0.4 }), f(1100)],
      antenna: [f(0), f(90, { r: -12 }), f(180, { r: 14 }), f(270, { r: -9 }), f(360, { r: 6 }), f(450, { r: -3 }), f(560), f(1100)],
      eyes: [f(0), f(370, {}, FALL), f(420, { sy: 0.08 }), f(460, { sy: 0.08 }, OUT), f(540, { sy: 1.15 }), f(640), f(1100)],
      mouth: [f(0), f(560), f(640, { sx: 1.25, sy: 1.5 }, OUT), f(820, { sx: 1.2, sy: 1.35 }), f(960), f(1100)],
      fxNear: wave([180], 1100, 1).map(({ x, ...pose }) => pose),
      fxFar: wave([250], 1100, 1).map(({ x, ...pose }) => pose),
    },
  }),
  target: () => ({
    total: 1050,
    hits: [{ t: 320, v: 0.45 }, { t: 600, v: 1 }],
    tracks: {
      ring: [f(0), f(110, { s: 1.04 }), f(480, { s: 1.06 }, FALL), f(600, { s: 0.92 }, OUT), f(690, { s: 1.03 }), f(790, { s: 0.99 }), f(890), f(1050)],
      // Looks in two wrong places first.
      cross: [f(0), f(170, { x: 3.2, y: -2.6 }), f(230, { x: 3.2, y: -2.6 }), f(320, { x: -2.8, y: 2.2 }), f(420, { x: -2.8, y: 2.2 }), f(540, { s: 1.5 }, FALL), f(600, { s: 0.9 }, OUT), f(700, { s: 1.15 }), f(800), f(1050)],
      up: [f(0), f(480, { y: -1.4 }, FALL), f(600, { y: 2 }, OUT), f(740, { y: 1.6 }), f(900), f(1050)],
      down: [f(0), f(480, { y: 1.4 }, FALL), f(600, { y: -2 }, OUT), f(740, { y: -1.6 }), f(900), f(1050)],
      left: [f(0), f(480, { x: -1.4 }, FALL), f(600, { x: 2 }, OUT), f(740, { x: 1.6 }), f(900), f(1050)],
      right: [f(0), f(480, { x: 1.4 }, FALL), f(600, { x: -2 }, OUT), f(740, { x: -1.6 }), f(900), f(1050)],
      fxLock: flash(600, 1050, 0.85),
    },
  }),
  dumbbell: () => {
    // The bar bends: the weights are late on the way up and on the way down.
    const weight = side => [f(0), f(90), f(190, { r: 9 * side }), f(270, { r: -3 * side }, FALL), f(360, { r: -5 * side }, OUT), f(420, { r: 3 * side }), f(480), f(590, { r: 13 * side }), f(680, { r: -4 * side }, FALL), f(760, { r: -7 * side }, OUT), f(840, { r: 5 * side }), f(940, { r: -2 * side }), f(1040), f(1200)]
    return {
      total: 1200,
      hits: [{ t: 360, v: 0.5 }, { t: 760, v: 1 }],
      tracks: {
        all: [f(0), f(90, { y: 0.8 }, OUT), f(240, { y: -4 }, FALL), f(360, { y: 1 }, OUT), f(420, { y: 0.4 }), f(480, { y: 1 }, OUT), f(630, { y: -7 }, FALL), f(760, { y: 1.2 }, OUT), f(850, { y: -0.8 }, FALL), f(930, { y: 0.2 }), f(1200)],
        left: weight(-1),
        right: weight(1),
        fxPuff0: puff(760, 1200, -2.5, -1.5),
        fxPuff1: puff(760, 1200, 2.5, -1.5),
      },
    }
  },
  medal: () => ({
    total: 1100,
    hits: [{ t: 330, v: 1 }, { t: 500, v: 0.55 }, { t: 650, v: 0.3 }],
    tracks: {
      ribbon: [f(0), f(110, { sy: 0.9 }, OUT), f(330, {}, OUT), f(390, { sy: 1.06 }), f(490), f(1100)],
      // Turns over on its ribbon and back, then hangs and swings.
      medal: [f(0), f(110, { y: -0.8 }), f(220, { sx: -1, y: -0.4 }), f(330, {}, OUT), ...settle(330, 1060, 'r', [9, -7, 4.5, -2.5, 1]), f(1100)],
      star: [f(0), f(330, {}, OUT), f(430, { s: 1.35 }), f(560, { s: 0.94 }), f(680, { s: 1.03 }), f(800), f(1100)],
      fxLeft: flash(500, 1100, 0.2),
      fxRight: flash(650, 1100, 0.2),
    },
  }),
  bulb: () => ({
    total: 1100,
    hits: [{ t: 150, v: 0.45 }, { t: 470, v: 1 }],
    tracks: {
      bulb: [f(0), f(150, { r: -4 }), f(300, { r: 3 }), f(400, { sy: 0.95 }, FALL), f(470, { s: 1.04 }, OUT), f(570, { s: 1.07 }), f(780, { s: 1.03 }), f(900), f(1100)],
      wire: [f(0), f(400, { s: 0.8 }), f(470, { s: 1.35 }, OUT), f(620, { s: 1.1 }), f(780, { s: 1.15 }), f(900), f(1100)],
      // One try that goes out again, then it stays on.
      fxTry: flash(150, 1100, 0.85),
      fxLight: [f(0, { o: 0, s: 0.75 }, 'step-end'), f(470, { o: 1, s: 0.75 }, OUT), f(570, { o: 1, s: 1.06 }), f(680, { o: 1, s: 0.98 }), f(800, { o: 1 }), f(950, { o: 0, s: 0.9 }), f(1100, { o: 0 })],
    },
  }),
  sparkles: () => ({
    total: 1050,
    step: 90, // four points
    hits: [{ t: 290, v: 1 }, { t: 450, v: 0.6 }, { t: 610, v: 0.35 }],
    tracks: {
      big: [f(0), f(170, { s: 0.35, r: -20 }, FALL), f(290, { s: 1.1, r: 75 }, OUT), f(420, { s: 0.95, r: 95 }), f(540, { s: 1.03, r: 88 }), f(680, { r: 90 }), f(1050, { r: 90 })],
      small: [f(0), f(130, { s: 1.2 }), f(330, { s: 0.2, r: -20 }, FALL), f(450, { s: 1.35, r: 75 }, OUT), f(580, { s: 0.92, r: 95 }), f(720, { s: 1.04, r: 90 }), f(840, { r: 90 }), f(1050, { r: 90 })],
      fxThird: pop(610, 860, 1050, 45),
    },
  }),
  sun: () => {
    const beam = (from, at) => [f(0), f(from, { s: 1.03 }), f(from + 130, { s: 0.5 }), f(at - 90, { s: 0.5 }, OUT), f(at, { s: 1.14 }), f(at + 110, { s: 0.96 }), f(at + 210), f(1050)]
    return {
      total: 1050,
      step: 90, // the slanted rays are lighter in the tonal style, so an eighth of a turn would not fit
      hits: [{ t: 380, v: 0.6 }, { t: 520, v: 0.75 }, { t: 680, v: 1 }],
      tracks: {
        // The rays hide behind the sun and shoot out again, first four, then the others.
        disc: [f(0), f(180, { s: 0.88 }), f(290, { s: 0.88 }), f(380, { s: 1.04 }), f(440, { s: 0.98 }), f(520, { s: 1.08 }), f(590, { s: 1 }), f(680, { s: 1.14 }, OUT), f(790, { s: 0.97 }), f(890, { s: 1.01 }), f(1050)],
        rays: [f(0), f(560, { r: 0 }), f(640, { r: -8 }), f(820, { r: 95 }), f(930, { r: 88 }), f(1050, { r: 90 })],
        beams0: beam(60, 380),
        beams1: beam(120, 520),
      },
    }
  },
  moon: () => ({
    total: 1150,
    hits: [{ t: 260, v: 1 }, { t: 560, v: 0.8 }],
    tracks: {
      // Rocks like a cradle.
      moon: [f(0), f(130, { r: 8 }), f(260, { r: -13 }), f(410, { r: 9 }), f(560, { r: -7 }), f(700, { r: 4 }), f(840, { r: -2 }), f(970, { r: 0.8 }), f(1150)],
      fxSnore0: puff(260, 1150, 1.2, -3), fxSnore1: puff(430, 1150, 1.6, -3.4), fxSnore2: puff(610, 1150, 2, -3.8),
    },
  }),
  headphones: () => {
    const cup = side => [f(0), f(110, { x: -1 * side }, FALL), f(210, { x: 1 * side, s: 1.05 }, OUT), f(320, { x: -0.5 * side }), f(430, { x: -1 * side }, FALL), f(530, { x: 1 * side, s: 1.05 }, OUT), f(640, { x: -0.4 * side }), f(760), f(1100)]
    return {
      total: 1100,
      hits: [{ t: 210, v: 1 }, { t: 530, v: 0.85 }],
      tracks: {
        all: [f(0), f(110, { y: -0.6 }, FALL), f(210, { y: 0.8, r: -4 }, OUT), f(430, { y: -0.6, r: -1 }, FALL), f(530, { y: 0.8, r: 4 }, OUT), f(700, { r: -1.5 }), f(830, { r: 0.6 }), f(960), f(1100)],
        band: [f(0), f(210, {}, OUT), f(260, { sy: 0.95 }), f(370), f(530, {}, OUT), f(580, { sy: 0.95 }), f(690), f(1100)],
        left: cup(1),
        right: cup(-1),
        fxNote0: puff(210, 1100, -3, -5), fxNote1: puff(530, 1100, 3, -5),
      },
    }
  },
  database: () => {
    const lid = [f(100), f(210, { y: -1.4, r: -29 }), f(290, { y: -1.2, r: -26 }), f(430, { y: -1.2, r: -27 }, FALL), f(560, {}, OUT), f(620, { y: 0.5 }), f(700)]
    const layer = at => [f(0), f(at, {}, OUT), f(at + 60, { y: 0.9 }), f(at + 160, { y: -0.3 }), f(at + 250), f(1050)]
    return {
      total: 1050,
      hits: [{ t: 380, v: 0.5 }, { t: 560, v: 1 }],
      tracks: {
        stack: [f(0), f(380, {}, OUT), f(425, { sy: 0.97 }), f(500), f(560, {}, OUT), f(615, { sx: 1.04, sy: 0.93 }), f(720, { sy: 1.02 }), f(820), f(1050)],
        // The solid lid swings up. The outline keeps its rim and lifts a copy.
        lid: [f(0), ...lid, f(1050)],
        fxLid: [f(0, { o: 0 }, 'step-end'), ...lid.slice(0, -1).map(x => ({ ...x, o: 1 })), f(640, { o: 0 }), f(1050, { o: 0 })],
        fxRecord: [f(0, { o: 0, x: 13, y: -3 }, 'step-end'), f(130, { o: 1, x: 13, y: -3 }, OUT), f(270, { o: 1, x: 4.5, y: -4.6 }, FALL), f(380, { o: 1 }, 'step-end'), f(400, { o: 0 }), f(1050, { o: 0 })],
        middle: layer(590),
        low: layer(640),
      },
    }
  },
  left: () => {
    // The shaft is a rubber band between its end and the head.
    const pull = [[0, 0, 1], [110, 1.2, 1.15, OUT], [230, -3.2, 0.72], [290, -3.4, 0.68, FALL], [360, 0, 1, OUT], [410, 1.9, 1.35], [500, -1, 0.9], [600, 0.5, 1.06], [710, -0.2, 1], [900, 0, 1]]
    return {
      total: 900,
      hits: [{ t: 150, v: 0.45 }, { t: 360, v: 1 }],
      pan: ['head', 'x', 0.08],
      tracks: {
        head: pull.map(([t, x, , e]) => f(t, { x }, e)),
        shaft: pull.map(([t, x, sy, e]) => f(t, { sx: 1 - x / 16, sy }, e)),
      },
    }
  },
  next: () => flick(1),
  prev: () => flick(-1),
  up: () => {
    // Folds from below: every line takes the next one along.
    const item = i => [f(0, { o: 0, y: -1.5, sx: 0.3 }, 'step-end'), f(140 + 25 * i, { o: 1, y: -1.5, sx: 0.3 }, OUT), f(240 + 25 * i, { o: 1 }), ...[2, 1, 0].filter(k => k <= i).map((k, n) => f(330 + 57 * (2 - k), { o: 1, y: -4.2 * n }, 'linear')), f(500, { o: 1, y: -4.2 * (i + 1) }, 'step-end'), f(505, { o: 0, y: -4 }), f(950, { o: 0 })]
    return {
      total: 950,
      hits: [{ t: 150, v: 0.45 }, { t: 500, v: 1 }],
      tracks: {
        arrow: [f(0), f(70, { y: 1, sy: 0.9 }, OUT), f(170, { y: -6.6 }), f(260, { y: -6 }), f(500, { y: -6 }, OUT), f(550, { y: -8, sy: 1.12 }), f(680, { y: 0.9 }), f(770, { y: -0.3 }), f(850), f(950)],
        fxItem0: item(0), fxItem1: item(1), fxItem2: item(2),
      },
    }
  },
  delivery: () => ({
    total: 950,
    hits: [{ t: 350, v: 1 }, { t: 520, v: 0.35 }],
    tracks: {
      // A bump throws the box up.
      truck: [f(0), f(110, { r: 5, y: 0.3 }, OUT), f(190, { r: -7 }), f(290, { r: -1 }), f(350, {}, OUT), f(405, { r: 4, y: 0.5 }), f(510, { r: -1.6 }), f(620, { r: 0.6 }), f(720), f(950)],
      box: [f(0), f(140, {}, OUT), f(245, { y: -4.2, r: -9 }, FALL), f(350, {}, OUT), f(395, { sx: 1.04, sy: 0.92 }), f(450, { y: -1.1, r: 2 }, FALL), f(520, {}, OUT), f(560, { sy: 0.97 }), f(640), f(950)],
      fxPuff0: puff(350, 950, -2.6, -1.4), fxPuff1: puff(350, 950, 2.4, -1),
    },
  }),
  globe: () => {
    const edge = { x: 8.6, sx: 0.25 }
    const back = { x: -8.6, sx: 0.25 }
    return {
      total: 1000,
      hits: [130, 230, 330, 450].map((t, i) => ({ t, v: [0.5, 0.58, 0.66, 1][i] })),
      tracks: {
        globe: [f(0), f(90, { r: -6, s: 0.97 }), f(330, { r: 6 }), f(450, { r: 9 }, OUT), f(560, { r: -4 }), f(680, { r: 2 }), f(790), f(1000)],
        // Out on the right, in again on the left, a little too far and back into the notch.
        land: [f(0, { o: 1 }), f(80, { o: 1, x: -1 }, FALL), f(180, { o: 1, ...edge }, 'step-end'), f(190, { o: 0, ...back }, 'step-end'), f(330, { o: 1, ...back }, OUT), f(450, { o: 1, x: 2, sx: 0.95 }, OUT), f(520, { o: 1 }), f(1000, { o: 1 })],
        fxLand: [f(0, { o: 0, ...back }, 'step-end'), f(140, { o: 1, ...back }, 'linear'), f(230, { o: 1 }, 'linear'), f(320, { o: 1, ...edge }, 'step-end'), f(330, { o: 0, ...edge }), f(1000, { o: 0, ...edge })],
      },
    }
  },
  verified: () => ({
    total: 950,
    hits: [{ t: 110, v: 0.4 }, { t: 300, v: 1 }],
    tracks: {
      badge: [f(0), f(120, { s: 0.94 }), f(300, { s: 0.94 }, OUT), f(350, { s: 0.85, r: 5 }), f(460, { s: 1.05, r: -3 }), f(570, { s: 0.98, r: 1.5 }), f(690), f(950)],
      tick: [f(0), f(120, { s: 1.22, r: -8 }), f(190, { s: 1.3, r: -10 }, FALL), f(300, { s: 0.88 }, OUT), f(390, { s: 1.12 }), f(490, { s: 0.97 }), f(590), f(950)],
      fxRing: [f(0, { o: 0 }, 'step-end'), f(300, { o: 1, s: 1.05 }, OUT), f(390, { o: 0.9, s: 1.28 }), f(540, { o: 0, s: 1.38 }), f(950, { o: 0 })],
    },
  }),
  smile: () => ({
    total: 950,
    hits: [{ t: 230, v: 1 }, { t: 410, v: 0.55 }],
    tracks: {
      face: [f(0), f(120, { y: 0.4, r: 4, sy: 0.95 }, OUT), f(230, { y: -1.4, r: -7 }), f(320, { r: -4, sy: 0.97 }, OUT), f(410, { y: -1.1, r: -7 }), f(530, { r: -3 }), f(640, { r: 1.5 }), f(760), f(950)],
      eyes: [f(0), f(150), f(230, { sy: 0.35, y: -0.7 }), f(560, { sy: 0.35, y: -0.7 }), f(660, { sy: 1.1 }), f(740), f(950)],
      mouth: [f(0, { o: 1 }), f(120, { o: 1, sx: 0.9 }), f(200, { o: 1, sx: 1.2 }, 'step-end'), f(205, { o: 0, sx: 1.2 }, 'step-end'), f(620, { o: 1, sx: 1.2 }, OUT), f(720, { o: 1 }), f(950, { o: 1 })],
      fxLaugh: [f(0, { o: 0, sy: 0.2 }, 'step-end'), f(200, { o: 1, sy: 0.2 }, OUT), f(260, { o: 1, sy: 1.1 }), f(340, { o: 1, sy: 0.7 }, OUT), f(420, { o: 1, sy: 1.1 }), f(540, { o: 1 }), f(620, { o: 1, sy: 0.2 }, 'step-end'), f(625, { o: 0, sy: 0.2 }), f(950, { o: 0 })],
    },
  }),
  dots: () => {
    const hit = [f(300, {}, OUT), f(330, { sx: 0.84 }), f(400), f(560, {}, OUT), f(590, { sx: 0.9 }), f(660)]
    return {
      total: 1000,
      hits: [{ t: 300, v: 1 }, { t: 560, v: 0.45 }, { t: 730, v: 0.2 }],
      pan: ['dot2', 'r', -0.015],
      tracks: {
        // Newton's cradle. The dots move together first, or they could not touch.
        dot0: [f(0), f(170, { r: 27 }, FALL), f(300, { x: 3 }), f(560, { x: 3 }, OUT), f(645, { x: 3, r: 9 }, FALL), f(730, { x: 3 }), f(850, { x: -0.4 }), f(930), f(1000)],
        dot1: [f(0), ...hit, f(1000)],
        // The outlined dots are larger, so they shrink to touch at the same distance.
        fit: [f(0), f(150, { s: 0.71 }), f(730, { s: 0.71 }), f(850, { s: 1.03 }), f(930), f(1000)],
        dot2: [f(0), f(150, { x: -3 }), f(300, { x: -3 }, OUT), f(430, { x: -3, r: -30 }, FALL), f(560, { x: -3 }), f(730, { x: -3 }), f(850, { x: 0.4 }), f(930), f(1000)],
      },
    }
  },
  filter: () => {
    const ball = at => [f(0, { o: 0, y: -8 }), f(at - 140, { o: 0, y: -8 }), f(at - 100, { o: 1, y: -7.6 }, FALL), f(at, { o: 1 }, 'step-end'), f(at + 10, { o: 0 }), f(1000, { o: 0 })]
    return {
      total: 1000,
      hits: [150, 250, 350, 600].map((t, i) => ({ t, v: [0.5, 0.58, 0.66, 1][i] })),
      tracks: {
        funnel: [f(0), f(150, {}, OUT), f(185, { y: 0.6, r: -2.5 }), f(250, {}, OUT), f(285, { y: 0.6, r: 2.5 }), f(350, {}, OUT), f(390, { y: 0.7, sx: 1.04, sy: 0.95 }), f(490, { sx: 0.94, sy: 1.04 }, OUT), f(580, { sx: 1.02, sy: 0.97 }), f(680), f(1000)],
        fxBall0: ball(150), fxBall1: ball(250), fxBall2: ball(350),
        // Only one comes through.
        fxDrop: [f(0, { o: 0 }, 'step-end'), f(470, { o: 1 }, FALL), f(600, { o: 1, y: 8 }, OUT), f(690, { o: 1, y: 6.2 }, FALL), f(770, { o: 1, y: 8 }), f(880, { o: 0, y: 8, s: 0.4 }), f(1000, { o: 0 })],
      },
    }
  },
  dashboard: () => {
    // Two tiles look the same, so each can stay where the other was. The step back to rest is not seen.
    const swap = (side, late) => {
      const there = { x: 11 * side, y: 11 * side }
      return [f(0), f(70 + late / 2, { s: 1.05 }), f(150 + late, { x: 1.6 * side, y: 1.2 * side, s: 0.55 }, 'linear'), f(240 + late, { x: 8.3 * side, y: 2.7 * side, s: 0.48 }, 'linear'), f(380 + late, there, OUT), f(425 + late, { ...there, s: 0.9 }), f(520 + late, { ...there, s: 1.04 }), f(620 + late, there), f(710, there, 'step-end'), f(720), f(950)]
    }
    const aside = side => [f(0), f(50), f(180, { x: 2.2 * side, y: -2.2 * side, s: 0.5 }), f(390, { x: 2.2 * side, y: -2.2 * side, s: 0.5 }, OUT), f(520, { s: 1.04 }), f(620), f(950)]
    return { total: 950, hits: [{ t: 380, v: 1 }, { t: 440, v: 0.5 }], tracks: { tile0: swap(1, 0), tile3: swap(-1, 60), tile1: aside(1), tile2: aside(-1) } }
  },
  list: () => {
    // How much of the long line is missing after each key. At rest it is as long as the short line.
    const keys = [0.6875, 0.46, 0.23, 0]
    const typed = pose => [f(75, pose(keys[0])), ...[150, 240, 330].flatMap((t, i) => [f(t - 35, pose(keys[i]), OUT), f(t, pose(keys[i + 1]))]), f(520, pose(0), FALL)]
    const jolt = at => [f(0), f(at, {}, OUT), f(at + 50, { x: -1.3 }), f(at + 150, { x: 0.4 }), f(at + 240), f(1000)]
    const end = d => ({ x: 16 * (keys[0] - d) })
    return {
      total: 1000,
      hits: [150, 240, 330, 620].map((t, i) => ({ t, v: [0.5, 0.58, 0.66, 1][i] })),
      pan: ['fxCursor', 'x', 0.03],
      tracks: {
        top: jolt(620), middle: jolt(640),
        bottom: [f(0, { o: 1 }, 'step-end'), f(75, { o: 0 }, 'step-end'), f(700, { o: 1 }), f(1000, { o: 1 })],
        fxType: [f(0, { o: 0, d: keys[0] }, 'step-end'), ...typed(d => ({ o: 1, d })), f(620, { o: 1, d: keys[0] }, OUT), f(660, { o: 1, d: 0.76 }), f(700, { o: 1, d: keys[0] }, 'step-end'), f(705, { o: 0, d: keys[0] }), f(1000, { o: 0, d: keys[0] })],
        fxCursor: [f(0, { o: 0 }, 'step-end'), ...typed(d => ({ o: 1, ...end(d) })), f(620, { o: 1 }, OUT), f(720, { o: 0, sy: 0.3 }), f(1000, { o: 0 })],
      },
    }
  },
  copy: () => {
    const fall = [f(0, { o: 0, x: 2.5, y: -7, r: 13, s: 0.9 }), f(60, { o: 0, x: 2.5, y: -7, r: 13, s: 0.9 }), f(170, { o: 1, x: 2, y: -6.4, r: 11, s: 0.92 }, FALL), f(330, { o: 1 })]
    return {
      total: 900,
      hits: [{ t: 330, v: 1 }],
      tracks: {
        pile: [f(0), f(130, { y: 0.4, sy: 0.97 }), f(330, {}, OUT), f(385, { sx: 1.03, sy: 0.91 }), f(490, { sy: 1.025 }), f(600), f(900)],
        back: [f(0), f(330, {}, OUT), f(410, { x: -1.1, y: -0.9 }), f(560, { x: 0.3, y: 0.2 }), f(670), f(900)],
        // The gap closes while the new sheet lies on the old one, then nobody sees the new one go.
        fxGap: [...fall, f(420, { o: 1 }), f(600, { o: 0 }), f(900, { o: 0 })],
        fxSheet: [...fall, f(630, { o: 1 }, 'step-end'), f(640, { o: 0 }), f(900, { o: 0 })],
      },
    }
  },
  login: () => ({
    total: 1050,
    hits: [{ t: 260, v: 0.45 }, { t: 390, v: 1 }],
    pan: ['arrow', 'x', 0.05],
    tracks: {
      arrow: [f(0, { o: 1 }), f(130, { o: 1, x: -3.2 }, FALL), f(260, { o: 1, x: 3.4, sx: 1.08 }, 'linear'), f(310, { o: 0, x: 6, s: 0.6 }, 'step-end'), f(650, { o: 0, x: -4 }, OUT), f(800, { o: 1, x: 0.9 }), f(890, { o: 1, x: -0.3 }), f(960, { o: 1 }), f(1050, { o: 1 })],
      // The door closes from both sides as soon as the arrow is in.
      fxGate: [f(0, { o: 0, sy: 0 }, 'step-end'), f(280, { o: 1, sy: 0 }, FALL), f(390, { o: 1 }), f(570, { o: 1 }), f(660, { o: 1, sy: 0 }, 'step-end'), f(665, { o: 0, sy: 0 }), f(1050, { o: 0 })],
      door: [f(0), f(260, {}, OUT), f(310, { x: 0.9 }), f(390, {}, OUT), f(440, { x: 1.2, sx: 0.96, sy: 0.96 }), f(550, { x: -0.4, sy: 1.02 }), f(650), f(1050)],
      fxIn: flash(390, 1050, 0.6),
    },
  }),
  send: () => {
    const c = 3.1 // a circle with a radius of 4.4
    // One turn to the left, always nose first.
    const loop = Array.from({ length: 9 }, (_, i) => {
      const a = (i * Math.PI) / 4
      return f(220 + 50 * i, { x: c * (Math.cos(a) + Math.sin(a) - 1), y: c * (Math.cos(a) - Math.sin(a) - 1), r: -45 * i, s: 0.64 }, 'linear')
    })
    return {
      total: 1050,
      step: 360,
      hits: [{ t: 220, v: 0.6 }, { t: 740, v: 1 }],
      pan: ['plane', 'x', 0.05],
      tracks: {
        plane: [f(0), f(130, { x: -1.6, y: 1.6, r: 5, s: 0.9 }, FALL), ...loop.slice(0, -1), { ...loop[8], e: OUT }, f(680, { r: -360, s: 1.1 }, FALL), f(740, { r: -360 }, OUT), f(790, { r: -360, s: 0.93 }), f(890, { r: -360, s: 1.02 }), f(1050, { r: -360 })],
      },
    }
  },
  share: () => {
    const pulse = way => {
      const there = { x: 10, y: 6.5 * way }
      return [f(0, { o: 0, s: 0.2 }, 'step-end'), f(100, { o: 1, s: 0.2 }, OUT), f(150, { o: 1 }, FALL), f(330, { o: 1, ...there }, OUT), f(400, { o: 1, x: 10.9, y: 7.1 * way, s: 1.4 }), f(620, { o: 0, ...there, s: 0.3 }), f(950, { o: 0 })]
    }
    const end = way => [f(0), f(330, {}, OUT), f(395, { x: 0.9, y: 0.6 * way, s: 1.32 }), f(500, { s: 0.92 }), f(600, { s: 1.04 }), f(700), f(950)]
    return {
      total: 950,
      hits: [{ t: 150, v: 0.5 }, { t: 330, v: 1 }],
      pan: ['fxPulse0', 'x', 0.05],
      tracks: {
        start: [f(0), f(100, { s: 0.82 }, OUT), f(160, { s: 1.22 }), f(270, { s: 0.94 }), f(370), f(950)],
        end0: end(-1), end1: end(1), fxPulse0: pulse(-1), fxPulse1: pulse(1),
      },
    }
  },
  external: () => {
    const out = (t, d, e, s = 1) => f(t, { x: d, y: -d, s }, e)
    return {
      total: 1000,
      hits: [{ t: 240, v: 0.5 }, { t: 570, v: 1 }],
      pan: ['arrow', 'x', 0.05],
      tracks: {
        arrow: [f(0), out(130, -1.8, FALL, 0.92), out(240, 5, OUT), out(360, 9.6), out(430, 9.4, FALL), f(570, {}, OUT), out(620, -1.1), out(720, 0.4), f(800), f(1000)],
        box: [f(0), out(130, -0.4), f(240, {}, OUT), out(290, 0.9, undefined, 0.96), f(400), f(570, {}, OUT), out(620, -1.2, undefined, 0.95), out(730, 0.3), f(820), f(1000)],
      },
    }
  },
  school: () => ({
    total: 1000,
    step: 360,
    hits: [{ t: 390, v: 1 }, { t: 550, v: 0.4 }],
    tracks: {
      cap: [f(0), f(110, { y: 1, sx: 1.03, sy: 0.9 }, OUT), f(260, { y: -6, r: 210, s: 0.74 }, FALL), f(390, { r: 360 }, OUT), f(440, { r: 360, y: 1, sx: 1.06, sy: 0.88 }), f(490, { r: 360, y: -1.2 }, FALL), f(550, { r: 360 }), f(1000, { r: 360 })],
      // The board and the tassel are late.
      board: [f(0), f(390, {}, OUT), f(470, { y: -1.5, r: -3 }, FALL), f(570, { y: 0.4 }), f(660), f(1000)],
      tassel: [f(0), f(130, { r: -12 }), f(280, { r: 38 }), f(410, { r: -34 }), ...settle(410, 960, 'r', [24, -15, 8, -3]), f(1000)],
    },
  }),
  bag: () => ({
    total: 950,
    hits: [{ t: 120, v: 0.4 }, { t: 400, v: 1 }],
    tracks: {
      // Picked up by its handle, swings once and is put down.
      bag: [f(0), f(120), f(250, { y: -3.4, r: 6 }), f(310, { y: -3.4, r: -3 }, FALL), f(400), f(950)],
      handle: [f(0), f(120, { sy: 1.3 }), f(250, { y: -0.48, sy: 1.1 }), f(400, { sy: 1.15 }, OUT), f(455, { y: 1.76, sy: 0.55 }), f(570, { y: -0.4, sy: 1.14 }), f(680, { sy: 0.96 }), f(780), f(950)],
      body: [f(0), f(120), f(250, { sx: 0.97, sy: 1.03 }), f(400, {}, OUT), f(455, { sx: 1.06, sy: 0.89 }), f(570, { sx: 0.99, sy: 1.025 }), f(680), f(950)],
    },
  }),
  history: () => {
    const ticks = [150, 240, 330]
    return {
      total: 1000,
      step: 360,
      hits: [...ticks, 530].map((t, i) => ({ t, v: [0.5, 0.58, 0.66, 1][i] })),
      tracks: {
        // Wound up against a spring that lets go at the end.
        ring: [f(0), f(60, { r: 4 }, FALL), ...ticks.flatMap((t, i) => [f(t, { r: -28 * (i + 1) - 5 }, OUT), f(t + 45, { r: -28 * (i + 1) }, FALL)]), f(430, { r: -90 }, FALL), f(530, {}, OUT), f(590, { r: 14 }), f(700, { r: -5 }), f(800, { r: 1.6 }), f(1000)],
        minute: [f(0), f(60, { r: 9 }, FALL), ...ticks.flatMap((t, i) => [f(t, { r: -120 * (i + 1) - 8 }, OUT), f(t + 45, { r: -120 * (i + 1) }, FALL)]), f(530, { r: -360 }, OUT), f(590, { r: -346 }), f(700, { r: -365 }), f(800, { r: -360 }), f(1000, { r: -360 })],
        hour: [f(0), f(150, {}, OUT), f(200, { r: -20 }), f(240, { r: -20 }, OUT), f(290, { r: -40 }), f(330, { r: -40 }, OUT), f(380, { r: -60 }), f(430, { r: -60 }, FALL), f(530, {}, OUT), f(590, { r: 9 }), f(700, { r: -3 }), f(800), f(1000)],
      },
    }
  },
  userPlus: () => ({
    total: 950,
    hits: [{ t: 130, v: 0.4 }, { t: 360, v: 1 }],
    tracks: {
      badge: [f(0), f(90, { s: 0.86 }, OUT), f(210, { x: 4.6, y: -4, r: 11 }), f(260, { x: 4.8, y: -4.2, r: 13 }, FALL), f(360, {}, OUT), f(420, { s: 1.16, r: -8 }), f(520, { s: 0.95, r: 4 }), f(620), f(950)],
      person: [f(0), f(210, { x: -0.5, r: -2 }), f(360, {}, OUT), f(415, { x: -1, sx: 0.97, sy: 0.97 }), f(530, { x: 0.3 }), f(630), f(950)],
      head: [f(0), f(210, { x: 0.8, r: 8 }), f(360, {}, OUT), f(430, { y: 1.3 }), f(540, { y: -0.6 }), f(650, { y: 0.2 }), f(740), f(950)],
      fxSnap: flash(360, 950, 0.75),
    },
  }),
  shield: () => ({
    total: 950,
    hits: [{ t: 300, v: 1 }],
    pan: ['fxBall', 'x', 0.12],
    tracks: {
      shield: [f(0), f(150, { r: -3, sx: 1.02 }), f(300, { r: -2 }, OUT), f(355, { x: 1.4, r: 6, sx: 0.95 }), f(470, { x: -0.4, r: -3 }), f(590, { r: 1.5 }), f(700), f(950)],
      tick: [f(0), f(300, {}, OUT), f(370, { x: 0.8, s: 1.2 }), f(490, { x: -0.3, s: 0.95 }), f(600), f(950)],
      fxBall: [f(0, { o: 0, x: -3.6, y: -8 }), f(80, { o: 0, x: -3.6, y: -8 }), f(130, { o: 1, x: -3.5, y: -7.6 }, FALL), f(300, { o: 1 }, OUT), f(330, { o: 1, x: -0.4, sx: 0.85 }, OUT), f(430, { o: 1, x: -2.6, y: -3 }, FALL), f(640, { o: 0, x: -3.8, y: 9 }), f(950, { o: 0 })],
      fxHit: flash(300, 950, 0.6),
    },
  }),
  link: () => {
    const half = sign => {
      const slide = (t, d, r = 0, e) => f(t, { x: sign * d, y: -sign * d, r: sign * r }, e)
      return [f(0), slide(130, -1.7), slide(200, -1.7, 0, FALL), slide(320, 1.7, 0, OUT), slide(360, 1.2, 4), slide(410, 1.6, -3), slide(460, 1.4, 2), slide(520, 1.5, -1), slide(600, 1.5), slide(760, -0.5), slide(860, 0.2), f(950)]
    }
    return { total: 950, hits: [{ t: 130, v: 0.4 }, { t: 320, v: 1 }], tracks: { upper: half(1), lower: half(-1), fxPull: flash(320, 950, 0.8) } }
  },
  building: () => {
    const [first, second, third] = [190, 300, 420]
    const light = at => [f(0, { d: 0 }), f(90, { d: 1.1 }), f(at - 40, { d: 1.1 }, OUT), f(at + 60, { d: 0 }), f(950, { d: 0 })]
    const more = at => [f(0, { o: 0 }, 'step-end'), f(at, { o: 1, s: 0.4 }, OUT), f(at + 90, { o: 1, s: 1.15 }), f(at + 160, { o: 1 }), f(680, { o: 1 }), f(820, { o: 0, s: 0.4 }), f(950, { o: 0 })]
    const grow = late => [f(0), f(110, { sy: 0.96 }), ...[first, second].flatMap((at, i) => [f(at + late, { sy: 0.97 + 0.01 * i }, OUT), f(at + late + 50, { sy: 1.01 + 0.01 * i })]), f(third + late, { sy: 0.99 }, OUT), f(third + late + 60, { sx: 0.98, sy: 1.07 }), f(third + late + 160, { sy: 0.98 }), f(third + late + 260), f(950)]
    return {
      total: 950,
      hits: [{ t: first, v: 0.6 }, { t: second, v: 0.76 }, { t: third, v: 1 }],
      tracks: { front: grow(0), back: grow(30), floor0: light(first), floor1: light(second), floor2: light(third), fxFloor0: more(first), fxFloor1: more(second), fxFloor2: more(third) },
    }
  },
  folder: () => ({
    total: 1000,
    hits: [{ t: 170, v: 0.45 }, { t: 560, v: 1 }],
    tracks: {
      folder: [f(0), f(80, { sx: 1.02, sy: 0.94 }, OUT), f(180, { sy: 1.03 }), f(290), f(560, {}, OUT), f(610, { sx: 1.03, sy: 0.92 }), f(720, { sy: 1.02 }), f(820), f(1000)],
      front: [f(0), f(80, {}, OUT), f(190, { sy: 0.93 }), f(440, { sy: 0.95 }, FALL), f(560, { sy: 1.03 }, OUT), f(660, { sy: 0.99 }), f(760), f(1000)],
      fxSheet: [f(0, { o: 0, y: 0 }, 'step-end'), f(115, { o: 1, y: -4 }, OUT), f(250, { o: 1, y: -13.4, r: 4 }), f(340, { o: 1, y: -12.4, r: 2 }), f(430, { o: 1, y: -12.8, r: 2 }, FALL), f(560, { o: 1, y: 0 }, 'step-end'), f(570, { o: 0, y: 0 }), f(1000, { o: 0, y: 0 })],
    },
  }),
  wrench: () => ({
    total: 1000,
    hits: [{ t: 130, v: 0.4 }, { t: 400, v: 1 }],
    tracks: {
      // Takes a grip, pulls the nut round by a sixth and springs back.
      wrench: [f(0), f(130, { r: -16 }, OUT), f(200, { r: -14 }, FALL), f(400, { r: 26 }, OUT), f(450, { r: 23 }), f(530, { r: 25 }), f(700, { r: -4 }), f(800, { r: 1.5 }), f(890), f(1000)],
      fxNut: [f(0, { o: 0, s: 0, r: -14 }), f(110, { o: 1, s: 1.15, r: -14 }), f(200, { o: 1, r: -14 }, FALL), f(400, { o: 1, r: 26 }, OUT), f(450, { o: 1, r: 23 }), f(530, { o: 1, r: 25 }), f(700, { o: 1, r: 25 }), f(810, { o: 0, s: 0, r: 25 }), f(1000, { o: 0, s: 0, r: 25 })],
      fxClick: flash(400, 1000, 0.8),
    },
  }),
  wallet: () => ({
    total: 950,
    hits: [{ t: 110, v: 0.55 }, { t: 500, v: 1 }],
    tracks: {
      body: [f(0), f(110, { sx: 0.98 }, OUT), f(180, { sx: 1.03, sy: 0.97 }), f(300, { sx: 1.01 }), f(500, {}, OUT), f(555, { x: -0.7, sx: 0.95, sy: 1.02 }), f(660, { x: 0.3, sx: 1.015 }), f(760), f(950)],
      // Swings around its right end like a door, a little past the edge of the wallet.
      clasp: [f(0), f(70, { sx: 1.05 }), f(110, { sx: 0.95 }, OUT), f(250, { sx: -0.72, q: 9 }), f(340, { sx: -0.62, q: 6 }), f(400, { sx: -0.66, q: 7 }, FALL), f(500, {}, OUT), f(555, { x: -0.7, s: 0.92 }), f(660, { s: 1.04 }), f(760), f(950)],
      fxSnap: flash(500, 950, 0.7),
      fxBack: [f(0, { o: 0 }, 'step-end'), f(125, { o: 1 }, 'step-end'), f(485, { o: 0 }), f(950, { o: 0 })],
    },
  }),
  sliders: () => {
    // The knobs change sides, stop, and slide home a little too far.
    const knob = side => [f(0), f(90, { x: 0.8 * side }, OUT), f(260, { x: -6.4 * side }), f(330, { x: -6 * side }), f(400, { x: -6 * side }, FALL), f(540, { x: 0.9 * side }, OUT), f(620, { x: -0.4 * side }), f(700, { x: 0.15 * side }), f(780), f(950)]
    return { total: 950, hits: [{ t: 230, v: 0.5 }, { t: 530, v: 1 }], pan: ['knob0', 'x', 0.05], tracks: { knob0: knob(1), knob1: knob(-1) } }
  },
  printer: () => {
    const row = (i, at) => [f(0, { o: 0, d: 1.1 }, 'step-end'), f(at, { o: 1, d: 1.1 }, 'linear'), f(at + 70, { o: 1, d: 0 }), f(720 + 40 * i, { o: 1, d: 0 }), f(840 + 40 * i, { o: 0, d: 0 }), f(1050, { o: 0, d: 0 })]
    return {
      total: 1050,
      hits: [{ t: 220, v: 0.5 }, { t: 340, v: 0.55 }, { t: 560, v: 1 }],
      tracks: {
        printer: [f(0), f(150), f(190, { x: -0.5 }), f(250, { x: 0.5 }), f(310, { x: -0.5 }), f(370, { x: 0.5 }), f(430, { x: -0.4 }), f(490, { x: 0.3 }), f(560, {}, OUT), f(610, { y: 0.5, sy: 0.96 }), f(710, { sy: 1.01 }), f(800), f(1050)],
        tray: [f(0), f(150), f(480, { y: 0.7 }, OUT), f(640, { y: -0.3 }), f(740), f(1050)],
        // The page is pulled in and comes back printed.
        paper: [f(0, { o: 1 }), f(130, { o: 1, y: -10.8 }), f(170, { o: 1, y: -10.8 }, OUT), f(240, { o: 1, y: -7.4 }), f(280, { o: 1, y: -7.4 }, OUT), f(360, { o: 1, y: -4.2 }), f(410, { o: 1, y: -4.2 }, FALL), f(560, { o: 1, y: 0.9 }, OUT), f(660, { o: 1, y: -0.3 }), f(750, { o: 1 }), f(1050, { o: 1 })],
        fxRow0: row(0, 560), fxRow1: row(1, 380),
      },
    }
  },
  briefcase: () => ({
    total: 950,
    hits: [{ t: 120, v: 0.5 }, { t: 430, v: 1 }],
    tracks: {
      case: [f(0), f(80, { sy: 0.97 }, OUT), f(200, { sy: 1.03 }), f(320, { sy: 1.01 }), f(430, {}, OUT), f(485, { sx: 1.03, sy: 0.93 }), f(590, { sy: 1.02 }), f(690), f(950)],
      flap: [f(0), f(80, { sy: 1.03 }, OUT), f(220, { sy: 0.7 }), f(290, { sy: 0.75 }), f(330, { sy: 0.74 }, FALL), f(430, {}, OUT), f(485, { sy: 1.03 }), f(590), f(950)],
      latch: [f(0), f(80, {}, OUT), f(200, { sy: 1.25 }), f(330, { sy: 1.2 }), f(430, {}, OUT), f(490, { sx: 1.12, sy: 0.8 }), f(590, { sx: 0.97, sy: 1.08 }), f(680), f(950)],
    },
  }),
  shop: () => {
    // How far the awning is out, and the wall that shows below it.
    const out = [[0, 1], [70, 1.05, OUT], [210, 0.44], [270, 0.5, FALL], [400, 1.06, OUT], [480, 0.92], [570, 1.03], [660, 1], [950, 1]]
    const cloth = late => out.map(([t, sy, e], i) => f(i && i < 8 ? t + late : t, { sy }, e))
    return {
      total: 950,
      hits: [{ t: 90, v: 0.35 }, { t: 390, v: 1 }],
      tracks: {
        shop: [f(0), f(390, {}, OUT), f(445, { sx: 1.02, sy: 0.96 }), f(550, { sy: 1.01 }), f(640), f(950)],
        cloth0: cloth(0), cloth1: cloth(12), cloth2: cloth(8),
        fxWall: [f(0, { o: 0, sy: 0 }, 'step-end'), f(90, { o: 1, sy: 0 }, OUT), f(230, { o: 1, sy: 1 }), f(290, { o: 1, sy: 0.88 }, FALL), f(400, { o: 1, sy: 0 }, 'step-end'), f(410, { o: 0, sy: 0 }), f(950, { o: 0, sy: 0 })],
      },
    }
  },
  trend: () => ({
    total: 1000,
    hits: [{ t: 170, v: 0.5 }, { t: 310, v: 0.6 }, { t: 500, v: 1 }],
    pan: ['line', 'd', -0.3],
    tracks: {
      frame: [f(0), f(110, { s: 0.97 }), f(170, { s: 0.97 }), f(500, { s: 0.98 }, OUT), f(560, { x: 0.7, y: -0.7, s: 1.03 }), f(670, { x: -0.2, y: 0.2, s: 0.995 }), f(770), f(1000)],
      // Up, down a little, and then all the way.
      line: [f(0, { d: 0 }, FALL), f(100, { d: 1.12 }, 'step-end'), f(110, { d: 1.12 }, OUT), f(220, { d: 0.66 }), f(260, { d: 0.66 }, OUT), f(350, { d: 0.38 }), f(400, { d: 0.38 }, FALL), f(500, { d: 0 }), f(1000, { d: 0 })],
      head: [f(0, { o: 1 }), f(60, { o: 0, s: 0.3 }, 'step-end'), f(480, { o: 0, s: 0.3 }, 'step-end'), f(490, { o: 1, s: 0.3 }, OUT), f(580, { o: 1, s: 1.35 }), f(680, { o: 1, s: 0.95 }), f(770, { o: 1 }), f(1000, { o: 1 })],
      fxUp: flash(520, 1000, 0.95),
    },
  }),
  video: () => ({
    total: 950,
    hits: [{ t: 130, v: 0.6 }, { t: 360, v: 1 }],
    tracks: {
      camera: [f(0), f(130, { sx: 0.985, sy: 0.98 }), f(360, {}, OUT), f(420, { r: -2.5, y: -0.5 }), f(530, { r: 1 }), f(630), f(950)],
      dot: [f(0), f(80, { s: 0.6 }), f(130, { s: 0.6 }, OUT), f(200, { s: 1.25 }), f(300, { s: 0.45 }, FALL), f(360, { s: 0.7 }, OUT), f(430, { s: 1.25 }), f(620, { s: 1.2 }), f(740, { s: 0.92 }), f(830), f(950)],
      lens: [f(0), f(130, {}, OUT), f(210, { sx: 0.8 }), f(360, { sx: 0.84 }, OUT), f(430, { sx: 1.22, sy: 1.08 }), f(560, { sx: 0.95 }), f(670, { sx: 1.02 }), f(760), f(950)],
      fxOn: flash(370, 950, 0.92),
    },
  }),
  smartphone: () => {
    // Two short buzzes: fast and small, never a swing.
    const buzz = (from, to, size) => Array.from({ length: Math.round((to - from) / 28) }, (_, i) => f(from + 28 * i, { r: i % 2 ? -size : size, x: i % 2 ? 0.35 : -0.35 }, 'linear'))
    return {
      total: 950,
      hits: [{ t: 100, v: 0.7 }, { t: 410, v: 1 }],
      tracks: {
        phone: [f(0), f(60, { sy: 0.98 }), ...buzz(100, 270, 3), f(300), f(370), ...buzz(410, 610, 4.2), f(640, { r: 1.5 }), f(700, { r: -0.6 }), f(770), f(950)],
        bar: [f(0), f(100, {}, OUT), f(180, { sx: 0.7 }), f(340, { sx: 0.8 }), f(410, { sx: 0.8 }, OUT), f(490, { sx: 0.55 }), f(660, { sx: 1.1 }), f(760), f(950)],
        fxLeft: wave([110, 420], 950, -1), fxRight: wave([110, 420], 950, 1),
      },
    }
  },
  receipt: () => ({
    total: 1000,
    hits: [{ t: 180, v: 1 }, { t: 640, v: 0.35 }],
    tracks: {
      up: [f(0), f(110, { y: 0.5, sy: 1.02 }), f(170, { y: 0.6, sy: 1.02 }, OUT), f(250, { y: -1.6, r: -2 }), f(360, { y: -0.9, r: 1 }), f(500, { y: -1.1 }, FALL), f(640, {}, OUT), f(700, { y: 0.7 }), f(800), f(1000)],
      // Torn from the right to the left, then it hangs on nothing and comes back.
      low: [f(0), f(110, { y: 0.7 }), f(170, { y: 0.8, r: 3 }, OUT), f(290, { x: 1.4, y: 3.2, r: 13 }), f(390, { x: 1.2, y: 3.6, r: 9 }), f(500, { x: 1.2, y: 3.4, r: 10 }, FALL), f(640, {}, OUT), f(700, { y: 0.7 }), f(800), f(1000)],
      fxTorn: [f(0, { o: 0 }, 'step-end'), f(185, { o: 1 }, 'step-end'), f(615, { o: 0 }), f(1000, { o: 0 })],
    },
  }),
  box: () => ({
    total: 950,
    hits: [{ t: 110, v: 0.35 }, { t: 400, v: 1 }],
    tracks: {
      lid: [f(0), f(80, { y: 0.4 }, OUT), f(210, { y: -4, r: 11.5 }), f(280, { y: -4.2, r: 10 }, FALL), f(400, {}, OUT), f(450, { y: 1.3, sx: 1.03 }), f(550, { y: -0.7, r: 1.5 }), f(650), f(950)],
      body: [f(0), f(80, { sy: 0.97 }, OUT), f(200, { sy: 1.03 }), f(400, {}, OUT), f(450, { sx: 1.05, sy: 0.9 }), f(560, { sx: 0.99, sy: 1.03 }), f(660), f(950)],
      label: [f(0), f(400, {}, OUT), f(470, { y: 1.2, s: 0.92 }), f(580, { y: -0.5, s: 1.04 }), f(680), f(950)],
      // The air has to go somewhere.
      fxPuff0: puff(410, 950, -2.6, -0.9), fxPuff1: puff(440, 950, -1.8, 0.9), fxPuff2: puff(420, 950, 2.6, -1.6),
    },
  }),
  piggy: () => ({
    total: 1000,
    hits: [{ t: 320, v: 1 }, { t: 470, v: 0.4 }],
    tracks: {
      fxCoin: [f(0, { o: 0, y: -10.8 }, 'step-end'), f(70, { o: 1, y: -10.8, sx: 0.3 }, OUT), f(150, { o: 1, y: -11.4 }, FALL), f(320, { o: 1, y: 2.2 }, 'step-end'), f(330, { o: 0, y: 2.2 }), f(1000, { o: 0, y: 2.2 })],
      pig: [f(0), f(150, { r: -2, sy: 1.02 }), f(320, {}, OUT), f(375, { sx: 1.05, sy: 0.88 }), f(470, { y: -1.4, sx: 0.98, sy: 1.04 }, FALL), f(560, {}, OUT), f(605, { sy: 0.96 }), f(700), f(1000)],
      tail: [f(0), f(320, {}, OUT), ...settle(320, 820, 'r', [-38, 26, -16, 8]), f(860), f(1000)],
      eye: [f(0), f(300), f(350, { sy: 0.4 }), f(520, { sy: 0.4 }), f(590, { s: 1.15 }), f(680), f(1000)],
    },
  }),
  map: () => {
    // The middle panel gets narrow, and the outer ones stay at its edges.
    const folds = [[0, 1], [70, 1.04], [230, 0.42, OUT], [300, 0.48], [350, 0.46, FALL], [480, 1.1, OUT], [580, 0.94], [680, 1.02], [770, 1], [1000, 1]]
    const side = way => folds.map(([t, w, e]) => f(t, { x: 3 * way * (1 - w) || 0, sx: 0.25 + 0.75 * w, q: 14 * way * (1 - w) || 0 }, e))
    return {
      total: 1000,
      hits: [{ t: 210, v: 0.45 }, { t: 470, v: 1 }],
      tracks: {
        map: [f(0), f(230, { y: -0.6 }), f(350, { y: -0.8, r: -2 }, FALL), f(480, {}, OUT), f(540, { sy: 0.96 }), f(650, { sy: 1.01 }), f(750), f(1000)],
        middle: folds.map(([t, sx, e]) => f(t, { sx, q: 14 * (sx - 1) }, e)),
        left: side(1), right: side(-1),
      },
    }
  },
  megaphone: () => ({
    total: 1000,
    hits: [{ t: 240, v: 1 }],
    pan: ['horn', 'x', 0.15],
    tracks: {
      // Takes a breath and calls once.
      horn: [f(0), f(150, { x: -1.4, r: 4, s: 0.92 }), f(190, { x: -1.4, r: 4, s: 0.92 }, FALL), f(240, {}, OUT), f(310, { x: 1, r: -7, s: 1.07 }), f(500, { x: 0.7, r: -5, s: 1.05 }), f(640, { r: 1.5, s: 0.99 }), f(740), f(1000)],
      handle: [f(0), f(150, { r: -4 }), f(240, {}, OUT), f(320, { r: 13 }), f(470, { r: 7 }), f(620, { r: -4 }), f(730), f(1000)],
      wave: [f(0, { o: 1 }), f(120, { o: 0, x: 1.2 }, 'step-end'), f(270, { o: 1, x: 1.6, s: 0.92 }, OUT), f(350, { o: 1, x: 2, s: 1.05 }), f(500, { o: 1, x: 1.3, s: 1.03 }), f(640, { o: 1 }), f(1000, { o: 1 })],
      fxCall: [f(0, { o: 0 }, 'step-end'), f(360, { o: 1, x: 1.8, s: 0.94 }, OUT), f(440, { o: 1, x: 1.9, s: 1.02 }), f(540, { o: 1, x: 1.7 }), f(690, { o: 0, x: 2.3, s: 1.06 }), f(1000, { o: 0 })],
    },
  }),
  power: () => ({
    total: 1000,
    hits: [{ t: 140, v: 1 }, { t: 520, v: 0.4 }],
    tracks: {
      all: [f(0), f(140, {}, OUT), f(195, { y: 0.7, s: 0.95 }), f(300, { s: 0.98 }), f(520, { s: 0.98 }, OUT), f(590, { s: 1.05 }), f(700, { s: 0.99 }), f(800), f(1000)],
      stick: [f(0), f(60, { y: -1.2 }, FALL), f(140, { y: 3.4 }, OUT), f(240, { y: 2.8 }), f(500, { y: 2.8 }, OUT), f(600, { y: -0.7 }), f(700, { y: 0.2 }), f(780), f(1000)],
      // Dark at once, then the light runs around.
      ring: [f(0, { d: 0 }, 'step-end'), f(140, { d: 1.05 }, 'step-end'), f(200, { d: 1.05 }), f(520, { d: 0 }), f(1000, { d: 0 })],
      fxDim: [f(0, { o: 0 }, 'step-end'), f(140, { o: 0.22 }), f(480, { o: 0.22 }), f(560, { o: 0 }), f(1000, { o: 0 })],
      fxOn: flash(520, 1000, 0.85),
    },
  }),
  restart: () => {
    // The line is taken back to where it began and then runs its whole way again, with the head in front.
    const way = [[0, 0], [60, -0.02, FALL], [210, 0.56, OUT], [260, 0.52], [290, 0.53, FALL], [560, 0, OUT]]
    return {
      total: 950,
      hits: [{ t: 210, v: 0.45 }, { t: 550, v: 1 }],
      tracks: {
        all: [f(0), f(560, {}, OUT), f(620, { r: 14 }), f(720, { r: -5 }), f(810, { r: 2 }), f(890), f(950)],
        arc: [...way.map(([t, d, e]) => f(t, { d: Math.max(0, d) }, e)), f(950, { d: 0 })],
        head: [...way.map(([t, d, e]) => f(t, { r: -326 * Math.max(0, d) }, e)), f(950)],
      },
    }
  },
  paw: () => {
    // The toes come down one after the other, like fingers on a table.
    const toe = at => [f(0), f(80, { y: -1.4, s: 1.04 }), f(at - 60, { y: -2, s: 1.06 }, FALL), f(at, { y: 0.4, s: 0.9 }, OUT), f(at + 90, { s: 1.07 }), f(at + 180), f(950)]
    return {
      total: 950,
      hits: [170, 235, 300, 365].map((t, i) => ({ t, v: [0.45, 0.5, 0.55, 1][i] })),
      tracks: {
        paw: [f(0), f(100, { r: 5 }), f(365, { r: -3 }), f(480, { r: 1.5 }), f(590), f(950)],
        pad: [f(0), f(90, { sy: 1.04 }), f(365, { sy: 1.02 }, OUT), f(420, { sx: 1.05, sy: 0.88 }), f(530, { sx: 0.99, sy: 1.04 }), f(640), f(950)],
        toe0: toe(170), toe1: toe(235), toe2: toe(300), toe3: toe(365),
      },
    }
  },
  qr: () => {
    const from = 90
    const to = 430
    // The line passes a tile when it is at its middle.
    const tile = (at, late) => [f(0), f(at, {}, OUT), f(at + 60, { s: 0.88 }), f(at + 170, { s: 1.03 }), f(460 + late), f(480 + late, {}, OUT), f(550 + late, { s: 1.07 }), f(660 + late, { s: 0.99 }), f(760 + late), f(1000)]
    return {
      total: 1000,
      hits: [{ t: 110, v: 0.35 }, { t: 470, v: 1 }],
      tracks: {
        tile0: tile(150, 0), tile1: tile(165, 15), tile2: tile(290, 15), tile3: tile(300, 30),
        fxScan: [f(0, { o: 0, y: -1 }), f(from, { o: 1, y: -1 }, 'linear'), f(to, { o: 1, y: 25 }), f(to + 40, { o: 0, y: 25 }), f(1000, { o: 0, y: 25 })],
        fxFrame: [f(0, { o: 0, s: 1.1 }, 'step-end'), f(470, { o: 1, s: 1.12 }, OUT), f(550, { o: 1, s: 0.97 }), f(630, { o: 1 }), f(720, { o: 1 }), f(850, { o: 0 }), f(1000, { o: 0 })],
      },
    }
  },
  compass: () => ({
    total: 1150,
    step: 180,
    hits: [{ t: 120, v: 0.5 }, { t: 470, v: 1 }],
    tracks: {
      case: [f(0), f(110, { r: -5 }, OUT), f(220, { r: 4 }), f(340), f(470, {}, OUT), f(530, { s: 1.03 }), f(640), f(1150)],
      // Flicked round once, then it swings in on its mark.
      needle: [f(0), f(110, { r: -22 }, FALL), f(300, { r: 215 }, 'linear'), f(480, { r: 376 }, OUT), f(610, { r: 349 }), f(730, { r: 367 }), f(840, { r: 356 }), f(940, { r: 362 }), f(1040, { r: 360 }), f(1150, { r: 360 })],
      fxNorth: flash(480, 1150, 0.8),
    },
  }),
  paperclip: () => {
    const slide = (t, d, r = 0, e) => f(t, { x: d, y: -d, r }, e)
    return {
      total: 1000,
      hits: [{ t: 340, v: 1 }, { t: 700, v: 0.3 }],
      tracks: {
        clip: [f(0), slide(170, 3.4), slide(230, 3.4, 0, FALL), slide(340, -0.9, 0, OUT), slide(410, 0.5, 5), slide(480, -0.2, -3.5), slide(550, 0, 2), slide(620, 0, -1), f(690), f(1000)],
        fxSheet: [f(0, { o: 0, x: -1.4, y: 1.4 }), f(60, { o: 0, x: -1.4, y: 1.4 }, OUT), f(200, { o: 1 }), f(340, { o: 1 }, OUT), f(400, { o: 1, x: -0.8, y: 0.8 }), f(500, { o: 1 }), f(690, { o: 1 }, FALL), f(830, { o: 0, x: -1.4, y: 1.4 }), f(1000, { o: 0 })],
      },
    }
  },
  hourglass: () => {
    const grain = at => [f(0, { o: 0 }, 'step-end'), f(at, { o: 1 }, FALL), f(at + 170, { o: 1, y: 6.2 }, 'step-end'), f(at + 180, { o: 0, y: 6.2 }), f(1050, { o: 0, y: 6.2 })]
    return {
      total: 1050,
      // A half turn looks the same, in the tonal style because the sand has moved. So all of it may step back at the end.
      hits: [{ t: 60, v: 0.4 }, { t: 640, v: 1 }],
      tracks: {
        glass: [f(0), f(370, { sy: 1 }), f(440, { r: -12 }, FALL), f(640, { r: 180 }, OUT), f(700, { r: 191 }), f(800, { r: 176 }), f(900, { r: 181 }), f(980, { r: 180 }, 'step-end'), f(1050)],
        fxGrain0: grain(40), fxGrain1: grain(125), fxGrain2: grain(205),
        sand: [f(0, { o: 1 }), f(80, { o: 1 }), f(380, { o: 1, s: 0.05 }, 'step-end'), f(385, { o: 0, s: 0.05 }, 'step-end'), f(1050, { o: 1 })],
        fxPile: [f(0, { o: 0, sy: 0 }, 'step-end'), f(80, { o: 1, sy: 0 }), f(380, { o: 1, sy: 1 }, 'step-end'), f(1050, { o: 0, sy: 1 })],
      },
    }
  },
  flag: () => ({
    total: 1050,
    hits: [{ t: 170, v: 0.4 }, { t: 440, v: 1 }],
    tracks: {
      pole: [f(0), f(440, {}, OUT), f(500, { r: 2 }), f(600, { r: -1 }), f(700), f(1050)],
      // Comes down, is hoisted again and catches the wind once.
      cloth: [f(0, {}, FALL), f(170, { y: 7.4, sx: 0.94 }, OUT), f(220, { y: 6.9, sx: 0.9, q: 6 }), f(440, { y: 0, sx: 0.9, q: 9 }, OUT), f(520, { y: -0.3, sx: 1.06, q: -9 }), f(640, { sx: 0.95, q: 6 }), f(760, { sx: 1.02, q: -3 }), f(870, { q: 1 }), f(960), f(1050)],
    },
  }),
  car: () => {
    const light = [f(0), f(300, {}, OUT), f(360, { s: 1.25 }), f(500, { s: 1.1 }), f(620), f(950)]
    return {
      total: 950,
      hits: [{ t: 300, v: 1 }],
      tracks: {
        // Bobs on its wheels and never leaves them.
        body: [f(0), f(170, { y: -0.2, sy: 1.02 }), f(300, {}, OUT), f(370, { y: 1, r: 1 }), f(480, { y: 0.1, r: -0.6 }), f(580, { y: 0.5 }), f(680), f(950)],
        roof: [f(0), f(170, { sy: 1.03 }), f(300, {}, OUT), f(385, { sy: 0.91 }), f(500, { sy: 1.04 }), f(610, { sy: 0.99 }), f(710), f(950)],
        light0: light, light1: light,
        fxBeam0: flash(300, 950, 0.85), fxBeam1: flash(300, 950, 0.85),
      },
    }
  },
  read: () => ({
    total: 950,
    hits: [{ t: 210, v: 0.5 }, { t: 420, v: 1 }],
    pan: ['tick1', 'd', -0.2],
    tracks: {
      card: [f(0), f(90, { s: 0.98 }), f(420, {}, OUT), f(480, { s: 1.05 }), f(590, { s: 0.99 }), f(690), f(950)],
      // Sent, and then read.
      tick0: [f(0, { d: 0 }, FALL), f(90, { d: 1.1 }, 'step-end'), f(110, { d: 1.1 }, OUT), f(240, { d: 0 }), f(950, { d: 0 })],
      tick1: [f(0, { d: 0 }, FALL), f(80, { d: 1.1 }, 'step-end'), f(310, { d: 1.1 }, OUT), f(450, { d: 0 }), f(950, { d: 0 })],
    },
  }),
  sort: () => {
    // Runs out at one end, comes in at the other and hits its stop.
    const run = (way, late) => [f(0), f(70 + late, { y: -1.2 * way }, FALL), f(210 + late, { y: 21 * way }, 'step-end'), f(215 + late, { y: -21 * way }, 'linear'), f(330 + late, { y: 0.8 * way }, OUT), f(400 + late, { y: -0.8 * way }), f(480 + late, { y: 0.25 * way }), f(560 + late), f(900)]
    return { total: 900, hits: [{ t: 325, v: 0.7 }, { t: 445, v: 1 }], tracks: { up: run(-1, 0), down: run(1, 120) } }
  },
  reply: () => {
    // How much of the line is hidden, and where the head is then.
    const way = { 0: {}, 1: { x: 9.8, r: 4 }, 2: { x: 13, y: 1, r: 40 }, 3: { x: 14.8, y: 4.4, r: 88 } }
    const hidden = [0, 0.56, 0.76, 0.98]
    const steps = [[0, 0], [70, 0], [130, 1], [170, 2], [220, 3], [280, 3], [320, 2], [350, 1], [400, 0]]
    return {
      total: 900,
      hits: [{ t: 150, v: 0.35 }, { t: 395, v: 1 }],
      pan: ['head', 'x', 0.02],
      tracks: {
        arrow: [f(0), f(70, { x: 0.8 }), f(395, {}, OUT), f(440, { x: -2, sx: 1.05 }), f(540, { x: 0.7, sx: 0.98 }), f(640, { x: -0.2 }), f(730), f(900)],
        tail: [...steps.map(([t, i]) => f(t, { d: hidden[i] }, 'linear')), f(900, { d: 0 })],
        head: [...steps.map(([t, i]) => f(t, way[i], 'linear')), f(450, { s: 1.14 }), f(560, { s: 0.97 }), f(650), f(900)],
      },
    }
  },
  tap: () => ({
    total: 900,
    hits: [{ t: 280, v: 1 }],
    tracks: {
      cursor: [f(0), f(170, { x: 2.8, y: 2.8, r: 3 }), f(200, { x: 2.8, y: 2.8, r: 3 }, FALL), f(280, { x: -0.5, y: -0.5, s: 0.9 }, OUT), f(400, { x: 0.8, y: 0.8, s: 1.03 }), f(500, { s: 0.99 }), f(600), f(900)],
      burst: [f(0, { o: 1 }), f(130, { o: 0, s: 0.75 }, 'step-end'), f(280, { o: 1, s: 0.55 }, OUT), f(390, { o: 1, s: 1.2 }), f(510, { o: 1, s: 0.96 }), f(610, { o: 1 }), f(900, { o: 1 })],
    },
  }),
  calculator: () => {
    const press = (at, deep = 0.5) => [f(0), f(at - 60, {}, FALL), f(at, { s: deep }, OUT), f(at + 110, { s: 1.3 }), f(at + 200), f(950)]
    return {
      total: 950,
      hits: [{ t: 90, v: 0.5 }, { t: 200, v: 0.6 }, { t: 390, v: 1 }],
      tracks: {
        body: [f(0), f(90, { sy: 0.99 }), f(145), f(200, { sy: 0.985 }), f(260), f(390, {}, OUT), f(440, { sx: 1.015, sy: 0.955 }), f(550, { sy: 1.015 }), f(650), f(950)],
        // Two figures and the last key, and the answer runs in from the right.
        key0: press(90), key4: press(200), key5: press(390, 0.4),
        fxAnswer: [f(0, { o: 0, d: 1.1 }, 'step-end'), f(400, { o: 1, d: 1.1 }, OUT), f(520, { o: 1, d: 0 }), f(740, { o: 1, d: 0 }), f(850, { o: 0, d: 0 }), f(950, { o: 0, d: 0 })],
      },
    }
  },
  cloudUpload: () => ({
    total: 1000,
    hits: [{ t: 230, v: 1 }, { t: 610, v: 0.3 }],
    tracks: {
      // The cloud swallows the arrow, and the next one is ready.
      arrow: [f(0, { o: 1 }), f(110, { o: 1, y: 1.6, sy: 0.88 }, FALL), f(230, { o: 1, y: -6.5, s: 0.6 }), f(265, { o: 0, y: -7.5, s: 0.35 }, 'step-end'), f(450, { o: 0, y: 4.6, s: 0.6 }, OUT), f(610, { o: 1, y: -0.8, s: 1.03 }), f(710, { o: 1, y: 0.2 }), f(790, { o: 1 }), f(1000, { o: 1 })],
      cloud: [f(0), f(110, { y: 0.4, sy: 0.98 }), f(230, {}, OUT), f(310, { y: -1.4, sx: 1.05, sy: 1.08 }), f(440, { y: 0.3, sx: 0.985, sy: 0.97 }), f(560, { sy: 1.01 }), f(670), f(1000)],
    },
  }),
  swatches: () => {
    const turn = (i, late) => [f(0), f(60, { r: 2 * i }, FALL), f(190 + late, { r: -43 * i }, OUT), f(330, { r: -42 * i }, OUT), f(430 + late, { r: 6 * i }), f(540 + late, { r: -2.5 * i }), f(640 + late, { r: 1 * i }), f(720 + late), f(1000)]
    return {
      total: 1000,
      hits: [{ t: 180, v: 0.5 }, { t: 390, v: 1 }],
      tracks: {
        // The cards close like a fan and open again.
        card0: [f(0), f(190, {}, OUT), f(240, { r: -2 }), f(330, { r: -1.5 }, OUT), f(430, { r: 1 }), f(540), f(1000)],
        card1: turn(1, 0), card2: turn(2, 25),
      },
    }
  },
  live: () => ({
    total: 1000,
    hits: [{ t: 170, v: 1 }],
    tracks: {
      // The dot sounds once, and every ring moves on to the next place.
      dot: [f(0), f(110, { s: 0.65 }, FALL), f(170, { s: 0.75 }, OUT), f(250, { s: 1.5 }), f(420, { s: 0.92 }), f(530), f(1000)],
      near: [f(0, { o: 1 }), f(110, { o: 1, s: 0.95 }, 'step-end'), f(115, { o: 0, s: 0.3 }, 'step-end'), f(190, { o: 1, s: 0.35 }, OUT), f(360, { o: 1, s: 1.07 }), f(470, { o: 1, s: 0.98 }), f(570, { o: 1 }), f(1000, { o: 1 })],
      wide: [f(0, { o: 1 }), f(110, { o: 1, s: 0.97 }, 'step-end'), f(115, { o: 0, s: 0.82 }, 'step-end'), f(290, { o: 1, s: 0.82 }, OUT), f(470, { o: 1, s: 1.05 }), f(580, { o: 1, s: 0.99 }), f(680, { o: 1 }), f(1000, { o: 1 })],
      fxFar: [f(0, { o: 0, s: 0.88 }, 'step-end'), f(420, { o: 1, s: 0.88 }, OUT), f(560, { o: 0.7, s: 0.97 }), f(760, { o: 0, s: 1.06 }), f(1000, { o: 0, s: 1.06 })],
    },
  }),
  gamepad: () => ({
    total: 950,
    hits: [{ t: 130, v: 0.5 }, { t: 360, v: 1 }],
    tracks: {
      // A step to the left, and the jump.
      pad: [f(0), f(130, { r: -4, x: -0.6 }), f(250, { r: -3 }), f(360, { y: 0.8, sy: 0.96 }, OUT), f(460, { y: -2.6, r: 4 }, SOFT), f(570, { y: 0, r: 1 }, OUT), f(620, { y: 0.4, sy: 0.97 }), f(710), f(950)],
      cross: [f(0), f(70, {}, FALL), f(130, { x: -0.9, q: 8, sx: 0.85 }), f(230, { x: -0.8, q: 7, sx: 0.88 }, OUT), f(320, { x: 0.3 }), f(400), f(950)],
      button2: [f(0), f(290, { s: 1.1 }, FALL), f(360, { s: 0.45 }, OUT), f(460, { s: 1.2 }), f(570, { s: 0.95 }), f(670), f(950)],
    },
  }),
  speedometer: () => ({
    total: 1050,
    hits: [{ t: 190, v: 1 }],
    tracks: {
      case: [f(0), f(190, { s: 0.98 }), f(400, { s: 1.02 }), ...[0.5, -0.5, 0.5, -0.5, 0.4, -0.3].map((x, i) => f(425 + 30 * i, { x, s: 1.02 }, 'linear')), f(700, { s: 0.995 }), f(800), f(1050)],
      // From the bottom of the scale to the red end, where it trembles, and back.
      needle: [f(0), f(150, { r: -128 }, SOFT), f(190, { r: -128 }, OUT), f(400, { r: 128 }), f(440, { r: 118 }, 'linear'), f(480, { r: 127 }, 'linear'), f(520, { r: 119 }, 'linear'), f(560, { r: 124 }), f(760, { r: -9 }), f(860, { r: 5 }), f(950), f(1050)],
    },
  }),
  ticket: () => ({
    total: 1050,
    hits: [{ t: 240, v: 1 }, { t: 560, v: 0.25 }],
    tracks: {
      ticket: [f(0), f(150, { y: -1.4, r: -3 }, FALL), f(240, {}, OUT), f(290, { y: 0.8, sx: 1.02, sy: 0.9 }), f(400, { y: -0.5, r: 1.5, sy: 1.02 }), f(510), f(1050)],
      fxHole: [f(0, { o: 0, s: 1 }, 'step-end'), f(240, { o: 1, s: 1 }), f(760, { o: 1, s: 1 }, FALL), f(880, { o: 1, s: 0 }, 'step-end'), f(890, { o: 0, s: 0 }), f(1050, { o: 0, s: 0 })],
      fxChip: [f(0, { o: 0 }, 'step-end'), f(250, { o: 1, y: 1 }, FALL), f(560, { o: 1, x: -2, y: 11.6, sy: 0.6 }, OUT), f(630, { o: 1, x: -3, y: 9.8 }, FALL), f(710, { o: 1, x: -3.8, y: 11.6 }), f(820, { o: 0, x: -4, y: 11.6 }), f(1050, { o: 0 })],
    },
  }),
  fullscreen: () => {
    const corner = (x, y) => [f(0), f(170, { x: -3.4 * x, y: -3.4 * y, s: 0.86 }, OUT), f(270, { x: -3.8 * x, y: -3.8 * y, s: 0.84 }, FALL), f(350, { x: 0.6 * x, y: 0.6 * y }, OUT), f(410, { x: 2.4 * x, y: 2.4 * y, s: 1.08 }), f(500, { x: -0.8 * x, y: -0.8 * y, s: 0.98 }), f(580, { x: 0.4 * x, y: 0.4 * y }), f(660), f(900)]
    return { total: 900, hits: [{ t: 345, v: 1 }], tracks: { corner0: corner(-1, -1), corner1: corner(1, -1), corner2: corner(-1, 1), corner3: corner(1, 1) } }
  },
  layers: () => ({
    total: 950,
    hits: [{ t: 330, v: 0.5 }, { t: 400, v: 0.65 }, { t: 470, v: 1 }],
    tracks: {
      // Lifted apart, and dropped back one after the other.
      low: [f(0), f(180, { y: 1.8 }, OUT), f(250, { y: 1.8 }, FALL), f(330, {}, OUT), f(370, { y: 0.8 }), f(470, { y: 0.2 }, OUT), f(520, { y: 1, sy: 0.92 }), f(630, { y: -0.2 }), f(720), f(950)],
      middle: [f(0), f(180, { y: -1.6 }, OUT), f(290, { y: -1.8 }, FALL), f(400, {}, OUT), f(520, { y: 0.9, sy: 0.92 }), f(630, { y: -0.4 }), f(720), f(950)],
      top: [f(0), f(180, { y: -4.8, r: -3 }, OUT), f(310, { y: -5.2, r: 2 }, FALL), f(470, {}, OUT), f(520, { y: 1, sx: 1.02, sy: 0.9 }), f(630, { y: -0.7 }), f(730), f(950)],
    },
  }),
  battery: () => {
    const bar = (at, i) => [f(0, { o: 1 }, FALL), f(70 + 20 * (2 - i), { o: 1, sy: 0 }, 'step-end'), f(75 + 20 * (2 - i), { o: 0, sy: 0 }, 'step-end'), f(at, { o: 1, sy: 0 }, OUT), f(at + 90, { o: 1, sy: 1.18 }), f(at + 180, { o: 1 }), f(1000, { o: 1 })]
    return {
      total: 1000,
      hits: [{ t: 190, v: 1 }, { t: 470, v: 0.6 }],
      tracks: {
        body: [f(0), f(110, { sx: 0.99, sy: 0.97 }), f(470, { sx: 1, sy: 0.99 }, OUT), f(540, { sx: 1.03, sy: 1.05 }), f(650, { sx: 0.995, sy: 0.99 }), f(750), f(1000)],
        bar0: bar(190, 0), bar1: bar(320, 1), bar2: bar(450, 2),
        pole: [f(0), f(470, {}, OUT), f(540, { x: 0.2, s: 1.15 }), f(660, { s: 0.98 }), f(760), f(1000)],
        fxFull: flash(490, 1000, 0.8),
      },
    }
  },
  bug: () => {
    // Six quick steps, three legs at a time. Then it stops and feels around.
    const step = 60
    const from = 100
    const leg = (side, i) => [f(0), ...[0, 1, 2, 3, 4, 5].map(n => f(from + step * n, { r: ((n + i) % 2 ? -17 : 17) * side, x: 0.25 * side }, 'linear')), f(from + step * 6 + 20), f(1000)]
    const horn = side => [f(0), f(from, { r: 10 * side }), f(from + 360, { r: 8 * side }), f(600, { r: -16 * side }), f(690, { r: 8 * side }), f(780, { r: -8 * side }), f(860), f(1000)]
    return {
      total: 1000,
      hits: [{ t: from, v: 1 }, { t: 600, v: 0.3 }],
      tracks: {
        bug: [f(0), f(from, { y: 0.8 }), ...[0, 1, 2, 3, 4].map(n => f(from + step * (n + 1), { y: -0.5 * (n + 1), r: n % 2 ? -4 : 4, x: n % 2 ? -0.6 : 0.6 }, 'linear')), f(500, { y: -2.6 }), f(640, { y: -2.4 }), f(840), f(1000)],
        leg0: leg(1, 0), leg1: leg(-1, 1), leg2: leg(1, 1), leg3: leg(-1, 0), leg4: leg(1, 0), leg5: leg(-1, 1),
        horn0: horn(1), horn1: horn(-1),
      },
    }
  },
  coffee: () => {
    // The old steam leaves, the new one rises.
    const steam = (i, late) => [f(0, { o: 1 }), f(170, { o: 0, y: -2.6, sy: 1.2 }, 'step-end'), f(330 + late, { o: 0, y: 1.6, sy: 0.3 }, OUT), f(480 + late, { o: 1, y: -1.2, sy: 1.25, q: i % 2 ? -10 : 10 }), f(620 + late, { o: 1, y: 0.3, sy: 0.95, q: i % 2 ? 6 : -6 }), f(760 + late, { o: 1 }), f(1050, { o: 1 })]
    return {
      total: 1050,
      hits: [{ t: 300, v: 1 }],
      tracks: {
        cup: [f(0), f(170, { y: -3, r: -6 }, SOFT), f(210, { y: -3, r: -5 }, FALL), f(300, {}, OUT), f(350, { sx: 1.03, sy: 0.93 }), f(450, { y: -0.5, r: 1.5 }), f(540, { r: -0.6 }), f(620), f(1050)],
        steam0: steam(0, 0), steam1: steam(1, 70), steam2: steam(2, 140),
      },
    }
  },
  chef: () => ({
    total: 1000,
    hits: [{ t: 210, v: 1 }, { t: 500, v: 0.4 }],
    tracks: {
      // Steam from below lifts the hat and blows it up.
      hat: [f(0), f(150, { sy: 0.96 }), f(210, {}, OUT), f(330, { y: -3.2, r: -4 }), f(400, { y: -3, r: -2 }, FALL), f(500, {}, OUT), f(550, { sx: 1.02, sy: 0.95 }), f(650, { sy: 1.01 }), f(740), f(1000)],
      top: [f(0), f(150, { sy: 0.84, sx: 1.02 }, FALL), f(210, { sy: 0.88 }, OUT), f(330, { sx: 1.06, sy: 1.14 }), f(500, { sy: 1.04 }, OUT), f(560, { sx: 1.03, sy: 0.88 }), f(670, { sy: 1.05 }), f(770, { sy: 0.99 }), f(850), f(1000)],
      fxPuff0: puff(220, 1000, -3, -3), fxPuff1: puff(250, 1000, 2.8, -3.6),
    },
  }),
  umbrella: () => {
    const drop = side => [f(0, { o: 0 }, 'step-end'), f(400, { o: 1, x: -2 * side, y: -1.5, s: 0.6 }, OUT), f(520, { o: 1, x: 1.6 * side, y: -1 }, FALL), f(700, { o: 0, x: 3 * side, y: 6 }), f(1000, { o: 0 })]
    return {
      total: 1000,
      hits: [{ t: 170, v: 0.35 }, { t: 385, v: 1 }],
      tracks: {
        umbrella: [f(0), f(180, { y: 1, r: 4 }), f(300, { y: 1.4, r: 5 }, FALL), f(390, { r: 0 }, OUT), f(450, { y: -1.4, r: -2 }), f(570, { y: 0.3, r: 1 }), f(680), f(1000)],
        canopy: [f(0), f(60, { sx: 1.03 }), f(190, { sx: 0.36 }, OUT), f(310, { sx: 0.32 }, FALL), f(390, { sx: 1 }, OUT), f(440, { sx: 1.12 }), f(540, { sx: 0.95, sy: 1.05 }), f(640, { sx: 1.02 }), f(730), f(1000)],
        fxDrop0: drop(-1), fxDrop1: drop(1),
      },
    }
  },
  music: () => ({
    total: 1000,
    hits: [{ t: 150, v: 0.65 }, { t: 400, v: 1 }],
    pan: ['big', 'y', 0.02],
    tracks: {
      // Each note comes down and sounds.
      small: [f(0), f(80, { y: -2, r: -8 }, FALL), f(150, {}, OUT), f(200, { sy: 0.86 }), f(310, { y: -0.6, r: 2 }), f(400), f(1000)],
      big: [f(0), f(150, { y: 0 }), f(290, { x: 1, y: -3.4, r: -3 }, FALL), f(400, {}, OUT), f(455, { sx: 1.05, sy: 0.88 }), f(570, { y: -0.6, r: 3 }), f(680, { r: -1 }), f(770), f(1000)],
    },
  }),
  tv: () => {
    const snow = first => [f(0, { o: 0 }, 'step-end'), ...[0, 1, 2, 3, 4, 5, 6].map(n => f(150 + 55 * n, { o: (n + first) % 2 }, 'step-end')), f(535, { o: 0 }), f(950, { o: 0 })]
    return {
      total: 950,
      hits: [{ t: 140, v: 1 }, { t: 540, v: 0.35 }],
      tracks: {
        tv: [f(0), f(140, {}, OUT), f(180, { x: -0.5, sy: 0.98 }), ...[0.4, -0.4, 0.4, -0.3, 0.3].map((x, i) => f(230 + 55 * i, { x }, 'linear')), f(540, {}, OUT), f(590, { sx: 1.02, sy: 0.96 }), f(690, { sy: 1.01 }), f(780), f(950)],
        antenna: [f(0), f(140, {}, OUT), ...settle(140, 700, 'q', [14, -11, 8, -5, 2]), f(740), f(950)],
        knob0: [f(0), f(80, {}, FALL), f(140, { s: 0.5 }, OUT), f(230, { s: 1.25 }), f(320), f(950)],
        knob1: [f(0), f(480, {}, FALL), f(540, { s: 0.5 }, OUT), f(630, { s: 1.25 }), f(720), f(950)],
        fxSnow0: snow(1), fxSnow1: snow(0),
      },
    }
  },
  server: () => {
    const lamp = at => [f(0, { o: 1 }), f(80, { o: 0.15 }), f(at, { o: 0.15 }, OUT), f(at + 40, { o: 1, s: 1.25 }), f(at + 90, { o: 0.15 }), f(at + 140, { o: 1, s: 1.15 }), f(at + 230, { o: 1 }), f(1050, { o: 1 })]
    const row = at => [f(0, { o: 1 }), f(90, { o: 1, sx: 0.02 }, 'step-end'), f(95, { o: 0, sx: 0.02 }, 'step-end'), f(at, { o: 1, sx: 0.02 }, OUT), f(at + 170, { o: 1, sx: 1.04 }), f(at + 250, { o: 1 }), f(1050, { o: 1 })]
    return {
      total: 1050,
      hits: [{ t: 120, v: 0.35 }, { t: 370, v: 1 }],
      pan: ['unit0', 'x', 0.05],
      tracks: {
        // One unit is pulled out and pushed home. Then the lights come on.
        unit0: [f(0), f(60, { x: -0.4 }, OUT), f(210, { x: 4.6 }), f(270, { x: 4.4 }, FALL), f(370, {}, OUT), f(420, { x: -1, sx: 0.98 }), f(520, { x: 0.3 }), f(610), f(1050)],
        unit1: [f(0), f(370, {}, OUT), f(420, { x: -0.7 }), f(520, { x: 0.2 }), f(610), f(1050)],
        lamp0: lamp(420), lamp1: lamp(520), row0: row(470), row1: row(570),
      },
    }
  },
  wand: () => ({
    total: 1100,
    hits: [{ t: 330, v: 1 }],
    tracks: {
      wand: [f(0), f(190, { r: 17 }), f(230, { r: 17 }, FALL), f(330, { r: -15 }, OUT), f(410, { r: -11 }), f(560, { r: 4 }), f(680, { r: -1.5 }), f(780), f(1100)],
      star: [f(0), f(230), f(330, {}, OUT), f(410, { r: -8, s: 1.1 }), f(560, { r: 4, s: 0.98 }), f(690, { r: -2 }), f(790), f(1100)],
      fxSpark0: pop(350, 640, 1100, 30), fxSpark1: pop(420, 720, 1100, -30), fxSpark2: pop(490, 800, 1100, 30),
    },
  }),
  pie: () => ({
    total: 950,
    hits: [{ t: 170, v: 1 }, { t: 540, v: 0.35 }],
    tracks: {
      // The slice pops out, hangs there and is put back.
      slice: [f(0), f(110, { x: -0.8, y: 0.8, s: 0.94 }), f(170, { x: 0, y: 0 }, OUT), f(280, { x: 3.4, y: -3.4, r: 10, s: 1.08 }), f(390, { x: 2.8, y: -2.8, r: 7, s: 1.05 }, FALL), f(540, {}, OUT), f(590, { x: -0.6, y: 0.6, s: 0.96 }), f(690, { x: 0.2, y: -0.2 }), f(780), f(950)],
      rest: [f(0), f(110, { s: 1.01 }), f(170, {}, OUT), f(230, { x: -1.2, y: 1.2, s: 0.97 }), f(370, { x: 0.2, y: -0.2 }), f(540, {}, OUT), f(590, { x: -0.6, y: 0.6 }), f(700), f(950)],
    },
  }),
  pill: () => {
    const half = side => [f(0), f(70, { x: -0.5 * side, y: -0.5 * side }, OUT), f(210, { x: 3.2 * side, y: 3.2 * side }), f(350, { x: 2.9 * side, y: 2.9 * side }, FALL), f(450, {}, OUT), f(500, { x: -0.25 * side, y: -0.25 * side, s: 1.03 }), f(600, { x: 0.15 * side, y: 0.15 * side }), f(690), f(950)]
    const grain = (at, x) => [f(0, { o: 0 }, 'step-end'), f(at, { o: 1, s: 0.5 }, OUT), f(at + 80, { o: 1, x: x * 0.5, y: -0.8 }, FALL), f(at + 230, { o: 1, x, y: 11 }), f(at + 300, { o: 0, x, y: 11 }), f(950, { o: 0 })]
    return {
      total: 950,
      hits: [{ t: 120, v: 0.6 }, { t: 450, v: 1 }],
      tracks: { high: half(-1), low: half(1), pill: [f(0), f(210, { r: -5 }), f(350, { r: -5 }, FALL), f(450, {}, OUT), f(510, { r: 4 }), f(620, { r: -1 }), f(710), f(950)], fxGrain0: grain(130, -1.5), fxGrain1: grain(170, 1.6), fxGrain2: grain(210, 0) },
    }
  },
  pause: () => {
    // They run, brake and lean over their own feet.
    const bar = late => [f(0), f(130 + late, { x: -1.8, k: 5 }, FALL), f(290 + late, { x: 2.4, k: 7 }, OUT), f(360 + late, { x: 2.5, k: -8 }), f(500 + late, { x: 1.4, k: 4 }), f(620 + late, { x: 0.3, k: -2 }), f(720 + late), f(950)]
    return {
      total: 950,
      hits: [{ t: 290, v: 1 }],
      pan: ['right', 'x', 0.06],
      tracks: { right: bar(0), left: bar(18), fxRun: [f(0, { o: 0, x: 0, sx: 0.4 }, 'step-end'), f(230, { o: 0, x: 0, sx: 0.4 }, OUT), f(300, { o: 1, x: 0, sx: 1 }), f(370, { o: 1, x: 0.6, sx: 0.8 }), f(470, { o: 0, x: 1.4, sx: 0.3 }), f(950, { o: 0 })] },
    }
  },
  keyboard: () => {
    // The space bar is struck, and the keys jump from the middle outwards.
    const column = i => {
      const far = Math.abs(i - 2)
      const at = 215 + 45 * far
      return [f(0), f(at, {}, OUT), f(at + 90, { y: -1.7 + 0.3 * far }, FALL), f(at + 190, { y: 0.4 }), f(at + 270, { y: -0.25 }), f(at + 350), f(900)]
    }
    return {
      total: 900,
      hits: [{ t: 200, v: 1 }, { t: 420, v: 0.35 }],
      tracks: {
        board: [f(0), f(110, { y: -0.6 }, FALL), f(200, {}, OUT), f(250, { y: 1, sy: 0.95 }), f(360, { y: -0.4, sy: 1.02 }), f(470), f(900)],
        space: [f(0), f(110, { y: -0.4, sx: 1.05 }, FALL), f(200, { y: 0.9, sx: 0.82 }, OUT), f(290, { y: 0.7, sx: 0.88 }), f(400, { y: -0.3, sx: 1.04 }), f(500), f(900)],
        ...Object.fromEntries([0, 1, 2, 3, 4].map(i => [`column${i}`, column(i)])),
      },
    }
  },
  bluetooth: () => {
    // Two devices find each other: one dot from each side snaps on.
    const dock = side => [f(0, { o: 0, x: -3 * side, s: 0.4 }, 'step-end'), f(60, { o: 1, x: -3 * side, s: 0.4 }, OUT), f(180, { o: 1, x: -2.6 * side, s: 1.1 }, FALL), f(320, { o: 1, x: 2.1 * side }, OUT), f(380, { o: 1, x: 0.4 * side, s: 1.25 }), f(480, { o: 1, x: 1 * side }), f(700, { o: 1, x: 1 * side }, FALL), f(810, { o: 0, x: 3.2 * side, s: 0.2 }), f(1000, { o: 0 })]
    return {
      total: 1000,
      hits: [{ t: 320, v: 1 }],
      tracks: {
        sign: [f(0), f(180, { s: 0.9 }), f(260, { s: 0.88 }, FALL), f(320, { s: 0.86 }, OUT), f(400, { s: 0.98 }), f(500, { s: 0.88 }), f(700, { s: 0.9 }), f(820, { s: 1.03 }), f(910), f(1000)],
        loops: [f(0), f(320, {}, OUT), f(380, { sx: 0.82, sy: 1.05 }), f(480, { sx: 1.08, sy: 0.98 }), f(580, { sx: 0.98 }), f(660), f(1000)],
        arms: [f(0), f(320, {}, OUT), f(380, { sx: 0.93, sy: 1.04 }), f(480, { sx: 1.05 }), f(580, { sx: 0.98 }), f(660), f(1000)],
        fxDot0: dock(1), fxDot1: dock(-1),
      },
    }
  },
  monitor: () => ({
    total: 1050,
    hits: [{ t: 190, v: 0.35 }, { t: 390, v: 1 }],
    pan: ['fxBall', 'x', 0.05],
    tracks: {
      // A screensaver: the ball drifts to the lower edge and hits the corner.
      monitor: [f(0), f(190, {}, OUT), f(230, { y: 0.3 }), f(390, {}, OUT), f(445, { r: 5, x: 0.6 }), f(560, { r: -2.5 }), f(670, { r: 1.2 }), f(770), f(1050)],
      fxBall: [f(0, { o: 0, x: -1, y: 0, s: 0.3 }, 'step-end'), f(50, { o: 1, x: -1, y: 0, s: 0.3 }, 'linear'), f(190, { o: 1, x: 4, y: 4.3 }, 'linear'), f(215, { o: 1, x: 5, y: 3.7, sy: 0.8 }, 'linear'), f(390, { o: 1, x: 11.4, y: -1.6 }, OUT), f(425, { o: 1, x: 11.6, y: -1.8, s: 0.75 }), f(640, { o: 1, x: 6.4, y: 2.4 }), f(780, { o: 0, x: 4.6, y: 3.8, s: 0.3 }), f(1050, { o: 0 })],
    },
  }),
  mouse: () => {
    // Three notches down, then the wheel springs back.
    const notch = [[0, 0], [130, -0.5], [180, 1.1], [270, 1.1], [320, 2.3], [410, 2.3], [460, 3.6], [560, 3.6], [660, -0.6], [740, 0.25], [820, 0]]
    return {
      total: 950,
      hits: [{ t: 180, v: 0.6 }, { t: 320, v: 0.7 }, { t: 460, v: 1 }],
      tracks: {
        mouse: [f(0), f(180, {}, OUT), f(215, { y: 0.4 }), f(270), f(320, {}, OUT), f(355, { y: 0.5 }), f(410), f(460, {}, OUT), f(510, { y: 0.9, sy: 0.97 }), f(660, { y: -0.6, sy: 1.02 }), f(760), f(950)],
        wheel: [...notch.map(([t, y], i) => f(t, { y, sy: [2, 4, 6].includes(i) ? 0.84 : 1 }, OUT)), f(950)],
        wire: [...notch.map(([t, y]) => f(t, { y }, OUT)), f(950)],
      },
    }
  },
  rain: () => {
    // The cloud is wrung out once. The drops shoot down and new ones form.
    const drop = late => [f(0, { o: 1 }), f(150, { o: 1, s: 1.05 }), f(230 + late, { o: 1 }, FALL), f(390 + late, { o: 1, x: -2.8, y: 4.6 }), f(420 + late, { o: 0, x: -3.2, y: 5.4 }, 'step-end'), f(560 + late, { o: 0, x: 1.4, y: -1.4, s: 0.2 }, OUT), f(690 + late, { o: 1, x: -0.2, y: 0.2, s: 1.08 }), f(780 + late, { o: 1 }), f(1050, { o: 1 })]
    return {
      total: 1050,
      hits: [{ t: 240, v: 1 }],
      tracks: {
        cloud: [f(0), f(120, { sx: 1.05, sy: 1.04 }, FALL), f(240, { sx: 0.84, sy: 1.02 }, OUT), f(330, { sx: 0.86, y: -0.6 }), f(480, { sx: 1.05, sy: 0.96 }), f(600, { sx: 0.98, sy: 1.02 }), f(710), f(1050)],
        drop2: drop(0), drop4: drop(35), drop3: drop(65), drop0: drop(95), drop1: drop(130),
      },
    }
  },
  snowflake: () => {
    // It melts to a seed, and the crystal shoots out, one axis after the other.
    const axis = (at, i) => [f(0, { o: 1 }), f(150, { o: 1, s: 0.24 }), f(215, { o: i ? 0 : 1, s: 0.24 }), f(at + 10, { o: i ? 0 : 1, s: 0.24 }, OUT), f(at + 30, { o: 1, s: 0.55 }, OUT), f(at + 90, { o: 1, s: 1.16 }), f(at + 180, { o: 1, s: 0.96 }), f(at + 260, { o: 1 }), f(1000, { o: 1 })]
    return {
      total: 1000,
      hits: [{ t: 210, v: 0.5 }, { t: 320, v: 0.65 }, { t: 430, v: 1 }],
      tracks: {
        flake: [f(0), f(150, { r: -12 }), f(210, { r: -12 }, OUT), f(530, { r: 5 }), f(660, { r: -2 }), f(780), f(1000)],
        axis0: axis(210, 0), axis1: axis(320, 1), axis2: axis(430, 2),
      },
    }
  },
  wind: () => {
    // One gust sweeps the lines away to the right, and the next ones blow in.
    const line = late => [f(0, { d: 0 }), f(90 + late, { d: 0.06 }, FALL), f(330 + late, { d: -1.1 }, 'step-end'), f(350 + late, { d: 1.1 }, OUT), f(640 + late, { d: 0 }), f(1000, { d: 0 })]
    return {
      total: 1000,
      hits: [{ t: 170, v: 1 }],
      pan: ['wind', 'x', 0.2],
      tracks: {
        wind: [f(0), f(110, { x: -1.4 }, FALL), f(300, { x: 1.8, k: -5 }), f(420, { x: 1.4, k: -4 }, OUT), f(660, { x: -0.6, k: 2 }), f(780, { x: 0.2 }), f(870), f(1000)],
        line0: line(60), line1: line(0), line2: line(110),
      },
    }
  },
  temperature: () => ({
    total: 1000,
    hits: [{ t: 350, v: 1 }],
    pan: ['glass', 'x', 0.1],
    tracks: {
      // The mercury sinks, then it shoots up and knocks against the top.
      glass: [f(0), f(350, {}, OUT), f(410, { y: -1.6, sy: 1.03 }), f(510, { y: 0.3, sy: 0.97 }), ...[0.6, -0.6, 0.4, -0.3].map((x, i) => f(560 + 45 * i, { x }, 'linear')), f(760), f(1000)],
      column: [f(0), f(200, { sy: 0.12 }), f(240, { sy: 0.1 }, FALL), f(350, { sy: 1.08 }, OUT), f(430, { sy: 0.86 }), f(540, { sy: 1.05 }), f(640, { sy: 0.98 }), f(730), f(1000)],
      bulb: [f(0), f(200, { s: 1.22 }), f(240, { s: 1.24 }, FALL), f(350, { s: 0.96 }, OUT), f(460, { s: 1.12 }), f(570, { s: 0.97 }), f(660), f(1000)],
    },
  }),
  safe: () => ({
    total: 1050,
    step: 360,
    hits: [{ t: 130, v: 0.35 }, { t: 400, v: 1 }],
    tracks: {
      // The wheel is spun once around, and two bolts shoot into the wall.
      wheel: [f(0), f(130, { r: -24 }, SOFT), f(400, { r: 372 }, OUT), f(480, { r: 352 }), f(570, { r: 364 }), f(660, { r: 360 }), f(1050, { r: 360 })],
      safe: [f(0), f(400, {}, OUT), f(450, { x: 0.9, r: 1.5 }), f(550, { x: -0.4, r: -0.7 }), f(640, { x: 0.15 }), f(720), f(1050)],
      fxBolts: [f(0, { o: 0, sx: 0.05 }, 'step-end'), f(340, { o: 1, sx: 0.05 }, FALL), f(400, { o: 1, sx: 1.2 }, OUT), f(470, { o: 1, sx: 1 }), f(800, { o: 1, sx: 1 }), f(900, { o: 0, sx: 0.05 }), f(1050, { o: 0, sx: 0.05 })],
    },
  }),
  crown: () => {
    // The pearls leap off their points and drop back on.
    const tip = at => [f(0, { o: 0 }, 'step-end'), f(165, { o: 1 }, 'step-end'), f(at - 5, { o: 0 }), f(1000, { o: 0 })]
    const pearl = (at, high, x) => [f(0), f(140, { y: 0.3 }, OUT), f(140 + (at - 140) * 0.5, { y: -high, x }, FALL), f(at, {}, OUT), f(at + 45, { sx: 1.12, sy: 0.8 }), f(at + 110, { y: -0.7 }, FALL), f(at + 180), f(1000)]
    return {
      total: 1000,
      hits: [{ t: 380, v: 0.45 }, { t: 470, v: 0.55 }, { t: 570, v: 1 }],
      tracks: {
        crown: [f(0), f(80, { sy: 0.92, sx: 1.02 }, FALL), f(140, { sy: 1.03 }, OUT), f(240, { y: -0.6 }), f(330), f(570, {}, OUT), f(620, { sy: 0.95, sx: 1.02 }), f(720, { sy: 1.02 }), f(810), f(1000)],
        fxTip0: tip(380), fxTip1: tip(570), fxTip2: tip(470),
        pearl0: pearl(380, 4.4, -1.1), pearl2: pearl(470, 5.4, 1.1), pearl1: pearl(570, 5.2, 0),
      },
    }
  },
  atom: () => {
    // The core gives a kick, and an electron races once around its orbit.
    const from = 170
    const lap = 620
    const place = i => {
      const a = (-0.75 + (2 * i) / 24) * Math.PI
      const [u, v] = [12.64 * Math.cos(a), 6.32 * Math.sin(a)]
      return { x: (u - v) * Math.SQRT1_2, y: (u + v) * Math.SQRT1_2 }
    }
    return {
      total: 1000,
      hits: [{ t: from, v: 1 }, { t: 790, v: 0.3 }],
      pan: ['fxElectron', 'x', 0.05],
      tracks: {
        atom: [f(0), f(from, {}, OUT), f(250, { r: 7 }), f(420, { r: -4 }), f(560, { r: 2 }), f(690), f(1000)],
        core: [f(0), f(110, { s: 0.7 }, FALL), f(from, { s: 0.75 }, OUT), f(250, { s: 1.35 }), f(370, { s: 0.92 }), f(470), f(790, {}, OUT), f(840, { s: 1.18 }), f(930), f(1000)],
        fxElectron: [f(0, { o: 0, ...place(0), s: 0.3 }, 'step-end'), f(from, { o: 1, ...place(0), s: 0.3 }, 'linear'), ...Array.from({ length: 25 }, (_, i) => f(from + 40 + (lap - 40) * (i / 24) ** 1.15, { o: 1, ...place(i) }, 'linear')), f(860, { o: 0, ...place(25), s: 0.2 }), f(1000, { o: 0 })],
      },
    }
  },
  testTube: () => {
    // A shake, and it fizzes over.
    const bubble = (at, x, y) => [f(0, { o: 0, s: 0.2, x: -0.6, y: 1 }, 'step-end'), f(at, { o: 1, s: 0.2, x: -0.6, y: 1 }, OUT), f(at + 170, { o: 1, s: 1, x: x * 0.7, y: y * 0.8 }), f(at + 270, { o: 1, s: 1.1, x, y }, OUT), f(at + 310, { o: 0, s: 1.35, x, y }), f(1000, { o: 0 })]
    return {
      total: 1000,
      hits: [{ t: 260, v: 1 }],
      tracks: {
        tube: [f(0), f(80, { r: -8 }), f(160, { r: 7 }), f(230, { r: -6 }, OUT), f(330, { r: 3 }), f(440, { r: -2 }), f(540), f(1000)],
        drop: [f(0), f(80, { y: 0.4 }), f(160, { y: -0.8 }), f(260, {}, OUT), f(350, { y: 0.9, sx: 1.1, sy: 0.88 }), f(470, { y: -0.4, sy: 1.05 }), f(580), f(1000)],
        fxBubble0: bubble(250, 0.8, -4.4), fxBubble1: bubble(370, -4, -2.6), fxBubble2: bubble(480, 4, -1.6),
      },
    }
  },
  stethoscope: () => ({
    total: 1000,
    hits: [{ t: 200, v: 1 }, { t: 380, v: 0.6 }],
    tracks: {
      // It is held to a chest and hears one beat, strong and weak.
      chest: [f(0), f(130, { s: 0.92 }, FALL), f(200, { s: 0.9 }, OUT), f(260, { s: 1.28 }), f(380, { s: 0.92 }, OUT), f(440, { s: 1.16 }), f(560, { s: 0.97 }), f(660), f(1000)],
      tube: [f(0), f(200, {}, OUT), f(280, { sy: 1.05, sx: 0.98 }), f(380, { sy: 0.98 }, OUT), f(460, { sy: 1.03 }), f(570), f(1000)],
      head: [f(0), f(230, {}, OUT), f(310, { sx: 1.09, y: -0.6 }), f(410, { sx: 0.97 }, OUT), f(490, { sx: 1.05, y: -0.3 }), f(600, { sx: 0.99 }), f(690), f(1000)],
      fxRing: [f(0, { o: 0, s: 0.6 }, 'step-end'), f(210, { o: 1, s: 0.6 }, OUT), f(350, { o: 0, s: 1.15 }, 'step-end'), f(390, { o: 0.7, s: 0.6 }, OUT), f(540, { o: 0, s: 1.05 }), f(1000, { o: 0 })],
    },
  }),
  syringe: () => {
    const drop = (at, x, y) => [f(0, { o: 0, s: 0.4 }, 'step-end'), f(at, { o: 1, s: 0.4 }, OUT), f(at + 100, { o: 1, x: x * 0.6, y: y * 0.3 }, FALL), f(at + 300, { o: 0, x, y }), f(1000, { o: 0 })]
    return {
      total: 1000,
      hits: [{ t: 300, v: 1 }],
      tracks: {
        // The plunger is pushed in, and the needle squirts.
        syringe: [f(0), f(170, { x: 1.2, y: -1.2 }), f(300, { x: 0.6, y: -0.6 }, OUT), f(370, { x: 1.8, y: -1.8 }), f(520, { x: -0.3, y: 0.3 }), f(640, { x: 0.1, y: -0.1 }), f(730), f(1000)],
        plunger: [f(0), f(170, { x: 0.2, y: -0.2 }, FALL), f(300, { x: -0.95, y: 0.95 }, OUT), f(480, { x: -0.95, y: 0.95 }), f(680, { x: 0.3, y: -0.3 }), f(780), f(1000)],
        fxDrop0: drop(300, -3.2, 1.6), fxDrop1: drop(370, 0.4, 3.6),
      },
    }
  },
  plug: () => ({
    total: 1000,
    hits: [{ t: 260, v: 1 }],
    tracks: {
      // The plug is pushed in, and it sparks.
      disc: [f(0), f(260, {}, OUT), f(320, { y: -1, s: 1.04 }), f(440, { y: 0.3, s: 0.98 }), f(550), f(1000)],
      plug: [f(0), f(140, { y: 1, sy: 0.94 }, FALL), f(260, { y: -1.5 }, OUT), f(310, { y: -1, sx: 1.08, sy: 0.93 }), f(400, { y: -1.3 }), f(620, { y: -1.3 }), f(780, { y: 0.4 }), f(870), f(1000)],
      fxSpark: flash(265, 1000, 0.6),
    },
  }),
  usb: () => {
    const arm = side => [f(0), f(320, {}, OUT), f(385, { r: 11 * side }), f(500, { r: -5 * side }), f(610, { r: 2 * side }), f(700), f(1000)]
    return {
      total: 1000,
      hits: [{ t: 320, v: 1 }],
      tracks: {
        // Pushed into its port. The arms swing on from the knock.
        usb: [f(0), f(190, { y: 0.6, s: 0.84 }, FALL), f(320, { y: -4.2, s: 0.84 }, OUT), f(370, { y: -3.2, sx: 0.88, sy: 0.8 }), f(470, { y: -3.8, s: 0.84 }), f(650, { y: -3.7, s: 0.84 }), f(810, { y: 0.4, s: 1.02 }), f(900), f(1000)],
        arm0: arm(-1), arm1: arm(1),
        fxPort: [f(0, { o: 0, y: -1.4 }), f(190, { o: 1, y: 0 }, FALL), f(320, { o: 1 }, OUT), f(370, { o: 1, y: -0.9 }), f(480, { o: 1, y: 0.1 }), f(660, { o: 1 }), f(800, { o: 0, y: -1.4 }), f(1000, { o: 0 })],
      },
    }
  },
  flashlight: () => ({
    total: 1000,
    hits: [{ t: 190, v: 1 }, { t: 680, v: 0.4 }],
    tracks: {
      // The button slides up and the beam comes on. It slides back and the beam is gone.
      lamp: [f(0), f(110, { y: 0.6 }), f(190, { y: 0.8 }, OUT), f(260, { y: 1.8, sy: 0.96 }), f(380, { y: 0.8 }), f(640, { y: 0.8 }), f(760, { y: -0.2 }), f(850), f(1000)],
      button: [f(0), f(110, { y: 0.4 }, FALL), f(190, { y: -0.8 }, OUT), f(240, { y: -0.6, sy: 0.88 }), f(320, { y: -0.8 }), f(610, { y: -0.8 }, FALL), f(680, { y: 0.3 }, OUT), f(760), f(1000)],
      fxBeam: [f(0, { o: 0, sy: 0.2, sx: 0.8 }, 'step-end'), f(195, { o: 1, sy: 0.2, sx: 0.8 }, OUT), f(290, { o: 1, sy: 1.15, sx: 1.05 }), f(390, { o: 1 }), f(680, { o: 1 }, 'step-end'), f(690, { o: 0 }), f(1000, { o: 0 })],
    },
  }),
  siren: () => {
    // The lamp turns twice, and its light passes from ray to ray.
    const ray = at => [f(0, { o: 1 }), f(80, { o: 0.15, s: 0.9 }), f(at, { o: 0.15, s: 0.9 }, OUT), f(at + 60, { o: 1, s: 1.25 }), f(at + 190, { o: 0.15, s: 0.95 }), f(at + 350, { o: 0.15, s: 0.95 }, OUT), f(at + 410, { o: 1, s: 1.2 }), f(at + 530, { o: 1 }), f(1100, { o: 1 })]
    return {
      total: 1100,
      hits: [{ t: 120, v: 1 }, { t: 470, v: 0.8 }],
      pan: ['shine', 'sx', -0.3],
      tracks: {
        siren: [f(0), f(80, { sy: 0.96 }), ...[0, 1].flatMap(n => [f(120 + 350 * n, { sy: 0.97 }, OUT), f(200 + 350 * n, { sy: 1.05, sx: 0.99 }), f(330 + 350 * n, { sy: 0.99 })]), f(780), f(1100)],
        // It fades while it is seen from the side, or it would be a thin line.
        shine: [f(0, { o: 1 }), f(120, { o: 1 }, FALL), ...[1, -1, 1, -1].flatMap((side, i) => [f(180 + 170 * i, { o: 0, sx: 0.5 * side }, 'step-end'), f(210 + 170 * i, { o: 0, sx: -0.5 * side }, OUT), f(270 + 170 * i, { o: 1, sx: -side })]), f(1100, { o: 1 })],
        light0: ray(120), light1: ray(220), light2: ray(320),
      },
    }
  },
  bus: () => {
    // The wiper takes the rain off the windscreen, there and back.
    const drop = (on, off) => [f(0, { o: 0, s: 0 }, 'step-end'), f(on, { o: 1, s: 0 }, OUT), f(on + 70, { o: 1, s: 1 }), f(off, { o: 1, s: 1 }, 'step-end'), f(off + 5, { o: 0, s: 1 }), f(1050, { o: 0 })]
    const mirror = side => [f(0), f(400, {}, OUT), f(450, { r: 9 * side }), f(560, { r: -5 * side }), f(720, {}, OUT), f(770, { r: -7 * side }), f(860, { r: 3 * side }), f(940), f(1050)]
    return {
      total: 1050,
      hits: [{ t: 200, v: 1 }, { t: 500, v: 0.7 }],
      pan: ['bus', 'r', 0.1],
      tracks: {
        bus: [f(0), f(190, { r: -1 }), f(410, { r: 1.6 }, OUT), f(500, { r: 1 }), f(710, { r: -1.6 }, OUT), f(820, { r: 0.6 }), f(910), f(1050)],
        fxWiper: [f(0, { o: 0, r: -74 }, 'step-end'), f(90, { o: 1, r: -74 }), f(180, { o: 1, r: -76 }), f(410, { o: 1, r: 72 }), f(490, { o: 1, r: 74 }), f(720, { o: 1, r: -74 }, 'linear'), f(800, { o: 0, r: -74 }), f(1050, { o: 0, r: -74 })],
        mirror0: mirror(1), mirror1: mirror(1),
        fxRain0: drop(20, 245), fxRain1: drop(60, 270), fxRain2: drop(40, 305), fxRain3: drop(80, 345),
      },
    }
  },
  bicycle: () => ({
    total: 1050,
    hits: [{ t: 150, v: 0.4 }, { t: 560, v: 1 }],
    tracks: {
      // One wheelie.
      bike: [f(0), f(150, { r: 2, y: 0.3 }, OUT), f(350, { r: -25 }), f(430, { r: -24 }, FALL), f(560, {}, OUT), f(640, { r: -5 }, FALL), f(720, {}, OUT), f(760, { r: -1.2 }), f(810), f(1050)],
      rider: [f(0), f(150, { sy: 0.92, r: 3 }, OUT), f(350, { r: -6 }), f(560, {}, OUT), f(615, { sy: 0.9, r: 3 }), f(730, { sy: 1.03 }), f(830), f(1050)],
      head: [f(0), f(150, { x: 0.4, y: 0.3 }, OUT), f(370, { x: -0.8, r: -8 }), f(580, { y: 0.2 }, OUT), f(640, { x: 0.5, y: 0.9 }), f(760, { y: -0.3 }), f(860), f(1050)],
      wheel1: [f(0), f(560, {}, OUT), f(605, { sx: 1.1, sy: 0.82 }), f(690, { sy: 1.05 }), f(780), f(1050)],
    },
  }),
  suitcase: () => ({
    total: 1000,
    hits: [{ t: 210, v: 0.55 }, { t: 600, v: 1 }],
    tracks: {
      // The handle is pulled out until it catches, and pushed home.
      handle: [f(0), f(90, { y: 0.6 }, FALL), f(210, { y: -4.2 }, OUT), f(260, { y: -3.7 }), f(330, { y: -4 }), f(480, { y: -4.1 }, FALL), f(600, { y: 0.4 }, OUT), f(660, { y: -0.4 }), f(740), f(1000)],
      case: [f(0), f(90, { sy: 0.98 }), f(210, {}, OUT), f(260, { y: -1.1, sy: 1.03 }), f(370), f(600, {}, OUT), f(650, { sx: 1.03, sy: 0.93 }), f(750, { sy: 1.015 }), f(840), f(1000)],
      ...Object.fromEntries([0, 1].map(i => [`rivet${i}`, [f(0), f(600, {}, OUT), f(670, { y: 0.4, s: 1.3 }), f(780, { y: -0.2, s: 0.94 }), f(870), f(1000)]])),
    },
  }),
  basketball: () => ({
    total: 1050,
    step: 360,
    hits: [{ t: 330, v: 1 }, { t: 640, v: 0.5 }, { t: 820, v: 0.22 }],
    tracks: {
      // Dribbled once and left to bounce out, with a spin.
      ball: [f(0), f(180, { y: -4.4 }, FALL), f(330, { sx: 1, sy: 1 }, OUT), f(365, { sx: 1.12, sy: 0.82 }), f(405, {}, OUT), f(520, { y: -3 }, FALL), f(640, {}, OUT), f(670, { sx: 1.06, sy: 0.92 }), f(700, {}, OUT), f(760, { y: -0.9 }, FALL), f(820, {}, OUT), f(845, { sx: 1.02, sy: 0.97 }), f(880), f(1050)],
      seams: [f(0, {}, 'linear'), f(330, { r: 150 }, 'linear'), f(640, { r: 285 }, OUT), f(900, { r: 360 }), f(1050, { r: 360 })],
    },
  }),
  speaker: () => ({
    total: 900,
    hits: [{ t: 180, v: 1 }],
    tracks: {
      // One thump of the bass, and the box hops.
      woofer: [f(0), f(110, { s: 0.72 }, FALL), f(180, { s: 0.8 }, OUT), f(230, { s: 1.17 }), f(330, { s: 0.9 }), f(430, { s: 1.08 }), f(530, { s: 0.98 }), f(620), f(900)],
      tweeter: [f(0), f(200, {}, OUT), f(260, { s: 1.14, y: -0.4 }), f(350, { s: 0.88 }), f(440, { s: 1.06 }), f(540), f(900)],
      box: [f(0), f(110, { sx: 0.97, sy: 0.97 }), f(180, {}, OUT), f(270, { y: -2.6, sx: 1.04, sy: 1.03, r: 2 }, FALL), f(390, {}, OUT), f(440, { sx: 1.03, sy: 0.95 }), f(540, { sy: 1.01 }), f(630), f(900)],
    },
  }),
  undo: () => ({
    total: 1000,
    hits: [{ t: 170, v: 0.45 }, { t: 540, v: 1 }],
    tracks: {
      // The last step rolls into the tail, runs through the arrow like something swallowed, and the head gulps.
      fxStep: [f(0, { o: 0, x: -6, s: 0.3 }, 'step-end'), f(20, { o: 1, x: -6, s: 0.3 }, OUT), f(100, { o: 1, x: -5 }, FALL), ...along(bend(1), 170, 540).map(([t, x, y]) => f(t, { o: 1, x, y }, 'linear')), f(610, { o: 0, x: -3.4, y: -10, s: 0.2 }), f(1000, { o: 0, x: -3.4, y: -10, s: 0.2 })],
      arrow: [f(0), f(170, {}, OUT), f(220, { x: 0.7, r: 1.5 }), f(320), f(480, { x: 0.6 }, FALL), f(540, { x: 0.3 }, OUT), f(620, { x: -2.2, r: -9 }), f(740, { x: 0.8, r: 4 }), f(840, { x: -0.3, r: -1.5 }), f(920), f(1000)],
    },
  }),
  redo: () => ({
    total: 950,
    hits: [{ t: 90, v: 0.35 }, { t: 350, v: 1 }],
    pan: ['fxStep', 'x', 0.05],
    tracks: {
      // The next step is squeezed through the arrow and shot out of its head.
      fxStep: [f(0, { o: 0, s: 0.2 }, 'step-end'), f(60, { o: 1, s: 0.2 }, OUT), f(150, { o: 1, s: 1.1 }), ...along(bend(-1), 190, 350).map(([t, x, y]) => f(t, { o: 1, x, y }, 'linear')), f(430, { o: 1, x: 9.4, y: -10.6, sx: 1.2, sy: 0.85 }, OUT), f(540, { o: 0, x: 11, y: -10.2, s: 0.5 }), f(950, { o: 0 })],
      arrow: [f(0), f(150, { sx: 0.88, sy: 1.06 }), f(270, { sx: 0.86, sy: 1.06 }, FALL), f(350, { sx: 1.06, sy: 0.97 }, OUT), f(420, { x: -2.4, r: -5 }), f(550, { x: 0.8, r: 2 }), f(660, { x: -0.3 }), f(760), f(950)],
    },
  }),
  zoomIn: () => ({
    total: 1000,
    hits: [{ t: 310, v: 1 }, { t: 640, v: 0.4 }],
    tracks: {
      // The plus swells until it touches the rim, and snaps back.
      plus: [f(0), f(110, { s: 0.7 }, FALL), f(310, { s: 2.7 }, OUT), f(360, { s: 2.5 }), f(430, { s: 2.65 }), f(520, { s: 2.6 }, FALL), f(640, { s: 0.75 }, OUT), f(730, { s: 1.15 }), f(820, { s: 0.96 }), f(900), f(1000)],
      lens: [f(0), f(110, { s: 0.96 }), f(270, {}, FALL), f(310, { s: 1.02 }, OUT), f(370, { s: 1.13 }), f(470, { s: 1.08 }), f(540, { s: 1.09 }, FALL), f(640, { s: 0.95 }, OUT), f(740, { s: 1.03 }), f(840), f(1000)],
      glass: [f(0), f(310, {}, OUT), f(380, { r: -5 }), f(500, { r: -2 }), f(640, {}, OUT), f(700, { r: 3 }), f(800, { r: -1 }), f(890), f(1000)],
    },
  }),
  swap: () => {
    // They get small, pass side by side and turn over, so that they do not touch and their heads point outwards in both lanes.
    const lane = side => [f(0), f(90, { x: 1.6 * side }, FALL), f(170, { x: 5.4 * side, y: 5 * side, s: 0.5, sy: 0 }, 'linear'), f(215, { x: 4.8 * side, y: 8.8 * side, s: 0.75, sy: -0.8 }, 'linear'), f(260, { y: 10 * side, sy: -1 }, OUT), f(320, { x: 0.8 * side, y: 10.8 * side, sy: -1 }), f(410, { y: 10 * side, sy: -1 }), f(560, { x: 0.8 * side, y: 10 * side, sy: -1 }, FALL), f(640, { x: 5.4 * side, y: 5 * side, s: 0.5, sy: 0 }, 'linear'), f(685, { x: 4.8 * side, y: 1.2 * side, s: 0.75, sy: 0.8 }, 'linear'), f(730, {}, OUT), f(790, { x: 0.9 * side, y: -0.6 * side }), f(880), f(1050)]
    return { total: 1050, hits: [{ t: 260, v: 0.6 }, { t: 730, v: 1 }], pan: ['upper', 'x', 0.08], tracks: { upper: lane(1), lower: lane(-1) } }
  },
  block: () => ({
    total: 1000,
    hits: [{ t: 340, v: 1 }, { t: 540, v: 0.4 }],
    tracks: {
      bar: [f(0), f(60, { r: 2 }), f(200, { r: -46 }), f(235, { r: -46 }, FALL), f(340, {}, OUT), f(440, { r: -12 }, FALL), f(540, {}, OUT), f(590, { r: -3.5 }, FALL), f(650), f(1000)],
      ring: [f(0), f(200, { r: -3 }), f(340, {}, OUT), f(395, { r: 7, x: 0.5, y: 0.8 }), f(500, { r: -3 }), f(600, { r: 1.5 }), f(700), f(1000)],
    },
  }),
  fingerprint: () => {
    const ridge = at => [f(0, { o: 1 }), f(110, { o: 0.18 }), f(at, { o: 0.18, s: 0.97 }, OUT), f(at + 50, { o: 1, s: 1.07 }), f(at + 160, { o: 1, s: 0.99 }), f(at + 240, { o: 1 }), f(1000, { o: 1 })]
    return {
      total: 1000,
      hits: [{ t: 230, v: 0.5 }, { t: 330, v: 0.55 }, { t: 430, v: 0.65 }, { t: 540, v: 1 }],
      tracks: {
        finger: [f(0), f(130, { s: 0.88 }), f(520, { s: 0.92 }), f(540, { s: 0.92 }, OUT), f(620, { s: 1.06 }), f(740, { s: 0.98 }), f(840), f(1000)],
        ridge0: ridge(230), ridge1: ridge(330), ridge2: ridge(430), ridge3: ridge(540),
      },
    }
  },
  task: () => ({
    total: 950,
    hits: [{ t: 90, v: 0.35 }, { t: 360, v: 1 }],
    tracks: {
      // The clip swings up on one side, opens and bites the board.
      clasp: [f(0), f(90, { y: 0.4 }, OUT), f(210, { y: -0.7, r: -31 }), f(270, { y: -0.7, r: -33 }, FALL), f(360, {}, OUT), f(410, { y: 0.8, sx: 1.08, sy: 0.82 }), f(510, { y: -0.4, sy: 1.06 }), f(610), f(950)],
      // The edge behind the clip.
      fxEdge: [f(0, { o: 0 }), f(110, { o: 0 }), f(170, { o: 1 }), f(310, { o: 1 }), f(350, { o: 0 }), f(950, { o: 0 })],
      board: [f(0), f(210, { y: 0.4, r: 1 }), f(360, {}, OUT), f(415, { y: 1, sx: 1.03, sy: 0.93 }), f(530, { y: -0.7, sy: 1.02, r: -1.2 }), f(640, { r: 0.5 }), f(730), f(950)],
      tick: [f(0), f(360, {}, OUT), f(440, { y: -1.6, r: -7 }, FALL), f(550, { y: 0.3, sy: 0.9 }), f(640, { y: -0.2 }), f(720), f(950)],
    },
  }),
  inbox: () => ({
    total: 1050,
    hits: [{ t: 90, v: 0.3 }, { t: 330, v: 1 }],
    tracks: {
      fxMail: [f(0, { o: 0, y: -11.8 }, 'step-end'), f(50, { o: 1, y: -11.8 }, FALL), f(330, { o: 1, y: 1.6, r: 4 }, OUT), f(400, { o: 1, y: 3.2, r: -5 }), f(500, { o: 1, y: 0.4, r: 2 }), f(620, { o: 1, y: 0.8 }), f(700, { o: 1, y: 0.4 }, FALL), f(840, { o: 1, y: 12 }, 'step-end'), f(850, { o: 0, y: 12 }), f(1050, { o: 0, y: 12 })],
      tray: [f(0), f(330, {}, OUT), f(395, { y: 1.3 }), f(500, { y: -0.7 }), f(600, { y: 0.3 }), f(690), f(1050)],
      box: [f(0), f(330, {}, OUT), f(400, { y: 0.6, sy: 0.95 }), f(510, { sy: 1.02 }), f(610), f(1050)],
    },
  }),
  edit: () => {
    // The tip of the pen follows the line that it draws.
    const [from, to] = [170, 610]
    const at = share => from + (to - from) * share
    const move = ([x, y]) => ({ x: x - 8.1, y: y - 15.9 })
    const corners = doodle.points.map((point, i) => f(at(doodle.share[i]), { ...move(point), r: i % 2 ? -17 : -9 }, 'linear'))
    return {
      total: 1100,
      hits: [{ t: 170, v: 0.6 }, { t: 330, v: 0.75 }, { t: 500, v: 1 }],
      pan: ['pen', 'x', 0.05],
      tracks: {
        pen: [f(0), f(80, { x: -1.6, y: -3, r: -4 }, FALL), ...corners, f(720, { x: 6, y: -2.4, r: -8 }), f(860, { x: 0.5, y: -1, r: -2 }), f(940), f(1100)],
        fxInk: [f(0, { o: 0, d: 1.05 }, 'step-end'), f(from, { o: 1, d: 1.02 }, 'linear'), ...doodle.share.slice(1).map(share => f(at(share), { o: 1, d: 1 - share }, 'linear')), f(780, { o: 1, d: 0 }), f(960, { o: 0, d: 0 }), f(1100, { o: 0, d: 0 })],
      },
    }
  },
  skip: () => ({
    total: 1000,
    hits: [{ t: 120, v: 0.6 }, { t: 580, v: 1 }],
    pan: ['arrow', 'x', 0.06],
    tracks: {
      // It hops over the bar and is gone, and the next one comes in from the left.
      arrow: [f(0, { o: 1 }), f(120, { o: 1, sx: 1.08, sy: 0.78 }, OUT), f(175, { o: 1, x: 2.5, y: -9.5, r: 2, s: 0.66 }), f(230, { o: 1, x: 8, y: -12.6, r: 12, s: 0.55 }, FALL), f(340, { o: 1, x: 15.3, y: -6, r: 40, s: 0.36 }), f(390, { o: 0, x: 16, y: -1, r: 50, s: 0.2 }, 'step-end'), f(405, { o: 0, x: -9.5, s: 0.3 }, 'step-end'), f(420, { o: 1, x: -9.5, s: 0.3 }, OUT), f(500, { o: 1, x: -4, y: -3.4, r: -8, s: 0.86 }, FALL), f(580, { o: 1 }, OUT), f(635, { o: 1, sx: 1.07, sy: 0.88 }), f(740, { o: 1, sx: 0.98, sy: 1.04 }), f(840, { o: 1 }), f(1000, { o: 1 })],
      bar: [f(0), f(130), f(230, { sy: 0.68 }), f(340, { sy: 0.62 }, OUT), f(430, { sy: 1.1 }), f(520, { sy: 0.97 }), f(600), f(1000)],
    },
  }),
  shuffle: () => {
    // Both lines swing around their left end until they run side by side.
    const crossed = { sx: 1.414, sy: 1 }
    const line = side => [f(0, { r: -45 * side, ...crossed }), f(110, { r: -45 * side, ...crossed }, FALL), f(240, { r: 6 * side }, OUT), f(310, { r: -3 * side }), f(390), f(550, { r: 2 * side }, FALL), f(660, { r: -45 * side, ...crossed }), f(1000, { r: -45 * side, ...crossed })]
    return {
      total: 1000,
      hits: [{ t: 240, v: 0.6 }, { t: 660, v: 1 }],
      tracks: {
        all: [f(0), f(110, { sx: 0.93, sy: 1.04 }), f(240, { sx: 1.05, sy: 0.96 }), f(390), f(550, { sx: 1.03 }), f(660, { sx: 0.92, sy: 1.05 }, OUT), f(750, { sx: 1.06, sy: 0.97 }), f(850, { sx: 0.99 }), f(930), f(1000)],
        cross: [f(0, { o: 1 }, 'step-end'), f(115, { o: 0 }, 'step-end'), f(660, { o: 1 }), f(1000, { o: 1 })],
        fxLanes: [f(0, { o: 0 }, 'step-end'), f(110, { o: 1 }, 'step-end'), f(665, { o: 0 }), f(1000, { o: 0 })],
        fxUp: line(1).map(x => ({ ...x, o: x.t >= 110 && x.t <= 660 ? 1 : 0 })), fxDown: line(-1).map(x => ({ ...x, o: x.t >= 110 && x.t <= 660 ? 1 : 0 })),
      },
    }
  },
  dislike: () => ({
    total: 950,
    hits: [{ t: 230, v: 0.75 }, { t: 450, v: 1 }],
    tracks: {
      // Two knocks on the table, the second one harder.
      hand: [f(0), f(120, { r: -13 }, FALL), f(230, { y: 2, r: 2 }, OUT), f(330, { r: -16 }, FALL), f(450, { y: 2.3, r: 3 }, OUT), f(550, { r: -6 }), f(660, { r: 2 }), f(760), f(950)],
      cuff: [f(0), f(140, { r: -4 }, FALL), f(250, { y: 1 }, OUT), f(350, { r: -5 }, FALL), f(470, { y: 1.2 }, OUT), f(580, { r: -2 }), f(700), f(950)],
      fxTable: [f(0, { o: 0, sx: 0.5 }), f(150, { o: 1 }), f(230, { o: 1 }, OUT), f(265, { o: 1, y: 0.7 }), f(330, { o: 1 }), f(450, { o: 1 }, OUT), f(490, { o: 1, y: 1 }), f(580, { o: 1 }), f(720, { o: 0, sx: 0.5 }), f(950, { o: 0 })],
    },
  }),
  gps: () => {
    const out = (x, y) => [f(0), f(180, { x: -0.7 * x, y: -0.7 * y }), f(310, { x: -0.7 * x, y: -0.7 * y }, OUT), f(400, { x: 2.4 * x, y: 2.4 * y }), f(520, { x: -0.5 * x, y: -0.5 * y }), f(620, { x: 0.3 * x, y: 0.3 * y }), f(710), f(1000)]
    return {
      total: 1000,
      hits: [{ t: 180, v: 1 }],
      tracks: {
        dot: [f(0), f(110, { s: 0.6 }, FALL), f(180, { s: 0.7 }, OUT), f(250, { s: 1.4 }), f(370, { s: 0.88 }), f(480, { s: 1.06 }), f(580), f(1000)],
        fxPing: [f(0, { o: 0, s: 0.35 }, 'step-end'), f(285, { o: 1, s: 0.9 }, OUT), f(400, { o: 0.9, s: 1.3 }), f(620, { o: 0, s: 1.6 }), f(1000, { o: 0 })],
        ring: [f(0), f(180, { s: 0.96 }), f(230, { s: 0.96 }, OUT), f(300, { s: 1.09 }), f(410, { s: 0.97 }), f(510, { s: 1.01 }), f(600), f(1000)],
        mark0: out(-1, 0), mark1: out(1, 0), mark2: out(0, -1), mark3: out(0, 1),
      },
    }
  },
  messages: () => {
    const type = at => [f(0), f(at, {}, OUT), f(at + 70, { y: -1.7 }, FALL), f(at + 150, { y: 0.3 }), f(at + 220), f(1050)]
    return {
      total: 1050,
      hits: [{ t: 170, v: 0.65 }, { t: 450, v: 1 }],
      pan: ['back', 'r', -0.03],
      tracks: {
        // The one behind speaks and ducks away, then the one in front answers.
        back: [f(0), f(80, { s: 0.88 }, FALL), f(170, { s: 1.02 }, OUT), f(240, { s: 1.09, r: 4 }), f(350, { s: 1.05, r: 2 }), f(450, { s: 0.92 }), f(600, { s: 0.94 }), f(740, { s: 1.02 }), f(840), f(1050)],
        front: [f(0), f(170, { s: 0.97 }), f(300, { s: 0.94 }), f(370, { s: 0.92 }, FALL), f(450, { s: 1.02 }, OUT), f(520, { s: 1.12, r: -4 }), f(640, { s: 0.98, r: 1.5 }), f(750, { s: 1.01 }), f(840), f(1050)],
        dot0: type(520), dot1: type(590), dot2: type(660),
      },
    }
  },
  stopwatch: () => ({
    total: 1050,
    step: 360,
    hits: [{ t: 130, v: 1 }, { t: 720, v: 0.5 }],
    tracks: {
      button: [f(0), f(60, { y: -0.5 }, FALL), f(130, { y: 1.7 }, OUT), f(190, { y: 1.4 }), f(300, { y: -0.4 }), f(390), f(1050)],
      watch: [f(0), f(130, {}, OUT), f(180, { sx: 1.04, sy: 0.92 }), f(290, { sy: 1.03 }), f(380), f(720, {}, OUT), f(770, { r: 3 }), f(860, { r: -1.5 }), f(940), f(1050)],
      hand: [f(0), f(150, { r: -10 }, 'cubic-bezier(.5, 0, .7, 1)'), f(720, { r: 360 }, OUT), f(780, { r: 368 }), f(870, { r: 358 }), f(950, { r: 360 }), f(1050, { r: 360 })],
    },
  }),
  password: () => {
    const typed = at => [f(0, { o: 1 }), f(70, { o: 1, s: 0.4 }, 'step-end'), f(80, { o: 0, s: 0.2 }, 'step-end'), f(at, { o: 1, s: 0.3 }, OUT), f(at + 50, { o: 1, s: 1.75 }), f(at + 150, { o: 1, s: 0.9 }), f(at + 230, { o: 1 }), f(950, { o: 1 })]
    const push = [200, 350, 500]
    return {
      total: 950,
      hits: push.map((t, i) => ({ t, v: [0.6, 0.7, 1][i] })),
      tracks: {
        dot0: typed(push[0]), dot1: typed(push[1]), dot2: typed(push[2]),
        body: [f(0), ...push.flatMap((t, i) => [f(t, {}, OUT), f(t + 40, { y: 0.3 + 0.2 * i, sy: 0.975 - 0.015 * i }), f(t + 130)]), f(950)],
        // It sinks as far as the upper edge of the body, so that no gap opens.
        shackle: [f(0), ...push.flatMap((t, i) => [f(t, {}, OUT), f(t + 40, { y: 0.6 + 0.4 * i }), f(t + 130)]), f(720, { y: -0.4, sy: 1.03 }), f(800, { y: 0.15 }), f(870), f(950)],
      },
    }
  },
  cube: () => {
    // The three faces come apart, hang there and snap together.
    const face = (x, y) => [f(0), f(100, { x: -0.08 * x, y: -0.08 * y }, OUT), f(250, { x, y }), f(400, { x: 0.9 * x, y: 0.9 * y }, FALL), f(500, {}, OUT), f(550, { x: -0.12 * x, y: -0.12 * y }), f(650), f(950)]
    return {
      total: 950,
      hits: [{ t: 110, v: 0.45 }, { t: 500, v: 1 }],
      tracks: {
        top: face(0, -2.8), left: face(-2.5, 1.4), right: face(2.5, 1.4),
        cube: [f(0), f(250, { s: 0.93 }), f(400, { s: 0.92, r: -5 }, FALL), f(500, { s: 1 }, OUT), f(560, { sx: 1.05, sy: 0.94, r: 2 }), f(670, { sx: 0.98, sy: 1.02, r: -1 }), f(770), f(950)],
      },
    }
  },
  openBook: () => ({
    total: 1000,
    hits: [{ t: 140, v: 0.6 }, { t: 470, v: 1 }],
    pan: ['fxPage', 'sx', 0.2],
    tracks: {
      // A page is lifted on the right, stands up and falls on the left.
      book: [f(0), f(140, { y: 0.4 }), f(300, { y: 0.8, s: 0.96 }), f(470, { y: 0.6, s: 0.97 }, OUT), f(530, { y: 1, r: -2.5, s: 0.97 }), f(650, { r: 1 }), f(760), f(1000)],
      right: [f(0), f(150, { q: 2 }), f(300, { q: -2 }), f(470), f(1000)],
      left: [f(0), f(470, { q: 0 }, OUT), f(530, { q: -4 }), f(640, { q: 2 }), f(750), f(1000)],
      fxPage: [f(0, { o: 0, sx: 0.84 }, 'step-end'), f(130, { o: 1, sx: 0.84 }, SOFT), f(290, { o: 1, sx: 0.06, y: -1.5, q: -10 }, 'linear'), f(310, { o: 1, sx: -0.06, y: -1.5, q: 10 }, FALL), f(470, { o: 1, sx: -0.96 }, OUT), f(530, { o: 0, sx: -0.98 }), f(1000, { o: 0, sx: -0.98 })],
    },
  }),
  boxing: () => ({
    total: 950,
    hits: [{ t: 260, v: 1 }],
    tracks: {
      // One uppercut. The cuff follows the fist.
      arm: [f(0), f(170, { y: 3, r: 12, x: 0.6 }, FALL), f(260, { y: -2.4, r: -6 }, OUT), f(330, { y: -2, r: -4 }), f(470, { y: 0.8, r: 3 }), f(590, { y: -0.3, r: -1.5 }), f(690), f(950)],
      fist: [f(0), f(170, { sx: 0.95, sy: 1.03 }, FALL), f(260, {}, OUT), f(310, { sx: 1.14, sy: 0.84 }), f(430, { sx: 0.97, sy: 1.03 }), f(540, { sx: 1.02, sy: 0.98 }), f(640), f(950)],
      cuff: [f(0), f(170, { y: -0.4 }, FALL), f(265, { y: 0.5 }, OUT), f(330, { y: -0.6, r: 5 }), f(450, { y: 0.3, r: -3 }), f(570, { r: 1.5 }), f(670), f(950)],
      fxPunch: flash(260, 950, 0.55),
    },
  }),
  diploma: () => ({
    total: 950,
    hits: [{ t: 320, v: 1 }],
    tracks: {
      // The seal is lifted off the sheet and pressed on.
      seal: [f(0), f(170, { s: 1.12, r: -8, y: -3 }, SOFT), f(220, { s: 1.13, r: -9, y: -3.2 }, FALL), f(320, { s: 0.94, r: 3 }, OUT), f(390, { s: 1.08 }), f(490, { s: 0.98 }), f(590), f(950)],
      fxRibbon: [f(0, { o: 0 }), f(60, { o: 1 }), f(260, { o: 1 }), f(320, { o: 0 }), f(950, { o: 0 })],
      tail0: [f(0), f(200, { r: 8 }), f(320, { r: 8 }, OUT), f(400, { r: -16 }), f(520, { r: 8 }), f(640, { r: -3 }), f(740), f(950)],
      tail1: [f(0), f(200, { r: -8 }), f(320, { r: -8 }, OUT), f(400, { r: 16 }), f(520, { r: -8 }), f(640, { r: 3 }), f(740), f(950)],
      sheet: [f(0), f(320, {}, OUT), f(370, { y: 0.9, sx: 1.03, sy: 0.93 }), f(480, { y: -0.3, sy: 1.02 }), f(580), f(950)],
      line0: [f(0), f(320, {}, OUT), f(400, { y: -0.9 }), f(520, { y: 0.3 }), f(620), f(950)],
      line1: [f(0), f(320, {}, OUT), f(380, { y: -1.2 }), f(500, { y: 0.4 }), f(600), f(950)],
    },
  }),
  support: () => ({
    total: 1000,
    hits: [{ t: 120, v: 0.45 }, { t: 390, v: 1 }],
    pan: ['bubble', 'x', 0.06],
    tracks: {
      // The answer hops up and drops onto the handset.
      bubble: [f(0), f(70, { sx: 1.08, sy: 0.88 }, FALL), f(120, { sx: 0.94, sy: 1.08 }, OUT), f(250, { x: 1, y: -4, r: 10 }, FALL), f(390, { x: -0.6, y: 0.6 }, OUT), f(440, { x: -0.8, y: 1, sx: 1.14, sy: 0.82 }), f(550, { y: -0.6, sx: 0.96, sy: 1.05 }), f(660, { sx: 1.02, sy: 0.98 }), f(750), f(1000)],
      phone: [f(0), f(120, {}, OUT), f(200, { r: -4, y: -0.4 }), f(390, { r: 0 }, OUT), f(450, { r: -11, x: -0.8, y: 1 }), f(570, { r: 6 }), f(680, { r: -3 }), f(780, { r: 1 }), f(860), f(1000)],
    },
  }),
  drawers: () => ({
    total: 950,
    hits: [{ t: 110, v: 0.45 }, { t: 470, v: 1 }],
    tracks: {
      // The upper drawer is pulled towards the eye and pushed shut.
      drawer: [f(0), f(110, {}, OUT), f(250, { y: 2.6, sx: 1.09 }), f(360, { y: 2.4, sx: 1.08 }, FALL), f(470, {}, OUT), f(520, { s: 0.97 }), f(610, { s: 1.01 }), f(690), f(950)],
      fxBack: [f(0, { o: 0 }, 'step-end'), f(110, { o: 1 }, 'step-end'), f(470, { o: 0 }), f(950, { o: 0 })],
      handle: [f(0), f(70, { y: -0.2 }, FALL), f(120, { y: 0.7 }), f(250, { y: 0.2 }), f(360, { y: 0.4 }), f(470, { y: 0 }, OUT), f(520, { y: 0.7 }), f(610, { y: -0.3 }), f(700), f(950)],
      chest: [f(0), f(110, {}, OUT), f(250, { y: 0.3 }), f(470, {}, OUT), f(530, { y: -0.9, sx: 0.98, sy: 1.03 }), f(620, {}, OUT), f(670, { sx: 1.01, sy: 0.98 }), f(750), f(950)],
    },
  }),
  armchair: () => ({
    total: 1050,
    hits: [{ t: 240, v: 1 }, { t: 440, v: 0.55 }],
    tracks: {
      // A pillow drops into the seat. The springs throw it out again.
      fxPillow: [f(0, { o: 0, y: -9, r: -30 }, 'step-end'), f(40, { o: 1, y: -9, r: -30 }, FALL), f(240, { o: 1, y: 1.6 }, OUT), f(330, { o: 1, y: 4.4, sx: 1.18, sy: 0.72 }, FALL), f(440, { o: 1, y: 1 }, OUT), f(600, { o: 1, y: -9.4, x: 1.5, r: 50 }), f(680, { o: 0, y: -10, x: 1.8, r: 70, s: 0.7 }), f(1050, { o: 0 })],
      seat: [f(0), f(240, {}, OUT), f(330, { sx: 1.05, sy: 0.84 }, FALL), f(440, { sx: 0.97, sy: 1.08 }, OUT), f(540, { sx: 1.02, sy: 0.96 }), f(640, { sx: 0.99, sy: 1.02 }), f(740), f(1050)],
      back: [f(0), f(240, {}, OUT), f(340, { y: 1.6, sx: 1.05, sy: 0.92 }, FALL), f(450, { y: -0.4, sy: 1.08 }, OUT), f(560, { y: 0.2, sy: 0.97 }), f(660, { sy: 1.01 }), f(760), f(1050)],
    },
  }),
  sprout: () => {
    // It ducks into the ground and shoots up. The leaves sit on the stem, so they move with its height.
    const heights = [[0, 1], [150, 0.1, FALL], [210, 0.1, OUT], [340, 1.12], [450, 0.96], [550, 1.02], [640, 1]]
    const leaf = (high, sizes, turn) => [...heights.map(([t, h, e = SOFT], i) => f(t, { y: high * (1 - h), s: sizes[i], r: turn[i] }, e)), f(1000)]
    return {
      total: 1000,
      hits: [{ t: 150, v: 0.4 }, { t: 330, v: 0.75 }, { t: 450, v: 1 }],
      tracks: {
        stem: [...heights.map(([t, sy, e = SOFT]) => f(t, { sy }, e)), f(1000)],
        leaf0: leaf(5.6, [1, 0, 0, 0.7, 1.16, 0.95, 1], [0, 20, 20, 24, -10, 5, 0]),
        leaf1: leaf(10, [1, 0, 0, 0.25, 0.75, 1.18, 1], [0, -20, -20, -30, -24, 10, 0]).toSpliced(7, 0, f(740, { s: 0.97 }), f(820)),
      },
    }
  },
  floorplan: () => ({
    total: 950,
    hits: [{ t: 270, v: 1 }, { t: 590, v: 0.5 }],
    pan: ['down', 'x', 0.08],
    tracks: {
      // The walls are pushed over, and the rooms change their size. Then they go back.
      across: [f(0), f(110, { y: -0.6 }, FALL), f(270, { y: 4 }, OUT), f(330, { y: 3.4 }), f(450, { y: 3.6 }, FALL), f(590, {}, OUT), f(650, { y: 0.5 }), f(740), f(950)],
      down: [f(0), f(110, { x: -0.8 }, FALL), f(270, { x: 6 }, OUT), f(330, { x: 5.2 }), f(450, { x: 5.5 }, FALL), f(590, {}, OUT), f(650, { x: 0.7 }), f(740), f(950)],
      plan: [f(0), f(270, {}, OUT), f(330, { x: 1, r: 2 }), f(450, { x: -0.2 }), f(590, {}, OUT), f(650, { x: -0.7, r: -1.2 }), f(760, { x: 0.2 }), f(840), f(950)],
    },
  }),
  move: () => {
    // The arrows shoot out clockwise, each one a little harder.
    const shot = (at, x, y, far) => [f(0), f(at - 80, {}, SOFT), f(at - 30, { x: -0.9 * x, y: -0.9 * y }, FALL), f(at + 30, { x: far * x, y: far * y }, OUT), f(at + 110, { x: far * 0.8 * x, y: far * 0.8 * y }), f(at + 230, { x: -0.5 * x, y: -0.5 * y }), f(at + 320), f(1000)]
    return {
      total: 1000,
      hits: [130, 240, 350, 480].map((t, i) => ({ t, v: [0.6, 0.7, 0.75, 1][i] })),
      tracks: { arrow0: shot(120, 0, -1, 3), arrow1: shot(230, 1, 0, 3.2), arrow2: shot(340, 0, 1, 3.4), arrow3: shot(470, -1, 0, 4) },
    }
  },
  function: () => ({
    total: 1000,
    hits: [{ t: 170, v: 0.75 }, { t: 420, v: 1 }],
    tracks: {
      // The x is wiped off and written again in two strokes.
      stroke0: [f(0, { d: 0 }), f(110, { d: -1.15 }, 'step-end'), f(160, { d: 1.15 }, SOFT), f(340, { d: 0 }), f(1000, { d: 0 })],
      stroke1: [f(0, { d: 0 }), f(30, { d: 0 }), f(140, { d: -1.15 }, 'step-end'), f(400, { d: 1.15 }, SOFT), f(560, { d: 0 }), f(1000, { d: 0 })],
      tile: [f(0), f(110, { r: -3 }), f(170, { r: -3 }, SOFT), f(340, { r: 2.5 }), f(420, { r: 2.5 }), f(560, { r: -3, s: 0.98 }, OUT), f(640, { r: 2, s: 1.03 }), f(740, { r: -0.8 }), f(830), f(1000)],
    },
  }),
  bank: () => {
    // The roof drops to the floor, and the pillars push it up again.
    const heights = [[0, 1], [90, 1.05, FALL], [230, 0.5, OUT], [270, 0.57], [350, 0.52, FALL], [480, 1.12, OUT], [580, 0.95], [670, 1.03], [760, 1]]
    const pillar = late => [...heights.map(([t, sy, e = SOFT], i) => f(i > 4 && i < 8 ? t + late : t, { sy }, e)), f(1000)]
    return {
      total: 1000,
      hits: [{ t: 230, v: 1 }, { t: 480, v: 0.45 }],
      tracks: {
        pillar0: pillar(0), pillar1: pillar(10), pillar2: pillar(20), pillar3: pillar(30),
        roof: [...heights.map(([t, h, e = SOFT], i) => f(t, { y: 7 * (1 - h) + (i === 5 ? -0.8 : 0), r: i === 5 ? -3 : i === 6 ? 1.5 : 0 }, e)), f(1000)],
        bank: [f(0), f(230, {}, OUT), f(280, { y: 0.8, sx: 1.03 }), f(390, { y: -0.2 }), f(480), f(1000)],
      },
    }
  },
  puzzle: () => ({
    total: 1050,
    hits: [{ t: 310, v: 1 }, { t: 700, v: 0.4 }],
    pan: ['fxMate', 'x', 0.05],
    tracks: {
      // Another piece comes from the left and clicks into the gap.
      fxMate: [f(0, { o: 0, x: -8 }, 'step-end'), f(50, { o: 1, x: -8 }, OUT), f(190, { o: 1, x: -5.4 }, FALL), f(310, { o: 1 }, OUT), f(620, { o: 1 }), f(700, { o: 1, x: 0.3 }, FALL), f(840, { o: 1, x: -8 }, 'step-end'), f(845, { o: 0, x: -8 }), f(1050, { o: 0 })],
      piece: [f(0), f(190, { x: 0.6 }), f(310, { x: 0 }, OUT), f(700), f(760, { x: 1.4, r: 4 }), f(870, { x: -0.3, r: -2 }), f(960), f(1050)],
      both: [f(0), f(190, { x: 2.6, s: 0.86 }), f(310, { x: 2.6, s: 0.86 }, OUT), f(370, { x: 3.9, s: 0.86, r: 3 }), f(480, { x: 2.2, s: 0.86, r: -1.5 }), f(580, { x: 2.6, s: 0.86 }), f(700, { x: 2.6, s: 0.86 }), f(850), f(1050)],
    },
  }),
  hammer: () => ({
    total: 1000,
    hits: [{ t: 330, v: 1 }],
    pan: ['hammer', 'r', 0.012],
    tracks: {
      // One blow drives the nail in.
      hammer: [f(0), f(200, { r: -24, y: -1.5 }), f(230, { r: -25, y: -1.6 }, FALL), f(330, { r: 23, y: -1 }), f(355, { r: 27, y: -1 }, OUT), f(440, { r: 21, y: -1.4 }), f(500, { r: 23, y: -1.2 }), f(660, { r: -5 }), f(750, { r: 2 }), f(840), f(1000)],
      head: [f(0), f(230, { r: 2 }, FALL), f(330, { r: -2 }, OUT), f(380, { r: 5 }), f(470, { r: -3 }), f(560), f(1000)],
      fxNail: [f(0, { o: 0, y: 0.5, s: 0.3 }, 'step-end'), f(60, { o: 1, y: 0.5, s: 0.3 }, OUT), f(170, { o: 1, y: 0.5 }), f(320, { o: 1, y: 0.5 }, 'linear'), f(355, { o: 1, y: 2.8 }, OUT), f(620, { o: 1, y: 2.8 }), f(730, { o: 0, y: 2.8 }), f(1000, { o: 0 })],
      fxBoard: [f(0, { o: 0, sx: 0.3 }, 'step-end'), f(60, { o: 1, sx: 0.3 }, OUT), f(170, { o: 1 }), f(335, { o: 1 }, OUT), f(375, { o: 1, y: 0.7 }), f(460, { o: 1 }), f(620, { o: 1 }), f(730, { o: 0, sx: 0.6 }), f(1000, { o: 0 })],
      fxHit: [f(0, { o: 0, s: 0.6 }, 'step-end'), f(330, { o: 1, y: 2, s: 0.6 }, OUT), f(420, { o: 1, y: 2 }), f(560, { o: 0, y: 2, s: 1.1 }), f(1000, { o: 0 })],
    },
  }),
  terminal: () => ({
    total: 1000,
    hits: [{ t: 150, v: 0.7 }, { t: 380, v: 1 }],
    tracks: {
      // Enter is pressed: the line leaves at the top, a new one comes in from below, and its cursor is typed.
      line: [f(0), f(80, { y: 0.6 }, FALL), f(240, { y: -13 }, 'step-end'), f(250, { y: 11 }, OUT), f(380, { y: -0.7 }), f(460, { y: 0.3 }), f(530), f(1000)],
      cursor: [f(0, { o: 1 }), f(240, { o: 1 }, 'step-end'), f(250, { o: 0 }, 'step-end'), f(560, { o: 1 }, 'step-end'), f(680, { o: 0 }, 'step-end'), f(780, { o: 1 }), f(1000, { o: 1 })],
      window: [f(0), f(90, {}, FALL), f(150, { y: 0.7, sy: 0.97 }, OUT), f(260), f(380, {}, OUT), f(440, { y: -1, sy: 1.02 }), f(540, { y: 0.3 }), f(630), f(1000)],
    },
  }),
  stop: () => {
    // The music plays, then every bar drops flat at once.
    const bar = heights => [f(0, { o: 0, sy: 0.1 }), f(40, { o: 1, sy: 0.1 }, OUT), ...heights.map((sy, i) => f(110 + 60 * i, { o: 1, sy })), f(350, { o: 1, sy: 1.25 }, FALL), f(395, { o: 1, sy: 0.14 }), f(425, { o: 1, sy: 0.14 }), f(490, { o: 0, sy: 0.14 }), f(950, { o: 0 })]
    return {
      total: 950,
      hits: [{ t: 90, v: 0.3 }, { t: 390, v: 1 }],
      tracks: {
        fxBar0: bar([0.9, 0.4, 1.1, 0.6]), fxBar1: bar([0.5, 1.2, 0.6, 1]), fxBar2: bar([1, 0.6, 1.1, 0.5]),
        square: [f(0), ...[0, 1, 2, 3].map(i => f(80 + 70 * i, { y: i % 2 ? 0 : -0.6 })), f(390, {}, OUT), f(440, { sx: 1.07, sy: 0.86 }), f(550, { sx: 0.98, sy: 1.04 }), f(650, { sx: 1.01, sy: 0.99 }), f(740), f(950)],
      },
    }
  },
  fork: () => {
    // Two heads were one. They split and take their line along.
    const head = side => [f(0), f(50, { x: 0.4 * side }), f(190, { x: -7 * side }, SOFT), f(290, { x: -7 * side }, FALL), f(390, { x: 1.4 * side }, OUT), f(490, { x: -0.6 * side }), f(590, { x: 0.25 * side }), f(680), f(950)]
    return {
      total: 950,
      hits: [{ t: 190, v: 0.45 }, { t: 385, v: 1 }],
      tracks: {
        head0: head(-1), head1: head(1),
        rail0: head(-1), rail1: head(1),
        fxStem: [f(0, { o: 0 }, 'step-end'), f(165, { o: 1 }, 'step-end'), f(315, { o: 0 }), f(950, { o: 0 })],
        root: [f(0), f(190, { y: 0 }, OUT), f(290, { y: 0.8, s: 0.94 }, FALL), f(390, { y: -0.4 }, OUT), f(470, { y: 0.8 }), f(570, { y: -0.3 }), f(660), f(950)],
      },
    }
  },
  pullRequest: () => ({
    total: 950,
    hits: [{ t: 260, v: 1 }],
    pan: ['ask', 'x', 0.05],
    tracks: {
      // The arrow leans over and knocks at the other line, which gives way.
      ask: [f(0), f(150, { x: 1.4, k: -3 }, FALL), f(260, { x: -2.9 }, OUT), f(330, { x: -2.4 }), f(470, { x: 0.7 }), f(580, { x: -0.3 }), f(680), f(950)],
      trunk: [f(0), f(260, {}, OUT), f(330, { k: 7 }), f(450, { k: -4 }), f(560, { k: 2 }), f(660), f(950)],
      dot: [f(0), f(260, {}, OUT), f(310, { sx: 0.84, sy: 1.08 }), f(420, { s: 1.08 }), f(520, { s: 0.98 }), f(610), f(950)],
      base: [f(0), f(260, {}, OUT), f(340, { y: 0.5 }), f(460, { y: -0.3 }), f(560), f(950)],
    },
  }),
  commit: () => {
    // The bead slides along its line and clicks into the middle.
    const way = [[0, 0], [60, 0.5, FALL], [190, -5.6, OUT], [240, -5], [300, -5.2, FALL], [420, 1.6, OUT], [520, -0.8], [610, 0.3], [700, 0], [900, 0]]
    return {
      total: 900,
      hits: [{ t: 190, v: 0.5 }, { t: 410, v: 1 }],
      pan: ['bead', 'x', 0.07],
      tracks: {
        bead: way.map(([t, x, e = SOFT], i) => f(t, { x, ...(i === 2 && { sx: 0.88, sy: 1.08 }), ...(i === 5 && { sx: 1.12, sy: 0.92 }) }, e)),
      },
    }
  },
  branch: () => ({
    total: 1000,
    hits: [{ t: 130, v: 0.4 }, { t: 430, v: 1 }],
    pan: ['bud', 'x', 0.1],
    tracks: {
      // The branch is taken back, then it grows out of the line again and a dot pops out at its end.
      twig: [f(0, { d: 0 }), f(70, { d: 0 }), f(190, { d: -1.15 }), f(240, { d: -1.15 }, SOFT), f(430, { d: 0 }), f(1000, { d: 0 })],
      bud: [f(0, { o: 1 }), f(60, { o: 1, s: 1.08 }, FALL), f(130, { o: 1, s: 0.05 }, 'step-end'), f(135, { o: 0, s: 0.05 }, 'step-end'), f(405, { o: 1, s: 0.05, y: 2.4 }, OUT), f(490, { o: 1, s: 1.32, y: -0.6 }), f(590, { o: 1, s: 0.92 }), f(680, { o: 1, s: 1.04 }), f(770, { o: 1 }), f(1000, { o: 1 })],
      trunk: [f(0), f(190, { r: -1.5 }), f(240, { r: -1.5 }, OUT), f(430, { r: 2 }), f(520, { r: -3 }), f(630, { r: 1.5 }), f(730), f(1000)],
    },
  }),
  repeat: () => ({
    total: 1050,
    step: 360,
    hits: [{ t: 130, v: 0.35 }, { t: 560, v: 1 }],
    tracks: {
      // One arrow runs off, the other one chases it around and bumps into it.
      right: [f(0), f(130, { r: 9 }, SOFT), f(490, { r: 360 }), f(560, { r: 360 }, OUT), f(630, { r: 370 }), f(750, { r: 356 }), f(850, { r: 362 }), f(930, { r: 360 }), f(1050, { r: 360 })],
      left: [f(0), f(130, { r: -6 }, SOFT), f(500, { r: 343 }, FALL), f(560, { r: 364 }, OUT), f(640, { r: 355 }), f(740, { r: 362 }), f(840, { r: 359 }), f(920, { r: 360 }), f(1050, { r: 360 })],
    },
  }),
  cpu: () => {
    // The pins are pulled in. Then the core beats, and they shoot out on all sides.
    const pin = (x, y, late) => [f(0), f(150, { x: -3.6 * x, y: -3.6 * y }), f(270 + late, { x: -3.6 * x, y: -3.6 * y }, FALL), f(330 + late, { x: 1.9 * x, y: 1.9 * y }, OUT), f(440 + late, { x: 1.5 * x, y: 1.5 * y }), f(560 + late, { x: -0.4 * x, y: -0.4 * y }), f(650 + late), f(950)]
    return {
      total: 950,
      hits: [{ t: 130, v: 0.35 }, { t: 310, v: 1 }],
      tracks: {
        left: pin(-1, 0, 0), right: pin(1, 0, 0), top: pin(0, -1, 60), bottom: pin(0, 1, 60),
        core: [f(0), f(150, { s: 0.62 }), f(240, { s: 0.58 }, FALL), f(310, { s: 1.04 }, OUT), f(370, { s: 1.1 }), f(500, { s: 0.92 }), f(600, { s: 1.03 }), f(690), f(950)],
        chip: [f(0), f(150, { s: 0.96 }), f(240, { s: 0.95 }, FALL), f(310, { s: 1 }, OUT), f(380, { s: 1.04 }), f(500, { s: 0.98 }), f(600), f(950)],
      },
    }
  },
  cloud: () => ({
    total: 1100,
    hits: [{ t: 330, v: 1 }],
    pan: ['cloud', 'x', 0.05],
    tracks: {
      // The cloud moves over, and the sun looks out behind it.
      cloud: [f(0), f(90, { x: 0.5, y: 0.2 }), f(280, { x: -2.2, y: 1.8, s: 0.9 }), f(400, { x: -1.8, y: 1.6, s: 0.9 }), f(700, { x: -1.9, y: 1.6, s: 0.9 }), f(860, { x: 0.4, s: 1.01 }), f(960, { x: -0.1 }), f(1040), f(1100)],
      fxSun: [f(0, { o: 0, x: -4, y: 6, s: 0.4, r: -50 }, 'step-end'), f(170, { o: 1, x: -4, y: 6, s: 0.4, r: -50 }, OUT), f(380, { o: 1, s: 1.12, r: 8 }), f(480, { o: 1, s: 0.97 }), f(570, { o: 1 }), f(690, { o: 1, r: 4 }, FALL), f(840, { o: 1, x: -4, y: 6, s: 0.4, r: 40 }, 'step-end'), f(845, { o: 0, x: -4, y: 6, s: 0.4 }), f(1100, { o: 0 })],
    },
  }),
  workflow: () => ({
    total: 950,
    hits: [{ t: 170, v: 0.65 }, { t: 290, v: 1 }],
    pan: ['second', 'x', 0.06],
    tracks: {
      // The first box pushes the rod, and the rod pushes the second box.
      first: [f(0), f(110, { y: -1.2 }, FALL), f(180, { y: 1.8 }, OUT), f(300, { y: 1.6 }), f(460, { y: 1.4 }), f(580, { y: -0.9 }), f(680, { y: 0.3 }), f(770), f(950)],
      rod: [f(0), f(110, { y: -0.6 }), f(170, {}, 'linear'), f(230, { x: 2, y: 1.2 }, OUT), f(330, { x: 1.9, y: 1 }), f(460, { x: 1.8, y: 1 }), f(560, { x: -0.5, y: -0.5 }), f(660, { x: 0.2 }), f(740), f(950)],
      second: [f(0), f(210, {}, OUT), f(300, { x: 2.6, r: 3 }), f(400, { x: 2, r: 0 }, FALL), f(520, { x: -0.6 }, OUT), f(620, { x: 0.4 }), f(710), f(950)],
    },
  }),
  balancer: () => {
    // It tips to the left, to the right and comes to rest in the middle.
    const swing = [[0, 0], [90, 7], [200, -20, OUT], [270, -17], [400, 18, OUT], [470, 15], [590, -8], [690, 4], [780, -1.5], [860, 0]]
    return {
      total: 1000,
      hits: [{ t: 200, v: 0.75 }, { t: 400, v: 1 }, { t: 590, v: 0.4 }],
      tracks: {
        left: [...swing.map(([t, r, e = SOFT]) => f(t, { r, s: 1 - r / 180 }, e)), f(1000)],
        right: [...swing.map(([t, r, e = SOFT]) => f(t, { r, s: 1 + r / 180 }, e)), f(1000)],
        tile: [...swing.map(([t, r, e = SOFT]) => f(t + 20 * (t > 0), { r: r / 4 }, e)), f(1000)],
      },
    }
  },
  queue: () => {
    // The first one leaves along the arrow, the others move up, and it lands at the end.
    const first = [f(0), f(50, { sx: 1.1, sy: 0.88 }, FALL), f(100, { y: -3 }, 'linear'), f(200, { y: -12.6, s: 0.8 }, 'linear'), f(230, { x: 1.4, y: -13.5, s: 0.8 }, 'linear'), f(340, { x: 13.4, y: -13.5, s: 0.8 }, 'linear'), f(365, { x: 15, y: -12.4, s: 0.8 }, FALL), f(470, { x: 15 }, OUT), f(520, { x: 15, sx: 1.12, sy: 0.84 }), f(620, { x: 15, sx: 0.97, sy: 1.04 }), f(710, { x: 15 }), f(999, { x: 15 }, 'step-end'), f(1000)]
    const next = late => [f(0), f(230 + late, {}, SOFT), f(360 + late, { x: -8 }), f(440 + late, { x: -7.3 }), f(500 + late, { x: -7.5 }), f(999, { x: -7.5 }, 'step-end'), f(1000)]
    return {
      total: 1000,
      hits: [{ t: 90, v: 0.5 }, { t: 340, v: 0.55 }, { t: 470, v: 1 }],
      pan: ['box0', 'x', 0.03],
      tracks: {
        box0: first,
        // It cuts a gap into the arrow while it is on the way.
        fxGap: first.map(frame => ({ ...frame, o: frame.t >= 50 && frame.t <= 470 ? 1 : 0 })),
        box1: next(0), box2: next(50), fxLead: [f(0, { o: 0 }), f(380, { o: 0 }), f(480, { o: 1 }), f(999, { o: 1 }, 'step-end'), f(1000, { o: 0 })],
        tone: [f(0, { o: 1 }), f(380, { o: 1 }), f(480, { o: 0.5 }), f(999, { o: 0.5 }, 'step-end'), f(1000, { o: 1 })],
        arrow: [f(0), f(90, {}, OUT), f(150, { y: -0.6 }), f(250), f(470, {}, OUT), f(530, { y: 0.8 }), f(640, { y: -0.3 }), f(730), f(1000)],
      },
    }
  },
  replica: () => ({
    total: 1050,
    hits: [{ t: 130, v: 0.45 }, { t: 340, v: 1 }],
    pan: ['fxCopy', 'x', 0.05],
    tracks: {
      // The plus is pressed, and a copy slides out from behind.
      plus: [f(0), f(80, { s: 0.7 }, FALL), f(130, { s: 0.6 }, OUT), f(220, { s: 1.35, r: 90 }), f(320, { s: 1, r: 90 }), f(1049, { r: 90 }, 'step-end'), f(1050)],
      base: [f(0), f(130, {}, OUT), f(200, { x: 0.6, s: 0.92 }), f(340, { x: 2.6, s: 0.84 }), f(430, { x: 2.2, s: 0.85 }), f(690, { x: 2.3, s: 0.85 }), f(840, { s: 1.02 }), f(930), f(1050)],
      fxCopy: [f(0, { o: 0, s: 0.8 }, 'step-end'), f(190, { o: 1, x: 0.6, s: 0.8 }, OUT), f(340, { o: 1, x: -5.4, y: -0.8, s: 0.82 }), f(430, { o: 1, x: -4.8, y: -0.8, s: 0.82 }), f(690, { o: 1, x: -4.9, y: -0.8, s: 0.82 }, FALL), f(810, { o: 1, x: 0, s: 0.8 }, 'step-end'), f(815, { o: 0, s: 0.8 }), f(1050, { o: 0 })],
    },
  }),
  cdn: () => {
    // One dot tells the next, once around.
    const jump = (at, big) => [f(0), f(at - 70), f(at - 25, { s: 0.8 }, FALL), f(at + 50, { s: big }, OUT), f(at + 170, { s: 0.92 }), f(at + 260, { s: 1.03 }), f(at + 340), f(1000)]
    const pass = at => [f(0), f(at, {}, OUT), f(at + 80, { r: 11, s: 1.05 }), f(at + 200, { r: -5, s: 0.99 }), f(at + 300, { r: 2 }), f(at + 380), f(1000)]
    return {
      total: 1000,
      hits: [{ t: 120, v: 0.65 }, { t: 280, v: 0.75 }, { t: 440, v: 1 }],
      pan: ['arc1', 'r', 0.03],
      tracks: { dot0: jump(120, 1.35), dot1: jump(280, 1.4), dot2: jump(440, 1.5), arc0: pass(150), arc1: pass(310), arc2: pass(470) },
    }
  },
  router: () => {
    // The antennas hang down, snap up, and the waves are back.
    const antenna = side => [f(0), f(60, { r: 4 * side }), f(190, { r: 46 * side }, OUT), f(240, { r: 39 * side }), f(290, { r: 41 * side }, FALL), f(380, { r: -7 * side }, OUT), f(470, { r: 6 * side }), f(560, { r: -3 * side }), f(650), f(1000)]
    const wave = at => [f(0, { o: 1 }), f(90, { o: 1 }), f(170, { o: 0, s: 0.6 }, 'step-end'), f(at, { o: 1, s: 0.3 }, OUT), f(at + 90, { o: 1, s: 1.14 }), f(at + 190, { o: 1, s: 0.96 }), f(at + 280, { o: 1 }), f(1000, { o: 1 })]
    return {
      total: 1000,
      hits: [{ t: 180, v: 0.4 }, { t: 375, v: 1 }],
      tracks: {
        left: antenna(-1), right: antenna(1), dot: wave(400), near: wave(460), far: wave(530),
        box: [f(0), f(180, {}, OUT), f(230, { y: 0.5, sy: 0.97 }), f(300), f(380, {}, OUT), f(430, { y: 1, sy: 0.93 }), f(540, { y: -0.3, sy: 1.02 }), f(640), f(1000)],
      },
    }
  },
  storage: () => {
    // The head runs over the disk: the lamps jump one after the other. Then it parks.
    const lamp = i => {
      const at = 80 + 70 * i
      return [f(0), f(at - 30), f(at + 25, { sy: 1.7, y: -0.6 }), f(at + 100, { sy: 0.8 }), f(at + 160), f(470, {}, OUT), f(520, { y: 0.8, sy: 0.7 }), f(620, { sy: 1.1 }), f(710), f(900)]
    }
    return {
      total: 900,
      hits: [0, 1, 2, 3].map(i => ({ t: 80 + 70 * i, v: 0.45 + 0.05 * i })).concat({ t: 470, v: 1 }),
      pan: ['drive', 'x', 0.3],
      tracks: {
        lamp0: lamp(0), lamp1: lamp(1), lamp2: lamp(2), lamp3: lamp(3),
        drive: [f(0), ...[0, 1, 2, 3].map(i => f(80 + 70 * i, { x: i % 2 ? 0.6 : -0.6 }, 'linear')), f(410, { x: 0, y: -0.6 }, FALL), f(470, {}, OUT), f(520, { sx: 1.03, sy: 0.92 }), f(620, { sx: 0.99, sy: 1.03 }), f(720), f(900)],
        lid: [f(0), f(330), f(410, { sy: 1.08 }, FALL), f(470, { sy: 0.94 }, OUT), f(560, { sy: 1.05 }), f(660, { sy: 0.99 }), f(740), f(900)],
        front: [f(0), f(900)],
      },
    }
  },
  flask: () => ({
    total: 1100,
    hits: [{ t: 210, v: 0.7 }, { t: 430, v: 1 }],
    pan: ['water', 'x', 0.1],
    tracks: {
      // It is swung to and fro. What is inside stays level, and washes up the wall.
      flask: [f(0), f(170, { r: -15 }), f(390, { r: 15 }), f(560, { r: -6 }), f(690, { r: 3 }), f(800), f(1100)],
      water: [f(0), f(90, { r: -4 }), f(210, { r: 22, x: -1 }), f(300, { r: 10 }), f(430, { r: -23, x: 1 }), f(530, { r: -6 }), f(630, { r: 13 }), f(750, { r: -7 }), f(860, { r: 3 }), f(960), f(1100)],
      bubble: [f(0), f(210, { x: -1.4, y: 0.4 }), f(430, { x: 4.6, y: -0.5 }), f(630, { x: -0.8, y: -0.4 }), f(760, { x: 0.5 }), f(870), f(1100)],
      rim: [f(0), f(170, { r: 3 }), f(390, { r: -3 }), f(560, { r: 1 }), f(690), f(1100)],
    },
  }),
  grip: () => {
    // Two fingers take hold, lift it and let it drop. The lower dots land first.
    const dots = Array.from({ length: 6 }, (_, i) => {
      const side = i % 2 ? 1 : -1
      const row = i >> 1
      const land = 410 + (2 - row) * 25
      return [`dot${i}`, [f(0), f(60, { x: 0.6 * side }, FALL), f(130, { x: -1.7 * side }, OUT), f(280, { x: -1.6 * side, y: -3.6 + 0.8 * (1 - row) }), f(330, { x: -1.6 * side, y: -3.6 + 0.8 * (1 - row) }, FALL), f(land, { x: 0.8 * side, y: 0 }, OUT), f(land + 45, { x: 1.5 * side, y: 0.5, sx: 1.2, sy: 0.75 }), f(land + 150, { x: -0.4 * side, y: -0.7 }), f(land + 240), f(900)]]
    })
    return {
      total: 900,
      hits: [{ t: 125, v: 0.45 }, { t: 410, v: 1 }],
      tracks: { ...Object.fromEntries(dots), grip: [f(0), f(280, { r: -5 }), f(330, { r: -5 }, FALL), f(420, { r: 0 }, OUT), f(500, { r: 2 }), f(600), f(900)] },
    }
  },
}

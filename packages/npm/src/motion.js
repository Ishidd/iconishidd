import { Easing } from 'react-native-reanimated'

// Same easing from each key to the next as in lab/motions.js.
function ease(curve, t) {
  'worklet'
  if (curve === 'linear') return t
  if (curve === 'step-end') return t === 1 ? 1 : 0
  const [x1, y1, x2, y2] = curve
  return Easing.bezierFn(x1, y1, x2, y2)(t)
}

export function pose(frames, time) {
  'worklet'
  let lo = 0
  let hi = frames.length - 1
  if (time >= frames[hi].t) return frames[hi]
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (frames[mid].t <= time) lo = mid
    else hi = mid
  }
  const a = frames[lo]
  const b = frames[hi]
  const t = ease(a.e, (time - a.t) / (b.t - a.t))
  const mix = (from = 0, to = 0) => from + (to - from) * t
  return {
    x: mix(a.x, b.x), y: mix(a.y, b.y), r: mix(a.r, b.r),
    k: mix(a.k, b.k), q: mix(a.q, b.q),
    sx: mix(a.sx ?? a.s ?? 1, b.sx ?? b.s ?? 1),
    sy: mix(a.sy ?? a.s ?? 1, b.sy ?? b.s ?? 1),
    o: a.o === undefined ? undefined : mix(a.o, b.o),
    d: a.d === undefined ? undefined : mix(a.d, b.d),
  }
}

// Translate, rotate, skew X, skew Y, scale. SVG takes the six entries by column.
export function matrix(frame, origin) {
  'worklet'
  const { x = 0, y = 0, r = 0, k = 0, q = 0, s = 1, sx = s, sy = s } = frame
  const [cx, cy] = origin
  const rad = Math.PI / 180
  const cos = Math.cos(r * rad)
  const sin = Math.sin(r * rad)
  const u = Math.tan(k * rad)
  const v = Math.tan(q * rad)
  const c = cos * u - sin
  const d = sin * u + cos
  const a = (cos + c * v) * sx
  const b = (sin + d * v) * sx
  return [a, b, c * sy, d * sy, x + cx - a * cx - c * sy * cy, y + cy - b * cx - d * sy * cy]
}

export function resume(previous, time, motion) {
  const tracks = {}
  for (const [part, frames] of Object.entries(motion.tracks)) {
    const first = { ...pose(previous[part], time), t: 0, e: frames[0].e }
    const remaining = frames.filter(key => key.t > 150)
    const way = Math.sign(frames.at(-1).r ?? 0)
    const step = motion.step
    if (way && step) {
      const angle = (((first.r ?? 0) * way) % step + step) % step
      first.r = way * (angle > step / 10 ? angle - step : angle)
    } else if (remaining.length) {
      // The web resumes from a matrix, taking the shorter turn to the next key.
      const delta = (first.r ?? 0) - (remaining[0].r ?? 0)
      if (Math.abs(delta) > 180) first.r = (first.r ?? 0) - 360 * Math.round(delta / 360)
    }
    tracks[part] = [first, ...remaining]
  }
  return tracks
}

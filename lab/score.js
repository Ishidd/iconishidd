// Reads a motion the way it is drawn and says how fast each part moves and when things touch.

function bezier(x1, y1, x2, y2) {
  const at = (a, b, s) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3
  return x => {
    let [low, high] = [0, 1]
    for (let i = 0; i < 30; i++) {
      const middle = (low + high) / 2
      at(x1, x2, middle) < x ? (low = middle) : (high = middle)
    }
    return at(y1, y2, low)
  }
}

function eased(name, x) {
  if (name === 'linear') return x
  if (name === 'step-end') return 0
  return bezier(...name.match(/[\d.]+/g).map(Number))(x)
}

const full = ({ x = 0, y = 0, r = 0, k = 0, q = 0, s = 1, sx = s, sy = s, o = 1, d = 0 }) => ({ x, y, r, k, q, sx, sy, o, d })

export function pose(frames, t) {
  const next = frames.findIndex(frame => frame.t > t)
  if (next < 1) return full(frames.at(next ? -1 : 0))
  const [a, b] = [frames[next - 1], frames[next]]
  const p = eased(a.e, (t - a.t) / (b.t - a.t))
  const [from, to] = [full(a), full(b)]
  return Object.fromEntries(Object.keys(from).map(key => [key, from[key] + (to[key] - from[key]) * p]))
}

// About how far the edge of a part travels, in units per ms, one value per ms.
export function speeds(frames, total) {
  const reach = 10
  const turn = (reach * Math.PI) / 180
  const out = new Float64Array(total)
  let last = pose(frames, 0)
  for (let t = 1; t < total; t++) {
    const now = pose(frames, t)
    const by = key => now[key] - last[key]
    out[t] = Math.hypot(by('x'), by('y'), by('r') * turn, by('k') * turn, by('sx') * reach, by('sy') * reach, by('d') * reach)
    last = now
  }
  return out
}

export function score(motion) {
  const { total, tracks, clicks } = motion
  const hits = motion.hits.map(hit => ({ ...hit }))
  if (clicks) {
    const { part, every } = clicks
    let count = 1
    for (let t = 1; t < total; t++) if (pose(tracks[part], t).r >= every * count) hits.push({ t, part, n: count++ })
  }
  hits.sort((a, b) => a.t - b.t)
  // Strength is the speed just before contact, next to the hardest contact of this motion.
  for (const hit of hits) hit.speed = hit.part ? Math.max(...speeds(tracks[hit.part], total).slice(Math.max(0, Math.round(hit.t) - 20), Math.round(hit.t))) : 0
  const hardest = Math.max(...hits.filter(hit => hit.v === undefined).map(hit => hit.speed))
  const [part, key, amount] = motion.pan ?? []
  return {
    total,
    hits: hits.map(({ t, v, speed }) => ({ t, v: v ?? speed / hardest })),
    // Where the part is, from left (-1) to right (1), one value per ms.
    pan: part && Array.from({ length: total }, (_, t) => Math.max(-0.8, Math.min(0.8, pose(tracks[part], t)[key] * amount))),
  }
}

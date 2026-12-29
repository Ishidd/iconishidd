// Builds the sound of one motion out of short pieces of recordings.
export const RATE = 48000

const peak = x => x.reduce((top, v) => Math.max(top, Math.abs(v)), 0)

// Loudest 50 ms.
export function loudest(x) {
  const w = Math.min(x.length, 0.05 * RATE)
  let sum = 0
  let top = 0
  for (let i = 0; i < x.length; i++) {
    sum += x[i] ** 2 - (i >= w ? x[i - w] ** 2 : 0)
    top = Math.max(top, sum)
  }
  return Math.sqrt(top / w)
}

// A short piece of a recording with a peak of 1. It dies away over its last three quarters.
export function snippet(x, { from = 0, length, pitch = 1, glide = 1, below, above }) {
  const wanted = length * RATE
  const out = []
  let low = 0
  let lower = 0
  let bass = 0
  const share = hz => 1 - Math.exp((-2 * Math.PI * hz) / RATE)
  const open = below ? share(below) : 1
  const heavy = above ? share(above) : 0
  for (let i = 0, at = from * RATE; i < wanted && at < x.length - 1; i++, at += pitch * glide ** (i / wanted)) {
    const j = Math.floor(at)
    low += (x[j] + (x[j + 1] - x[j]) * (at - j) - low) * open
    lower += (low - lower) * open
    bass += (lower - bass) * heavy
    out.push((lower - bass) * Math.min(1, i / 24))
  }
  const fade = out.length * 0.75
  const top = peak(out)
  if (!top) throw new Error('silent layer')
  return Float32Array.from(out, (v, i) => (v / top) * Math.min(1, (out.length - i) / fade) ** 2)
}

// A soft contact is not only quieter but also duller.
function soften(x, strength) {
  const open = 1 - Math.exp((-2 * Math.PI * (900 + 15000 * strength ** 1.5)) / RATE)
  let low = 0
  return x.map(v => (low += (v - low) * open) * strength)
}

// A small dark room, after the well-known "Freeverb" by Jezar at Dreampoint (public domain):
// eight echoes that feed themselves, then four steps that blur them into one smooth tail.
const ECHOES = [25.3, 26.9, 29, 30.7, 32.2, 33.8, 35.3, 36.7]
const BLURS = [12.6, 10, 7.7, 5.1]

function room(x, spread) {
  const line = ms => new Float32Array(Math.round(((ms + spread) / 1000) * RATE))
  const echoes = ECHOES.map(line)
  const lows = ECHOES.map(() => 0)
  const blurs = BLURS.map(line)
  const wait = 0.014 * RATE // the room answers a little later
  let dark = 0
  return x.map((_, i) => {
    const input = i < wait ? 0 : x[i - wait]
    let sum = 0
    echoes.forEach((echo, k) => {
      const at = i % echo.length
      sum += echo[at]
      lows[k] += (echo[at] - lows[k]) * 0.6
      echo[at] = input + lows[k] * 0.84
    })
    for (const blur of blurs) {
      const at = i % blur.length
      const old = blur[at]
      blur[at] = sum + old * 0.5
      sum = old - sum
    }
    return (dark += (sum - dark) * 0.4)
  })
}

const RING = 250 // ms the room may be heard after the motion

// layers: { t, strength, gain, x }. t is the contact in ms. pan: one value from -1 to 1 per ms.
export function render({ total, pan }, layers, level = 1) {
  const dry = new Float32Array(Math.round(((total + RING) / 1000) * RATE))
  for (const { t, strength, gain, x } of layers) {
    const start = Math.round((t / 1000) * RATE)
    soften(x, strength).forEach((v, i) => start + i < dry.length && (dry[start + i] += v * gain))
  }
  const sides = [0, 0.5].map(spread => room(dry, spread))
  const wet = (0.22 * peak(dry)) / Math.max(...sides.map(peak))
  const out = sides.map((echo, side) =>
    dry.map((v, i) => {
      const angle = (((pan?.[Math.floor((i / RATE) * 1000)] ?? 0) + 1) * Math.PI) / 4
      const end = Math.min(1, (dry.length - 1 - i) / ((RING / 1000) * RATE)) ** 2
      return (v * Math.SQRT2 * (side ? Math.sin(angle) : Math.cos(angle)) + echo[i] * wet) * end
    }),
  )
  // Same loudness for all: -20 dB, unless a peak would pass -3 dB.
  const gain = Math.min(0.1 / Math.max(...out.map(loudest)), 0.708 / Math.max(...out.map(peak)))
  return out.map(side => side.map(v => v * gain * level))
}

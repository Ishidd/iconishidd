// The motion leads. The sound is as long as the motion, and joins it at the point the eye has reached.

// heard = page time in ms at which audio time `a` (seconds) reaches the speaker. start = page time at which the motion began.
export function plan({ now, audioNow, stamp, latency = 0, lead = 0.01, start }) {
  const guess = a => now + (a - audioNow + latency) * 1000
  const mapped = a => stamp.performanceTime + (a - stamp.contextTime) * 1000
  // Browsers return zeros or a stale pair for a moment after the output starts. Chrome was 430 ms off.
  const trusted = stamp?.performanceTime > 0 && Math.abs(mapped(audioNow) - guess(audioNow)) < 250
  const first = audioNow + lead
  const ahead = ((trusted ? mapped : guess)(first) - start) / 1000
  // Too late for the beginning: skip into the sound. The motions begin quietly, so nothing is missed.
  return { when: first + Math.max(0, -ahead), offset: Math.max(0, ahead) }
}

const css = f => {
  const { x = 0, y = 0, r = 0, k = 0, q = 0, s = 1, sx = s, sy = s } = f
  return `translate(${x}px, ${y}px) rotate(${r}deg) skewX(${k}deg) skewY(${q}deg) scale(${sx}, ${sy})`
}

export function toKeyframes(frames, total) {
  return frames.map(f => ({
    offset: f.t / total,
    easing: f.e ?? 'linear',
    transform: css(f),
    ...(f.o !== undefined && { opacity: f.o }),
    ...(f.d !== undefined && { strokeDasharray: '1 2', strokeDashoffset: f.d }),
  }))
}

const BLEND = 150 // ms used to leave the pose of an interrupted motion

function resume(el, frames, total, step) {
  const now = getComputedStyle(el)
  let from = now.transform === 'none' ? 'matrix(1, 0, 0, 1, 0, 0)' : now.transform
  const way = Math.sign(frames.at(-1).r ?? 0)
  if (step && way) {
    // A gear looks the same one tooth earlier, so it can keep turning in its direction. Its other parts do not turn on.
    const [a, b, c, d, x, y] = from.match(/-?[\d.e-]+/g).map(Number)
    const sx = Math.hypot(a, b)
    const angle = ((((Math.atan2(b, a) * 180) / Math.PI) * way) % step + step) % step
    // A little past the mark it swings back instead.
    from = css({ x, y, r: way * (angle > step / 10 ? angle - step : angle), sx, sy: sx ? (a * d - b * c) / sx : Math.hypot(c, d) })
  }
  const keys = toKeyframes(frames, total)
  const first = { ...keys[0], offset: 0, transform: from }
  if ('opacity' in first) first.opacity = now.opacity
  if ('strokeDashoffset' in first) first.strokeDashoffset = parseFloat(now.strokeDashoffset) || 0
  return [first, ...keys.filter(key => key.offset * total > BLEND)]
}

// Puts a drawing into the pose in which a motion ends.
export function hold(svg, { tracks }) {
  for (const [part, frames] of Object.entries(tracks)) {
    const { transform, opacity = '', strokeDasharray = '', strokeDashoffset = '' } = toKeyframes([frames.at(-1)], 1)[0]
    for (const el of svg.querySelectorAll(`[data-part="${part}"]`)) Object.assign(el.style, { transform, opacity, strokeDasharray, strokeDashoffset })
  }
}

const live = new WeakMap()

function sing(ctx, buffer, start) {
  const { when, offset } = plan({
    now: performance.now(),
    audioNow: ctx.currentTime,
    stamp: ctx.getOutputTimestamp?.(),
    latency: ctx.outputLatency || ctx.baseLatency || 0,
    start,
  })
  if (offset >= buffer.duration) return
  const gain = new GainNode(ctx, { gain: 0 })
  gain.gain.setTargetAtTime(0.8, when, 0.003)
  const source = new AudioBufferSourceNode(ctx, { buffer })
  source.connect(gain).connect(ctx.destination)
  source.start(when, offset)
  return () => {
    gain.gain.cancelScheduledValues(ctx.currentTime)
    gain.gain.setTargetAtTime(0, ctx.currentTime, 0.02)
    source.stop(ctx.currentTime + 0.15)
  }
}

// Leave out ctx and buffer for a silent motion, for example when sound is off.
// buffer: the sound, or a promise of it. A sound that is late joins in the middle.
// stay: keep the last pose, for icons with two states.
export function play(svg, motion, { ctx, buffer, flash, reduced = false, stay = false } = {}) {
  const old = live.get(svg)
  const start = performance.now()
  const animations = []
  const run = (el, keyframes, duration, at = start) => {
    const animation = el.animate(keyframes, { duration, fill: 'backwards' })
    animation.startTime = at
    animations.push(animation)
  }

  if (reduced) run(svg, [{ opacity: 0.5 }, { opacity: 1 }], 300)
  else
    for (const [part, frames] of Object.entries(motion.tracks))
      for (const el of svg.querySelectorAll(`[data-part="${part}"]`)) {
        const busy = old?.animations.some(a => a.playState === 'running' && a.effect.target === el)
        run(el, busy ? resume(el, frames, motion.total, motion.step) : toKeyframes(frames, motion.total), motion.total)
      }
  // The animations above have already read the pose that they start from.
  if (stay) hold(svg, motion)
  if (flash && motion.hits[0]) run(flash, [{ opacity: 1 }, { opacity: 1 }], 100, start + motion.hits[0].t)
  for (const animation of old?.animations ?? []) animation.cancel()
  old?.hush?.()

  const state = { animations, start }
  live.set(svg, state)
  if (ctx && buffer) {
    const join = async () => {
      const sound = await Promise.resolve(buffer).catch(() => {})
      if (sound && live.get(svg) === state && ctx.state === 'running' && !document.hidden) state.hush = sing(ctx, sound, start)
    }
    // Just after waking up, the audio clock is up to 50 ms wrong until it starts moving. Wait for that, but not for long.
    const clock = () => ctx.getOutputTimestamp?.().contextTime ?? 0
    const settle = from =>
      clock() > from + 0.005 || performance.now() - start > 200 ? join() : requestAnimationFrame(() => settle(from))
    // The first click wakes the audio up. The motion does not wait for it.
    ctx.state === 'running' ? settle(0) : ctx.resume().then(() => settle(clock()), () => {})
  }
}

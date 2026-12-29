import test from 'node:test'
import assert from 'node:assert/strict'
import { plan } from './player.js'
import { motions } from './motions.js'
import { pose, score, speeds } from './score.js'
import { states } from './states.js'
import { recipes, stateRecipes } from './recipes.js'
import { RATE, render, snippet } from './synth.js'

const near = (a, b, tolerance = 0.001) => assert.ok(Math.abs(a - b) <= tolerance, `${a} is not ${b}`)

const both = Object.entries(states).flatMap(([id, [there, back]]) => [[`${id} there`, there, stateRecipes[id][0]], [`${id} back`, back, stateRecipes[id][1]]])
const every = [...Object.entries(motions).map(([id, make]) => [id, make, recipes[id]]), ...both]

test('sound joins the motion at the point the eye has reached', () => {
  // Audio 5.01 is heard at 1000 + 10 + 30 = 1040. The motion began at 1000, so 40 ms are skipped.
  const { when, offset } = plan({ now: 1000, audioNow: 5, latency: 0.03, start: 1000 })
  near(when, 5.01)
  near(offset, 0.04)
})

test('sound that wakes up late skips further', () => {
  // The motion began 200 ms ago.
  near(plan({ now: 1200, audioNow: 5, latency: 0.03, start: 1000 }).offset, 0.24)
})

test('sound waits for a motion that begins later', () => {
  const { when, offset } = plan({ now: 1000, audioNow: 5, latency: 0.03, start: 1100 })
  near(when, 5.07)
  near(offset, 0)
})

test('output timestamp replaces the latency guess instead of adding to it', () => {
  // Audio 4.96 is at the speaker at page time 1000, so audio 5.01 is heard at 1050.
  near(plan({ now: 1000, audioNow: 5, stamp: { contextTime: 4.96, performanceTime: 1000 }, latency: 0.2, start: 1000 }).offset, 0.05)
})

test('empty or stale output timestamps are ignored', () => {
  for (const stamp of [{ contextTime: 0, performanceTime: 0 }, { contextTime: 1, performanceTime: 2000 }, { contextTime: 5.43, performanceTime: 9000 }])
    near(plan({ now: 9000, audioNow: 5, stamp, latency: 0.03, start: 9000 }).offset, 0.04)
})

test('every motion lists its frames in order and touches early', () => {
  for (const [name, make] of every) {
    const { total, tracks, hits, pan } = make()
    assert.ok(total >= 800 && total <= 1200, `${name} takes ${total} ms`)
    assert.ok(score(make()).hits[0].t <= 400, `${name} touches late`)
    for (const part of [...hits.map(hit => hit.part), pan?.[0]].filter(Boolean)) assert.ok(tracks[part], `${name} has no ${part}`)
    for (const [part, frames] of Object.entries(tracks)) {
      assert.deepEqual([frames[0].t, frames.at(-1).t], [0, total], `${name} ${part}`)
      assert.ok(frames.every((x, i) => !i || x.t > frames[i - 1].t), `${name} ${part} order`)
      // The browser would blend past a frame that leaves these out.
      for (const key of ['o', 'd']) assert.ok([0, frames.length].includes(frames.filter(x => x[key] !== undefined).length), `${name} ${part} leaves out ${key}`)
    }
  }
})

test('every motion starts and ends in the resting drawing', () => {
  const rest = { x: 0, y: 0, r: 0, k: 0, q: 0, s: 1, sx: 1, sy: 1, o: 1, d: 0 }
  for (const [name, make] of Object.entries(motions)) {
    const { tracks, step } = make()
    for (const [part, frames] of Object.entries(tracks)) {
      if (/^(ripple|fx|ink)/.test(part)) continue // invisible at rest
      for (const [key, value] of Object.entries(rest)) {
        const end = frames.at(-1)[key] ?? value
        assert.equal(key === 'r' && step ? (end % step) + 0 : end, value, `${name} ${part} ${key}`)
      }
    }
  }
})

test('an icon with two states goes there, stays, and comes back to rest', () => {
  const rest = pose([{ t: 0 }], 0)
  const same = (a, b, name) => {
    near(a.o, b.o)
    if (a.o) for (const key in a) assert.ok(Math.abs(a[key] - b[key]) < 0.001, `${name} ${key}: ${a[key]} is not ${b[key]}`)
  }
  for (const [id, [there, back]] of Object.entries(states)) {
    const [a, b] = [there().tracks, back().tracks]
    assert.deepEqual(Object.keys(a).sort(), Object.keys(b).sort(), id)
    for (const part in a) {
      const home = part.startsWith('fx') ? { ...rest, o: 0 } : rest
      same(pose(a[part], 0), home, `${id} ${part} start`)
      same(pose(a[part], 9999), pose(b[part], 0), `${id} ${part} second state`)
      same(pose(b[part], 9999), home, `${id} ${part} end`)
    }
    assert.ok(Object.keys(a).some(part => JSON.stringify(pose(a[part], 0)) !== JSON.stringify(pose(a[part], 9999))), `${id} looks the same in both states`)
  }
})

test('poses follow the easing between two frames', () => {
  const frames = [{ t: 0, e: 'linear' }, { t: 100, y: 4, e: 'step-end' }, { t: 200, y: 9 }]
  near(pose(frames, 50).y, 2)
  near(pose(frames, 150).y, 4)
  near(pose(frames, 200).y, 9)
  near(pose([{ t: 0, e: 'cubic-bezier(.45, 0, .55, 1)' }, { t: 100, y: 4 }], 50).y, 2) // symmetric curve, so half way at half time
  near(speeds(frames, 200)[50], 0.04)
})

test('an accelerating move is slow first', () => {
  // This curve is x cubed: half way in time is one eighth of the distance.
  const frames = [{ t: 0, e: 'cubic-bezier(0.333333, 0, 0.666667, 0)' }, { t: 100, x: 8 }]
  assert.ok(Math.abs(pose(frames, 50).x - 1) < 0.001)
})

test('strength of a contact is the speed before it', () => {
  // 4 units in 100 ms, then 1 unit in 100 ms: a quarter of the speed.
  const part = [{ t: 0, e: 'linear' }, { t: 100, y: 4, e: 'linear' }, { t: 200, y: 5 }]
  const { hits } = score({ total: 200, tracks: { part }, hits: [{ t: 100, part: 'part' }, { t: 200, part: 'part' }] })
  near(hits[0].v, 1)
  near(hits[1].v, 0.25)
})

test('a gear clicks each time it passes a notch', () => {
  const part = [{ t: 0, e: 'linear' }, { t: 1000, r: 100 }]
  const { hits } = score({ total: 1000, tracks: { part }, hits: [{ t: 700, v: 1 }], clicks: { part: 'part', every: 30 } })
  assert.deepEqual(hits.map(hit => hit.t), [300, 600, 700, 900])
})

test('the clapper strikes while the bell moves, quieter each time', () => {
  const { hits, total } = motions.bell()
  assert.ok(hits.length >= 3 && hits.length <= 5, `${hits.length} hits`)
  assert.ok(hits.every((hit, i) => !i || (hit.v <= hits[i - 1].v && hit.t - hits[i - 1].t > 150)))
  assert.ok(hits.at(-1).t < total - 200)
})

test('every contact is heard and no layer is long', () => {
  for (const [name, make, recipe] of every) {
    const { hits } = score(make())
    assert.deepEqual([...new Set(recipe.map(layer => layer[0]))].sort(), hits.map((_, i) => i), name)
    assert.ok(recipe.every(layer => layer[3] <= (['bell', 'alarm', 'trophy', 'search', 'phone', 'star', 'medal', 'sparkles', 'fire', 'bolt', 'rocket', 'bellState back'].includes(name) ? 0.5 : 0.32)), `${name} has a long layer`)
  }
})

test('every sound has one main contact and simple pitches', () => {
  for (const [name, make, recipe] of every) {
    const { hits } = score(make())
    // The loudest layer of each contact, with the strength that the motion gives it.
    const loud = hits.map((hit, i) => hit.v * Math.max(...recipe.filter(layer => layer[0] === i).map(layer => layer[2])))
    const [first, second = 0] = [...loud].sort((a, b) => b - a)
    assert.ok(second <= 0.9 * first, `${name} has two equal contacts: ${loud.map(v => v.toFixed(2))}`)
  }
})

const tone = Float32Array.from({ length: 3 * RATE }, (_, i) => 0.3 * Math.sin(i / 5))
const size = (x, from, to) => Math.sqrt(x.slice((from / 1000) * RATE, (to / 1000) * RATE).reduce((sum, v) => sum + v * v, 0))
const layer = (t, strength = 1) => ({ t, strength, gain: 1, x: snippet(tone, { length: 0.1 }) })

test('a snippet is cut short, faded and at full level', () => {
  const x = snippet(tone, { length: 0.1 })
  assert.equal(x.length, 0.1 * RATE)
  near(Math.max(...x), 1, 0.01)
  assert.ok(size(x, 90, 100) < 0.05 * size(x, 20, 30))
})

test('a higher pitch reads the recording faster', () => {
  const crossings = x => x.reduce((n, v, i) => n + (x[i - 1] < 0 && v >= 0), 0)
  near(crossings(snippet(tone, { length: 0.3, pitch: 2 })) / crossings(snippet(tone, { length: 0.3 })), 2, 0.05)
})

test('a glide ends at the higher pitch', () => {
  const x = snippet(tone, { length: 0.3, glide: 2 })
  const crossings = (from, to) => x.slice(from * RATE, to * RATE).reduce((n, v, i, all) => n + (all[i - 1] < 0 && v >= 0), 0)
  near(crossings(0.25, 0.3) / crossings(0, 0.05), 1.78, 0.15) // 2 to the power of 5/6
})

test('below and above keep their side', () => {
  const slow = Float32Array.from({ length: RATE }, (_, i) => Math.sin(i / 50))
  const both = Float32Array.from({ length: RATE }, (_, i) => Math.sin(i / 50) + Math.sin(i))
  const crossings = x => x.reduce((n, v, i) => n + (x[i - 1] < 0 && v >= 0), 0)
  assert.ok(crossings(snippet(both, { length: 0.2, below: 300 })) < 0.1 * crossings(snippet(both, { length: 0.2 })))
  assert.ok(crossings(snippet(both, { length: 0.2, above: 3000 })) > 4 * crossings(snippet(slow, { length: 0.2 })))
})

test('a contact is heard when it happens and weaker ones are quieter', () => {
  const [left] = render({ total: 1000 }, [layer(200), layer(600, 0.3)])
  near(size(left, 0, 199), 0)
  assert.ok(size(left, 200, 250) > 0.01)
  assert.ok(size(left, 600, 650) < 0.4 * size(left, 200, 250))
})

test('the room is quiet and gone soon after the motion', () => {
  const [left] = render({ total: 800 }, [layer(200)])
  assert.equal(left.length, 1.05 * RATE)
  assert.ok(size(left, 310, 360) > 0.02 * size(left, 200, 250) && size(left, 310, 360) < 0.3 * size(left, 200, 250))
  assert.ok(size(left, 850, 900) < 0.032 * size(left, 200, 250), 'more than 30 dB down')
  near(left.at(-1), 0)
})

test('a late contact does not break off at the end', () => {
  const [left] = render({ total: 800 }, [layer(960)])
  assert.ok(size(left, 1040, 1050) < 0.02 * size(left, 965, 975))
})

test('a level turns the whole sound down', () => {
  const [normal] = render({ total: 800 }, [layer(200)])
  const [quiet] = render({ total: 800 }, [layer(200)], 0.5)
  near(size(quiet, 200, 250) / size(normal, 200, 250), 0.5)
})

test('the sound follows the part from side to side', () => {
  const [left, right] = render({ total: 800, pan: Array(800).fill(-0.6) }, [layer(200)])
  assert.ok(size(left, 200, 250) > 2 * size(right, 200, 250))
})

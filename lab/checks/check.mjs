// npm run check            every icon, in all three styles
// npm run check -- home    only these icons
// Looks for: parts too far outside the frame, jumps at the start and the end, empty frames, a wrong or missing sound,
// motion on hover, jumps when a motion is interrupted, motion for people who turned it off.
import { fail, open } from './browser.mjs'

const LIMIT = 5 // units outside the 24 unit frame
const wanted = process.argv.slice(2)
const problems = []

async function drawings(style) {
  const { page, errors, close } = await open()
  await page.click('#sound')
  await page.click(`[value=${style}]`)
  const rows = await page.evaluate(async wanted => {
    const { size, look, other } = lab
    const outside = ink => {
      let far = 0
      ink.forEach((v, i) => {
        if (v < 40) return
        const [x, y] = [((i % size) + 0.5) / 5 - 8, (Math.floor(i / size) + 0.5) / 5 - 8]
        far = Math.max(far, -x, -y, x - 24, y - 24)
      })
      return far
    }
    const rows = []
    for (const id of wanted.length ? wanted : Object.keys(DATA)) {
      const svg = lab.button(id).querySelector('svg')
      const rest = await look(svg)
      let before = rest
      let [far, jump, empty] = [0, 0, 0]
      for (const way of lab.ways(id)) {
        const motion = lab.hold(id)
        let ink
        for (let i = 0; i <= 30; i++) {
          motion.at((motion.total * i) / 30)
          ink = await look(svg)
          if (!i) jump = Math.max(jump, other(ink, before))
          far = Math.max(far, outside(ink))
          // An icon may vanish for a moment on purpose, like the balloon. Only icons with two states may not.
          if (way && ink.every(v => v < 60)) empty++
        }
        motion.done()
        before = await look(svg)
        jump = Math.max(jump, other(ink, before))
      }
      rows.push({ id, far, jump: Math.max(jump, other(before, rest)), empty })
    }
    return rows
  }, wanted)
  await close()
  for (const { id, far, jump, empty } of rows) {
    if (far > LIMIT) problems.push(`${style} ${id}: ${far.toFixed(1)} units outside the frame`)
    if (jump > 5) problems.push(`${style} ${id}: jumps at the start or the end, ${jump} pixels`)
    if (empty) problems.push(`${style} ${id}: ${empty} empty frames`)
  }
  problems.push(...errors.map(error => `${style}: ${error}`))
  console.log(`${style}: ${rows.length} icons, farthest ${rows.toSorted((a, b) => b.far - a.far).slice(0, 3).map(row => `${row.id} ${row.far.toFixed(1)}`).join(', ')}`)
}

async function clicks() {
  const { page, errors, close } = await open()
  const ids = await page.evaluate(wanted => (wanted.length ? wanted : Object.keys(DATA)), wanted)
  const { right, bad } = await page.evaluate(async ids => {
    let played
    const { start } = AudioBufferSourceNode.prototype
    AudioBufferSourceNode.prototype.start = function (...when) {
      played = this.buffer
      return start.apply(this, when)
    }
    const freeze = (animations, svg) => {
      for (const animation of animations) animation.pause()
      return lab.look(svg)
    }
    const bad = []
    let right = 0
    for (const id of ids)
      for (const clip of [DATA[id].clips[0], DATA[id].clips[0].back].filter(Boolean)) {
        played = undefined
        lab.button(id).click()
        for (let i = 0; i < 40 && !played; i++) await lab.wait(15)
        played && played === lab.buffer(clip) ? right++ : bad.push(`${id}: ${played ? 'wrong' : 'no'} sound`)
      }
    // A second click in the middle of a motion has to go on from what is seen.
    for (const id of ids) {
      let jump = 0
      const motion = lab.hold(id)
      motion.done()
      for (const share of [0.08, 0.2, 0.35, 0.5, 0.7]) {
        lab.button(id).click()
        const running = motion.svg.getAnimations({ subtree: true })
        for (const animation of running) animation.currentTime = motion.total * share
        const before = await freeze(running, motion.svg)
        for (const animation of running) animation.play()
        for (const animation of running) animation.currentTime = motion.total * share
        lab.button(id).click()
        const next = motion.svg.getAnimations({ subtree: true })
        for (const animation of next) animation.currentTime = 0
        const after = await freeze(next, motion.svg)
        jump = Math.max(jump, lab.other(before, after))
        for (const animation of next) animation.cancel()
      }
      if (jump > 25) bad.push(`${id}: jumps when it is clicked twice, ${jump} pixels`)
    }
    return { right, bad }
  }, ids)
  let hover = 0
  await page.reload({ timeout: 120_000 }) // the page is large and the drawings run at the same time
  for (const id of ids) {
    await page.hover(`[data-icon="${id}"]`)
    if (await page.evaluate(id => lab.button(id).querySelector('svg').getAnimations({ subtree: true }).length, id)) hover++
  }
  problems.push(...bad, ...(hover ? [`${hover} icons move on hover`] : []), ...errors)
  console.log(`clicks: ${right} own sounds, ${hover} icons move on hover`)
  await close()
}

async function calm() {
  const { page, errors, close } = await open({ reducedMotion: 'reduce' })
  const moving = await page.evaluate(wanted => (wanted.length ? wanted : Object.keys(DATA)).filter(id => {
    lab.button(id).click()
    return lab.button(id).querySelector('svg').getAnimations({ subtree: true }).some(a => a.effect.getKeyframes().some(key => key.transform))
  }), wanted)
  problems.push(...moving.map(id => `${id}: moves although motion is turned off`), ...errors)
  console.log(`reduced motion: ${moving.length} icons move`)
  await close()
}

await Promise.all([drawings('outline'), drawings('solid'), drawings('tonal'), clicks(), calm()])
fail(problems)

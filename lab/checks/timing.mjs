// npm run timing -- home toggleState
// Records what leaves the speakers and compares the main contact with the picture, three clicks per direction.
// Allowed: 10 ms early to 25 ms late. The very first click after loading is not measured, the audio still wakes up then.
// Takes about 9 s per icon, three at a time. Leave the computer alone meanwhile.
// A large negative number that is always the same means that an earlier contact was caught. Look at the film then.
import { fail, open } from './browser.mjs'
import { motions } from '../motions.js'
import { score } from '../score.js'
import { states } from '../states.js'

const ids = process.argv.slice(2)
if (!ids.length) throw new Error('Use: npm run timing -- <icon> ...')
for (const id of ids) if (!motions[id] && !states[id]) throw new Error(`There is no icon called ${id}`)

// Runs in the page before anything else and listens to all that goes to the speakers.
function listen() {
  const { connect } = AudioNode.prototype
  const Context = window.AudioContext
  window.AudioContext = function (options) {
    const ctx = new Context(options)
    window.tap = { ctx, blocks: [] }
    const code = "registerProcessor('tap', class extends AudioWorkletProcessor { process([[x]]) { if (x) this.port.postMessage([currentFrame, Array.from(x)]); return true } })"
    ctx.audioWorklet.addModule(`data:text/javascript,${encodeURIComponent(code)}`).then(() => {
      tap.node = new AudioWorkletNode(ctx, 'tap')
      tap.node.port.onmessage = event => tap.blocks.push(event.data)
      const silent = new GainNode(ctx, { gain: 0 })
      connect.call(tap.node, silent)
      connect.call(silent, ctx.destination)
    })
    return ctx
  }
  window.AudioContext.prototype = Context.prototype
  AudioNode.prototype.connect = function (to, ...more) {
    if (to instanceof AudioDestinationNode && window.tap?.node) connect.call(this, tap.node)
    return connect.call(this, to, ...more)
  }
}

const measure = async ([id, contact]) => {
  tap.blocks.length = 0
  lab.button(id).click()
  const start = lab.button(id).querySelector('svg').getAnimations({ subtree: true })[0].startTime
  await lab.wait(contact + 420)
  if (!tap.blocks.length) return null
  const { ctx, blocks } = tap
  const { contextTime, performanceTime } = ctx.getOutputTimestamp()
  const first = blocks[0][0]
  const x = []
  for (const [frame, values] of blocks) values.forEach((v, i) => (x[frame - first + i] = v))
  // 2 ms steps from 60 ms before the contact to 70 ms after it. The sound begins at the first step within 10 dB of the loudest.
  const from = Math.max(0, Math.round((contextTime + (start + contact - 60 - performanceTime) / 1000) * ctx.sampleRate) - first)
  const steps = Array.from({ length: 65 }, (_, i) => from + i * 96).map(i => [i, Math.hypot(...x.slice(i, i + 96).map(v => v ?? 0))])
  const top = Math.max(...steps.map(step => step[1]))
  if (!top) return null
  const [heard] = steps.find(step => step[1] > top * 0.316)
  return Math.round(performanceTime + ((first + heard) / ctx.sampleRate - contextTime) * 1000 - start - contact)
}

const problems = []
const queue = [...ids]
async function worker() {
  for (let id; (id = queue.shift()); ) {
    const { page, errors, close } = await open({ init: listen })
    await page.click(`[data-icon=${id === 'lock' ? 'bell' : 'lock'}]`)
    await page.waitForTimeout(1500)
    const contacts = (states[id] ?? [motions[id]]).map(make => score(make()).hits.reduce((a, b) => (b.v > a.v ? b : a)).t)
    const late = contacts.map(() => [])
    for (let i = 0; i < 3 * contacts.length; i++) {
      late[i % contacts.length].push(await page.evaluate(measure, [id, contacts[i % contacts.length]]))
      await page.waitForTimeout(900)
    }
    console.log(id.padEnd(14), late.map(list => list.map(ms => ms ?? 'silent').join(' / ')).join('  back '), 'ms')
    if (late.flat().some(ms => ms === null || ms < -10 || ms > 25)) problems.push(`${id}: ${late.flat().join(', ')} ms`)
    problems.push(...errors)
    await close()
  }
}
await Promise.all([worker(), worker(), worker()])
fail(problems)

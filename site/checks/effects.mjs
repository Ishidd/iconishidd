// node site/checks/effects.mjs: the beat, the pointers, the text swap, the icons all around, scroll reveal and circular reveal. Pages run side by side.
import { chromium } from 'playwright-core'
import { serve } from './serve.mjs'
const b = await chromium.launch({ channel: 'chrome' })
const { url, close } = await serve()
let bad = 0
const say = (name, ok, more = '') => { bad += !ok; console.log(ok ? 'ok  ' : 'FAIL', name, more) }
async function open(options = {}, hash = '') {
  const p = await (await b.newContext({ viewport: { width: 1280, height: 800 }, ...options })).newPage()
  p.setDefaultTimeout(4000)
  p.err = []
  p.on('pageerror', e => p.err.push(e.message))
  p.on('console', m => m.type() === 'error' && p.err.push(m.text()))
  await p.addInitScript(() => {
    window.starts = []
    window.picks = 0
    const { start } = AudioBufferSourceNode.prototype
    AudioBufferSourceNode.prototype.start = function (when, ...more) {
      const x = this.buffer.getChannelData(0)
      let [at, top] = [0, 0]
      for (let i = 0; i < x.length; i += 240) { let sum = 0; for (let k = i; k < Math.min(i + 240, x.length); k++) sum += x[k] ** 2; if (sum > top) [at, top] = [i, sum] }
      starts.push(when * 1000 + at / 48 - (more[0] ?? 0) * 1000)
      return start.call(this, when, ...more)
    }
    const { add } = DOMTokenList.prototype
    DOMTokenList.prototype.add = function (...names) { if (names.includes('picked')) picks++; return add.apply(this, names) }
  })
  await p.goto(url + hash)
  return p
}
const picks = p => p.evaluate(() => picks)
const starts = p => p.evaluate(() => starts.length)
const here = p => p.locator('.pointer.here').count()
const filled = p => p.locator('[data-step]:not(.empty)').count()
// How far a list of times is from a steady grid of 260 ms.
const spread = times => { const first = times[0]; const off = times.map(t => { const d = (((t - first) % 260) + 260) % 260; return d > 130 ? d - 260 : d }); return Math.max(...off) - Math.min(...off) }

await Promise.all([
  (async () => {
    const p = await open()
    await p.click('#demo'); await p.click('#beat')
    const cells = await filled(p)
    await p.waitForTimeout(1000)
    // Where the pictures are: the start of each motion plus the loudest moment of its sound.
    const seen = await p.evaluate(async () => {
      const found = new Map()
      const end = performance.now() + 3600
      while (performance.now() < end) {
        for (const a of document.getAnimations()) { const cell = a.effect?.target?.closest?.('[data-step]'); if (cell && a.effect.target.dataset.part && a.playState === 'running') found.set(`${cell.dataset.row} ${cell.dataset.step}`, a.startTime) }
        await new Promise(requestAnimationFrame)
      }
      return { found: [...found], needle: document.getElementById('needle').getAnimations().find(a => a.effect.getTiming().iterations === Infinity).startTime }
    })
    const times = await p.evaluate(() => starts)
    say('the touches land on a steady beat', times.length > 8 && spread(times) < 10, `${times.length} sounds, ${spread(times).toFixed(1)} ms apart at most`)
    const crowd = Math.max(...times.map(t => times.filter(u => Math.abs(u - t) < 60).length))
    say('never more than two at once', crowd <= 2, crowd)
    say('motion and sound start in the same rhythm', seen.found.length >= cells - 1, `${seen.found.length} of ${cells} icons moved`)
    const late = await p.evaluate(({ found, needle }) => {
      const out = []
      const loud = { }
      return Promise.all(found.map(async ([key, start]) => {
        const [row, step] = key.split(' ')
        const id = document.querySelector(`[data-row="${row}"][data-step="${step}"]`).dataset.icon
        const bytes = await (await fetch(`sounds/${id}.mp3`)).arrayBuffer()
        const x = (loud[id] ??= (await new OfflineAudioContext(1, 1, 48000).decodeAudioData(bytes)).getChannelData(0))
        let [at, top] = [0, 0]
        for (let i = 0; i < x.length; i += 240) { let sum = 0; for (let k = i; k < Math.min(i + 240, x.length); k++) sum += x[k] ** 2; if (sum > top) [at, top] = [i, sum] }
        const round = 16 * 260
        const d = (((start + at / 48 - needle - step * 260) % round) + round) % round
        out.push(d > round / 2 ? d - round : d)
      })).then(() => out)
    }, seen)
    say('the needle is over an icon when it touches', Math.max(...late.map(Math.abs)) < 25, `${Math.min(...late).toFixed(0)} to ${Math.max(...late).toFixed(0)} ms`)
    await p.click('#beat'); await p.waitForTimeout(200)
    const n = await starts(p); await p.waitForTimeout(1200)
    say('stop ends it', (await starts(p)) === n && (await p.innerText('#beat')) === 'Play the beat')
    const f = await filled(p)
    await p.click('[data-row="0"][data-step="0"]'); await p.waitForTimeout(300)
    say('a dot becomes an icon and sounds once', (await filled(p)) === f + 1 && (await starts(p)) === n + 1)
    await p.click('[data-row="0"][data-step="0"]'); await p.waitForTimeout(300)
    say('a second press takes it away, silent', (await filled(p)) === f && (await starts(p)) === n + 1)
    const names = await p.locator('.board .head').evaluateAll(all => all.map(el => el.dataset.icon).join())
    await p.click('#fresh'); say('new beat brings other icons', names !== (await p.locator('.board .head').evaluateAll(all => all.map(el => el.dataset.icon).join())))
    await p.click('#beat'); await p.waitForTimeout(500); await p.evaluate(() => (location.hash = '#icons')); await p.waitForTimeout(400)
    const m = await starts(p); await p.waitForTimeout(1200); say('the beat ends when the page is left', (await starts(p)) === m)
    say('no errors, beat', !p.err.length, p.err.join())
  })(),
  (async () => {
    const p = await open()
    // Twelve beats, one after the other, with the pointers working on them while they play.
    await p.waitForTimeout(3000)
    let worst = 0, most = 0, few = 99, kits = new Set()
    for (let i = 0; i < 6; i++) {
      await p.click(i ? '#fresh' : '#beat'); await p.waitForTimeout(700)
      const from = await starts(p); await p.waitForTimeout(4300)
      const times = (await p.evaluate(() => starts)).slice(from)
      kits.add(await p.locator('.board .head').evaluateAll(all => all.map(el => el.dataset.icon).join()))
      worst = Math.max(worst, spread(times)); few = Math.min(few, times.length)
      most = Math.max(most, ...times.map(t => times.filter(u => Math.abs(u - t) < 60).length))
    }
    say('new beats stay steady while the pointers change them', worst < 10 && few > 6 && most <= 2, `${worst.toFixed(1)} ms apart at most, at least ${few} touches, never more than ${most} at once`)
    say('each new beat brings other icons', kits.size === 6)
    await p.waitForTimeout(6000)
    say('the pointers are still there', (await here(p)) === 3, await here(p))
    say('no errors, new beats', !p.err.length, p.err.join())
  })(),
  (async () => {
    const p = await open()
    await p.waitForTimeout(8500)
    say('three pointers build the beat', (await picks(p)) >= 4 && (await here(p)) === 3, await picks(p))
    await p.waitForTimeout(2500); say('pointers are silent although sound is on', (await starts(p)) === 0)
    await p.click('#demo'); await p.waitForTimeout(600); const a = await picks(p); await p.waitForTimeout(3000)
    say('pause stops them', (await picks(p)) === a && (await here(p)) === 0, await p.innerText('#demo'))
    for (let i = 0; i < 5; i++) await p.click('#demo')
    await p.waitForTimeout(3500); say('quick presses leave three pointers', (await here(p)) === 3 && (await picks(p)) > a)
    await p.evaluate(() => scrollTo(0, 1500)); await p.waitForTimeout(1500); const c = await picks(p); await p.waitForTimeout(2500)
    say('they rest when out of sight', (await picks(p)) === c)
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(1800); await p.click('.board .head'); await p.waitForTimeout(500)
    say('a press on the board sounds, and the pointers stay', (await here(p)) === 3 && (await starts(p)) === 1, `${await here(p)} pointers, ${await starts(p)} sounds`)
    const mine = '[data-row="3"][data-step="1"]'
    await p.click(mine); await p.waitForTimeout(6000)
    say('they leave alone what a visitor has set', !(await p.locator(mine).getAttribute('class')).includes('empty'))
    say('no errors, pointers', !p.err.length, p.err.join())
  })(),
  (async () => {
    const p = await open()
    const text = () => p.innerText('.press')
    const split = () => p.locator('.press .word').count()
    const t0 = await text()
    await p.click('#press'); await p.waitForTimeout(4000); const t1 = await text()
    say('text swap', t0 !== t1 && !(await split()), JSON.stringify([t0, t1]))
    for (let i = 0; i < 5; i++) { await p.click('#press'); await p.waitForTimeout(120) }
    await p.waitForTimeout(4000); const t2 = await text()
    say('quick presses change it once', t2.includes('lock') && !(await split()), JSON.stringify(t2))
    await p.click('#casts [data-icon=gift]'); await p.waitForTimeout(300)
    say('taken apart: nine pictures, at least one touch', (await p.locator('.film div').count()) === 9 && (await p.locator('.film .hit').count()) > 0)
    say('taken apart: the pictures differ', (await p.evaluate(() => new Set([...document.querySelectorAll('.film div')].map(cell => [...cell.querySelectorAll('[data-part]')].map(el => getComputedStyle(el).transform + getComputedStyle(el).opacity).join())).size)) > 5)
    const lamp = p.locator('.knob', { hasText: 'Lamp' })
    await lamp.click(); say('the panel says what it shows', (await lamp.innerText()).includes('On') && (await lamp.getAttribute('class')).includes('lit'))
    say('no errors, text', !p.err.length, p.err.join())
  })(),
  (async () => {
    const p = await open()
    const name = () => p.evaluate(() => [...document.querySelectorAll('.huge i')].map(el => new DOMMatrix(getComputedStyle(el).transform).f))
    const low = await name()
    const waiting = () => p.locator('.unseen').count()
    const n = await waiting()
    const color = () => p.evaluate(() => document.querySelector('#sky > i:last-of-type').dataset.kind), first = await color()
    await p.waitForTimeout(300); await p.evaluate(() => scrollTo(0, 1e6)); await p.waitForTimeout(900)
    say('sections appear, also after a jump to the end', n >= 6 && (await waiting()) === 0, n)
    for (let i = 0; i < 20 && !(await name()).every(y => y === 0); i++) await p.waitForTimeout(150)
    const edges = await p.evaluate(() => { const foot = document.querySelector('.foot').getBoundingClientRect(); const all = [...document.querySelectorAll('.huge i')].map(el => el.getBoundingClientRect()); return Math.max(Math.abs(all[0].left - foot.left), Math.abs(all.at(-1).right - foot.right)) / foot.width })
    say('the name in the footer rises and fills the width', low.length === 10 && low.every(y => y > 0) && (await name()).every(y => y === 0) && edges < 0.03, edges.toFixed(3))
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(4600); say('the color behind the first part moves on', (await color()) !== first)
    const q = await open({}, '#use'); await q.waitForTimeout(1000)
    say('a direct link to Install shows it', (await q.evaluate(() => getComputedStyle(document.getElementById('use')).opacity)) === '1' && (await q.evaluate(() => document.getElementById('use').getBoundingClientRect().top)) < 200)
    const state = () => p.evaluate(() => [document.documentElement.dataset.theme, document.documentElement.hasAttribute('data-turning')].join())
    await p.click('.theme'); await p.waitForTimeout(1200); say('dark, circle finished', (await state()) === 'dark,false')
    for (let i = 0; i < 5; i++) { await p.click('.theme'); await p.waitForTimeout(60) }
    await p.waitForTimeout(1200); say('five quick presses end light', (await state()) === 'light,false')
    say('no errors, theme', !p.err.length, p.err.join())
  })(),
  (async () => {
    const p = await open({ reducedMotion: 'reduce' })
    await p.waitForTimeout(5500)
    say('reduced motion: no pointers, no button, all sections there', (await picks(p)) === 0 && (await here(p)) === 0 && !(await p.isVisible('#demo')) && (await p.locator('.unseen').count()) === 0)
    await p.click('.theme'); say('reduced motion: colors change at once', await p.evaluate(() => document.documentElement.dataset.theme === 'dark' && !document.getAnimations().some(a => a.effect.pseudoElement)))
    await p.click('#press'); await p.waitForTimeout(2800); say('reduced motion: text changes without letters', !(await p.innerText('.press')).includes('bell'))
    say('no errors, reduced motion', !p.err.length, p.err.join())
  })(),
  (async () => {
    const p = await open({ viewport: { width: 390, height: 844 }, hasTouch: true })
    await p.waitForTimeout(6500); say('phone: two pointers, only on visible steps', (await here(p)) === 2 && (await picks(p)) > 0, await picks(p))
    await p.click('.sound'); await p.click('#beat'); await p.waitForTimeout(400)
    say('phone: without sound the beat offers to turn it on', await p.isVisible('#loud'))
    await p.click('#loud'); await p.waitForTimeout(2600); const times = await p.evaluate(() => starts)
    say('phone: eight steps on the beat', times.length > 3 && spread(times) < 10, `${times.length} sounds, ${spread(times).toFixed(1)} ms`)
    say('no errors, phone', !p.err.length, p.err.join())
  })(),
  (async () => {
    const p = await open({}, '#world')
    await p.waitForTimeout(1800)
    // Where a drop is, from the middle of the page part.
    const drops = () => p.evaluate(() => { const g = document.getElementById('globe').getBoundingClientRect(); return [...document.querySelectorAll('.spot')].filter(el => el.style.visibility === 'visible').map(el => { const r = el.getBoundingClientRect(); return { id: el.dataset.icon, x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2, in: r.top > g.top + 20 && r.bottom < Math.min(g.bottom, innerHeight) - 5 && r.left > 20 && r.right < innerWidth - 20 } }) })
    const find = async id => (await drops()).find(d => d.id === id)
    // How far the icons went between two moments, each compared with itself: the middle one and the farthest one.
    const went = (a, c) => { const d = a.flatMap(x => { const y = c.find(z => z.id === x.id); return y ? [Math.hypot(x.x - y.x, x.y - y.y)] : [] }).sort((x, y) => x - y); return { middle: d[d.length >> 1], most: d.at(-1) } }
    // Like a visitor: go to the dot, follow it while the shape leans, press.
    const dot = async kind => { const at = async () => { const r = await p.locator(`#lands [data-kind=${kind}]`).boundingBox(); await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2, { steps: 6 }) }; await at(); await p.waitForTimeout(250); await at(); await p.mouse.down(); await p.mouse.up() }
    const text = p.locator('#core')
    const all = await drops()
    const box = await p.evaluate(() => { const all = [...document.querySelectorAll('#greet h2, #greet p')].flatMap(el => { const r = document.createRange(); r.selectNodeContents(el.firstChild); return [...r.getClientRects()] }); return { l: Math.min(...all.map(b => b.left)), r: Math.max(...all.map(b => b.right)), t: Math.min(...all.map(b => b.top)), b: Math.max(...all.map(b => b.bottom)) } })
    say('all around: 264 icons, none over the text', (await p.locator('.spot').count()) === 264 && all.length > 60 && !all.some(d => d.x + d.r > box.l && d.x - d.r < box.r && d.y + d.r > box.t && d.y - d.r < box.b), all.length)
    const pairs = all.flatMap((a, i) => all.slice(i + 1).map(c => (Math.hypot(a.x - c.x, a.y - c.y)) / (a.r + c.r)))
    say('all around: no icon covers another', Math.min(...pairs) > 0.85, Math.min(...pairs).toFixed(2))
    say('all around: they turn by themselves', went(all, await drops()).middle > 0.5)
    const one = all.filter(d => d.in && d.x > box.r + 160)[0]
    await p.mouse.move(one.x + 25, one.y); await p.waitForTimeout(500)
    const told = await text.locator('h3').innerText()
    const met = (await drops()).sort((a, c) => c.r - a.r).find(d => Math.hypot(d.x - one.x - 25, d.y - one.y) < d.r)
    say('all around: the icon beside the cursor comes to it, without sound', !!met && !!told && (await starts(p)) === 0, told)
    await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(700)
    say('all around: a press sounds once', (await starts(p)) === 1, await starts(p))
    // The cursor stays in the empty band at the top while the page part is dragged.
    await p.click('#halt'); await p.waitForTimeout(3200)
    const calm = await drops(); await p.waitForTimeout(300); const still = await drops()
    say('all around: the button stops the turning', went(calm, still).middle < 0.3 && went(calm, still).most < 3, JSON.stringify(went(calm, still)))
    const g = await p.locator('#globe').boundingBox(), sound = await starts(p)
    // One at the side, pulled outwards. Towards the text the icons flow around the shape instead.
    const grip = still.filter(d => d.in && d.x > 1010).sort((a, c) => a.x - c.x)[0]
    await p.mouse.move(grip.x, grip.y); await p.mouse.down(); await p.mouse.move(grip.x + 110, grip.y, { steps: 16 }); await p.waitForTimeout(500); const gone = await find(grip.id); await p.mouse.up(); await p.waitForTimeout(300)
    say('all around: an icon follows the hand and stays silent', gone.x - grip.x > 60 && gone.x - grip.x < 230 && (await starts(p)) === sound, (gone.x - grip.x).toFixed(0))
    // The shape behind the text: its color at a point just outside of the edge at rest.
    const edge = () => p.evaluate(() => { const c = document.getElementById('sea'), x = c.getContext('2d'), k = c.width / c.clientWidth, core = document.getElementById('core').getBoundingClientRect(), at = c.getBoundingClientRect(); const cx = (core.left + core.width / 2 - at.left) * k, cy = (core.top + core.height / 2 - at.top) * k; let n = 0; const row = x.getImageData(cx, cy, c.width - cx, 1).data; const same = i => [0, 1, 2].every(j => Math.abs(row[i * 4 + j] - row[j]) < 3); while (same(n)) n++; return n / k })
    await p.mouse.move(2, 2); await p.waitForTimeout(1200); const rest = await edge()
    await p.mouse.move(640 + rest, g.y + g.height / 2, { steps: 8 }); await p.waitForTimeout(700); const out = await edge()
    say('all around: the shape behind the text reaches for the cursor', out > rest + 8, `${rest.toFixed(0)} to ${out.toFixed(0)}`)
    await p.mouse.move(640 + 150, g.y + g.height / 2, { steps: 8 }); await p.waitForTimeout(800); const before = await edge()
    await p.mouse.down(); await p.mouse.up(); const wave = []; for (let i = 0; i < 12; i++) { wave.push(await edge()); await p.waitForTimeout(30) }
    say('all around: a press on it makes it wobble, without sound', Math.max(...wave) - Math.min(...wave) > 12 && (await starts(p)) === sound, `${before.toFixed(0)}, then ${Math.min(...wave).toFixed(0)} to ${Math.max(...wave).toFixed(0)}`)
    const top = await p.evaluate(() => scrollY)
    await dot('Nature'); await p.waitForTimeout(1300)
    const nature = await p.evaluate(() => [...document.querySelectorAll('.spot.only')].filter(el => el.style.visibility === 'visible').length + '/' + document.querySelectorAll('.spot.only').length)
    say('all around: a group turns into view, the page stays', nature.split('/')[0] === nature.split('/')[1] && (await p.evaluate(() => scrollY)) === top, nature)
    const sky = () => p.evaluate(() => document.querySelector('#sky > i:last-of-type').dataset.kind)
    const green = await sky(); await dot('Interface'); await p.waitForTimeout(2600)
    say('all around: the color behind follows the group', green !== (await sky()) && (await text.locator('h3').innerText()) === 'Interface')
    const ends = await p.evaluate(() => { const dots = [...document.querySelectorAll('#lands button')].map(el => el.getBoundingClientRect()), core = document.getElementById('core').getBoundingClientRect(); return { inside: dots.length === 12 && dots.every(d => d.left >= core.left && d.right <= core.right && d.bottom <= core.bottom + 1 && d.width >= 24) } })
    say('all around: the groups are inside the shape', ends.inside)
    await dot('Interface'); await p.focus('#globe'); const n = await starts(p)
    await p.keyboard.press('ArrowRight'); await p.waitForTimeout(700); const first = await text.locator('h3').innerText()
    await p.keyboard.press('ArrowRight'); await p.waitForTimeout(700); const second = await text.locator('h3').innerText()
    await p.keyboard.press('Enter'); await p.waitForTimeout(400)
    say('all around: arrow keys and Enter', first !== second && (await starts(p)) === n + 1, `${first}, ${second}`)
    await p.click('#core a'); await p.waitForTimeout(600)
    say('all around: the link leads to the icon in the library', (await p.evaluate(() => location.hash)) === '#icons' && (await p.locator('.who h2').innerText()) === second)
    say('no errors, all around', !p.err.length, p.err.join())
  })(),
  (async () => {
    const p = await open({ reducedMotion: 'reduce' }, '#world'); await p.waitForTimeout(1200)
    const drops = () => p.evaluate(() => [...document.querySelectorAll('.spot')].map(el => el.style.visibility + el.style.transform).join())
    const a = await drops(); await p.waitForTimeout(700)
    say('reduced motion: the icons around the text stand still', a.includes('visible') && a === (await drops()) && (await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)))
    say('no errors, all around without motion', !p.err.length, p.err.join())
  })(),
])
console.log(bad ? `${bad} problems` : 'No problems')
await b.close(); close()

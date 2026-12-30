// node site/checks/page.mjs: does the website do what it says? Runs in the installed Chrome.
import { chromium } from 'playwright-core'
import { serve } from './serve.mjs'
const b = await chromium.launch({ channel: 'chrome' })
const { url, close } = await serve()
let bad = 0
const say = (name, ok, more = '') => { bad += !ok; console.log(ok ? 'ok  ' : 'FAIL', name, more) }
async function open(options = {}, hash = '#icons') {
  const p = await (await b.newContext({ viewport: { width: 1280, height: 800 }, ...options })).newPage()
  p.setDefaultTimeout(4000)
  p.err = []
  p.on('pageerror', e => p.err.push(e.message))
  p.on('console', m => m.type() === 'error' && p.err.push(m.text()))
  await p.addInitScript(() => { window.starts = 0; const { start } = AudioBufferSourceNode.prototype; AudioBufferSourceNode.prototype.start = function (...a) { starts++; return start.apply(this, a) } })
  await p.goto(url + hash)
  return p
}
const starts = p => p.evaluate(() => window.starts)
const count = p => p.locator('#field .tile').count()
await Promise.all([
  (async () => {
    const p = await open()
    let asked = 0
    // The first request never gets an answer, like on a connection that the server has dropped.
    await p.route('**/sounds/gear.mp3', route => (++asked > 1 ? route.continue() : undefined))
    await p.click('#field [data-icon=gear]'); await p.waitForTimeout(1200)
    say('a sound that gets no answer is asked for again', asked === 2 && (await starts(p)) === 1, `asked ${asked} times, ${await starts(p)} sounds`)
    say('no errors, lost connection', !p.err.length, p.err.join())
  })(),
  (async () => {
    const p = await open({ permissions: ['clipboard-read', 'clipboard-write'] })
    say('sound is on from the start, but nothing plays before a press', (await p.innerText('.sound')) === 'Sound on' && (await starts(p)) === 0)
    await p.click('.sound'); await p.click('#field [data-icon=camera]'); await p.waitForTimeout(400)
    say('silent when sound is turned off', (await p.innerText('.sound')) === 'Sound off' && (await starts(p)) === 0)
    await p.click('.sound'); await p.click('#field [data-icon=camera]'); await p.waitForTimeout(500)
    say('one sound per press in the bands', (await starts(p)) === 1, await starts(p))
    await p.click('#hero'); await p.waitForTimeout(300)
    say('one sound per press on the stage', (await starts(p)) === 2)
    await p.click('#take'); const code = await p.evaluate(() => navigator.clipboard.readText().catch(() => ''))
    say('copy gives the code of the package', /^import \{ \w+Icon \} from 'iconishidd\/react'\r?\n\r?\n<\w+Icon /.test(code), code)
    await p.selectOption('#pick', 'SVG')
    await p.click('#take'); const markup = await p.evaluate(() => navigator.clipboard.readText().catch(() => ''))
    say('with SVG chosen, copy gives the drawing', /^<svg xmlns.*<\/svg>$/s.test(markup) && (await p.innerText('#line')) === 'camera-outline.svg', markup.length)
    await p.selectOption('#pick', 'React')
    const eye = '#field [data-icon=eyeState]'
    await p.click(eye); await p.waitForTimeout(1300)
    const a = await p.innerText('.facts')
    await p.click('#hero'); await p.waitForTimeout(200)
    say('a pair goes there and back, with its own touches', a !== (await p.innerText('.facts')), JSON.stringify([a, await p.innerText('.facts')]))
    say('name, code and sentence follow', (await p.innerText('#title')) === 'Eye/eye off' && (await p.innerText('#line')).includes('EyeToggleIcon'))
    await p.click('#field [data-icon=camera]'); await p.waitForTimeout(1300)
    const drag = await p.evaluate(() => {
      const input = document.querySelector('#strip input')
      const parts = () => [...document.querySelectorAll('#hero [data-part]')].map(el => getComputedStyle(el).transform + getComputedStyle(el).opacity).join()
      const rest = parts()
      input.value = 400; input.dispatchEvent(new Event('input')); const held = parts(); const text = input.getAttribute('aria-valuetext')
      input.dispatchEvent(new Event('change'))
      return { moved: rest !== held, text, rest }
    })
    await p.waitForTimeout(1300)
    say('dragging over the wave moves the icon, letting go ends at rest', drag.moved && drag.rest === await p.evaluate(() => [...document.querySelectorAll('#hero [data-part]')].map(el => getComputedStyle(el).transform + getComputedStyle(el).opacity).join()), drag.text)
    say('no errors, stage', !p.err.length, p.err.join())
  })(),
  (async () => {
    const p = await open({ permissions: ['clipboard-read', 'clipboard-write'] }, '#credits')
    say('credits are a page of their own', (await p.isVisible('#credit')) && !(await p.isVisible('#home')) && !(await p.isVisible('#library')) && (await p.title()) === 'Credits - iconishidd')
    await p.click('#takeCredit')
    const line = await p.evaluate(() => navigator.clipboard.readText())
    say('the credit line can be copied and names iconishidd and Solar', /^Icons by iconishidd.*Solar by 480 Design.*CC BY 4\.0/.test(line), line)
    const hosts = new Set((await p.content()).match(/https?:\/\/[\w.-]+/g).map(url => new URL(url).host))
    const strange = [...hosts].filter(host => !['github.com', 'creativecommons.org', 'www.w3.org', 'iconishidd.vercel.app'].includes(host))
    say('links only to itself, GitHub, Creative Commons and W3C', !strange.length, strange.join(' '))
    await p.click('#end a[href="#questions"]'); await p.waitForTimeout(900)
    say('the footer leads back to the questions', (await p.isVisible('#questions')) && !(await p.isVisible('#credit')) && (await p.evaluate(() => Math.abs(document.getElementById('questions').getBoundingClientRect().top))) < 160)
    say('no errors, credit', !p.err.length, p.err.join())
  })(),
  (async () => {
    const p = await open({}, '#contribute')
    const type = async text => { await p.fill('#wishName', text); await p.waitForTimeout(400); return { say: await p.innerText('#wishSay'), found: await p.locator('#near .tile').count(), ask: await p.isVisible('#ask'), href: await p.getAttribute('#ask', 'href') } }
    const camera = await type('Camera')
    say('an icon that is here is shown, without a request', camera.say === 'It is here: Camera.' && camera.found === 1 && !camera.ask, camera.say)
    say('it shows its motion without sound', (await p.evaluate(() => document.querySelector('#near .tile svg').getAnimations({ subtree: true }).length)) > 0 && (await starts(p)) === 0)
    const cameras = await type('cameras'); say('the plural finds it too', cameras.say === camera.say, cameras.say)
    const near = await type('arr'); say('a part of a name shows close ones and the request', near.found === 6 && near.ask, near.say)
    const odd = '<b>"C&A" 50%'
    const strange = await type(odd); say('odd letters stay text and arrive whole', strange.say.includes(odd) && new URL(strange.href).searchParams.get('icon') === odd, strange.href)
    const anchor = await type('anchor'); const to = new URL(anchor.href)
    say('a missing icon leads to a filled-in request', anchor.found === 0 && anchor.ask && to.pathname.endsWith('/issues/new') && to.searchParams.get('template') === 'icon-request.yml' && to.searchParams.get('title') === 'Icon: anchor', anchor.href)
    await p.context().route('https://github.com/**', route => route.fulfill({ body: 'ok' }))
    const [tab] = await Promise.all([p.context().waitForEvent('page'), p.press('#wishName', 'Enter')])
    say('Enter opens the request in a new tab', tab.url().includes('/issues/new'))
    const none = await type(''); say('an empty field asks for nothing', !none.ask && none.found === 0)
    say('no errors, contribute', !p.err.length, p.err.join())
  })(),
  (async () => {
    const p = await open()
    say('all 264 are shown', (await count(p)) === 264)
    await p.fill('#find', 'xyz'); say('a search without result says so', await p.isVisible('#none'))
    await p.fill('#find', 'lock'); say('search lock', (await count(p)) > 0, await count(p))
    await p.fill('#find', ''); await p.click('#pairs'); say('two states', (await count(p)) === 45); await p.click('#pairs')
    const missed = []
    for (const kind of ['Objects', 'Places', 'Security', 'Work', 'Technology', 'Interface']) {
      await p.click(`#map [data-kind=${kind}]`)
      await p.waitForTimeout(900)
      const r = await p.evaluate(kind => ({ on: document.querySelector(`#map [data-kind=${kind}]`).getAttribute('aria-current'), free: document.querySelector(`[data-band=${kind}] h2`).getBoundingClientRect().top - document.querySelector('.tools').getBoundingClientRect().bottom, end: innerHeight + scrollY >= document.documentElement.scrollHeight - 4 }), kind)
      if (r.on !== 'true' || r.free < 0 || r.free > 60 && !r.end) missed.push(`${kind} ${JSON.stringify(r)}`)
    }
    say('the color bar jumps to its group and marks it', !missed.length, missed.join())
    say('stage and copy stay in sight while scrolling', await p.evaluate(() => { const r = document.getElementById('take').getBoundingClientRect(); return r.top > 0 && r.bottom <= innerHeight }))
    await p.evaluate(() => scrollTo(0, 0))
    await p.focus('#field .tile'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowDown')
    const f = await p.evaluate(() => { const all = [...document.querySelectorAll('#field .tile')]; const [a, z] = [all[1], document.activeElement].map(el => el.getBoundingClientRect()); return { below: z.top - a.bottom, beside: Math.abs(z.left - a.left) } })
    say('arrow keys go right and straight down', f.below > 0 && f.below < 20 && f.beside < 2, JSON.stringify(f))
    say('one tab stop in the bands', (await p.locator('#field .tile[tabindex="0"]').count()) === 1)
    const lines = {}
    for (const name of ['React', 'Vue', 'JavaScript', 'React Native', 'Flutter', 'Jetpack Compose']) { await p.selectOption('#pick', name); lines[name] = await p.innerText('#line') }
    const install = await p.evaluate(() => [...document.querySelectorAll('#platforms button')].map(button => { button.click(); const soon = !document.getElementById('soon').hidden; return [button.textContent.trim(), document.getElementById('code').textContent.startsWith('npm i iconishidd\n'), soon, document.getElementById('takeCode').hidden] }))
    say('an install command only for what can be installed', install.length === 6 && install.every(([name, command, soon, hidden]) => { const ready = ['React', 'Vue', 'JavaScript', 'React Native'].includes(name); return command === ready && soon === !ready && hidden === !ready }), JSON.stringify(install))
    say('code for six platforms', new Set(Object.values(lines)).size >= 5)
    for (const theme of ['light', 'dark']) {
      await p.evaluate(t => { document.documentElement.dataset.theme = t }, theme)
      await p.waitForTimeout(400)
      const r = await p.evaluate(() => {
        const pen = new OffscreenCanvas(1, 1).getContext('2d')
        const rgb = v => { pen.clearRect(0, 0, 1, 1); pen.fillStyle = v; pen.fillRect(0, 0, 1, 1); return [...pen.getImageData(0, 0, 1, 1).data].slice(0, 3) }
        const light = a => { const [x, y, z] = a.map(v => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * x + 0.7152 * y + 0.0722 * z }
        const ratio = (a, b) => { const [x, y] = [light(rgb(a)), light(rgb(b))].sort((m, n) => n - m); return +((x + 0.05) / (y + 0.05)).toFixed(2) }
        const out = {}
        const tile = getComputedStyle(document.querySelector('#field .tile')).backgroundColor
        document.querySelectorAll('#field .band .tile:nth-child(2)').forEach(el => (out[el.dataset.kind] = ratio(getComputedStyle(el).color, tile)))
        const { color, backgroundColor } = getComputedStyle(document.body)
        const facts = getComputedStyle(document.querySelector('.facts'))
        return { ...out, text: ratio(color, backgroundColor), textOnTile: ratio(color, tile), textOnStage: ratio(facts.color, tile) }
      })
      say(`contrast ${theme}`, Object.entries(r).every(([k, v]) => v >= (k.startsWith('text') ? 4.5 : 3)), JSON.stringify(r))
    }
    say('no errors, bands', !p.err.length, p.err.join())
  })(),
])
// More pages at once slow the computer down so much that clicks time out.
for (const sizes of [[[1280, 800], [1024, 768]], [[860, 900], [390, 844]], [[360, 640]]]) {
  await Promise.all(sizes.map(async ([width, height]) => {
    const bad = []
    for (const hash of ['', '#icons', '#credits']) {
      const p = await open({ viewport: { width, height } }, hash)
      await p.waitForTimeout(500)
      if (hash === '#icons') await p.click('#field .tile')
      await p.waitForTimeout(300)
      bad.push(...(await p.evaluate(() => {
        const out = document.documentElement.scrollWidth > innerWidth ? ['page scrolls sideways'] : []
        for (const box of document.querySelectorAll('.bar .box, .deck, .knobs, .stage, .panel, .sheet, .board, .give, .ends, .wish')) {
          const r = box.getBoundingClientRect()
          if (r.width) for (const el of box.querySelectorAll('button, a, select, h2')) { const q = el.getBoundingClientRect(); if (q.width && (q.right > r.right + 1 || q.left < r.left - 1)) out.push(`${box.className} ${el.id || el.className}`) }
        }
        return out
      })), ...p.err)
    }
    say(`nothing sticks out at ${width} x ${height}`, !bad.length, bad.slice(0, 4).join(', '))
  }))
}
console.log(bad ? `${bad} problems` : 'No problems')
await b.close(); close()

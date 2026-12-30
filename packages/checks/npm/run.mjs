// node run.mjs   in this folder, after `npm install` here and `node packages/build.mjs`. Needs Chrome.
// Packs the package as npm would, installs it into this folder, and uses it in small apps.
import assert from 'node:assert/strict'
import { execSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath, pathToFileURL } from 'node:url'
import vuePlugin from '@vitejs/plugin-vue'
import { chromium } from 'playwright-core'
import { PNG } from 'pngjs'
import { build, preview } from 'vite'
import { compileScript, parse } from 'vue/compiler-sfc'
import { catalog } from '../../../site/catalog.mjs'

const here = fileURLToPath(new URL('.', import.meta.url))
process.chdir(here)
const run = (command, cwd = here) => execSync(command, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
let count = 0
const ok = (fine, text) => {
  assert(fine, text)
  count++
  console.log(`ok  ${text}`)
}

// ---- the package as it would be published

const [pack] = [JSON.parse(run('npm pack --json --ignore-scripts --pack-destination .', path.join(here, '../../npm')))].flatMap(all => Object.values(all))
const tarball = path.join(here, '../../npm', pack.filename)
fs.rmSync('node_modules/iconishidd', { recursive: true, force: true })
fs.mkdirSync('node_modules/iconishidd', { recursive: true })
run(`tar -xzf ../../npm/${pack.filename} -C node_modules/iconishidd --strip-components=1`)
fs.rmSync(tarball)
const names = pack.files.map(file => file.path)
ok(['README.md', 'LICENSE', 'LICENSE-ICONS', 'LICENSE-THIRD-PARTY', 'dist/index.js', 'dist/react.js', 'dist/vue.js'].every(file => names.includes(file)) && !names.some(file => file.startsWith('src')), `the package has ${names.length} files, ${(pack.size / 1e6).toFixed(1)} MB packed`)

// Nothing about the recordings may be in it. The list is private, so other people skip this.
if (fs.existsSync('../../../lab/sources.json')) {
  const recordings = Object.values(JSON.parse(fs.readFileSync('../../../lab/sources.json', 'utf8')))
  // Digits after a point are coordinates.
  const words = recordings.flatMap(({ id, author, page }) => [String(id), author, new URL(page).hostname.split('.').at(-2)]).map(word => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const secret = new RegExp(`(?<![\\w.])(${words.join('|')})(?!\\w)`, 'i')
  const leaks = names.filter(file => !file.startsWith('dist/sounds/') && secret.test(fs.readFileSync(`node_modules/iconishidd/${file}`, 'utf8')))
  const tags = names.filter(file => file.startsWith('dist/sounds/')).filter(file => secret.test(Buffer.from(fs.readFileSync(`node_modules/iconishidd/${file}`, 'utf8').match(/'(.*)'/)[1], 'base64').toString('latin1').slice(0, 400)))
  ok(!leaks.length && !tags.length, `nothing about the recordings is in it ${[...leaks, ...tags]}`)
}

// npm refuses to install when a package that is already there does not fit, even when it is optional.
const { peerDependencies } = JSON.parse(fs.readFileSync('node_modules/iconishidd/package.json', 'utf8'))
ok(['react-native', 'react-native-svg', 'react-native-reanimated', 'react-native-worklets', 'expo-audio'].every(name => peerDependencies[name] === '*'), 'a web app next to an older React Native can install it')

const paths = names.flatMap(file => file.match(/^dist\/native\/([\w-]+)\.js$/)?.[1] ?? []).filter(file => {
  try {
    return import.meta.resolve(`iconishidd/native/${file}`)
  } catch {
    return false
  }
})
ok(paths.length === catalog.length && !['audio', 'motion', 'native'].some(file => paths.includes(file)), `${paths.length} paths for React Native, all of them icons`)

// The examples of the readme, as somebody would copy them.
const readme = fs.readFileSync('node_modules/iconishidd/README.md', 'utf8')
fs.writeFileSync('readme.generated.tsx', readme.match(/^```jsx\r?\n([^]*?)^```/m)[1])
run('npx tsc')
ok(true, 'TypeScript accepts the apps and the React example of the readme, and refuses wrong values')

// ---- what an app downloads

const vite = { root: here, configFile: false, logLevel: 'error', plugins: [vuePlugin()] }
async function weigh(name, code) {
  fs.writeFileSync('one.js', code)
  const { output } = await build({ ...vite, build: { write: false, rollupOptions: { input: 'one.js', external: ['react', 'vue'] } } })
  fs.rmSync('one.js')
  const [entry, ...sounds] = output.filter(file => file.type === 'chunk' && !file.code.includes('__vitePreload=function')).sort((a, b) => b.isEntry - a.isEntry)
  const art = output.filter(file => file.code).map(file => file.code).join('').match(/outline:/g).length
  ok(art === 1 && sounds.length <= 2, `${name} with one icon holds one icon: ${(zlib.gzipSync(entry.code).length / 1000).toFixed(1)} kB, its sound of ${(zlib.gzipSync(sounds.at(-1).code).length / 1000).toFixed(1)} kB is separate`)
}
await weigh('plain JavaScript', `import { icon, bellIcon } from 'iconishidd'; icon(document.body, bellIcon)`)
await weigh('React', `import { BellIcon } from 'iconishidd/react'; console.log(BellIcon)`)
await weigh('Vue', `import { BellIcon } from 'iconishidd/vue'; console.log(BellIcon)`)

// ---- drawn by a server

const { createElement } = await import('react')
const { renderToString } = await import('react-dom/server')
const { createSSRApp } = await import('vue')
const { renderToString: vueToString } = await import('vue/server-renderer')
const { ReactPage, VuePage } = await import(pathToFileURL(path.join(here, 'server.js')))
const drawn = { react: renderToString(createElement(ReactPage)), vue: await vueToString(createSSRApp(VuePage)) }
const example = compileScript(parse(readme.match(/^```vue\r?\n([^]*?)^```/m)[1]).descriptor, { id: 'readme', inlineTemplate: true })
fs.writeFileSync('readme.generated.js', example.content)
const app = createSSRApp((await import(pathToFileURL(path.join(here, 'readme.generated.js')))).default)
// Vue reads a name that the script does not declare from _ctx. It warns only in development, and the builds above turn that off.
const missing = example.content.match(/_ctx\.\w+/g) ?? []
ok((await vueToString(app)).match(/<svg/g).length === 2 && !missing.length, `vue: the example of the readme works ${missing}`)
for (const [kind, html] of Object.entries(drawn)) ok(html.match(/<svg/g).length === 5 && html.includes('style="transform:translate('), `${kind}: a server draws the icons, also in their second state`)

// ---- in the browser

await build({ ...vite, build: { rollupOptions: { input: ['react', 'vue', 'plain', 'compare', 'hydrate-react', 'hydrate-vue'].map(page => `${page}.html`) } } })
const server = await preview({ ...vite, preview: { port: 4179 } })
const browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM ? {} : { channel: 'chrome' })
const troubles = []
async function open(name, before, options) {
  const page = await browser.newPage({ viewport: { width: 2304, height: 1500 }, ...options })
  page.setDefaultTimeout(5000)
  page.on('pageerror', error => troubles.push(`${name}: ${error}`))
  page.on('console', line => ['error', 'warning'].includes(line.type()) && troubles.push(`${name}: ${line.text()}`))
  page.sounds = 0
  page.on('request', request => (page.sounds += /assets\/[a-z-]+-(?!.*html)/.test(request.url()) && request.resourceType() === 'script' && page.ready ? 1 : 0))
  await page.addInitScript(() => {
    window.starts = 0
    window.contexts = 0
    const { start } = AudioBufferSourceNode.prototype
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.starts++
      return start.apply(this, args)
    }
    window.AudioContext = class extends AudioContext {
      constructor(...args) {
        super(...args)
        window.contexts++
      }
    }
  })
  if (before) await page.addInitScript(before[0], before[1])
  await page.goto(`http://localhost:4179/${name}.html`)
  await page.waitForSelector('#app', { state: 'attached' })
  return page
}

// Side by side, because they mostly wait for a motion to end.
await Promise.all(['react', 'vue', 'plain'].map(async kind => {
  const page = await open(kind)
  await page.waitForSelector('#bell svg')
  page.ready = true
  const moving = id => page.evaluate(id => document.querySelector(id).getAnimations({ subtree: true }).filter(a => a.playState === 'running').length, id)
  const starts = () => page.evaluate(() => window.starts)
  // The pose of the drawing, when nothing moves any more. Parts that cannot be seen may stand anywhere.
  const pose = id => page.evaluate(async id => {
    const place = document.querySelector(id)
    await Promise.all(place.getAnimations({ subtree: true }).map(a => a.finished.catch(() => {})))
    return [...place.querySelectorAll('[data-part]')].filter(part => +getComputedStyle(part).opacity).map(part => `${part.dataset.part} ${getComputedStyle(part).transform.replace('none', 'matrix(1, 0, 0, 1, 0, 0)')} ${getComputedStyle(part).opacity} ${getComputedStyle(part).strokeDashoffset}`).join()
  }, id)

  ok(await page.evaluate(() => {
    const ids = [...document.querySelectorAll('[id]')].map(one => one.id)
    const bell = document.querySelector('#bell svg')
    const bare = document.querySelector('#bare')
    return new Set(ids).size === ids.length && bell.classList.contains('mine') && bell.getAttribute('width') === '32' && bell.getAttribute('aria-hidden') === 'true' && bare.getAttribute('role') === 'img' && bare.getAttribute('aria-label') === 'Camera' && !bare.hasAttribute('aria-hidden')
  }), `${kind}: size, class, label and own names for masks`)

  // Extra parts of an icon are invisible at rest and lie outside of it.
  ok(await page.evaluate(() => [...document.querySelectorAll('svg')].every(svg => { const { left, top, width } = svg.getBoundingClientRect(); return [-6, width / 2, width + 6].every(x => [-6, width / 2, width + 6].every(y => { const hit = document.elementFromPoint(left + x, top + y); return !hit?.closest('svg *') })) })), `${kind}: no part of an icon catches the press of a neighbour`)
  await page.hover('#bell')
  ok(!(await moving('#bell')), `${kind}: nothing moves on hover`)
  await page.click('#bell', { position: { x: 60, y: 10 } })
  ok(await moving('#bell svg'), `${kind}: a press on the text of the button plays the icon`)
  await page.click('#bare')
  ok(await moving('#bare'), `${kind}: an icon without a button plays when it is pressed`)

  // The lock starts closed or open as the app says, and follows it.
  const second = await pose('#lock')
  await page.click('#lock')
  ok(await moving('#lock svg'), `${kind}: the icon moves when the app changes the state`)
  const first = await pose('#lock')
  ok(first !== second, `${kind}: and stays in the other state`)
  await page.focus('#lock')
  await page.keyboard.press('Enter')
  ok((await pose('#lock')) === second, `${kind}: Enter leads back to the first pose`)
  await page.click('#variant')
  const other = await pose('#lock')
  await page.click('#lock')
  await pose('#lock')
  await page.click('#lock')
  ok((await pose('#lock')) === other, `${kind}: a new style keeps the state`)

  const off = await pose('#free')
  await page.click('#free')
  const on = await pose('#free')
  await page.click('#free')
  ok(on !== off && (await pose('#free')) === off, `${kind}: without a value every press changes the state`)
  const quiet = await pose('#field')
  await page.click('#field svg')
  const ticked = await pose('#field')
  await page.click('#field input')
  ok(ticked !== quiet && (await pose('#field')) === quiet, `${kind}: a label with a checkbox changes once per press`)

  ok((await starts()) === 0 && (await page.evaluate(() => window.contexts)) === 0 && page.sounds === 0, `${kind}: silent, and no sound was loaded`)
  await page.click('#sound')
  const heard = async (act, times, text) => {
    const from = await starts()
    await act()
    await page.waitForTimeout(700)
    const now = (await starts()) - from
    ok(now === times, `${kind}: ${text} (${now})`)
  }
  await heard(() => page.click('#bell'), 1, 'one sound per press after sound.on()')
  await heard(() => page.click('#bell'), 1, 'and one for the next press')
  await heard(() => page.click('#lock'), 1, 'one sound when a press changes the state')
  await heard(() => page.click('#free'), 1, 'one sound when the icon keeps its own state')
  await heard(() => page.click('#field svg'), 1, 'one sound for a label')
  await page.waitForTimeout(1000)
  await heard(() => page.click('#other'), 0, 'no sound when the state changes without a press on the icon')
  await page.click('#bell')
  await page.click('#sound')
  await heard(() => page.click('#bell'), 0, 'silent again after sound.off()')
  await page.click('#sound')
  await heard(() => page.click('#bell'), 1, 'and back after sound.on()')
  await page.click('#hide')
  ok(!(await page.$('#gone')), `${kind}: an icon can be removed`)
  await page.close()

  const calm = await open(kind, undefined, { reducedMotion: 'reduce' })
  await calm.click('#lock')
  ok(await calm.evaluate(() => document.getAnimations().length === 1 && document.getAnimations()[0].effect.getKeyframes().every(key => !key.transform)), `${kind}: only a fade when the visitor asked for less motion`)
  await calm.close()
}))

for (const kind of ['react', 'vue']) {
  const page = await open(`hydrate-${kind}`, [html => (window.drawn = html), drawn[kind]])
  await page.click('button')
  ok(await page.evaluate(() => document.querySelector('button').getAnimations({ subtree: true }).length > 0), `${kind}: the browser takes over what the server drew`)
  await page.close()
}

// ---- all icons against the lab

const lab = fs.readFileSync('../../../lab/index.html', 'utf8')
const from = lab.indexOf('const DATA = ') + 13
const data = JSON.parse(lab.slice(from, lab.indexOf('</script>', from)))
const list = catalog.map(({ id, name, two }) => ({ id, name, two, art: data[id].art }))
const page = await open('compare')
for (const [step, icons] of [['rest', list], ['there', list], ['on', list.filter(icon => icon.two)], ['back', list.filter(icon => icon.two)]]) {
  const shots = []
  let moving
  for (const side of ['lab', 'package']) {
    moving = await page.evaluate(([side, step, icons]) => window.draw(side, step, icons), [side, step, icons])
    shots.push(PNG.sync.read(await page.screenshot({ fullPage: true })))
  }
  const [a, b] = shots
  assert(a.width === b.width && a.height === b.height)
  let worst = 0
  let inked = 0
  const different = new Set()
  for (let i = 0; i < a.data.length; i += 4) {
    const gap = Math.max(...[0, 1, 2].map(c => Math.abs(a.data[i + c] - b.data[i + c])))
    if (a.data[i] < 128) inked++
    worst = Math.max(worst, gap)
    if (gap > 8) {
      const cell = Math.floor(i / 4 / a.width / 64) * 36 + Math.floor(((i / 4) % a.width) / 64)
      different.add(`${icons[Math.floor(cell / 3)]?.name} ${cell % 3}`)
    }
  }
  ok(!different.size && inked > icons.length * 100 && (step === 'rest' || step === 'on' ? !moving : moving > icons.length * 3), `${step}: ${icons.length * 3} drawings look like the lab, ${moving} parts in motion, largest difference ${worst} of 255 ${[...different].slice(0, 8)}`)
}

await browser.close()
await server.close()
fs.rmSync('dist', { recursive: true, force: true })
ok(!troubles.length, `no errors in the browser ${troubles.slice(0, 5).join('\n')}`)
console.log(`${count} checks passed`)
process.exit()

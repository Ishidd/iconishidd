// node site/readme.mjs: draws the pictures of the README and the one for links. Needs lab/index.html, site/dist and Chrome.
// The moving pictures are plain SVG with CSS, made from the same drawings and motions as the icons.
import fs from 'node:fs'
import { chromium } from 'playwright-core'
import { motions } from '../lab/motions.js'
import { toKeyframes } from '../lab/player.js'
import { states } from '../lab/states.js'
import { catalog } from './catalog.mjs'
import { serve } from './checks/serve.mjs'

const at = path => new URL(path, import.meta.url)
const lab = fs.readFileSync(at('../lab/index.html'), 'utf8')
const from = lab.indexOf('const DATA = ') + 13
const data = JSON.parse(lab.slice(from, lab.indexOf('</script>', from)))
const page = fs.readFileSync(at('page.html'), 'utf8')
const kindOf = Object.fromEntries(catalog.map(icon => [icon.id, icon.kind]))
const hue = id => new RegExp(`\\[data-kind=${kindOf[id]}\\]\\{--h:(\\d+)\\}`).exec(page)[1]
const themes = {
  light: { page: '#fff', tile: '#f2f5f4', soft: '#5b6563', ink: '#0f1413', color: id => `oklch(.53 .16 ${hue(id)})` },
  dark: { page: '#0d1117', tile: '#1b2220', soft: '#a2adab', ink: '#f1f4f3', color: id => `oklch(.8 .12 ${hue(id)})` },
}
const out = at('../assets/readme/')
fs.mkdirSync(out, { recursive: true })

const css = keys => Object.entries(keys).filter(([key]) => key !== 'offset' && key !== 'easing').map(([key, value]) => `${key.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`)}:${value}`).join(';')
// shows: [[motion, ms at which it begins]], one after the other in one round.
function movement(name, shows, round) {
  return Object.keys(shows[0][0].tracks).map(part => {
    const frames = shows.flatMap(([motion, start]) => motion.tracks[part].map(frame => ({ ...frame, t: frame.t + start })))
    const keys = toKeyframes(frames, round)
    const steps = [{ ...keys[0], offset: 0 }, ...keys, { ...keys.at(-1), offset: 1 }].map(key => `${+(key.offset * 100).toFixed(3)}%{${css(key)};animation-timing-function:${key.easing}}`)
    return `@keyframes ${name}-${part}{${steps.join('')}}.${name} [data-part="${part}"]{animation:${name}-${part} ${round}ms var(--d,0ms) infinite}`
  }).join('')
}
let copies = 0
const icon = (id, style, x, y, size, delay = 0, name = id) => data[id].art[style].replace(/( id="|url\(#)/g, `$1c${++copies}-`)
  .replace('<svg ', `<svg class="${name}" x="${x}" y="${y}" width="${size}" height="${size}" style="--d:${Math.round(delay)}ms" `)
const picture = (width, height, title, style, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${title}"><style>${style}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>${body}</svg>\n`

// The beat of the website: the needle runs over the board, and each icon touches when the needle is above it.
function board({ tile, soft, ink, color, page }) {
  const [cell, pitch, step] = [56, 64, 260]
  const round = 16 * step
  const rows = [['piggy', '..x...x...x...x.'], ['clapper', '....x.......x...'], ['hammer', '.......x......x.'], ['verified', '...........x....'], ['gps', 'x.......x.x.....']]
  const style = rows.map(([id]) => movement(id, [[motions[id](), 0]], round)).join('') + `@keyframes run{from{transform:none}to{transform:translateX(${16 * pitch}px)}}#run{animation:run ${round}ms linear infinite}`
  const body = rows.map(([id, beat], row) => {
    const y = 8 + row * pitch
    const touch = motions[id]().hits.reduce((a, b) => (b.v > a.v ? b : a)).t
    return `<g color="${color(id)}"><circle cx="${cell / 2}" cy="${y + cell / 2}" r="${cell / 2}" style="fill:color-mix(in oklab,${color(id)} 14%,${page})"/>${data[id].art.solid.replace(/( id="|url\(#)/g, `$1c${++copies}-`).replace('<svg ', `<svg x="14" y="${y + 14}" width="28" height="28" `)}` +
      [...beat].map((on, i) => {
        const x = (i + 1) * pitch
        const box = `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="16" fill="${tile}"/>`
        return box + (on === 'x' ? icon(id, 'solid', x + 14, y + 14, 28, i * step - touch - round) : `<circle cx="${x + cell / 2}" cy="${y + cell / 2}" r="3" fill="${soft}" opacity="${i % 4 ? 0.35 : 0.9}"/>`)
      }).join('') + '</g>'
  }).join('')
  return picture(17 * pitch - 8, 5 * pitch + 8, 'A board of icons that keep a beat', style, `${body}<rect id="run" x="${pitch + cell / 2 - 1.5}" y="2" width="3" height="${5 * pitch + 4}" rx="1.5" fill="${ink}"/>`)
}

const font = 'font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Helvetica,Arial,sans-serif" text-anchor="middle"'
function drawings({ tile, soft, color }) {
  const cast = ['camera', 'gift', 'rocket', 'umbrella']
  const round = 5200
  const style = cast.map((id, i) => movement(id, [[motions[id](), 300 + i * 1200]], round)).join('')
  const body = ['outline', 'solid', 'tonal'].map((kind, k) => {
    const x = k * 368
    return `<rect x="${x}" width="344" height="136" rx="28" fill="${tile}"/>` + cast.map((id, i) => `<g color="${color(id)}">${icon(id, kind, x + 28 + i * 80, 44, 48)}</g>`).join('') + `<text x="${x + 172}" y="168" font-size="20" fill="${soft}" ${font}>${kind[0].toUpperCase() + kind.slice(1)}</text>`
  }).join('')
  return picture(1080, 180, 'Four icons in outline, solid and tonal', style, body)
}

function pairs({ tile, soft, color, page }) {
  const cast = [['lampState', 'Lamp', 1], ['lockState', 'Lock', 0], ['wifiState', 'Wi-Fi', 0], ['playState', 'Play', 1], ['heartState', 'Heart', 1], ['bellState', 'Bell', 0], ['themeState', 'Theme', 1], ['volumeState', 'Volume', 0]]
  const round = 6400
  const lit = id => `color-mix(in oklab,${color(id)} 16%,${page})`
  const style = cast.map(([id, , on], i) => {
    const [there, back] = states[id].map(make => make())
    const [go, home] = [200 + i * 260, 3400 + i * 260]
    const colors = on ? [tile, lit(id)] : [lit(id), tile]
    const share = t => `${((t / round) * 100).toFixed(2)}%`
    return movement(id, [[there, go], [back, home]], round) + `@keyframes ${id}-box{0%,${share(go + 150)}{fill:${colors[0]}}${share(go + 450)},${share(home + 150)}{fill:${colors[1]}}${share(home + 450)},100%{fill:${colors[0]}}}#${id}{fill:${colors[0]};animation:${id}-box ${round}ms infinite}`
  }).join('')
  const body = cast.map(([id, name], i) => `<rect id="${id}" x="${i * 136}" width="128" height="136" rx="28"/><g color="${color(id)}">${icon(id, 'solid', i * 136 + 40, 44, 48)}</g><text x="${i * 136 + 64}" y="168" font-size="20" fill="${soft}" ${font}>${name}</text>`).join('')
  return picture(1080, 180, 'Eight icons that change between two states', style, body)
}

for (const [theme, colors] of Object.entries(themes))
  for (const [name, draw] of Object.entries({ beat: board, styles: drawings, states: pairs })) fs.writeFileSync(new URL(`${name}-${theme}.svg`, out), draw(colors))

// ---- pictures of the website

const { url, close } = await serve()
const browser = await chromium.launch({ channel: 'chrome' })
const file = name => new URL(name, out)
const shots = Object.keys(themes).map(async theme => {
  const p = await (await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5, colorScheme: theme, reducedMotion: 'reduce' })).newPage()
  await p.addInitScript(theme => document.documentElement && (document.documentElement.dataset.theme = theme), theme)
  await p.goto(`${url}#icons`)
  await p.evaluate(theme => (document.documentElement.dataset.theme = theme), theme)
  await p.waitForSelector('#strip svg'); await p.waitForTimeout(600)
  await p.screenshot({ path: file(`icons-${theme}.png`).pathname.slice(1) })
  await p.evaluate(() => (location.hash = '')); await p.waitForSelector('#long .track svg'); await p.waitForTimeout(600)
  // The pictures stand on the page of GitHub, so the color behind the website goes away.
  await p.addStyleTag({ content: `#sky{display:none!important}#home{--tile:${themes[theme].tile}!important}.bar{visibility:hidden}${theme === 'dark' ? ':root{--page:#0d1117!important}' : ''}` })
  await p.locator('#long').screenshot({ path: file(`press-${theme}.png`).pathname.slice(1) })
  await p.locator('#globe').scrollIntoViewIfNeeded(); await p.waitForSelector('.spot svg', { state: 'attached' })
  // A new size makes the page read its colors again.
  await p.setViewportSize({ width: 1200, height: 740 }); await p.evaluate(() => scrollTo(0, document.getElementById('globe').getBoundingClientRect().top + scrollY - 40)); await p.waitForTimeout(700)
  await p.locator('#globe').screenshot({ path: file(`around-${theme}.png`).pathname.slice(1) })
})
const share = async () => {
  const p = await (await browser.newContext({ viewport: { width: 1200, height: 630 } })).newPage()
  const letters = fs.readFileSync(at('figtree.woff2')).toString('base64')
  await p.setContent(`<style>@font-face{font-family:Figtree;src:url(data:font/woff2;base64,${letters})}body{margin:0;height:630px;display:grid;place-content:center;gap:44px;font:600 104px/1 Figtree;letter-spacing:-.05em;color:#0f1413;background:#fff}p{margin:0;font-size:36px;letter-spacing:-.02em;font-weight:500;color:#5b6563}div{width:1080px}</style><div>iconishidd<p style="margin-top:20px">264 icons that move and sound</p></div><div>${board(themes.light)}</div>`)
  await p.evaluate(() => document.fonts.ready)
  await p.waitForTimeout(300)
  await p.screenshot({ path: file('share.png').pathname.slice(1) })
}
await Promise.all([...shots, share()])
await browser.close(); close()
for (const name of fs.readdirSync(out)) console.log(name.padEnd(18), `${Math.round(fs.statSync(file(name)).size / 1024)} kB`)

import { hold, plan, play } from '../lab/player.js'
import { motions } from '../lab/motions.js'
import { states } from '../lab/states.js'

const $ = id => document.getElementById(id)
const make = (tag, props = {}, data = {}) => {
  const el = Object.assign(document.createElement(tag), props)
  Object.assign(el.dataset, data)
  return el
}
const wait = ms => new Promise(done => setTimeout(done, ms))
const icons = Object.fromEntries(ICONS.map(icon => [icon.id, icon]))
const look = { style: 'outline', ink: '', size: 32, pairs: false, find: '', platform: PUBLISHED ? 'React' : 'SVG', id: 'camera', sound: true }
const styles = ['outline', 'solid', 'tonal']
// The order of the bands. Small groups stand side by side, so that the first screen shows several colors.
const kindNames = ['Objects', 'Places', 'Nature', 'People', 'Shopping', 'Security', 'Media', 'Arrows', 'Work', 'Technology', 'Interface']
const full = ['Work', 'Technology', 'Interface']
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const phone = matchMedia('(max-width: 859px)')
const ease = 'cubic-bezier(.22,1,.36,1)'
const bounce = 'cubic-bezier(.3,1.7,.5,1)'

// ---- drawings and playing

let copies = 0
// Masks need their own names in each copy, or a copy that moves would also move the others.
const art = (id, style = look.style) => icons[id].art[style].replace(/( id="|url\(#)/g, `$1c${++copies}-`)

const buffers = new Map()
let ctx
// Browsers allow sound only after a press, so this is called by the first one and not while the page loads.
const audio = () => (ctx ??= new AudioContext())
// The server sometimes drops a connection that was idle for some seconds, and the browser then waits on it for a long time.
// Without credentials the browser takes another connection, and that one answers at once.
// It must not use the cache, or it would wait for the first request of the same file.
async function grab(key) {
  const ask = more => fetch(`sounds/${key}.mp3`, more).then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`${key} answered ${r.status}`))))
  const first = ask()
  return (await Promise.race([first.catch(() => {}), wait(400)])) ?? Promise.any([first, ask({ credentials: 'omit', cache: 'no-store' })])
}
const buffer = key => {
  if (!buffers.has(key)) {
    const sound = grab(key).then(bytes => new OfflineAudioContext(1, 1, 48000).decodeAudioData(bytes))
    // A sound that could not be loaded is tried again the next time.
    sound.catch(() => buffers.delete(key))
    buffers.set(key, sound)
  }
  return buffers.get(key)
}

const turned = new WeakMap()
const isBack = (svg, id) => Boolean(states[id] && turned.get(svg))
const motionOf = (id, back) => (states[id]?.[+back] ?? motions[id])()
const soundOf = (id, back) => (back ? `${id}.back` : id)
async function fire(holder, id, silent) {
  const svg = holder.querySelector('svg')
  const back = isBack(svg, id)
  if (states[id]) turned.set(svg, !back)
  const sound = look.sound && !silent && buffer(soundOf(id, back))
  play(svg, motionOf(id, back), { ...(sound && { ctx: audio(), buffer: sound }), stay: id in states, reduced: calm.matches })
}

function tile(id, style) {
  const { title, kind } = icons[id]
  const button = make('button', { type: 'button', className: 'tile', title, innerHTML: art(id, style) }, { icon: id, kind })
  button.setAttribute('aria-label', title)
  return button
}

// One tab stop for many icons. The arrow keys move inside, up and down to the closest one.
function roam(box) {
  const all = () => [...box.querySelectorAll('.tile')].filter(el => el.offsetParent)
  ;[...box.querySelectorAll('.tile')].forEach((el, i) => (el.tabIndex = i ? -1 : 0))
  box.onkeydown = event => {
    const list = all()
    const i = list.indexOf(document.activeElement)
    if (i < 0) return
    const middle = el => { const { left, width, top } = el.getBoundingClientRect(); return { x: left + width / 2, y: top } }
    const here = middle(list[i])
    const beyond = way => {
      const rows = list.map(el => ({ el, ...middle(el) })).filter(el => (el.y - here.y) * way > 4)
      const y = way * Math.min(...rows.map(el => el.y * way))
      return rows.filter(el => Math.abs(el.y - y) < 4).sort((a, b) => Math.abs(a.x - here.x) - Math.abs(b.x - here.x))[0]?.el
    }
    const to = { ArrowRight: () => list[i + 1], ArrowLeft: () => list[i - 1], ArrowDown: () => beyond(1), ArrowUp: () => beyond(-1), Home: () => list[0], End: () => list.at(-1) }[event.key]
    if (!to) return
    event.preventDefault()
    const next = to()
    if (!next) return
    for (const el of box.querySelectorAll('.tile[tabindex="0"]')) el.tabIndex = -1
    next.tabIndex = 0
    next.focus()
  }
}

const press = (box, value) => { for (const el of box.querySelectorAll('button')) el.setAttribute('aria-pressed', el.value === value) }
const choices = (box, names, set, label = x => x) => {
  box.replaceChildren(...names.map(name => make('button', { type: 'button', value: name, innerHTML: label(name), onclick: () => { set(name); press(box, name) } })))
}

// ---- the sound of an icon over time: wave, touches, and a needle that can be dragged

async function wave(key, width, height, bars) {
  const x = (await buffer(key)).getChannelData(0)
  const step = Math.floor(x.length / bars)
  const tops = Array.from({ length: bars }, (_, i) => { let top = 0; for (let k = i * step; k < (i + 1) * step; k++) top = Math.max(top, Math.abs(x[k])); return top })
  const loud = Math.max(...tops)
  const path = tops.map((top, i) => { const h = Math.max(1, (top / loud) ** 0.7 * (height / 2 - 1.5)); return `M${((i + 0.5) * width) / bars} ${height / 2 - h}v${2 * h}` }).join('')
  return `<svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="${path}"/></svg>`
}

// Holds a drawing at one moment of a motion. Gives back the animations, so that they can go on from there.
function pose(svg, motion, t) {
  play(svg, motion)
  const all = svg.getAnimations({ subtree: true }).filter(a => a.effect.getTiming().duration === motion.total)
  for (const a of all) { a.pause(); a.currentTime = Math.min(t, motion.total - 0.01) }
  return all
}

// live: the element whose first svg is moved by dragging. cells: number of pictures above the wave.
function strip(host, { live, cells = 0, facts = false }) {
  host.innerHTML = `${cells ? '<div class="film" aria-hidden="true"></div>' : ''}<div class="track"><div class="now"></div><input type="range" min="0" step="10" aria-label="Moment of the motion"></div>${facts ? '<p class="facts"><span></span><span></span></p>' : ''}`
  const track = host.querySelector('.track')
  const now = host.querySelector('.now')
  const input = host.querySelector('input')
  const film = host.querySelector('.film')
  let state, held, run
  const needle = t => {
    now.classList.add('on')
    now.getAnimations().forEach(a => a.id === 'run' && a.cancel())
    now.style.transform = `translateX(${(t / state.motion.total) * 100}%)`
  }
  const tell = t => input.setAttribute('aria-valuetext', `${Math.round(t)} of ${state.motion.total} ms`)
  const strip = {
    async show(id, back = false) {
      const motion = motionOf(id, back)
      const mine = (state = { id, back, motion })
      host.dataset.kind = icons[id].kind
      input.max = motion.total
      input.value = 0
      tell(0)
      run?.cancel()
      now.classList.remove('on')
      track.querySelectorAll('.mark, svg').forEach(el => el.remove())
      for (const { t, v } of motion.hits) track.append(make('i', { className: 'mark', style: `left:${(t / motion.total) * 100}%;opacity:${0.15 + 0.35 * v}` }))
      track.append(input)
      if (facts) {
        const [a, b] = host.querySelectorAll('.facts span')
        const times = motion.hits.map(hit => Math.round(hit.t))
        a.textContent = `${times.length > 1 ? 'Touches' : 'Touch'} at ${times.slice(0, 4).join(', ')}${times.length > 4 ? ' ...' : ''} ms`
        b.textContent = `${motion.total} ms`
      }
      if (film) {
        film.replaceChildren(...Array.from({ length: cells }, (_, i) => {
          const [from, to] = [(i / cells) * motion.total, ((i + 1) / cells) * motion.total]
          const hit = motion.hits.find(hit => hit.t >= from && hit.t < to)
          const at = hit ? hit.t + 5 : (from + to) / 2
          const cell = make('div', { className: hit ? 'hit' : '', innerHTML: `${art(id, 'solid')}<small>${hit ? 'touch' : `${Math.round(at)} ms`}</small>` })
          cell.at = at
          return cell
        }))
        for (const cell of film.children) pose(cell.firstChild, motion, cell.at)
      }
      const { width, height } = track.getBoundingClientRect()
      if (!width) return
      const svg = await wave(soundOf(id, back), Math.round(width), Math.round(height), Math.round(width / 6))
      if (state === mine) track.insertAdjacentHTML('afterbegin', svg)
    },
    // The needle runs along while the icon plays.
    run() {
      const { motion } = state
      held = null
      run?.cancel()
      now.classList.add('on')
      now.style.transform = 'translateX(0%)'
      run = now.animate({ transform: ['translateX(0%)', 'translateX(100%)'] }, { duration: motion.total, id: 'run' })
      const mine = run
      run.finished.then(() => run === mine && now.classList.remove('on'), () => {})
      if (film && !calm.matches) for (const cell of film.children) cell.animate({ translate: ['0 0', '0 -8px', '0 0'] }, { duration: 320, delay: Math.max(0, cell.at - 80), easing: ease })
    },
    get id() { return state.id },
  }
  input.oninput = () => {
    const t = +input.value
    const svg = live().querySelector('svg')
    if (held) for (const a of held) a.currentTime = Math.min(t, state.motion.total - 0.01)
    else held = pose(svg, state.motion, t)
    needle(t)
    tell(t)
  }
  // Let go, and the rest of the motion plays, without sound.
  input.onchange = () => {
    if (!held) return
    for (const a of held) a.play()
    held = null
    now.classList.remove('on')
  }
  return strip
}

// ---- sound and theme

const soundButton = document.querySelector('.sound')
soundButton.innerHTML = `${art('volumeState', 'solid')}<span></span>`
soundButton.setAttribute('aria-label', 'Sound')
function sound(on, first) {
  look.sound = on
  if (!on) hush()
  else if (!first) audio().resume()
  const svg = soundButton.querySelector('svg')
  // The icon shows a speaker while sound is on, and a crossed one while it is off.
  if (!first) play(svg, states.volumeState[on ? 1 : 0](), { stay: true, reduced: calm.matches })
  soundButton.querySelector('span').textContent = on ? 'Sound on' : 'Sound off'
  soundButton.setAttribute('aria-pressed', on)
  if (first) return
  offer()
  readyAll()
}
soundButton.onclick = () => sound(!look.sound)
// Loads a sound before the press: for all icons on the screen when sound is turned on, later when the pointer or the keyboard reaches one.
const ready = el => buffer(soundOf(el.dataset.icon, isBack(el.querySelector('svg'), el.dataset.icon))).catch(() => {})
function readyAll() {
  if (!look.sound || navigator.connection?.saveData) return
  for (const el of document.querySelectorAll('.tile[data-icon]:not(.empty)')) {
    const { top, bottom, height } = el.getBoundingClientRect()
    if (height && bottom > 0 && top < innerHeight) ready(el)
  }
}
addEventListener('scrollend', readyAll)
for (const type of ['pointerover', 'focusin']) addEventListener(type, event => {
  const el = look.sound && event.target.closest?.('.tile[data-icon]:not(.empty)')
  if (el) ready(el)
})

const themeButton = document.querySelector('.theme')
themeButton.innerHTML = art('themeState', 'outline')
themeButton.setAttribute('aria-label', 'Dark theme')
themeButton.setAttribute('aria-pressed', false)
// The new colors spread in a circle from the button. Without support, or with reduced motion, they change at once.
let turning
themeButton.onclick = () => {
  const root = document.documentElement
  const change = () => {
    const dark = root.dataset.theme !== 'dark'
    root.dataset.theme = dark ? 'dark' : 'light'
    themeButton.setAttribute('aria-pressed', dark)
    play(themeButton.querySelector('svg'), states.themeState[dark ? 0 : 1](), { stay: true, reduced: calm.matches })
  }
  if (!document.startViewTransition || calm.matches) return change()
  turning?.skipTransition()
  root.dataset.turning = ''
  const mine = (turning = document.startViewTransition(change))
  mine.ready.then(() => {
    const { left, top, width, height } = themeButton.getBoundingClientRect()
    const x = left + width / 2
    const y = top + height / 2
    const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: 650, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'both', pseudoElement: '::view-transition-new(root)' })
  }, () => {})
  mine.finished.finally(() => { if (turning === mine) delete root.dataset.turning })
}

// ---- code

const kebab = name => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
const lower = name => name[0].toLowerCase() + name.slice(1)
const cap = text => text[0].toUpperCase() + text.slice(1)
const platforms = {
  ...(!PUBLISHED && { SVG: { from: () => '', use: (n, s, z) => svgOf(look.id, s, z) } }),
  React: { get: 'npm i iconishidd', on: "import { sound } from 'iconishidd'\nsound.on()", from: n => `import { ${n}Icon } from 'iconishidd/react'`, use: (n, s, z, two) => `<${n}Icon${two ? ' on={on}' : ''} variant="${s}" size={${z}} />` },
  Vue: { get: 'npm i iconishidd', on: "import { sound } from 'iconishidd'\nsound.on()", from: n => `import { ${n}Icon } from 'iconishidd/vue'`, use: (n, s, z, two) => `<${n}Icon${two ? ' :on="on"' : ''} variant="${s}" :size="${z}" />` },
  JavaScript: { get: 'npm i iconishidd', on: 'sound.on()', from: n => `import { icon, ${lower(n)}Icon, sound } from 'iconishidd'`, use: (n, s, z) => `icon(button, ${lower(n)}Icon, { variant: '${s}', size: ${z} })` },
  'React Native': { get: 'npm i iconishidd react-native-svg react-native-reanimated expo-audio', on: "import { sound } from 'iconishidd/native'\nsound.on()", from: n => `import { ${n}Icon } from 'iconishidd/native/${kebab(n)}'`, use: (n, s, z, two) => `<${n}Icon${two ? ' on={on}' : ''} variant="${s}" size={${z}} />` },
  Flutter: { get: 'flutter pub add iconishidd', on: 'Iconishidd.sound = true;', from: () => "import 'package:iconishidd/iconishidd.dart';", use: (n, s, z, two) => `${n}Icon(${two ? 'on: on, ' : ''}variant: Variant.${s}, size: ${z})` },
  'Jetpack Compose': { get: 'implementation("io.github.ishidd:iconishidd:1.0.0")', on: 'Iconishidd.sound = true', from: n => `import io.github.ishidd.iconishidd.${n}Icon`, use: (n, s, z, two) => `${n}Icon(${two ? 'on = on, ' : ''}variant = Variant.${cap(s)}, size = ${z}.dp)` },
}
// The plain drawing as a file of its own.
const svgOf = (id, style, size, color = 'currentColor') => icons[id].art[style].replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" color="${color}" `)
const usage = () => { const { name, two } = icons[look.id]; return platforms[look.platform].use(name, look.style, look.size, two) }
async function copy(button, text) {
  try { await navigator.clipboard.writeText(text) } catch {
    const area = make('textarea', { value: text })
    document.body.append(area); area.select(); document.execCommand('copy'); area.remove(); button.focus()
  }
  const label = button.querySelector('span')
  const before = (button.dataset.label ??= label.textContent)
  label.textContent = 'Copied'
  clearTimeout(button.timer)
  button.timer = setTimeout(() => (label.textContent = before), 1600)
}

// ---- library

const front = 'heart bell camera home rocket chat umbrella key gift music trash cloud star balloon bulb scissors lock coffee sprout gamepad fire bookmark book cart bug crown globe paw piggy verified send clapper play laptop phone search gear wifi car mic'.split(' ')
const rank = icon => { const i = front.indexOf(icon.id); return i < 0 ? 99 : i }
const bands = kindNames.map(kind => [kind, ICONS.filter(icon => icon.kind === kind).sort((a, b) => a.two - b.two || rank(a) - rank(b))])

// A pair is twice as wide. The pale drawing shows what the next press leads to.
function pairTile(id) {
  const el = tile(id)
  el.classList.add('pair')
  el.insertAdjacentHTML('beforeend', `<span class="ghost">${art(id)}</span>`)
  ghost(el)
  return el
}
function ghost(el) {
  const id = el.dataset.icon
  const back = isBack(el.querySelector('svg'), id)
  el.querySelector('.ghost').innerHTML = art(id)
  if (!back) hold(el.querySelector('.ghost svg'), states[id][0]())
}
function fill() {
  const words = look.find.toLowerCase().split(/\s+/).filter(Boolean)
  let count = 0
  const parts = bands.map(([kind, list], i) => {
    const some = list.filter(icon => (!look.pairs || icon.two) && words.every(word => icon.words.includes(word)))
    count += some.length
    $('map').children[i].classList.toggle('bare', !some.length)
    if (!some.length) return null
    const band = make('section', { className: full.includes(kind) ? 'band' : 'band half', innerHTML: `<h2>${kind} <small>${some.length}</small></h2><div class="grid"></div>` }, { band: kind })
    band.lastChild.append(...some.map(icon => (icon.two ? pairTile(icon.id) : tile(icon.id))))
    return band
  }).filter(Boolean)
  $('field').replaceChildren(...parts)
  roam($('field'))
  $('found').textContent = `${count} icons`
  $('none').hidden = count > 0
  $('none').textContent = `No icon matches “${look.find}”. Try another word${look.pairs ? ', or leave “Two states”' : ''}.`
  mark()
  where()
}
const mark = () => { for (const el of $('field').querySelectorAll('.tile')) el.setAttribute('aria-current', el.dataset.icon === look.id) }

$('map').append(...bands.map(([kind, list]) => {
  const button = make('button', { type: 'button', innerHTML: `<span>${kind}</span>`, onclick: () => {
    const band = document.querySelector(`[data-band="${kind}"]`)
    band?.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' })
  } }, { kind })
  button.style.setProperty('--n', list.length)
  button.title = `${list.length} icons`
  return button
}))
// The color bar marks the group that is being looked at.
function where() {
  if ($('library').hidden) return
  const line = document.querySelector('.tools').getBoundingClientRect().bottom + 60
  const list = [...$('field').children]
  const end = innerHeight + scrollY >= document.documentElement.scrollHeight - 4
  const now = end ? list.at(-1) : list.findLast(el => el.getBoundingClientRect().top <= line) ?? list[0]
  // Two groups that stand side by side are both marked.
  const row = list.filter(el => el.offsetTop === now.offsetTop).map(el => el.dataset.band)
  for (const el of $('map').children) {
    const on = row.includes(el.dataset.kind)
    if (on && el.getAttribute('aria-current') !== 'true' && $('map').scrollWidth > $('map').clientWidth) $('map').scrollTo({ left: el.offsetLeft - $('map').offsetLeft - 60, behavior: calm.matches ? 'auto' : 'smooth' })
    el.setAttribute('aria-current', on)
  }
}
addEventListener('scroll', where, { passive: true })

const stage = strip($('strip'), { live: () => $('hero'), facts: true })
// The markup of a drawing is too long to show, so its file name stands there.
function take() { $('line').textContent = look.platform === 'SVG' ? `${kebab(icons[look.id].name)}-${look.style}.svg` : usage() }
function choose(id, first) {
  look.id = id
  const { title, text, kind } = icons[id]
  Object.assign($('hero').dataset, { icon: id, kind })
  $('hero').innerHTML = art(id)
  $('hero').setAttribute('aria-label', `Play ${title}`)
  $('title').textContent = title
  $('title').classList.toggle('long', title.length > 18)
  $('say').textContent = text
  if (!first && !calm.matches) {
    const mine = letters($('title')).map((el, i) => el.animate({ transform: ['translateY(130%) rotate(5deg)', 'none'] }, { duration: 420, delay: i * 14, easing: ease, fill: 'backwards' }))
    Promise.all(mine.map(a => a.finished)).then(() => look.id === id && ($('title').textContent = title), () => {})
    $('hero').firstChild.animate({ scale: [0.7, 1] }, { duration: 420, easing: bounce })
  }
  mark()
  take()
  stage.show(id)
}
// Plays the large icon and its needle together.
function perform(silent) {
  const back = isBack($('hero').querySelector('svg'), look.id)
  if (states[look.id]) stage.show(look.id, back)
  stage.run()
  return fire($('hero'), look.id, silent)
}
$('field').addEventListener('click', event => {
  const el = event.target.closest('.tile')
  if (!el) return
  const { icon } = el.dataset
  // The large icon follows only when it is another one, so that pairs keep their state.
  if (icon !== look.id) choose(icon)
  if (states[icon]) turned.set($('hero').querySelector('svg'), turned.get(el.querySelector('svg')) ?? false)
  perform(true)
  fire(el, icon)
  if (states[icon]) ghost(el)
})
$('hero').onclick = () => perform()

choices($('styles'), styles, style => { look.style = style; fill(); choose(look.id, true) }, cap)
press($('styles'), look.style)
$('pairs').onclick = () => { look.pairs = !look.pairs; $('pairs').setAttribute('aria-pressed', look.pairs); fill() }
const inks = { '': 'conic-gradient(#e5484d,#f5a524,#46a758,#0ea5b7,#3e63dd,#a144af,#e5484d)', ink: 'var(--ink)', blue: 256, teal: 182, green: 155, amber: 70, red: 27, pink: 355, violet: 300 }
choices($('inks'), Object.keys(inks), name => {
  look.ink = name
  const value = inks[name]
  for (const box of [$('field').style, $('hero').style]) name ? box.setProperty('--one', typeof value === 'number' ? `light-dark(oklch(.53 .16 ${value}),oklch(.8 .12 ${value}))` : value) : box.removeProperty('--one')
}, () => '')
for (const button of $('inks').children) {
  const value = inks[button.value]
  button.style.setProperty('--ink-color', typeof value === 'number' ? `oklch(.6 .17 ${value})` : value)
  button.setAttribute('aria-label', button.value ? cap(button.value === 'ink' ? 'black' : button.value) : 'A color for each group')
}
press($('inks'), '')
const sizes = [16, 20, 24, 28, 32, 40, 48]
const resize = by => {
  look.size = sizes[sizes.indexOf(look.size) + by]
  $('size').textContent = look.size
  $('field').style.setProperty('--size', `${look.size}px`)
  $('less').disabled = look.size === sizes[0]
  $('more').disabled = look.size === sizes.at(-1)
  take()
}
$('less').onclick = () => resize(-1)
$('more').onclick = () => resize(1)
$('find').oninput = event => { look.find = event.target.value; fill() }
addEventListener('keydown', event => { if (event.key === '/' && !$('library').hidden && !event.target.matches('input[type=search],select')) { event.preventDefault(); $('find').focus() } })
$('pick').append(...Object.keys(platforms).map(name => new Option(PUBLISHED || name === 'SVG' ? name : `${name}, soon`, name)))
$('pick').onchange = event => { look.platform = event.target.value; take() }
$('take').onclick = () => copy($('take'), `${platforms[look.platform].from(icons[look.id].name)}\n\n${usage()}`.trim())
$('save').onclick = () => {
  const { name } = icons[look.id]
  const color = getComputedStyle($('hero')).color
  const file = new Blob([svgOf(look.id, look.style, look.size, look.ink ? color : '#000')], { type: 'image/svg+xml' })
  make('a', { href: URL.createObjectURL(file), download: `${kebab(name)}-${look.style}.svg` }).click()
}

// ---- small icons of the page itself

for (const el of document.querySelectorAll('[data-ui]')) {
  const line = { minusline: 'M6 12h12', plusline: 'M6 12h12M12 6v12' }[el.dataset.ui]
  el.outerHTML = line ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="${line}"/></svg>` : art(el.dataset.ui, 'outline')
}

// ---- headline

const lines = [['bell', 'bell', 'It rings.'], ['scissors', 'scissors', 'They cut.'], ['lock', 'lock', 'It snaps shut.'], ['balloon', 'balloon', 'It bursts.'], ['umbrella', 'umbrella', 'It snaps open.'], ['rocket', 'rocket', 'It takes off.'], ['bulb', 'light bulb', 'It lights up.'], ['hammer', 'hammer', 'It hits a nail.'], ['camera', 'camera', 'It takes a photo.']]
lines.forEach(words => (words[1] += '.'))
let line = 0
function headline() {
  const [id, noun, does] = lines[line]
  Object.assign($('press').dataset, { icon: id, kind: icons[id].kind })
  $('press').innerHTML = art(id, 'solid')
  $('press').setAttribute('aria-label', '')
  $('noun').textContent = noun
  $('does').textContent = does
}
function letters(el) {
  const word = make('span', { className: 'word' })
  word.append(...[...el.textContent].map(text => make('i', { textContent: text })))
  el.replaceChildren(word)
  return [...word.children]
}
// The old words leave upwards, the new ones rise letter by letter, and the start of the line slides to its new place.
let swap = 0
async function next() {
  const mine = ++swap
  const words = [$('noun'), $('does')]
  if (calm.matches) { line = (line + 1) % lines.length; return headline() }
  const out = words.flatMap(letters).map(el => el.animate({ transform: ['none', 'translateY(-130%)'] }, { duration: 200, easing: 'ease-in', fill: 'forwards' }))
  await Promise.all(out.map(a => a.finished)).catch(() => {})
  // A press in this moment keeps the old words, so that the icon that was pressed can play.
  if (mine !== swap) return words.forEach((el, i) => (el.textContent = lines[line][i + 1]))
  const fixed = [$('lead'), $('press')]
  const before = fixed.map(el => el.getBoundingClientRect().left)
  line = (line + 1) % lines.length
  headline()
  fixed.forEach((el, i) => el.animate({ translate: [`${before[i] - el.getBoundingClientRect().left}px 0`, '0 0'] }, { duration: 460, easing: ease }))
  $('press').querySelector('svg').animate({ scale: [0, 1] }, { duration: 500, easing: bounce })
  const rise = words.flatMap((el, w) => letters(el).map((letter, i) => letter.animate({ transform: ['translateY(130%) rotate(5deg)', 'none'] }, { duration: 600, delay: w * 120 + i * 24, easing: ease, fill: 'backwards' })))
  await Promise.all(rise.map(a => a.finished)).catch(() => {})
  if (mine === swap) words.forEach((el, i) => (el.textContent = lines[line][i + 1]))
}
$('press').onclick = async () => {
  swap++
  clearTimeout(headline.timer)
  await fire($('press'), $('press').dataset.icon)
  // The next one comes after the motion, and only because somebody pressed.
  clearTimeout(headline.timer)
  headline.timer = setTimeout(next, motions[$('press').dataset.icon]().total + 900)
}

// ---- the beat: five icons with one clear touch, from bright to low

// Each row takes one icon of its list. All were picked by measurement: one touch that stands out, and a sound as bright as the row.
const rows = [
  ['piggy', 'diploma', 'task', 'branch', 'dashboard', 'wrench', 'puzzle', 'inbox', 'grip', 'undo'],
  ['clapper', 'syringe', 'bluetooth', 'safe', 'temperature', 'power', 'commit', 'paperclip', 'pullRequest', 'bicycle'],
  ['hammer', 'home', 'coffee', 'cube', 'cpu', 'keyboard', 'prev', 'clock', 'tap', 'shield'],
  ['verified', 'pin', 'right', 'server', 'paw', 'balloon', 'boxing', 'fork', 'next', 'briefcase'],
  ['gps', 'chat', 'speaker', 'car', 'laptop', 'school', 'box', 'bag', 'camera', 'copy'],
]
// Never more than two touches at once.
const beats = [
  ['..x...x...x...x.', '....x.......x...', '.......x......x.', '...........x....', 'x.......x.x.....'],
  ['x.x...x.x...x.x.', '....x.......x..x', '...x......x.....', '.......x........', 'x.....x.x.......'],
  ['..x..x....x..x..', '....x.......x...', '.x.......x......', '.......x.......x', 'x..x....x..x....'],
  ['..x...x...x...x.', '....x.......x...', '..........x....x', '......x.........', 'x...x...x...x...'],
  ['x..xx..xx..xx..x', '....x.......x...', '..x...x...x...x.', '.....x.......x..', 'x.......x.......'],
  ['x..x..x.x..x..x.', '....x.......x...', '.......x.......x', '..x.......x.....', 'x..x..x.........'],
  ['..x...x...x...x.', '........x.......', '.....x.......x..', '...x.......x....', 'x......x..x.....'],
  ['.x.x.x.x.x.x.x.x', '....x.......x...', '......x.......x.', '..x.......x.....', 'x.......x.......'],
  ['x.x.x...........', '.......x.......x', '........x.x.x...', '.....x.......x..', 'x.......x.....x.'],
  ['.x..x..x..x..x..', '..x..x..x..x..x.', '......x.........', '............x...', 'x..x..x..x..x..x'],
  ['......x.......x.', '....x.......x...', '..........x.....', '..x.............', 'x.......x..x....'],
  ['....x...x...x...', '..x.......x.....', '......xx......xx', '...x.......x....', 'x..x.x..x..x.x..'],
]
const another = (list, old) => { const rest = list.filter(x => x !== old); return rest[Math.floor(Math.random() * rest.length)] }
const STEP = 260
const beat = { kit: rows.map(list => list[0]), goal: 0, begun: false, on: false, voices: new Set(), peaks: [] }
const cells = () => [...$('board').querySelectorAll('[data-step]')]
const cellAt = (row, step) => $('board').children[row * 17 + 1 + step]
const wanted = cell => beats[beat.goal][cell.dataset.row][cell.dataset.step] === 'x'
// What a visitor has set stays, the pointers do not touch it.
const theirs = cell => 'mine' in cell.dataset
const isOn = cell => !cell.classList.contains('empty')

function put(cell, on, still) {
  const { icon, step } = cell.dataset
  cell.classList.toggle('empty', !on)
  cell.setAttribute('aria-pressed', on)
  cell.innerHTML = on ? art(icon, 'solid') : ''
  if (on && !still && !calm.matches) cell.firstChild.animate({ scale: [0, 1] }, { duration: 420, easing: bounce })
  cell.setAttribute('aria-label', `${icons[icon].title}, step ${+step + 1}`)
}
// part: how much of the beat is there already. The pointers add the rest.
function setBoard(part) {
  $('board').replaceChildren(...beat.kit.flatMap((id, row) => {
    const head = tile(id, 'solid')
    head.classList.add('head', 'tint')
    head.setAttribute('aria-label', `Play ${icons[id].title}`)
    return [head, ...Array.from({ length: 16 }, (_, step) => {
      const cell = make('button', { type: 'button', className: `tile${step > 7 ? ' far' : ''}` }, { icon: id, kind: icons[id].kind, row, step, ...(step % 4 === 0 && { four: '' }) })
      put(cell, wanted(cell) && (part === 1 || (row * 7 + step * 5) % 10 < part * 10), true)
      return cell
    })]
  }))
  roam($('board'))
}
const hush = () => { for (const voice of beat.voices) voice.stop(); beat.voices.clear() }
const offer = () => ($('loud').hidden = !(beat.on && !look.sound))
$('loud').onclick = () => { sound(true); $('beat').focus() }

// The loudest moment of a sound. That is what has to land on the beat, not its beginning.
async function peak(id) {
  const x = (await buffer(id)).getChannelData(0)
  let [at, top] = [0, 0]
  for (let i = 0; i < x.length; i += 240) { let sum = 0; for (let k = i; k < Math.min(i + 240, x.length); k++) sum += x[k] ** 2; if (sum > top) [at, top] = [i, sum] }
  return at / 48
}
let bus
async function voice(id, start) {
  const sound = await buffer(id)
  if (!beat.on || !look.sound) return
  // Right after the sound is turned on, the first reading of its clock can be 20 ms off. The beat joins a moment later.
  if (ctx.currentTime < 0.2) return
  if (!bus) { bus = new DynamicsCompressorNode(ctx, { threshold: -10, ratio: 6 }); bus.connect(ctx.destination) }
  const { when, offset } = plan({ now: performance.now(), audioNow: ctx.currentTime, stamp: ctx.getOutputTimestamp?.(), latency: ctx.outputLatency || ctx.baseLatency || 0, start })
  if (offset >= sound.duration) return
  const node = new AudioBufferSourceNode(ctx, { buffer: sound })
  node.connect(new GainNode(ctx, { gain: 0.7 })).connect(bus)
  node.onended = () => beat.voices.delete(node)
  beat.voices.add(node)
  node.start(when, offset)
}
async function startBeat() {
  beat.on = true
  if (look.sound) audio().resume()
  $('beat').lastChild.textContent = 'Stop'
  play($('beat').firstChild, states.playState[0](), { stay: true, reduced: calm.matches })
  offer()
  const run = (beat.run = {})
  const peaks = await Promise.all(beat.kit.map(peak)).catch(() => {})
  if (beat.run !== run || !beat.on) return
  if (!peaks) return stopBeat()
  const steps = phone.matches ? 8 : 16
  const zero = performance.now() + Math.max(...peaks) + 80
  const due = peaks.map(() => 0)
  const [a, b] = [cellAt(0, 0), cellAt(0, 1)]
  const pitch = b.offsetLeft - a.offsetLeft
  const first = a.offsetLeft + a.offsetWidth / 2
  // At each beat the needle stands in the middle of a column.
  const needle = $('needle').animate({ transform: [`translateX(${first}px)`, `translateX(${first + steps * pitch}px)`] }, { duration: steps * STEP, iterations: Infinity, ...(calm.matches && { easing: `steps(${steps})` }) })
  needle.startTime = zero
  $('needle').classList.add('on')
  beat.end = () => { needle.cancel(); $('needle').classList.remove('on') }
  const tick = () => {
    const now = performance.now()
    due.forEach((step, row) => {
      for (; zero + step * STEP - peaks[row] < now + 110; step++) {
        const start = zero + step * STEP - peaks[row]
        const cell = cellAt(row, step % steps)
        if (start < now - 60 || !cell || !isOn(cell)) continue
        voice(cell.dataset.icon, start)
        setTimeout(() => beat.run === run && isOn(cell) && fire(cell, cell.dataset.icon, true), start - now)
      }
      due[row] = step
    })
  }
  tick()
  beat.timer = setInterval(tick, 40)
}
function stopBeat() {
  if (!beat.on) return
  beat.on = false
  beat.run = null
  clearInterval(beat.timer)
  beat.end?.()
  beat.end = null
  hush()
  $('beat').lastChild.textContent = 'Play the beat'
  play($('beat').firstChild, states.playState[1](), { stay: true, reduced: calm.matches })
  offer()
}
$('beat').innerHTML = `${art('playState', 'solid')}<span>Play the beat</span>`
$('beat').onclick = () => {
  if (beat.on) return stopBeat()
  // The first time, the beat is completed before it plays.
  if (!beat.begun) for (const cell of cells()) if (isOn(cell) !== wanted(cell) && !theirs(cell)) put(cell, wanted(cell))
  beat.begun = true
  startBeat()
}
$('fresh').onclick = () => {
  const on = beat.on
  stopBeat()
  beat.goal = another(beats.map((_, i) => i), beat.goal)
  beat.kit = beat.kit.map((id, row) => another(rows[row], id))
  beat.begun = true
  beat.full = null
  setBoard(1)
  readyAll()
  sweep(0)
  // The pointers begin again, because the steps that they were on their way to are gone.
  if (demo.on) { demo.on = false; direct() }
  if (on) startBeat()
}
$('board').addEventListener('click', event => {
  const el = event.target.closest('.tile')
  if (!el) return
  if (el.dataset.step === undefined) return fire(el, el.dataset.icon)
  el.dataset.mine = ''
  put(el, !isOn(el))
  if (isOn(el)) fire(el, el.dataset.icon, beat.on)
})
document.addEventListener('visibilitychange', () => document.hidden && stopBeat())

// Once after loading, a wave of motion runs over the board, without sound.
function sweep(after = 500) {
  if (calm.matches) return
  const left = $('board').getBoundingClientRect().left
  for (const el of $('board').querySelectorAll('.tile:not(.empty)')) if (el.offsetParent) setTimeout(() => el.firstChild && fire(el, el.dataset.icon, true), after + (el.getBoundingClientRect().left - left) * 1.2)
}

// ---- demo: small pointers build the beat, always without sound

const demo = { wanted: true, seen: false, run: 0, on: false, taken: new Set() }
const pointers = ['People', 'Technology', 'Media'].map(kind => {
  const el = make('div', { className: 'pointer', innerHTML: '<div><i></i><svg viewBox="0 0 24 24"><path d="M3 3 20 9.6 12.6 12.6 9.6 20Z" fill="var(--c)" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg></div>' }, { kind })
  el.setAttribute('aria-hidden', true)
  $('desk').append(el)
  return { el, box: el.firstChild }
})
// A step that is still different from the beat they build. When the beat is complete, they start on the next one.
// While it plays, a complete beat stays for one round.
const crowded = cell => cells().filter(el => el.dataset.step === cell.dataset.step && isOn(el)).length > 1
function target({ x, y }) {
  const open = () => cells().filter(cell => cell.offsetParent && !demo.taken.has(cell) && !theirs(cell) && isOn(cell) !== wanted(cell) && (isOn(cell) || !crowded(cell)))
  let list = open()
  if (!list.length && !demo.taken.size) {
    beat.full ??= performance.now()
    if (beat.on && performance.now() - beat.full < 16 * STEP) return
    beat.full = null
    beat.goal = (beat.goal + 1) % beats.length
    list = open()
  }
  const spots = list.map(el => ({ el, x: el.offsetLeft + el.offsetWidth * 0.55, y: el.offsetTop + el.offsetHeight * 0.6 }))
  const near = spots.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)).slice(0, 5)
  return near[Math.floor(Math.random() * near.length)]
}
async function wander(pointer, index) {
  const { run } = demo
  const { el, box } = pointer
  const gone = () => run !== demo.run
  pointer.x ??= $('desk').clientWidth * [0.2, 0.9, 0.55][index]
  pointer.y ??= $('desk').clientHeight * [1.1, 0.9, 1.15][index]
  await wait(index * 700)
  // One that was here before is seen again at once, also when it has nothing to do yet.
  if (pointer.known && !gone()) el.classList.add('here')
  while (!gone()) {
    const to = target(pointer)
    if (!to) { await wait(500); continue }
    demo.taken.add(to.el)
    const duration = 700 + Math.hypot(to.x - pointer.x, to.y - pointer.y) * 1.6
    // Both directions have their own easing, so the way is a curve and not a line.
    const across = el.animate({ transform: [`translateX(${pointer.x}px)`, `translateX(${to.x}px)`] }, { duration, easing: 'cubic-bezier(.5,0,.15,1)', fill: 'forwards' })
    box.animate({ transform: [`translateY(${pointer.y}px)`, `translateY(${to.y}px)`] }, { duration, easing: 'cubic-bezier(.25,0,.3,1)', fill: 'forwards' })
    el.classList.add('here')
    pointer.known = true
    await across.finished
    Object.assign(pointer, { x: to.x, y: to.y })
    // Somebody may have been faster.
    if (!gone() && !theirs(to.el) && isOn(to.el) !== wanted(to.el) && (isOn(to.el) || !crowded(to.el))) {
      to.el.classList.add('picked')
      box.querySelector('svg').animate({ scale: [1, 0.8, 1] }, { duration: 260, easing: 'ease-out' })
      box.querySelector('i').animate([{ opacity: 0.9, scale: 0.2 }, { opacity: 0, scale: 1 }], { duration: 620, easing: ease })
      put(to.el, !isOn(to.el))
      if (isOn(to.el)) fire(to.el, to.el.dataset.icon, true)
      await wait(220)
      to.el.classList.remove('picked')
      await wait(900 + Math.random() * 900)
    }
    demo.taken.delete(to.el)
  }
}
$('demo').innerHTML = `${art('playState', 'solid')}<span></span>`
function direct(first) {
  const on = demo.wanted && demo.seen && !calm.matches
  $('demo').hidden = calm.matches
  if ($('demo').dataset.on !== String(demo.wanted)) {
    $('demo').dataset.on = demo.wanted
    $('demo').lastChild.textContent = demo.wanted ? 'Pause pointers' : 'Watch pointers'
    first === true ? hold($('demo').firstChild, states.playState[0]()) : play($('demo').firstChild, states.playState[demo.wanted ? 0 : 1](), { stay: true, reduced: calm.matches })
  }
  if (on === demo.on) return
  demo.on = on
  demo.run++
  demo.taken.clear()
  // Two pointers are enough on a phone.
  if (on) pointers.slice(0, phone.matches ? 2 : 3).forEach(wander)
  else for (const { el } of pointers) el.classList.remove('here')
}
$('demo').onclick = () => { demo.wanted = !demo.wanted; direct() }
calm.addEventListener('change', direct)

// ---- one press, taken apart

const cast = ['hammer', 'scissors', 'gift', 'clapper', 'balloon']
const long = strip($('long'), { live: () => $('casts').querySelector('[aria-pressed=true]'), cells: 9 })
$('casts').append(...cast.map(id => {
  const el = tile(id, 'solid')
  el.value = id
  el.onclick = () => {
    if (long.id !== id) { press($('casts'), id); long.show(id) }
    long.run()
    fire(el, id)
  }
  return el
}))
press($('casts'), cast[0])

// ---- styles and states

$('slices').dataset.kind = 'Media'
$('slices').innerHTML = styles.map(style => art('camera', style)).join('')
$('slices').onclick = () => [...$('slices').children].forEach((svg, i) => fire({ querySelector: () => svg }, 'camera', i > 0))

// The last value says in which of the two states something is active.
const panel = [['wifiState', 'Wi-Fi', 'On', 'Off', 0], ['bluetoothState', 'Bluetooth', 'Not connected', 'Connected', 1], ['lampState', 'Lamp', 'Off', 'On', 1], ['lockState', 'Door', 'Locked', 'Unlocked', 0], ['micState', 'Microphone', 'On', 'Muted', 0], ['videoState', 'Camera', 'On', 'Off', 0], ['playState', 'Music', 'Paused', 'Playing', 1], ['bellState', 'Alerts', 'On', 'Off', 0]]
$('panel').append(...panel.map(([id, name, first, second, lit]) => {
  const el = make('button', { type: 'button', className: 'knob', innerHTML: `${art(id, 'solid')}<span><b>${name}</b><span></span></span>` }, { kind: icons[id].kind })
  const show = () => {
    const state = +isBack(el.querySelector('svg'), id)
    el.querySelector('span span').textContent = [first, second][state]
    el.classList.toggle('lit', state === lit)
  }
  el.onclick = () => { fire(el, id); show() }
  show()
  return el
}))

// ---- install, questions, credits

let shownCode = 'React'
const codeOf = name => { const p = platforms[name]; return `${PUBLISHED ? `${p.get}\n\n` : ''}${p.from('Bell')}\n${p.use('Bell', 'solid', 24)}\n\n// once, to turn sound on\n${p.on}` }
const showCode = name => { shownCode = name; $('code').textContent = codeOf(name) }
$('soon').hidden = PUBLISHED
$('ready').hidden = $('takeCode').hidden = !PUBLISHED
choices($('platforms'), Object.keys(platforms).filter(name => name !== 'SVG'), showCode)
press($('platforms'), 'React')
showCode('React')
$('takeCode').onclick = () => copy($('takeCode'), codeOf(shownCode))

$('asks').innerHTML = [
  ['Is it free?', 'Yes, also in products that you sell. You only have to show one credit line, for example on your about page. It names iconishidd and Solar, and you can copy it on the <a href="#credits">credits page</a>. The icons are under CC BY 4.0, the code under MIT.'],
  ['Will my users hear sounds that they did not ask for?', 'No. Only this website starts with sound. In your app it is off until you turn it on in one line, and an icon only plays when somebody presses it. Give your users a switch as well.'],
  ['What if somebody prefers less motion?', 'The icon then only fades for a moment. The package reads this setting of the device, you do not have to do anything.'],
  ['How large is it?', 'A drawing with its motion is about 1 kB, a sound about 16 kB. Only the icons that you use end up in your app.'],
  ['Can I use the drawings without motion?', 'Yes. Each icon can be downloaded as a plain SVG in all three styles.'],
].map(([q, a]) => `<div><dt>${q}</dt><dd>${a}</dd></div>`).join('')

// ---- ask for an icon that is missing

const plainName = text => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
// The closest first: the name itself, a name that begins like it, any other place where the word stands.
function closest(name) {
  const score = ({ title, words }) => {
    const names = title.split('/').map(plainName)
    if (names.includes(name) || plainName(title) === name) return 0
    if (names.some(text => text.split(' ').some((_, i, all) => all.slice(i).join(' ').startsWith(name)))) return 1
    return name.length > 2 && plainName(words).includes(name) ? 2 : 3
  }
  const all = ICONS.map(icon => ({ id: icon.id, title: icon.title, score: score(icon) })).filter(icon => icon.score < 3).sort((a, b) => a.score - b.score)
  return all.length || !/..s$/.test(name) ? all : closest(name.slice(0, -1))
}
function answer() {
  const typed = $('wishName').value.trim().replace(/\s+/g, ' ')
  const name = plainName(typed)
  const all = name ? closest(name) : []
  const have = all[0]?.score === 0
  $('wishSay').textContent = !typed ? `This looks through all ${ICONS.length} icons.` : have ? `It is here: ${all[0].title}.` : all.length ? 'Is it one of these?' : `There is no "${typed}" yet.`
  $('ask').hidden = !typed || have
  $('ask').href = `${REPO}/issues/new?${new URLSearchParams({ template: 'icon-request.yml', title: `Icon: ${typed}`, icon: typed })}`
  const first = $('near').firstChild?.dataset.icon
  $('near').replaceChildren(...all.filter(icon => !have || !icon.score).slice(0, 6).map(({ id }) => tile(id, 'outline')))
  roam($('near'))
  clearTimeout(answer.timer)
  // The closest one shows its motion, always without sound.
  if (all.length && all[0].id !== first) answer.timer = setTimeout(() => fire($('near').firstChild, all[0].id, true), 250)
}
$('wishName').oninput = answer
$('near').onclick = event => { const el = event.target.closest('.tile'); if (el) fire(el, el.dataset.icon) }
$('wish').onsubmit = event => {
  event.preventDefault()
  const el = $('near').firstChild
  if (el) fire(el, el.dataset.icon)
  else if (!$('ask').hidden) $('ask').click()
}
answer()
$('ways').innerHTML = [
  ['Build one yourself', 'You send the drawing and its motion, we add the sound.', `${REPO}/blob/main/CONTRIBUTING.md`, 'Read the guide'],
  ['Vote for the next one', 'Icons with many votes come first.', `${REPO}/issues?q=${encodeURIComponent('is:issue is:open label:"icon request" sort:reactions-+1-desc')}`, 'See the requests'],
  DONATE && ['Donate', 'The icons stay free. A donation helps to make more of them.', DONATE, 'Sponsor on GitHub'],
].filter(Boolean).map(([title, text, href, go]) => `<div><dt>${title}</dt><dd>${text}<br><a href="${href}" target="_blank" rel="noreferrer">${go}</a></dd></div>`).join('')

const solarSet = 'https://github.com/480-Design/Solar-Icon-Set'
const license = 'https://creativecommons.org/licenses/by/4.0/'
const link = (href, text) => `<a href="${href}" rel="noreferrer">${text}</a>`
$('credit').innerHTML = `Icons by ${ADDRESS ? link(ADDRESS, 'iconishidd') : 'iconishidd'}, based on ${link(solarSet, 'Solar')} by 480 Design, ${link(license, 'CC BY 4.0')}`
const roll = [
  ['Later drawings', 'The contributors of solar-icons, MIT'],
  ['Changes to the drawings', 'Cut into parts, so that they can move'],
  ['Sounds', 'Mixed from CC0 recordings'],
  ['Letters', 'Figtree by Erik Kennedy, OFL 1.1'],
]
$('roll').innerHTML = roll.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')
$('takeCredit').onclick = () => copy($('takeCredit'), `Icons by iconishidd${ADDRESS && ` (${ADDRESS})`}, based on Solar by 480 Design (${solarSet}), CC BY 4.0 (${license})`)

// ---- the large name at the end rises letter by letter

$('huge').replaceChildren(...[...$('huge').textContent].map((text, i) => { const el = make('i', { textContent: text }); el.style.setProperty('--at', i); return el }))

// ---- sections appear when they are reached

if (!calm.matches) {
  const seen = new IntersectionObserver(() => {
    // Looks at all that wait, because a section that a fast scroll jumps over is never reported.
    for (const el of document.querySelectorAll('.unseen')) {
      const { top, height } = el.getBoundingClientRect()
      if (height && top < innerHeight * 0.92) { el.classList.remove('unseen'); seen.unobserve(el) }
    }
  }, { rootMargin: '0px 0px -8% 0px' })
  for (const el of document.querySelectorAll('.part, .foot')) { el.classList.add('unseen'); seen.observe(el) }
}

// ---- pages

let swept = false
function route() {
  const { hash } = location
  const [library, thanks] = [hash === '#icons', hash === '#credits']
  const home = !library && !thanks
  $('home').hidden = !home
  $('library').hidden = !library
  $('end').hidden = library
  $('thanks').hidden = !thanks
  for (const [id, here] of [['toIcons', library], ['toCredits', thanks]]) here ? $(id).setAttribute('aria-current', 'page') : $(id).removeAttribute('aria-current')
  document.title = library ? 'Library - iconishidd' : thanks ? 'Credits - iconishidd' : 'iconishidd: icons that move and sound'
  const part = home && hash.length > 1 && $(hash.slice(1))
  part ? part.scrollIntoView() : scrollTo(0, 0)
  // Waves are drawn to the width that they have, so they need a page that can be seen.
  if (!home) stopBeat()
  if (library) { stage.show(look.id, isBack($('hero').querySelector('svg'), look.id)); where() }
  if (home) {
    long.show(long.id ?? cast[0])
    if (!swept) { swept = true; sweep() }
  }
  readyAll()
}
let wide = innerWidth
addEventListener('resize', () => {
  if (innerWidth === wide) return
  wide = innerWidth
  clearTimeout(route.timer)
  stopBeat()
  route.timer = setTimeout(() => { const strip = $('home').hidden ? stage : long; if ($('thanks').hidden) strip.show(strip.id) }, 200)
})
headline()
setBoard(0.6)
sound(true, true)
resize(0)
fill()
choose(look.id, true)
long.show(cast[0])
direct(true)
addEventListener('hashchange', route)
route()
// The first round waits for the wave of motion.
setTimeout(() => new IntersectionObserver(([hit]) => { demo.seen = hit.isIntersecting; if (!hit.isIntersecting) stopBeat(); direct() }).observe($('board')), 2400)

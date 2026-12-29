import { hold, play, toKeyframes } from './player.js'

// ---- sound

let wanted = false
let ctx
const loaded = new WeakMap()

/** Sound is off until the app turns it on. */
export const sound = {
  on() {
    wanted = true
  },
  off() {
    wanted = false
    // Closing stops what can still be heard. The next press opens a new one.
    ctx?.close()
    ctx = undefined
  },
  get enabled() {
    return wanted
  },
}

// Each sound is a module of its own, and is loaded when it is needed for the first time.
function load(data, back) {
  if (!loaded.has(data)) loaded.set(data, [])
  const list = loaded.get(data)
  if (!list[back]) {
    list[back] = data.sounds[back]().then(module => {
      const bytes = Uint8Array.from(atob(module.default), letter => letter.charCodeAt(0))
      return new OfflineAudioContext(1, 1, 48000).decodeAudioData(bytes.buffer)
    })
    // A sound that could not be loaded is tried again the next time.
    list[back].catch(() => (list[back] = undefined))
  }
  return list[back]
}

// ---- drawing

const two = data => data.motions.length > 1

/** The inside of the svg. `id` keeps the names of masks apart when an icon is on the page more than once. */
export function markup(data, variant = 'solid', on = false, id = '') {
  const art = data.art[variant]
  if (!art) throw new Error(`iconishidd: there is no variant "${variant}". Use outline, solid or tonal.`)
  // Parts can move out of the icon, and must not catch a press that is meant for its neighbour. The svg itself still can be pressed.
  const own = `<g pointer-events="none">${art.replace(/( id="|url\(#)/g, `$1i${id.replace(/\W/g, '_')}-`)}</g>`
  if (!on || !two(data)) return own
  // The second state is the pose in which the motion ends. As text, so that a server can draw it as well.
  return Object.entries(data.motions[0].tracks).reduce((all, [part, frames]) => {
    const { transform, opacity, strokeDasharray, strokeDashoffset } = toKeyframes([frames.at(-1)], 1)[0]
    const pose = Object.entries({ transform, opacity, 'stroke-dasharray': strokeDasharray, 'stroke-dashoffset': strokeDashoffset })
      .filter(([, value]) => value !== undefined)
      .map(pair => pair.join(':'))
      .join(';')
    return all.replace(new RegExp(`<[^>]* data-part="${part}"[^>]*>`, 'g'), tag =>
      tag.includes(' style="') ? tag.replace(' style="', ` style="${pose};`) : tag.replace(/\/?>$/, ` style="${pose}"$&`),
    )
  }, own)
}

// ---- press

const TRIGGER = 'button,a,label,summary,[role=button],[role=link],[role=tab],[role=switch],[role=checkbox],[role=radio],[role=option],[role^=menuitem]'

function fire(svg, data, back, loud) {
  const stay = two(data)
  // Test tools without a real browser cannot animate.
  if (!svg.animate) return stay && hold(svg, data.motions[back])
  const heard = loud && wanted && globalThis.AudioContext
  play(svg, data.motions[back], {
    ...(heard && { ctx: (ctx ??= new AudioContext()), buffer: load(data, back) }),
    stay,
    reduced: globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
  })
}

/**
 * Makes a drawn icon play when it is pressed, or the button around it. `state.on` says which state the drawing shows.
 * An icon with two states follows `set(value)`. Without a value, every press changes it.
 */
export function bind(svg, data, state, value) {
  const trigger = svg.closest(TRIGGER) ?? svg
  let free = value === undefined
  let pressed = -Infinity
  const change = loud => {
    fire(svg, data, +state.on, loud)
    state.on = !state.on
  }
  const press = event => {
    // Pressing a label sends a second click to the field inside it, and only that one counts.
    if (trigger.control && trigger.control !== event.target && trigger.contains(trigger.control)) return
    pressed = event.timeStamp
    if (!two(data)) fire(svg, data, 0, true)
    else if (free) change(true)
  }
  // The finger is down a moment before the click, which is enough to load most sounds.
  const warm = () => void (wanted && load(data, two(data) ? +state.on : 0).catch(() => {}))
  // Before the handlers of the app, so that a value that they set belongs to this press.
  trigger.addEventListener('click', press, true)
  trigger.addEventListener('pointerdown', warm)
  return {
    set(next) {
      free = next === undefined
      // A change that nobody pressed for, for example from a server, stays silent.
      if (!free && Boolean(next) !== state.on) change(performance.now() - pressed < 1000)
    },
    remove() {
      trigger.removeEventListener('click', press, true)
      trigger.removeEventListener('pointerdown', warm)
    },
  }
}

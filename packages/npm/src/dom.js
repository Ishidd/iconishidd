import { bind, markup } from './core.js'

let count = 0

/** Puts an icon into an element. It plays when the element, or the button around it, is pressed. */
export function icon(target, data, { variant = 'solid', size = 24, on, label } = {}) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  const attributes = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', overflow: 'visible', ...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': 'true' }) }
  for (const [name, value] of Object.entries(attributes)) svg.setAttribute(name, value)
  const state = { on: Boolean(on) }
  svg.innerHTML = markup(data, variant, state.on, `d${count++}`)
  target.append(svg)
  const link = bind(svg, data, state, on)
  return {
    svg,
    get on() {
      return state.on
    },
    set on(value) {
      link.set(Boolean(value))
    },
    remove() {
      link.remove()
      svg.remove()
    },
  }
}

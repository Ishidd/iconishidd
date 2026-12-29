// Draws every icon in every style, once from the lab and once from the package, and stops both at the same moment.
// rest: the drawing. there: the motion of a press. on: the second state. back: the motion from the second state to the first.
import * as kit from 'iconishidd'
import { motions } from '../../../lab/motions.js'
import { hold, play } from '../../../lab/player.js'
import { states } from '../../../lab/states.js'

window.draw = (from, step, list) => {
  const app = document.getElementById('app')
  app.style.cssText = 'display:grid;grid-template-columns:repeat(36,64px);color:#1c274c'
  app.replaceChildren()
  document.body.style.margin = 0
  const second = step === 'on' || step === 'back'
  for (const { id, name, two, art } of list)
    for (const variant of ['outline', 'solid', 'tonal']) {
      const cell = document.createElement('button')
      cell.style.cssText = 'all:unset;display:block;padding:12px;width:40px;height:40px'
      app.append(cell)
      if (from === 'lab') {
        // Masks have names, which must differ on one page.
        cell.innerHTML = art[variant].replace(/( id="|url\(#)/g, `$1${id}-${variant}-`)
        const svg = cell.firstChild
        svg.setAttribute('width', 40)
        svg.setAttribute('height', 40)
        const moves = two ? states[id].map(make => make()) : [motions[id]()]
        if (second) hold(svg, moves[0])
        if (step === 'there' || step === 'back') play(svg, moves[step === 'back' ? 1 : 0], { stay: two })
      } else {
        const handle = kit.icon(cell, kit[`${name[0].toLowerCase()}${name.slice(1)}Icon`], { variant, size: 40, ...(second && { on: true }) })
        if (step === 'there') cell.click()
        if (step === 'back') handle.on = false
      }
      const svg = cell.firstChild
      svg.style.display = 'block'
      for (const animation of svg.getAnimations({ subtree: true })) {
        animation.pause()
        animation.currentTime = animation.effect.getTiming().duration * 0.4
      }
    }
  return document.getAnimations().length
}

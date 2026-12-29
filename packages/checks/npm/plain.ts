import { bellIcon, bellToggleIcon, cameraIcon, heartToggleIcon, icon, lockToggleIcon, sound } from 'iconishidd'

const app = document.getElementById('app')!
const button = (id: string, text = '') => {
  const made = document.createElement('button')
  made.id = id
  made.textContent = text
  app.append(made)
  return made
}

button('sound', 'Sound').onclick = () => (sound.enabled ? sound.off() : sound.on())
const bell = button('bell')
icon(bell, bellIcon, { size: 32 }).svg.classList.add('mine')
bell.append(' Bell')

const place = button('lock')
let lock = icon(place, lockToggleIcon, { on: true })
place.onclick = () => (lock.on = !lock.on)

icon(button('free'), heartToggleIcon, { variant: 'tonal' })
icon(app, cameraIcon, { variant: 'outline', label: 'Camera' }).svg.id = 'bare'

const field = document.createElement('label')
field.id = 'field'
field.innerHTML = '<input type="checkbox">'
app.append(field)
const tick = icon(field, bellToggleIcon, { on: false })
const box = field.querySelector('input')!
box.onchange = () => (tick.on = box.checked)

button('other', 'Lock from far away').onclick = () => (lock.on = !lock.on)
button('variant', 'Outline').onclick = () => {
  const { on } = lock
  lock.remove()
  lock = icon(place, lockToggleIcon, { on, variant: 'outline' })
}
const gone = button('gone')
const handle = icon(gone, bellIcon, { variant: 'outline' })
button('hide', 'Hide').onclick = () => {
  handle.remove()
  gone.remove()
}

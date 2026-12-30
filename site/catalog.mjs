// What the website and the packages call an icon, and which group it belongs to.
import fs from 'node:fs'

const kinds = {
  Interface: 'toggleState checkState menuState gridState sidebarState panelState addState clearState copyState linkState eyeState pinState bookmarkState starState gear check trash toggle crop unlink search help plus menu close alert warning info minus eye dots filter dashboard list copy link sliders qr tap layers zoomIn block edit grip star bookmark swatches wand sparkles bell bellState task floorplan',
  Arrows: 'expandState fullscreenState sortState repeatState down right left next prev up external reply undo redo swap shuffle sort fullscreen move refresh restart download upload login logout repeat',
  People: 'followState callState mailState unreadState handState likeState heartState heart like dislike letter chat users phone user userPlus send share smile megaphone messages inbox support',
  Media: 'volumeState playState micState videoState recordState screenState subtitleState pipState camera clapper volume play pause skip stop headphones image music tv speaker video live',
  Work: 'folderState flagState document book openBook calendar chart school building folder printer trend paperclip read calculator diploma drawers disk clock alarm history hourglass stopwatch target pie briefcase pen flag',
  Shopping: 'cartState dollar cart card bag wallet shop piggy receipt box tag ticket gift bank delivery',
  Technology: 'wifiState bluetoothState chargeState powerState wifi laptop code bot database server smartphone cloudUpload battery bug keyboard bluetooth monitor mouse plug usb terminal fork pullRequest commit branch cpu cloud workflow balancer queue replica cdn router storage function cube power speedometer',
  Security: 'lockState incognitoState lock key shield password fingerprint verified safe siren',
  Nature: 'themeState drop fire sun moon bolt rain snowflake wind temperature sprout paw atom testTube flask brain pill stethoscope syringe umbrella',
  Places: 'lampState pin home map compass car bus bicycle suitcase gps globe armchair rocket flashlight',
  Objects: 'scissors trophy balloon dumbbell medal bulb wrench hammer coffee chef gamepad crown basketball boxing puzzle',
}

// The web address of the website. It goes into the credit line, the readmes and the pages of the packages.
export const address = 'https://iconishidd.vercel.app'
// The platforms that can be installed. The others get no install command on the website, because somebody else could take the name.
export const published = ['React', 'Vue', 'JavaScript', 'React Native']
// The public repository.
export const repo = 'https://github.com/Ishidd/iconishidd'
// The page for donations. The website shows it as soon as it is filled in.
export const donate = 'https://github.com/sponsors/Ishidd'

const source = fs.readFileSync(new URL('../lab/page.js', import.meta.url), 'utf8')
const from = source.indexOf('const about = {')
const about = new Function(`return ${source.slice(source.indexOf('{', from), source.indexOf('\n}', from) + 2)}`)()

const pascal = text => text.split(/[^a-zA-Z0-9]+/).map(word => word[0].toUpperCase() + word.slice(1).toLowerCase()).join('')
const kindOf = Object.fromEntries(Object.entries(kinds).flatMap(([kind, ids]) => ids.split(' ').map(id => [id, kind])))

// The name on the website is the name in code. Icons with two states end in Toggle.
export const catalog = Object.entries(about).map(([id, [title, text]]) => {
  const two = id.endsWith('State')
  const base = two ? id.slice(0, -5) : title
  return { id, title, text, two, kind: kindOf[id], name: two ? `${base === 'toggle' ? 'Switch' : base[0].toUpperCase() + base.slice(1)}Toggle` : pascal(title) }
})

const names = catalog.map(icon => icon.name)
const twice = names.filter((name, i) => names.indexOf(name) !== i)
const lost = [...catalog.filter(icon => !icon.kind).map(icon => icon.id), ...Object.keys(kindOf).filter(id => !about[id])]
if (twice.length || lost.length) throw new Error(`Names used twice: ${twice}. Without a group or unknown: ${lost}`)

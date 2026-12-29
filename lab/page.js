import { hold, play } from './player.js'
import { motions } from './motions.js'
import { states } from './states.js'

const about = {
  toggleState: ['Toggle off/on', 'The knob slides over and the switch lights up. The next click turns it off again.'],
  lockState: ['Lock/unlock', 'The shackle springs open and stays open. The next click snaps it shut.'],
  eyeState: ['Eye/eye off', 'The eye shuts and stays shut. The next click opens it, and it looks around.'],
  volumeState: ['Volume/mute', 'The speaker swallows its waves and is crossed out. The next click brings them back.'],
  playState: ['Play/pause', 'The button turns over into two bars. The next click turns it back, and it shoots off.'],
  bellState: ['Bell/bell off', 'A line stops the bell, and it falls asleep. The next click wakes it, and it rings.'],
  micState: ['Mic/muted', 'A line knocks the microphone out. The next click sets it free, and it is heard.'],
  heartState: ['Heart/filled', 'The heart fills up and beats. The next click lets it run empty.'],
  bookmarkState: ['Save/saved', 'The color comes down like a blind. The next click rolls it up.'],
  checkState: ['Box/ticked', 'The box fills and gets its tick. The next click rubs it out.'],
  themeState: ['Sun/moon', 'The sun goes down and the moon comes up. The next click makes it day again.'],
  menuState: ['Menu/close', 'The lines cross. The next click snaps them back into a menu.'],
  starState: ['Star/favorite', 'The star lights up point by point. The next click flips it over, and it is empty.'],
  likeState: ['Like/liked', 'The thumb is pressed down, and the color runs in. The next click lets it go.'],
  copyState: ['Copy/copied', 'A tick is written on the front sheet. The next click tips it off.'],
  followState: ['Follow/following', 'The plus folds into a tick, and the person nods. The next click opens it again.'],
  expandState: ['Expand/collapse', 'The arrow snaps over like a spring. The next click snaps it back.'],
  fullscreenState: ['Full screen/exit', 'The corners turn inside out. The next click turns them back.'],
  videoState: ['Video/video off', 'The lens is knocked in and crossed out. The next click lets it spring out.'],
  pinState: ['Pin/pinned', 'The pin is pushed into the wall. The next click pulls it out.'],
  callState: ['Call/end call', 'The phone turns over and drops onto its rest. The next click lifts it off.'],
  recordState: ['Record/recording', 'The button is squeezed until it is square. The next click lets it pop round.'],
  repeatState: ['Repeat/repeat one', 'A one drops into the loop. The next click flings it out.'],
  screenState: ['Share screen/stop', 'The arrow shoots out of the screen. The next click pulls it back in.'],
  subtitleState: ['Subtitles/off', 'A line knocks the words about. The next click types them again.'],
  pipState: ['Picture in picture/back', 'The window is shot into its corner. The next click lets it swallow the arrow.'],
  handState: ['Hand/raised', 'The hand ducks and shoots up behind the desk. The next click takes the desk away.'],
  wifiState: ['Wi-Fi/Wi-Fi off', 'A line presses the waves together. The next click fans them out one by one.'],
  bluetoothState: ['Bluetooth/connected', 'Two dots dock and stay. The next click springs them off.'],
  chargeState: ['Battery low/charging', 'A bolt strikes into the battery. The next click lets it drop out.'],
  lampState: ['Lamp off/on', 'The cord is pulled, and light falls out. The next pull takes it back.'],
  powerState: ['Power off/on', 'The line is pushed in, and the ring closes behind it. The next click lets it pop out.'],
  incognitoState: ['Glasses/incognito', 'A hat drops onto the glasses. The next click tips it off.'],
  folderState: ['Folder/open', 'The front falls open. The next click claps it shut.'],
  mailState: ['Unread/read', 'The letter opens, and its sheet looks out. The next click seals it.'],
  cartState: ['Cart/added', 'A box drops into the cart and stays. The next click makes it hop out.'],
  flagState: ['Flag/flagged', 'The flag is hoisted in full color. The next click takes the color down.'],
  gridState: ['List/grid', 'The lines break into tiles. The next click presses them flat again.'],
  sortState: ['Sort up/down', 'The long and the short line trade places. The next click trades them back.'],
  linkState: ['Link/unlinked', 'The chain is torn apart. The next click hooks it together.'],
  unreadState: ['Chat/unread', 'A dot pops up at the bubble. The next click pokes it away.'],
  addState: ['Add/close', 'The plus rolls on until it is a cross. The next click rolls it back.'],
  clearState: ['Search/clear', 'The handle jumps into the lens and becomes a cross. The next click throws it out.'],
  sidebarState: ['Sidebar/closed', 'The panel is pushed in to its edge. The next click slides it out.'],
  panelState: ['Plain sidebar', 'The panel shrinks to a short handle at the edge. The next click pulls it out again.'],
  bell: ['Bell', 'The bell swings from the top. Each time the clapper meets the wall, a wave goes out.'],
  lock: ['Lock', 'The shackle jumps up, turns open, comes back and snaps shut.'],
  scissors: ['Scissors', 'The first snip cuts a ribbon in two. The second one is for fun.'],
  trash: ['Trash', 'The lid opens, a paper ball drops in, and the lid falls shut.'],
  camera: ['Camera', 'The camera focuses, flashes and pushes out a photo.'],
  download: ['Download', 'The arrow falls into the tray, and a tick says it is there.'],
  gear: ['Settings', 'A small gear joins in, and the big one turns until it clicks home.'],
  heart: ['Heart', 'Two beats, and each one sends up a small heart.'],
  drop: ['Water drop', 'The drop falls, splashes and grows back.'],
  fire: ['Fire', 'The fire nearly goes out, flares up and throws embers.'],
  check: ['Check', 'The pen draws the tick, and it is done.'],
  wifi: ['Wi-Fi', 'The dot hops three times. Each landing sends out the next arc.'],
  key: ['Key', 'The key goes in, turns half way and clicks. Then it comes back out.'],
  toggle: ['Toggle', 'The switch slides off, dims, and clicks back on.'],
  gift: ['Gift', 'The gift shakes, the lid opens and a star hops out. The lid falls shut on it.'],
  pin: ['Map pin', 'The pin jumps, spins once and lands on its tip.'],
  home: ['Home', 'The house hops once and lands softly on its step.'],
  letter: ['Letter', 'The envelope opens, the letter comes out and unfolds.'],
  clapper: ['Clapperboard', 'The arm goes up and snaps shut. Action.'],
  disk: ['Diskette', 'The disk goes into the drive and gets pushed out again.'],
  crop: ['Crop', 'The two corners open up and close around the picture, twice.'],
  unlink: ['Unlink', 'The two halves pull, break apart and drift back together.'],
  clock: ['Clock', 'The hands run once around the clock, and it rings.'],
  refresh: ['Refresh', 'The arrows wind up, whirl around and spring into place.'],
  alarm: ['Alarm', 'The clock hops while its two bells are struck in turn.'],
  trophy: ['Trophy', 'The cup jumps, lands and starts to shine.'],
  search: ['Search', 'The magnifier looks around until it finds something.'],
  like: ['Like', 'The thumb swings up twice, the first time with cheers.'],
  bookmark: ['Bookmark', 'The ribbon slips behind the page, drops back out and is saved.'],
  chat: ['Chat', 'The bubble pops up and somebody is typing.'],
  balloon: ['Balloon', 'The balloon gets too big and bursts. A new one is blown up.'],
  bolt: ['Bolt', 'The bolt strikes from above and flickers.'],
  rocket: ['Rocket', 'The rocket shakes, takes off and comes back from the other side.'],
  pen: ['Pen', 'The pen writes a line and goes back to its place.'],
  document: ['Document', 'The sheet folds, opens again and gets written line by line.'],
  volume: ['Volume', 'The speaker pumps three times, each time louder.'],
  chart: ['Chart', 'The bars come up one after the other. The tallest one wins.'],
  down: ['Arrow down', 'The arrow opens a list, points up while it is open, and drops back.'],
  help: ['Help', 'The dot bumps into the hook, and two more questions pop up.'],
  plus: ['Add', 'The plus spins, snaps into place and sends up one more.'],
  menu: ['Menu', 'The lines cross to close, then snap back into a menu.'],
  close: ['Close', 'Two quick strokes cross it out.'],
  users: ['Users', 'The friend ducks away, looks out on the other side and comes back.'],
  phone: ['Phone', 'It rings twice.'],
  user: ['User', 'A hat lands, is lifted to say hello, and is gone.'],
  upload: ['Upload', 'The arrow flies up into a cloud, and the next one gets ready.'],
  alert: ['Alert', 'The bar knocks twice on the dot, and the alarm goes off.'],
  warning: ['Warning', 'The sign tips over, lands on its corner and rocks until it stands.'],
  play: ['Play', 'One press turns it into pause, the next one turns it back.'],
  info: ['Info', 'The stem shoots the dot into the air and catches it again.'],
  star: ['Star', 'The star spins and throws off three small ones.'],
  tag: ['Tag', 'The tag swings on its string and gets a price.'],
  right: ['Arrow right', 'The arrow hits a wall and trembles.'],
  minus: ['Remove', 'Three pieces fall off, and it gets smaller each time.'],
  eye: ['Eye', 'It winks, then looks around to see who noticed.'],
  dollar: ['Money', 'The coin is tossed, turns over in the air and lands.'],
  logout: ['Log out', 'The arrow runs out, and the gate falls shut behind it.'],
  cart: ['Cart', 'A box and a ball drop in, and the cart rolls off with them.'],
  card: ['Card', 'The card taps, the reader answers, and it is paid.'],
  calendar: ['Calendar', 'The page turns, the days count up and the last one gets a ring.'],
  image: ['Image', 'The sun sets behind the hills. After a short night it is back.'],
  book: ['Book', 'The cover opens, three lines are read, and it falls shut.'],
  laptop: ['Laptop', 'The lid claps shut, opens again and a prompt is waiting.'],
  code: ['Code', 'The brackets open, the slash is a blinking cursor, and it all snaps shut.'],
  brain: ['Brain', 'One half thinks, then the other. Together they have an idea.'],
  bot: ['Robot', 'The antenna gets a signal, the robot blinks and grins.'],
  target: ['Target', 'The sight looks in two wrong places, then it locks on.'],
  dumbbell: ['Dumbbell', 'Two lifts. The bar bends, and the second one lands harder.'],
  medal: ['Medal', 'The medal turns over on its ribbon, swings and shines.'],
  bulb: ['Light bulb', 'It flickers once, then the light stays on.'],
  sparkles: ['Sparkles', 'The stars go dark and light up in turn. A third one joins them.'],
  sun: ['Sun', 'The rays hide behind the sun and shoot out again.'],
  moon: ['Moon', 'The moon rocks itself to sleep.'],
  headphones: ['Headphones', 'Two beats, and each one lets a note out.'],
  database: ['Database', 'The lid lifts, a record drops in, and the layers settle.'],
  left: ['Arrow left', 'The head is pulled out like a rubber band and snaps back.'],
  next: ['Next', 'The arrow gives a page a push, and it is gone.'],
  prev: ['Previous', 'The arrow pushes a page off to the other side.'],
  up: ['Arrow up', 'An open list folds shut from below.'],
  delivery: ['Delivery', 'A bump throws the box up, and it lands on the cart.'],
  globe: ['Language', 'The globe spins once and clicks to a stop.'],
  verified: ['Verified', 'The tick is stamped into the badge.'],
  smile: ['Smile', 'It laughs once and goes back to smiling.'],
  dots: ['More', 'The first dot swings in and knocks the last one out.'],
  filter: ['Filter', 'Three balls drop in, and only one comes through.'],
  dashboard: ['Dashboard', 'Two tiles swap their places.'],
  list: ['List', 'The short line types itself out and snaps back.'],
  copy: ['Copy', 'A fresh sheet lands on the pile.'],
  login: ['Log in', 'The arrow runs in, and the door clicks shut behind it.'],
  send: ['Send', 'The paper plane flies one loop and lands.'],
  share: ['Share', 'One pulse runs down both lines and reaches both ends.'],
  external: ['Open in new', 'The arrow shoots out of the box and drops back in.'],
  school: ['School', 'The cap is tossed, turns over and lands.'],
  bag: ['Shopping bag', 'The bag is picked up by its handle and set down.'],
  history: ['History', 'The clock is wound back three notches, then the spring lets go.'],
  userPlus: ['Add user', 'The plus snaps on, and the person nods.'],
  shield: ['Shield', 'A ball bounces off, and the shield holds.'],
  link: ['Link', 'The chain is pulled tight, and it holds.'],
  building: ['Building', 'The lights go on, floor by floor.'],
  folder: ['Folder', 'A sheet looks out and drops back in.'],
  wrench: ['Wrench', 'The wrench takes a grip and turns the nut one notch.'],
  wallet: ['Wallet', 'The clasp swings open and snaps shut.'],
  sliders: ['Sliders', 'Both knobs change sides and slide home.'],
  printer: ['Printer', 'The page is pulled in and comes back printed.'],
  briefcase: ['Briefcase', 'The flap lifts with its latch and snaps shut.'],
  shop: ['Shop', 'The awning rolls up and drops open again.'],
  trend: ['Trend', 'The line climbs in three moves, and the arrow points on.'],
  video: ['Video camera', 'The red dot lights up. It is recording.'],
  smartphone: ['Smartphone', 'Two short buzzes shake the phone.'],
  receipt: ['Receipt', 'The lower half is torn off and put back.'],
  box: ['Box', 'The lid jumps up and lands, and the air puffs out.'],
  piggy: ['Piggy bank', 'A coin drops in, and the pig blinks.'],
  map: ['Map', 'The map folds up and snaps open.'],
  megaphone: ['Megaphone', 'It takes a breath and calls out.'],
  power: ['Power', 'The switch goes down, and the light runs around the ring.'],
  restart: ['Restart', 'The line is taken back to its start and runs its whole way again.'],
  paw: ['Paw', 'The toes come down one after the other.'],
  qr: ['QR code', 'A line scans the tiles, and the frame says it is read.'],
  compass: ['Compass', 'The needle spins and swings in on its mark.'],
  paperclip: ['Paperclip', 'The clip snaps onto a sheet.'],
  hourglass: ['Hourglass', 'The sand runs out, and the glass is turned over.'],
  flag: ['Flag', 'The flag is hoisted and waves once.'],
  car: ['Car', 'The car bobs on its wheels and flashes its lights.'],
  read: ['Read', 'The first tick says sent, the second one says read.'],
  sort: ['Sort', 'Both arrows run out at one end and come back in at the other.'],
  reply: ['Reply', 'The arrow is pulled back along its tail and shoots out again.'],
  tap: ['Tap', 'The cursor clicks once, and the lines burst out.'],
  calculator: ['Calculator', 'Three keys go down, and the answer runs into the display.'],
  cloudUpload: ['Cloud upload', 'The cloud swallows the arrow, and the next one is ready.'],
  swatches: ['Colors', 'The color cards close and fan out again.'],
  live: ['Live', 'The dot sounds once, and the rings run outwards.'],
  gamepad: ['Game', 'A step to the left, and a jump.'],
  speedometer: ['Speed', 'The needle shoots to the red end, trembles and falls back.'],
  ticket: ['Ticket', 'A hole is punched, and the little chip falls out.'],
  fullscreen: ['Full screen', 'The four corners are pulled together and spring outwards.'],
  layers: ['Layers', 'The sheets are lifted apart and dropped one after the other.'],
  battery: ['Battery', 'The bars fill up one by one until it is full.'],
  bug: ['Bug', 'The bug scurries a few steps, stops and feels around.'],
  coffee: ['Coffee', 'The cup is set down, and new steam rises.'],
  chef: ['Kitchen', 'A burst of steam lifts the hat.'],
  umbrella: ['Umbrella', 'The umbrella closes and snaps open.'],
  music: ['Music', 'Two notes come down, and each one sounds.'],
  tv: ['TV', 'The screen fills with snow until the second knob is pressed.'],
  server: ['Server', 'One unit is pushed home, and the lights come on.'],
  wand: ['Magic', 'One flick of the wand, and sparks fly.'],
  pie: ['Pie chart', 'The slice pops out and is put back.'],
  pill: ['Medicine', 'The capsule opens, a few grains fall, and it snaps shut.'],
  pause: ['Pause', 'The two bars run, brake and lean over their own feet.'],
  keyboard: ['Keyboard', 'The space bar is struck, and the keys jump.'],
  bluetooth: ['Bluetooth', 'A dot from each side snaps on.'],
  monitor: ['Monitor', 'A ball drifts across the screen and hits the corner.'],
  mouse: ['Mouse', 'The wheel turns three notches and springs back.'],
  rain: ['Rain', 'The cloud is wrung out, and new drops form.'],
  snowflake: ['Snowflake', 'It shrinks to a seed, and the crystal shoots out.'],
  wind: ['Wind', 'One gust sweeps the lines away, and the next ones blow in.'],
  temperature: ['Temperature', 'The mercury sinks, shoots up and knocks against the top.'],
  safe: ['Safe', 'The wheel is spun once, and two bolts shoot home.'],
  crown: ['Crown', 'The pearls leap off their points and drop back on.'],
  atom: ['Atom', 'The core gives a kick, and an electron races around it.'],
  testTube: ['Test tube', 'A shake, and it fizzes over.'],
  stethoscope: ['Stethoscope', 'It hears one heartbeat, strong and weak.'],
  syringe: ['Syringe', 'The plunger is pushed in, and the needle squirts.'],
  plug: ['Plug', 'The plug is pushed in, and it sparks.'],
  usb: ['USB', 'It is pushed into its port, and the arms swing on.'],
  flashlight: ['Flashlight', 'The button slides up, and the beam comes on.'],
  siren: ['Siren', 'The lamp turns twice, and its light passes from ray to ray.'],
  bus: ['Bus', 'The wiper takes the rain off the windscreen.'],
  bicycle: ['Bicycle', 'The rider does one wheelie.'],
  suitcase: ['Suitcase', 'The handle is pulled out and pushed home.'],
  basketball: ['Basketball', 'The ball is dribbled once and bounces out.'],
  speaker: ['Speaker', 'One thump of the bass, and the box hops.'],
  undo: ['Undo', 'The arrow swallows the last step and takes it back.'],
  redo: ['Redo', 'The arrow shoots the next step out.'],
  zoomIn: ['Zoom in', 'The plus swells until it fills the lens, and snaps back.'],
  swap: ['Swap', 'The two arrows change lanes and change back.'],
  block: ['Block', 'The bar falls like a barrier and bounces.'],
  fingerprint: ['Fingerprint', 'A finger is laid on, and the lines light up from the inside.'],
  task: ['Task', 'The clip opens and snaps onto the board.'],
  inbox: ['Inbox', 'A letter drops into the tray, and the tray dips.'],
  edit: ['Edit', 'The pen scribbles a zigzag.'],
  skip: ['Skip', 'The arrow hops over the bar, and the next one lands.'],
  shuffle: ['Shuffle', 'The lines uncross and snap across each other again.'],
  dislike: ['Dislike', 'The thumb knocks twice.'],
  gps: ['My location', 'The dot sends out one ping, and the marks jump.'],
  messages: ['Messages', 'The two bubbles take turns.'],
  stopwatch: ['Stopwatch', 'The button is pressed, and the hand runs around once.'],
  password: ['Password', 'Three dots are typed in, one by one.'],
  cube: ['Cube', 'The three sides drift apart and snap together again.'],
  openBook: ['Open book', 'A page is turned from the right to the left.'],
  boxing: ['Duel', 'The glove ducks and lands one uppercut.'],
  diploma: ['Certificate', 'The seal is lifted and pressed onto the sheet.'],
  support: ['Support', 'The answer hops up and drops onto the handset.'],
  drawers: ['Desk drawers', 'The upper drawer is pulled out and pushed shut.'],
  armchair: ['Armchair', 'A pillow drops into the seat, and the springs throw it out.'],
  sprout: ['Sprout', 'It ducks into the ground, shoots up and opens its leaves.'],
  floorplan: ['Floor plan', 'The walls are pushed over, and the rooms change their size.'],
  move: ['Move', 'The arrows shoot out one after the other, clockwise.'],
  function: ['Function', 'The x is wiped off and written again in two strokes.'],
  bank: ['Bank', 'The roof sinks in, and the pillars push it up again.'],
  puzzle: ['Puzzle', 'Another piece comes from the left and clicks into the gap.'],
  hammer: ['Hammer', 'One blow drives a nail in.'],
  terminal: ['Terminal', 'The line scrolls away, and a new prompt comes in from below.'],
  stop: ['Stop', 'The bars of the music dance, then all drop flat at once.'],
  fork: ['Fork', 'One dot splits into two, and the line follows.'],
  pullRequest: ['Pull request', 'The arrow leans over and knocks at the other line.'],
  commit: ['Commit', 'The bead slides along the line and clicks into the middle.'],
  branch: ['Branch', 'A branch grows out of the line, and a dot pops out at its end.'],
  repeat: ['Repeat', 'One arrow runs off, the other chases it around and bumps into it.'],
  cpu: ['AI chip', 'The pins are pulled in, the core beats, and they shoot out.'],
  cloud: ['Cloud', 'The cloud moves over, and the sun looks out.'],
  workflow: ['Workflow', 'The first box pushes, and the push arrives at the second one.'],
  balancer: ['Load balancer', 'It tips to the left, to the right and comes to rest.'],
  queue: ['Queue', 'The first one goes to the end of the line, and the others move up.'],
  replica: ['Replica', 'The plus is pressed, and a copy slides out from behind.'],
  cdn: ['CDN', 'One dot tells the next, once around.'],
  router: ['Gateway', 'The antennas hang down, snap up, and the waves are back.'],
  storage: ['Storage', 'The lamps jump one after the other, then the lid snaps down.'],
  flask: ['Flask', 'It is swung to and fro, and the liquid washes up the wall.'],
  grip: ['Drag handle', 'Two fingers pinch the dots, lift them and let them drop.'],
}
const $ = id => document.getElementById(id)
const { tools, panel, grid } = { tools: $('tools'), panel: $('panel'), grid: $('grid') }
const KEY = 'freeicons-foley-test-4'
const saved = (() => {
  try { return JSON.parse(localStorage.getItem(KEY)) ?? {} } catch { return {} }
})()
const results = Object.fromEntries(Object.keys(about).map(id => [id, { clip: 0, ...saved.results?.[id] }]))
let clicks = saved.clicks ?? { on: 0, off: 0 }
let current = 'bell'
let on = true
const switched = {} // icons that are in their second state
// Decoding works before the first click, playing does not.
const ctx = new AudioContext({ latencyHint: 'interactive' })
const buffers = new Map()

const buttons = () => grid.querySelectorAll('button')
const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify({ results, clicks })) } catch {}
}
const count = () => {
  $('count').textContent = `Clicks with sound: ${clicks.on}. Without: ${clicks.off}. Aim for 30 of each.`
}

for (const clip of Object.values(DATA).flatMap(icon => icon.clips).flatMap(clip => [clip, clip.back ?? []].flat())) {
  const bytes = Uint8Array.from(atob(clip.wav), c => c.charCodeAt(0))
  ctx.decodeAudioData(bytes.buffer).then(buffer => buffers.set(clip, buffer))
}

$('sound').onclick = () => {
  on = !on
  $('sound').setAttribute('aria-pressed', on)
  $('sound').textContent = on ? 'Sound is on' : 'Sound is off'
  on ? ctx.resume() : ctx.suspend()
}

function fire(id) {
  const button = grid.querySelector(`[data-icon="${id}"]`)
  const clip = DATA[id].clips[results[id].clip]
  const back = switched[id]
  if (states[id]) {
    switched[id] = !back
    button.setAttribute('aria-pressed', !back)
  }
  play(button.querySelector('svg'), (states[id]?.[back ? 1 : 0] ?? motions[id])(), {
    ...(on && { ctx, buffer: buffers.get(back ? clip.back : clip) }),
    stay: id in states,
    flash: tools.elements.flash.checked && button.querySelector('.flash'),
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
  })
  clicks[on ? 'on' : 'off']++
  count()
  save()
}

function select(id) {
  current = id
  for (const button of buttons()) button.setAttribute('aria-current', button.dataset.icon === id)
  const [title, text] = about[id]
  $('title').textContent = title
  $('about').textContent = text
  $('clips').replaceChildren(...DATA[id].clips.map((clip, i) => {
    const label = document.createElement('label')
    label.innerHTML = '<input type="radio" name="clip"><b></b>'
    label.querySelector('input').value = i
    label.querySelector('b').textContent = `Recording ${clip.id.slice(1)}`
    return label
  }))
  const { clip, motion = '', sound = '', note = '' } = results[id]
  panel.elements.clip.value = String(clip)
  for (const [name, value] of Object.entries({ motion, sound })) for (const input of panel.elements[name]) input.checked = input.value === value
  panel.elements.note.value = note
}

function render() {
  const style = tools.elements.style.value
  grid.style.setProperty('--size', `${tools.elements.size.value}px`)
  for (const button of buttons()) {
    const id = button.dataset.icon
    button.querySelector('.icon').innerHTML = DATA[id].art[style]
    if (switched[id]) hold(button.querySelector('svg'), states[id][0]())
  }
}

for (const [id, [title]] of Object.entries(about)) {
  const heading = { toggleState: 'Two states: one click there, one click back', bell: 'One motion per click' }[id]
  if (heading) grid.append(Object.assign(document.createElement('h2'), { textContent: heading }))
  const button = document.createElement('button')
  button.type = 'button'
  button.dataset.icon = id
  if (states[id]) button.setAttribute('aria-pressed', false)
  button.innerHTML = '<span class="icon"></span><span class="name"></span><span class="flash"></span>'
  button.querySelector('.name').textContent = title
  button.onclick = () => {
    if (current !== id) select(id)
    fire(id)
  }
  // The audio needs about 100 ms to wake up. Pressing starts that, before the click arrives.
  button.onpointerdown = () => { if (on) ctx.resume() } // returning false would block the focus
  grid.append(button)
}
tools.onchange = render
tools.onsubmit = panel.onsubmit = event => event.preventDefault()
panel.oninput = ({ target }) => {
  results[current][target.name] = target.name === 'clip' ? Number(target.value) : target.value
  if (target.name === 'clip') fire(current)
  save()
}

$('copy').onclick = async () => {
  const lines = Object.entries(results).map(([id, r]) => {
    const clip = DATA[id].clips[r.clip]
    return `${about[id][0]}: recording ${clip.id.slice(1)}, motion ${r.motion ?? 'not rated'}, sound ${r.sound ?? 'not rated'}${r.note ? `, note: ${r.note}` : ''}`
  })
  const text = [...lines, `Clicks with sound ${clicks.on}, without ${clicks.off}`, navigator.userAgent].join('\n')
  try {
    await navigator.clipboard.writeText(text)
    $('copy').textContent = 'Copied'
    setTimeout(() => ($('copy').textContent = 'Copy my results'), 2000)
  } catch {
    // Browsers refuse the clipboard on plain http, for example on a phone in the same network.
    $('out').hidden = false
    $('out').value = text
    $('out').select()
  }
}

render()
select(current)
count()

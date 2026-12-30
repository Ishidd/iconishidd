import { registerRootComponent } from 'expo'
import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, PixelRatio, Pressable, Text, View } from 'react-native'
import { IconPressable, sound } from 'iconishidd/native'
import { BellIcon } from 'iconishidd/native/bell'
import { LockToggleIcon } from 'iconishidd/native/lock-toggle'
import { counts } from './clock'
import { pose, resume } from './node_modules/iconishidd/dist/native/motion.js'
import icons from './icons.generated'

const reduced = AccessibilityInfo.isReduceMotionEnabled
const px = n => n / PixelRatio.get()
const socket = new WebSocket('ws://127.0.0.1:8293')
function hasAudio() {
  try {
    return Boolean(require('expo-audio').createAudioPlayer)
  } catch {
    return false
  }
}
const send = message => socket.send(JSON.stringify(message))
const ready = () => requestAnimationFrame(() => requestAnimationFrame(() => send('ready')))

const styles = ['outline', 'solid', 'tonal']
function Sheet({ cells, step, moving, before }) {
  const refs = useRef([])
  const [on, set] = useState(step === 'on' || step === 'back' ? true : undefined)
  useEffect(() => {
    if (moving) {
      for (const ref of refs.current) ref.play()
      if (step === 'back') return set(false)
    }
    ready()
  }, [moving])
  useEffect(() => {
    if (moving && step === 'back' && on === false) ready()
  }, [moving, on])
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', width: px(1008) }}>
    {cells.map(([index, variant], i) => {
      const [Icon] = icons[index]
      return <View key={i} style={{ width: px(112), height: px(112), padding: px(24) }}>
        <Icon variant={before > 0 ? styles[(styles.indexOf(variant) + before) % 3] : variant} on={on} color={before === 'color' ? 'red' : '#1c274c'} size={px(64)} ref={r => { refs.current[i] = r }} />
      </View>
    })}
  </View>
}

function interrupted() {
  const frames = [{ t: 0, e: 'linear' }, { t: 150 }, { t: 200, r: 0 }]
  const previous = { part: [{ t: 0, r: 198, o: 0.4, d: 0.7 }] }
  const blend = resume(previous, 0, { tracks: { part: frames } }).part
  const turn = r => resume(previous, 0, { step: 60, tracks: { part: [...frames, { t: 500, r }] } }).part[0].r
  return [blend.length, blend[1].t, blend[0].o, blend[0].d, pose(blend, 100).r, turn(60), turn(-60)]
}

function Buttons() {
  const [on, set] = useState(false)
  const ref = useRef()
  useEffect(() => { ready() }, [])
  const size = px(96)
  const style = { width: px(320), height: size }
  return <View>
    <Pressable style={style} onPress={() => counts.presses++}><BellIcon size={size} accessibilityLabel="Bell" /></Pressable>
    <IconPressable style={style} onPress={() => set(!on)}><LockToggleIcon size={size} on={on} /></IconPressable>
    <LockToggleIcon size={size} />
    <Pressable style={style} onPress={() => set(!on)}><Text>Change</Text></Pressable>
    <Pressable style={style} onPress={() => ref.current.play()}><Text>Play</Text></Pressable>
    <BellIcon size={size} ref={ref} />
    <IconPressable style={style} disabled><BellIcon size={size} /></IconPressable>
  </View>
}

function App() {
  const [sheet, show] = useState(null)
  useEffect(() => {
    socket.onmessage = async event => {
      const command = JSON.parse(event.data)
      if (command === 'interrupt') return send(interrupted())
      if (command === 'remove') {
        show(null)
        return ready()
      }
      if (command === 'change') {
        show(previous => ({ ...previous, before: undefined }))
        return ready()
      }
      if (command === 'animate') return show(previous => ({ ...previous, moving: true }))
      if (command === 'counts') return send({ ...counts, enabled: sound.enabled, reduced: await reduced(), audio: hasAudio() })
      if (command === 'on' || command === 'off') {
        sound[command]()
        return send(sound.enabled)
      }
      globalThis.freeze = Boolean(command.cells)
      AccessibilityInfo.isReduceMotionEnabled = command.late ? () => new Promise(answer => setTimeout(answer, 2000, false)) : reduced
      show(command)
    }
    if (socket.readyState === 1) send('connected')
    else socket.onopen = () => send('connected')
  }, [])
  return <View style={{ flex: 1, backgroundColor: 'white', paddingTop: px(400) }}>
    <View style={{ width: px(8), height: px(4), backgroundColor: '#ff00ff' }} />
    {sheet && (sheet.cells ? <Sheet key={sheet.id} {...sheet} /> : <Buttons key={sheet.id} />)}
  </View>
}

registerRootComponent(App)

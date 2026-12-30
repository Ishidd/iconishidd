import { AppState } from 'react-native'

let enabled = false
const active = new Set()

export const sound = {
  on() {
    enabled = true
  },
  off() {
    enabled = false
    for (const stop of active) stop()
  },
  get enabled() {
    return enabled
  },
}

export function prepareSound(asset) {
  if (!enabled) return
  // Metro treats a require directly inside try as optional.
  let player
  try {
    const { createAudioPlayer } = require('expo-audio')
    player = createAudioPlayer(asset())
  } catch {
    return
  }
  let start
  let duration
  let started = false
  const stop = () => {
    if (!active.delete(stop)) return
    clearTimeout(timeout)
    subscription.remove()
    // remove() would leave the native player alive, and a sound that plays would go on.
    player.release()
  }
  const ready = async status => {
    if (!active.has(stop)) return
    if (status.didJustFinish || status.error) return stop()
    if (start === undefined || started || !status.isLoaded) return
    started = true
    const offset = (performance.now() - start) / 1000
    if (offset >= status.duration || offset * 1000 >= duration) return stop()
    try {
      player.volume = 0.8
      await player.seekTo(offset, 0, 0)
      if (!active.has(stop)) return
      if (performance.now() - start >= duration || AppState.currentState !== 'active') return stop()
      player.play()
    } catch {
      stop()
    }
  }
  let timeout = setTimeout(stop, 3000)
  const subscription = player.addListener('playbackStatusUpdate', ready)
  active.add(stop)
  return {
    stop,
    play(at, total) {
      if (!active.has(stop)) return false
      start = at
      duration = total
      clearTimeout(timeout)
      timeout = setTimeout(stop, total + 2000)
      ready(player.currentStatus)
      return true
    },
  }
}

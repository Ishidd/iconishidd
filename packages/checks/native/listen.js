import { createAudioPlayer as create } from 'expo-audio'
import { counts } from './clock'

// Observe the real native player, including its confirmation of playback.
export function createAudioPlayer(source) {
  counts.loads++
  const start = performance.now()
  const player = create(source)
  let motionStart
  let confirmed = false
  player.addListener('playbackStatusUpdate', status => {
    counts.status = [status.playbackState, Math.round(performance.now() - start), status.duration, status.error]
    if (status.playing && !confirmed) {
      confirmed = true
      counts.playing++
      counts.playMs.push(Math.round(performance.now() - motionStart))
    }
  })
  return {
    get currentStatus() { return player.currentStatus },
    set volume(value) { player.volume = value },
    addListener: (...args) => player.addListener(...args),
    release() {
      counts.removed++
      player.release()
    },
    seekTo(...args) {
      motionStart = counts.motionStart
      counts.offsets.push(args[0])
      return player.seekTo(...args)
    },
    play() {
      player.play()
      counts.starts++
    },
  }
}

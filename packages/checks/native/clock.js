import Animated, { withTiming as animate } from 'react-native-reanimated'
export * from 'react-native-reanimated'
export default Animated

export const counts = { loads: 0, removed: 0, starts: 0, playing: 0, offsets: [], playMs: [], durations: [], presses: 0 }
export function withTiming(end, config) {
  if (globalThis.freeze) return end * 0.4
  counts.motionStart = performance.now()
  counts.durations.push(config.duration)
  return animate(end, config)
}

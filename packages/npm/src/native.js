import { createContext, createElement as h, forwardRef, useContext, useId, useImperativeHandle, useLayoutEffect, useMemo, useRef } from 'react'
import { AccessibilityInfo, Pressable, View } from 'react-native'
import Svg, { G, Path, Circle, Rect, Ellipse, ClipPath, Mask } from 'react-native-svg'
import Animated, { Easing, ReduceMotion, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated'
import { matrix, pose, resume } from './motion.js'
import { prepareSound } from './audio.js'
export { sound } from './audio.js'

const elements = { g: G, path: Path, circle: Circle, rect: Rect, ellipse: Ellipse, clipPath: ClipPath, mask: Mask }
const animated = { g: Animated.createAnimatedComponent(G), path: Animated.createAnimatedComponent(Path),
  circle: Animated.createAnimatedComponent(Circle), rect: Animated.createAnimatedComponent(Rect) }

function attributes(node, tracks, time) {
  'worklet'
  const { part, origin, dash, unit } = node
  const props = {}
  if (part) {
    const frame = time < 0 ? {} : pose(tracks[part], time)
    props.matrix = matrix(frame, origin)
    props.opacity = frame.o ?? Number(node.props.opacity ?? 1)
  }
  if (dash) props.strokeDashoffset = time < 0 ? 0 : pose(tracks[dash], time).d * unit
  return props
}

function Part({ node, props, children, tracks, time, initial }) {
  const animatedProps = useAnimatedProps(() => attributes(node, tracks.value, time.value))
  // The initial render of react-native-svg reads transform. Its native views take matrix.
  const { matrix: transform, ...rest } = attributes(node, initial.tracks, initial.time)
  return h(animated[node.tag], { ...props, ...rest, transform, animatedProps }, children)
}

function draw(nodes, id, color, clock) {
  return nodes.map((node, key) => {
    const props = { ...node.props }
    for (const name of ['fill', 'stroke']) if (props[name] === 'currentColor') props[name] = color
    if (props.id) props.id = id + props.id
    for (const name of ['mask', 'clipPath']) if (props[name]) props[name] = props[name].replace('#', '#' + id)
    const children = node.children && draw(node.children, id, color, clock)
    if (node.part || node.dash) return h(Part, { key, node, props, ...clock }, children)
    return h(elements[node.tag], { key, ...props }, children)
  })
}

const Group = createContext(null)

export const IconPressable = forwardRef(function IconPressable({ onPress, onPressIn, ...props }, ref) {
  const icons = useMemo(() => new Set(), [])
  function warm(event) {
    for (const icon of icons) icon.warm()
    onPressIn?.(event)
  }
  function press(event) {
    for (const icon of icons) icon.play()
    onPress?.(event)
  }
  return h(Group.Provider, { value: icons }, h(Pressable, { ...props, ref, onPressIn: warm, onPress: press }))
})

// Observe a tap without becoming the responder. A surrounding Pressable still gets its press.
function touches(play, warm, cancel, size) {
  let start
  const moved = event => Math.hypot(event.pageX - start.pageX, event.pageY - start.pageY) > 10
  return {
    onTouchStart({ nativeEvent }) {
      start = nativeEvent.touches.length === 1 ? nativeEvent : null
      if (start) warm()
      else cancel()
    },
    onTouchMove({ nativeEvent }) {
      if (start && moved(nativeEvent)) {
        start = null
        cancel()
      }
    },
    onTouchCancel() {
      cancel()
      start = null
    },
    onTouchEnd({ nativeEvent }) {
      const { locationX, locationY, identifier } = nativeEvent
      if (start && start.identifier === identifier && !moved(nativeEvent) &&
          locationX >= 0 && locationX < size && locationY >= 0 && locationY < size) play()
      else cancel()
      start = null
    },
  }
}

export function create(name, { art, motions, sounds }) {
  const toggle = motions.length === 2
  const Icon = forwardRef(function Icon({ variant = 'solid', size = 24, color = 'black', on, accessibilityLabel }, ref) {
    const id = useId().replace(/\W/g, '_') + '-'
    const group = useContext(Group)
    const reduced = useRef(useReducedMotion())
    const state = useRef({ on: Boolean(on), pressed: -Infinity })
    const initial = useRef({ tracks: motions[0].tracks, time: on && toggle ? motions[0].total : -1 }).current
    const tracks = useSharedValue(initial.tracks)
    const time = useSharedValue(initial.time)
    const opacity = useSharedValue(1)
    const fade = useAnimatedStyle(() => ({ opacity: opacity.value }))

    function cancel() {
      state.current.pending?.stop()
      state.current.pending = undefined
    }

    function warm() {
      cancel()
      state.current.pending = prepareSound(sounds[toggle && state.current.on ? 1 : 0])
    }

    function fire(loud) {
      const start = performance.now()
      const current = state.current
      const index = toggle && current.on ? 1 : 0
      const motion = motions[index]
      const elapsed = time.value
      const busy = elapsed >= 0 && elapsed < current.duration
      current.on = toggle && !current.on
      current.duration = motion.total
      tracks.value = busy && !reduced.current ? resume(tracks.value, elapsed, motion) : motion.tracks
      if (reduced.current) {
        time.value = toggle ? motion.total : -1
        opacity.value = 0.5
        opacity.value = withTiming(1, { duration: 300, easing: Easing.linear, reduceMotion: ReduceMotion.Never })
      } else {
        opacity.value = 1
        time.value = 0
        time.value = withTiming(motion.total, { duration: motion.total, easing: Easing.linear, reduceMotion: ReduceMotion.Never })
      }
      current.stop?.()
      let player = current.pending
      current.pending = undefined
      if (!loud) player?.stop()
      else if (!player?.play(start, motion.total)) {
        player = prepareSound(sounds[index])
        player?.play(start, motion.total)
      }
      current.stop = loud ? player?.stop : undefined
    }

    function play() {
      if (!toggle || on === undefined) fire(true)
      else state.current.pressed = performance.now()
    }

    useImperativeHandle(ref, () => ({ play }), [on])
    useLayoutEffect(() => {
      // Reanimated reads the setting only once, when the app starts. Ask again, a change that comes before the answer wins.
      let waiting = true
      const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', value => {
        waiting = false
        reduced.current = value
      })
      AccessibilityInfo.isReduceMotionEnabled().then(value => { if (waiting) reduced.current = value }, () => {})
      return () => {
        waiting = false
        subscription.remove()
        cancel()
        state.current.stop?.()
      }
    }, [])
    useLayoutEffect(() => {
      const icon = { play, warm }
      group?.add(icon)
      return () => { group?.delete(icon) }
    }, [group, on])
    useLayoutEffect(() => {
      const current = state.current
      if (toggle && on !== undefined && current.on !== on) {
        fire(performance.now() - current.pressed < 1000)
        current.pressed = -Infinity
      }
    }, [on])

    const events = useMemo(() => group ? {} : touches(play, warm, cancel, size), [group, on, size])
    const children = useMemo(() => draw(art[variant], id, color, { tracks, time, initial }), [variant, color, id])
    const pad = size / 2
    return h(View, {
      ...events, style: { width: size, height: size },
      accessible: Boolean(accessibilityLabel), accessibilityLabel, accessibilityRole: 'image',
      importantForAccessibility: accessibilityLabel ? 'yes' : 'no-hide-descendants',
      accessibilityElementsHidden: !accessibilityLabel,
    }, h(Animated.View, { pointerEvents: 'none', style: [{ position: 'absolute', left: -pad, top: -pad }, fade] },
      // A new style is drawn from scratch. react-native-svg keeps old colors on shapes that are used again.
      h(Svg, { key: variant, width: size * 2, height: size * 2, viewBox: '-12 -12 48 48', fill: 'none' }, children)))
  })
  Icon.displayName = name
  return Icon
}

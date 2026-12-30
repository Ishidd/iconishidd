# iconishidd

264 animated icons with sound, in three styles: outline, solid and tonal.
An icon plays when somebody presses it, or the button around it.
Sound is off until you turn it on.

**[See and hear all icons](https://iconishidd.vercel.app)**

```sh
npm install iconishidd
```

This package is for React, React Native, Vue and plain JavaScript.

## React

```jsx
import { useState } from 'react'
import { BellIcon, LockToggleIcon } from 'iconishidd/react'

export function Example() {
  const [locked, setLocked] = useState(false)
  return (
    <>
      <button>
        <BellIcon variant="outline" size={20} /> Notifications
      </button>

      <button onClick={() => setLocked(!locked)}>
        <LockToggleIcon on={locked} />
      </button>
    </>
  )
}
```

React 18 or newer.
The icons can be used in server components.
A component with `useState`, like this one, needs `'use client'` there.

## React Native

Tested with Expo 58, React Native 0.88.2, `react-native-svg` 15.16.0, `react-native-reanimated` 4.7.1, `react-native-worklets` 0.13.3 and `expo-audio` 58.0.12.
Use these versions or newer ones.
npm does not warn about older ones, because web apps may have them.

Install the drawing and motion packages for your React Native version.
In Expo, run:

```sh
npx expo install react-native-svg react-native-reanimated react-native-worklets
```

For sound, also run `npx expo install expo-audio`.
Without it the icons stay silent.
By default Expo Audio also adds the permission to use the microphone and to play in the background.
The icons need neither.
If your app does not need them either, replace `"expo-audio"` under `plugins` in `app.json` with this:

```json
["expo-audio", {
  "recordAudioAndroid": false,
  "microphonePermission": false,
  "enableBackgroundPlayback": false
}]
```

In a bare app, follow the [Reanimated setup](https://docs.swmansion.com/react-native-reanimated/docs/fundamentals/getting-started/) and [Expo Audio setup](https://docs.expo.dev/versions/latest/sdk/audio/).
Rebuild your app after adding native modules.

```jsx
import { useState } from 'react'
import { IconPressable, sound } from 'iconishidd/native'
import { BellIcon } from 'iconishidd/native/bell'
import { LockToggleIcon } from 'iconishidd/native/lock-toggle'

sound.on()

export function Example() {
  const [locked, setLocked] = useState(false)
  return (
    <>
      <BellIcon variant="solid" size={24} color="#1c274c" accessibilityLabel="Notifications" />

      <IconPressable onPress={() => setLocked(!locked)} accessibilityLabel="Lock">
        <LockToggleIcon on={locked} />
      </IconPressable>
    </>
  )
}
```

Import each icon by its own path so Metro includes only that icon and its MP3 files.
A tap on the icon also reaches a regular surrounding `Pressable`.
Use `IconPressable` to play the icons inside it when someone presses anywhere on the button.
You can also pass a React ref to an icon and call `ref.current.play()`.
For a controlled toggle, change `on` in the same action.
Changes without a press are silent.

With sound enabled, a touch starts loading the sound.
Only a press can play it.
If loading takes time, playback skips ahead to follow the motion.
On a slow device the first sound after the app starts can be missing.

Native sizes are numbers.
The default color is black.
Give the icon an `accessibilityLabel` to let a screen reader announce it.
Use `sound.on()`, `sound.off()` and `sound.enabled` from `iconishidd/native`.
Tested on Android with Expo Go 58.
Not tested on iPhone.

## Vue

```vue
<script setup>
import { ref } from 'vue'
import { BellIcon, LockToggleIcon } from 'iconishidd/vue'

const locked = ref(false)
</script>

<template>
  <button><BellIcon variant="outline" :size="20" /> Notifications</button>
  <button @click="locked = !locked"><LockToggleIcon :on="locked" /></button>
</template>
```

Vue 3.5 or newer.

## Plain JavaScript

```js
import { icon, bellIcon, lockToggleIcon } from 'iconishidd'

icon(document.querySelector('#bell'), bellIcon, { variant: 'outline', size: 20 })

const lock = icon(document.querySelector('#lock'), lockToggleIcon, { on: false })
lock.on = true
lock.remove()
```

`icon()` puts the icon at the end of the element.

## Sound

```js
import { sound } from 'iconishidd' // also in iconishidd/react and iconishidd/vue

sound.on()
sound.off()
sound.enabled
```

Each icon has its own sound.
Web apps load it on first use.
No sound loads while sound is off.
Browsers allow sound only after a press, and the icons take care of that.

## Web options

| Name | Values | Default |
|---|---|---|
| `variant` | `outline`, `solid`, `tonal` | `solid` |
| `size` | a number, or a text such as `1em` | `24` |
| `on` | `true`, `false`, only for icons whose name ends in `Toggle` | the icon keeps its own state |

React and Vue pass everything else on to the `svg`, for example a class.
The icons take the color of the text around them.

## Good to know on the web

- Put an icon into a `button`, so that it can be used with a keyboard.
- An icon is hidden from screen readers. When there is no text beside it, name the button: `<button aria-label="Notifications">`.
- When the visitor asked for less motion, an icon only fades.
- An app contains only the icons that it uses. On the web one icon with the player is about 6 kB compressed.
- With a strict content security policy, allow `style-src-attr 'unsafe-inline'`. The icons use style attributes.

## License

The code is under MIT. The icons are under CC BY 4.0, also for commercial products, when you show this line, for example on a page with credits:

> Icons by iconishidd (https://iconishidd.vercel.app), based on Solar by 480 Design (https://github.com/480-Design/Solar-Icon-Set), CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/)

See `LICENSE`, `LICENSE-ICONS` and `LICENSE-THIRD-PARTY`.

# iconishidd

264 animated icons with sound, in three styles: outline, solid and tonal.
An icon plays when somebody presses it, or the button around it.
Sound is off until you turn it on.

**[See and hear all icons](https://iconishidd.vercel.app)**

```sh
npm install iconishidd
```

This package is for React, Vue and plain JavaScript.

## React

```jsx
import { BellIcon, LockToggleIcon } from 'iconishidd/react'

<button>
  <BellIcon variant="outline" size={20} /> Notifications
</button>

<button onClick={() => setLocked(!locked)}>
  <LockToggleIcon on={locked} />
</button>
```

React 18 or newer. The icons can be used in server components.

## Vue

```vue
<script setup>
import { BellIcon, LockToggleIcon } from 'iconishidd/vue'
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

Each icon has its own sound. It is loaded when it is needed for the first time, and never while sound is off.
Browsers allow sound only after a press, and the icons take care of that.

## Options

| Name | Values | Default |
|---|---|---|
| `variant` | `outline`, `solid`, `tonal` | `solid` |
| `size` | a number, or a text such as `1em` | `24` |
| `on` | `true`, `false`, only for icons whose name ends in `Toggle` | the icon keeps its own state |

React and Vue pass everything else on to the `svg`, for example a class.
The icons take the color of the text around them.

## Good to know

- Put an icon into a `button`, so that it can be used with a keyboard.
- An icon is hidden from screen readers. When there is no text beside it, name the button: `<button aria-label="Notifications">`.
- When the visitor asked for less motion, an icon only fades.
- An app contains only the icons that it uses. One icon with the player is about 6 kB compressed.
- With a strict content security policy, allow `style-src-attr 'unsafe-inline'`. The icons use style attributes.

## License

The code is under MIT. The icons are under CC BY 4.0, also for commercial products, when you show this line, for example on a page with credits:

> Icons by iconishidd (https://iconishidd.vercel.app), based on Solar by 480 Design (https://github.com/480-Design/Solar-Icon-Set), CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/)

See `LICENSE`, `LICENSE-ICONS` and `LICENSE-THIRD-PARTY`.

import { createRef } from 'react'
import { IconPressable, sound, type IconHandle } from 'iconishidd/native'
import { BellIcon } from 'iconishidd/native/bell'
import { LockToggleIcon } from 'iconishidd/native/lock-toggle'

const ref = createRef<IconHandle>()
const icons = <IconPressable onPress={() => sound.enabled ? sound.off() : sound.on()}>
  <BellIcon variant="outline" accessibilityLabel="Notify" color="red" size={32} ref={ref} />
  <LockToggleIcon variant="tonal" on={false} />
  <LockToggleIcon />
</IconPressable>
ref.current?.play()

// @ts-expect-error Only toggles take on.
const wrong = <BellIcon on />
// @ts-expect-error Native sizes are numbers.
const size = <BellIcon size="24px" />
// @ts-expect-error The three styles have fixed names.
const style = <LockToggleIcon variant="line" />
// @ts-expect-error A controlled toggle expects a boolean.
const toggle = <LockToggleIcon on="yes" />
// @ts-expect-error Apps cannot set the getter.
sound.enabled = true

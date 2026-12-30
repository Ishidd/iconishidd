import { registerRootComponent } from 'expo'
import { BellIcon } from 'iconishidd/native/bell'
import { sound } from 'iconishidd/native'

sound.on()
registerRootComponent(() => <BellIcon />)

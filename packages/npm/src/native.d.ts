import type { ForwardRefExoticComponent, RefAttributes } from 'react'
import type { ColorValue, Pressable } from 'react-native'
import type { Variant } from '../core.js'
export type { Variant }
export { sound } from '../core.js'

export interface IconHandle {
  /** Press the icon. A controlled toggle still waits for its on prop. */
  play(): void
}

export interface IconProps {
  variant?: Variant
  size?: number
  color?: ColorValue
  accessibilityLabel?: string
}

export interface ToggleIconProps extends IconProps {
  on?: boolean
}

export type Icon = ForwardRefExoticComponent<IconProps & RefAttributes<IconHandle>>
export type ToggleIcon = ForwardRefExoticComponent<ToggleIconProps & RefAttributes<IconHandle>>
export const IconPressable: typeof Pressable

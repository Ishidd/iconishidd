import type { DefineComponent } from 'vue'
import type { Variant } from './core.js'
export { sound } from './core.js'
export type { Variant }

export interface IconProps {
  /** Default: solid */
  variant?: Variant
  /** Width and height. Default: 24 */
  size?: number | string
}

export interface ToggleIconProps extends IconProps {
  /** The state, from your app. Without it, every press changes the state. */
  on?: boolean
}

export type Icon = DefineComponent<IconProps>
export type ToggleIcon = DefineComponent<ToggleIconProps>

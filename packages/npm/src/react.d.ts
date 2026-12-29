import type { ForwardRefExoticComponent, RefAttributes, SVGProps } from 'react'
import type { Variant } from './core.js'
export { sound } from './core.js'
export type { Variant }

/** Everything that an svg element takes, for example className, style and aria-label. */
export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'ref' | 'children' | 'dangerouslySetInnerHTML'> {
  /** Default: solid */
  variant?: Variant
  /** Width and height. Default: 24 */
  size?: number | string
}

export interface ToggleIconProps extends IconProps {
  /** The state, from your app. Without it, every press changes the state. */
  on?: boolean
}

export type Icon = ForwardRefExoticComponent<IconProps & RefAttributes<SVGSVGElement>>
export type ToggleIcon = ForwardRefExoticComponent<ToggleIconProps & RefAttributes<SVGSVGElement>>

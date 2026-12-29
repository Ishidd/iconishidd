import type { Variant } from './core.js'
export { sound } from './core.js'
export type { Variant }

/** The drawing, the motion and the sound of one icon. Give it to `icon()`. */
export interface IconData {
  readonly art: Readonly<Record<Variant, string>>
  readonly motions: readonly object[]
  readonly sounds: readonly (() => Promise<{ default: string }>)[]
}

export interface IconOptions {
  /** Default: solid */
  variant?: Variant
  /** Width and height. Default: 24 */
  size?: number | string
  /** For icons with two states: the state at the start. From then on the icon follows `on` of the handle. Without it, every press changes the state. */
  on?: boolean
  /** What a screen reader says. Without it the icon is hidden from screen readers, which is right next to a text. */
  label?: string
}

export interface IconHandle {
  readonly svg: SVGSVGElement
  /** For icons with two states. Set it, and the icon moves to that state. */
  on: boolean
  remove(): void
}

/** Puts an icon at the end of an element. It plays when it is pressed, or the button around it. */
export function icon(target: Element, data: IconData, options?: IconOptions): IconHandle

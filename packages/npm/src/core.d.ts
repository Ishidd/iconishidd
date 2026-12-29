export type Variant = 'outline' | 'solid' | 'tonal'

/** Sound is off until the app calls `sound.on()`. It counts for all icons. */
export const sound: {
  on(): void
  off(): void
  readonly enabled: boolean
}

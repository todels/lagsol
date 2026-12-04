import { Color, SRGBColorSpace } from 'three'

/** The dusk: colour and strength of the window light, in the bake's units. Used for the baked light and for the window seen in reflections. */
export const DUSK = new Color().setRGB(0.77, 0.83, 0.95, SRGBColorSpace).multiplyScalar(3.7)

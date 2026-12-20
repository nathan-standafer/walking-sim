import { rect } from './builder.js'

// Pixel bounds of the vertical and horizontal signs in the shared display atlas.
export function label(i) {
  if (i < 24) return rect((i % 16) * 128 + 2, Math.floor(i / 16) * 768 + 2, 124, 764)
  return rect((i % 2) * 1024 + 3, 1536 + Math.floor((i - 24) / 2) * 128 + 2, 1018, 124)
}

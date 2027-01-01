import type { Box, Path } from '../comic/geometry.ts'
import type { Picture } from '../comic/types.ts'

/**
 * A drawn page is a flat list of these, in the order of painting. The screen (svg), the picture
 * files (canvas) and the PDF each know how to paint them, and nothing else, so all three show the same page.
 */
export type Mark =
  | { kind: 'path'; path: Path; fill?: string; stroke?: string; width?: number; dash?: [number, number] }
  | { kind: 'picture'; picture: Picture; box: Box; clip: Path | null }
  /** Marks that belong to one thing that can be picked up on the screen. */
  | { kind: 'group'; of: 'panel' | 'words'; id: string; marks: Mark[] }

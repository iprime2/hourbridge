/** Where the tour's card goes, given what it points at. Pure, so it is tested without a browser. */

export interface Box {
  top: number
  left: number
  width: number
  height: number
}

export interface Size {
  width: number
  height: number
}

export type CardPlacement =
  /** A fixed position (desktop): below or above the target, or centred when there is none. */
  | { mode: 'float'; top: number; left: number }
  /** Pinned to the top or bottom edge (phones), on the side away from the target. */
  | { mode: 'docked'; edge: 'top' | 'bottom' }

/** Below this width the card is docked to an edge instead of floating beside the target. */
export const DOCK_BELOW_WIDTH = 600
const GAP = 12
const MARGIN = 12

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value))

/**
 * Place the card next to the target: below it when it fits, else above, else (a target taller
 * than the room around it, like the whole grid) in the middle of the screen. Horizontally it lines
 * up with the target's centre and never leaves the screen. With no target it is centred.
 */
export function placeCard(target: Box | null, card: Size, viewport: Size): CardPlacement {
  if (viewport.width < DOCK_BELOW_WIDTH) {
    const lowerHalf = target !== null && target.top + target.height / 2 > viewport.height / 2
    return { mode: 'docked', edge: lowerHalf ? 'top' : 'bottom' }
  }
  const maxLeft = Math.max(MARGIN, viewport.width - card.width - MARGIN)
  const maxTop = Math.max(MARGIN, viewport.height - card.height - MARGIN)
  if (!target) {
    return { mode: 'float', top: clamp((viewport.height - card.height) / 2, MARGIN, maxTop), left: clamp((viewport.width - card.width) / 2, MARGIN, maxLeft) }
  }
  const left = clamp(target.left + target.width / 2 - card.width / 2, MARGIN, maxLeft)
  const below = target.top + target.height + GAP
  if (below + card.height <= viewport.height - MARGIN) return { mode: 'float', top: below, left }
  const above = target.top - GAP - card.height
  if (above >= MARGIN) return { mode: 'float', top: above, left }
  return { mode: 'float', top: clamp((viewport.height - card.height) / 2, MARGIN, maxTop), left }
}

/** The highlight around a target, a few pixels larger so the outline does not touch it. */
export function spotlightBox(target: Box, padding = 6): Box {
  return {
    top: target.top - padding,
    left: target.left - padding,
    width: target.width + padding * 2,
    height: target.height + padding * 2
  }
}

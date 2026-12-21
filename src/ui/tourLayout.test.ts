import { describe, expect, it } from 'vitest'
import { DOCK_BELOW_WIDTH, placeCard, spotlightBox } from '@ui/tourLayout'

const VIEW = { width: 1280, height: 800 }
const CARD = { width: 380, height: 200 }

describe('placeCard', () => {
  it('centres the card when there is nothing to point at', () => {
    expect(placeCard(null, CARD, VIEW)).toEqual({ mode: 'float', top: 300, left: 450 })
  })

  it('puts the card below a target near the top, lined up with its centre', () => {
    const toolbarButton = { top: 20, left: 1000, width: 160, height: 36 }
    expect(placeCard(toolbarButton, CARD, VIEW)).toEqual({ mode: 'float', top: 68, left: 888 })
  })

  it('puts the card above a target near the bottom', () => {
    const legend = { top: 760, left: 0, width: 1280, height: 30 }
    expect(placeCard(legend, CARD, VIEW)).toEqual({ mode: 'float', top: 548, left: 450 })
  })

  it('centres the card over a target with no room above or below (the whole grid)', () => {
    const grid = { top: 60, left: 0, width: 1280, height: 700 }
    expect(placeCard(grid, CARD, VIEW)).toEqual({ mode: 'float', top: 300, left: 450 })
  })

  it('never lets the card leave the screen sideways', () => {
    expect(placeCard({ top: 20, left: 1250, width: 20, height: 20 }, CARD, VIEW)).toMatchObject({ left: 888 })
    expect(placeCard({ top: 20, left: 0, width: 20, height: 20 }, CARD, VIEW)).toMatchObject({ left: 12 })
  })

  it('docks the card on phones, on the side away from the target', () => {
    const phone = { width: DOCK_BELOW_WIDTH - 210, height: 844 }
    expect(placeCard({ top: 100, left: 0, width: 390, height: 40 }, CARD, phone)).toEqual({ mode: 'docked', edge: 'bottom' })
    expect(placeCard({ top: 600, left: 0, width: 390, height: 200 }, CARD, phone)).toEqual({ mode: 'docked', edge: 'top' })
    expect(placeCard(null, CARD, phone)).toEqual({ mode: 'docked', edge: 'bottom' })
  })
})

describe('spotlightBox', () => {
  it('grows the target by the padding on every side', () => {
    expect(spotlightBox({ top: 10, left: 20, width: 100, height: 50 })).toEqual({ top: 4, left: 14, width: 112, height: 62 })
  })
})

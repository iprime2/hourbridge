/** @vitest-environment jsdom */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('@mobile/native', () => ({
  hapticSelection: vi.fn(),
  shareMeeting: vi.fn(async () => ''),
  shareTextFile: vi.fn(async () => undefined),
  syncStatusBar: vi.fn(),
  restoreStateFromNative: vi.fn(async () => undefined),
  mirrorStateToNative: vi.fn(() => () => undefined),
  isNative: vi.fn(() => false),
  prefersDark: vi.fn(() => false)
}))

import App from '@renderer/App'
import MobileApp from '@mobile/MobileApp'
import { HB_STORAGE_KEY, TOUR_STORAGE_KEY } from '@core/persistence'
import { DESKTOP_TOUR_STEPS, TOUCH_TOUR_STEPS } from '@ui/tourSteps'

const tour = () => screen.queryByRole('dialog', { name: /welcome to hourbridge|.+/i, hidden: false })
const tourDialog = () => screen.getByRole('dialog', { name: DESKTOP_TOUR_STEPS[0].title })

describe('the first-visit tour (desktop)', () => {
  beforeEach(() => {
    // A first visit: nothing stored, tour not seen (the shared setup marks it seen).
    localStorage.removeItem(HB_STORAGE_KEY)
    localStorage.removeItem(TOUR_STORAGE_KEY)
    window.location.hash = ''
  })

  it('opens by itself on a first visit, as a dialog with the focus in it', () => {
    render(<App />)
    const dialog = tourDialog()
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(within(dialog).getByText('Step 1 of ' + DESKTOP_TOUR_STEPS.length)).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: 'Show me around' })).toHaveFocus()
  })

  it('walks through every step, each pointing at something on the screen, and remembers it was seen', async () => {
    const user = userEvent.setup()
    render(<App />)
    // Every step's target exists in this layout: a renamed marker would silently lose its highlight.
    for (const step of DESKTOP_TOUR_STEPS) {
      if (step.target) expect(document.querySelector(`[data-tour="${step.target}"]`), step.id).not.toBeNull()
    }
    for (const [i, step] of DESKTOP_TOUR_STEPS.entries()) {
      const dialog = screen.getByRole('dialog', { name: step.title })
      expect(within(dialog).getByText(`Step ${i + 1} of ${DESKTOP_TOUR_STEPS.length}`)).toBeInTheDocument()
      await user.click(within(dialog).getByRole('button', { name: i === DESKTOP_TOUR_STEPS.length - 1 ? 'Done' : i === 0 ? 'Show me around' : 'Next' }))
    }
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(localStorage.getItem(TOUR_STORAGE_KEY)).toBe('1')
  })

  it('goes back and forth with the buttons and the arrow keys', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('dialog', { name: DESKTOP_TOUR_STEPS[1].title })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByRole('dialog', { name: DESKTOP_TOUR_STEPS[0].title })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Back' })).not.toBeInTheDocument()
  })

  it('closes with Esc or Skip, is remembered, and leaves the app’s shortcuts alone while open', async () => {
    const user = userEvent.setup()
    render(<App />)
    const before = screen.getByRole('button', { pressed: true, name: /, / }).getAttribute('aria-label')
    await user.keyboard('t]')
    // Nothing typed into the tour changes the day underneath it.
    expect(screen.getByRole('button', { pressed: true, name: /, / }).getAttribute('aria-label')).toBe(before)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(localStorage.getItem(TOUR_STORAGE_KEY)).toBe('1')
  })

  it('keeps the focus inside the card', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.keyboard('{ArrowRight}')
    const dialog = screen.getByRole('dialog', { name: DESKTOP_TOUR_STEPS[1].title })
    for (let i = 0; i < 5; i++) {
      await user.tab()
      expect(dialog.contains(document.activeElement)).toBe(true)
    }
  })

  it('does not open for someone with cities saved, after it was seen, or from a share link', () => {
    localStorage.setItem(TOUR_STORAGE_KEY, '1')
    const { unmount } = render(<App />)
    expect(tour()).not.toBeInTheDocument()
    unmount()

    localStorage.removeItem(TOUR_STORAGE_KEY)
    window.location.hash = '#share=abc'
    const second = render(<App />)
    expect(tour()).not.toBeInTheDocument()
    second.unmount()
    window.location.hash = ''

    // The first render saved the cities, so this is a returning visitor now.
    render(<App />)
    expect(localStorage.getItem(HB_STORAGE_KEY)).not.toBeNull()
    expect(tour()).not.toBeInTheDocument()
  })

  it('can be taken again from Settings', async () => {
    const user = userEvent.setup()
    localStorage.setItem(TOUR_STORAGE_KEY, '1')
    render(<App />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Settings' }))
    await user.click(screen.getByRole('button', { name: 'Take the tour' }))
    // The settings popover closes and the tour starts from the beginning.
    expect(screen.queryByRole('dialog', { name: 'Settings' })).not.toBeInTheDocument()
    expect(tourDialog()).toBeInTheDocument()
  })
})

describe('the first-visit tour (touch)', () => {
  beforeEach(() => {
    localStorage.removeItem(HB_STORAGE_KEY)
    localStorage.removeItem(TOUR_STORAGE_KEY)
    window.location.hash = ''
  })

  it('opens on a first visit, with every step pointing at something in the touch layout', async () => {
    const user = userEvent.setup()
    render(<MobileApp />)
    for (const step of TOUCH_TOUR_STEPS) {
      if (step.target) expect(document.querySelector(`[data-tour="${step.target}"]`), step.id).not.toBeNull()
    }
    expect(screen.getByRole('dialog', { name: TOUCH_TOUR_STEPS[0].title })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Skip tour' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(localStorage.getItem(TOUR_STORAGE_KEY)).toBe('1')
  })

  it('can be taken again from the Settings sheet', async () => {
    const user = userEvent.setup()
    localStorage.setItem(TOUR_STORAGE_KEY, '1')
    render(<MobileApp />)
    await user.click(screen.getByRole('button', { name: 'Settings' }))
    await user.click(screen.getByRole('button', { name: 'Take the tour' }))
    expect(screen.getByRole('dialog', { name: TOUCH_TOUR_STEPS[0].title })).toBeInTheDocument()
  })
})

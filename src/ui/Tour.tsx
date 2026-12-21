import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import '@ui/tour.css'
import type { TourStep } from '@ui/tourSteps'
import { placeCard, spotlightBox, type Box, type CardPlacement } from '@ui/tourLayout'

export interface TourProps {
  steps: readonly TourStep[]
  /** Called once when the tour ends: `finished` is true after the last step, false when skipped. */
  onClose: (finished: boolean) => void
  /** The touch layout: larger buttons. */
  touch?: boolean
}

/** The on-screen box of a step's target, or null when it has none or it is not visible. */
function measure(step: TourStep | undefined): Box | null {
  if (!step?.target) return null
  const el = document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`)
  if (!el) return null
  const r = el.getBoundingClientRect()
  if (r.width === 0 && r.height === 0) return null
  return { top: r.top, left: r.left, width: r.width, height: r.height }
}

const FOCUSABLE = 'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'

/**
 * A guided tour: each step dims the page, outlines one part of it and explains it in a card. The
 * card is a modal dialog: focus moves into it and stays there, Esc leaves the tour, the arrow keys
 * step through it, and focus returns to where it was when the tour ends. Clicks on the page are
 * held back while it is open, so nothing changes underneath it.
 */
export default function Tour({ steps, onClose, touch = false }: TourProps) {
  const [index, setIndex] = useState(0)
  const [target, setTarget] = useState<Box | null>(null)
  const [placement, setPlacement] = useState<CardPlacement | null>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const primaryRef = useRef<HTMLButtonElement>(null)
  const closed = useRef(false)
  const titleId = useId()
  const bodyId = useId()
  const step = steps[index]
  const last = index === steps.length - 1

  const close = useCallback(
    (finished: boolean) => {
      if (closed.current) return
      closed.current = true
      onClose(finished)
    },
    [onClose]
  )

  // Return focus to wherever it was when the tour opened.
  useEffect(() => {
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null
    return () => before?.focus?.()
  }, [])

  // Bring the step's target into view, then measure it and place the card.
  const layout = useCallback(() => {
    const box = measure(step)
    setTarget(box)
    const card = cardRef.current
    const size = card ? { width: card.offsetWidth, height: card.offsetHeight } : { width: 0, height: 0 }
    setPlacement(placeCard(box, size, { width: window.innerWidth, height: window.innerHeight }))
  }, [step])

  useLayoutEffect(() => {
    if (step?.target) {
      document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`)?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
    }
    layout()
    primaryRef.current?.focus()
  }, [step, layout])

  useEffect(() => {
    window.addEventListener('resize', layout)
    window.addEventListener('scroll', layout, true)
    return () => {
      window.removeEventListener('resize', layout)
      window.removeEventListener('scroll', layout, true)
    }
  }, [layout])

  const next = (): void => (last ? close(true) : setIndex((i) => i + 1))
  const back = (): void => setIndex((i) => Math.max(0, i - 1))

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>): void => {
    if (e.key === 'Escape') {
      e.preventDefault()
      close(false)
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      next()
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      back()
    } else if (e.key === 'Tab') {
      // Keep focus inside the card.
      const items = Array.from(cardRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])
      if (items.length === 0) return
      const first = items[0]
      const end = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        end.focus()
      } else if (!e.shiftKey && document.activeElement === end) {
        e.preventDefault()
        first.focus()
      }
    }
    // Nothing typed in the tour reaches the app's own shortcuts underneath.
    e.stopPropagation()
  }

  if (!step) return null

  const spot = target ? spotlightBox(target) : null
  const cardStyle =
    placement?.mode === 'float'
      ? { top: placement.top, left: placement.left }
      : placement?.mode === 'docked'
        ? undefined
        : { visibility: 'hidden' as const }
  const cardClass = [
    'tour-card',
    placement?.mode === 'docked' ? `is-docked is-${placement.edge}` : 'is-floating'
  ].join(' ')

  return createPortal(
    <div className={touch ? 'tour is-touch' : 'tour'} onKeyDown={onKeyDown}>
      <div className="tour-blocker" aria-hidden="true" onMouseDown={(e) => e.preventDefault()} />
      {spot ? (
        <div
          className="tour-spotlight"
          aria-hidden="true"
          style={{ top: spot.top, left: spot.left, width: spot.width, height: spot.height }}
        />
      ) : (
        <div className="tour-scrim" aria-hidden="true" />
      )}
      <div
        ref={cardRef}
        className={cardClass}
        style={cardStyle}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={bodyId}
      >
        <p className="tour-progress">
          Step {index + 1} of {steps.length}
        </p>
        <h2 className="tour-title" id={titleId}>
          {step.title}
        </h2>
        <div className="tour-body" id={bodyId}>
          {step.body.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
        <div className="tour-actions">
          {last ? null : (
            <button type="button" className="btn btn-ghost" onClick={() => close(false)}>
              Skip tour
            </button>
          )}
          <span className="tour-spacer" />
          {index > 0 ? (
            <button type="button" className="btn" onClick={back}>
              Back
            </button>
          ) : null}
          <button ref={primaryRef} type="button" className="btn btn-primary" onClick={next}>
            {last ? 'Done' : index === 0 ? 'Show me around' : 'Next'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}

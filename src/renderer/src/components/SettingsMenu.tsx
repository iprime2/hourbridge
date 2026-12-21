import { useEffect, useRef, useState } from 'react'
import SettingsPanel from '@ui/SettingsPanel'
import type { Board, ResolvedState, ThemePreference } from '@core/persistence'
import type { BoardControls } from '@ui/Boards'
import type { TimeFormat, WorkHours } from '@core/timeEngine'
import type { Location } from '@core/timezones'

interface SettingsMenuProps {
  theme: ThemePreference
  timeFormat: TimeFormat
  workHours: WorkHours
  onTheme: (theme: ThemePreference) => void
  onTimeFormat: (format: TimeFormat) => void
  onWorkHours: (hours: WorkHours) => void
  onSortByOffset: () => void
  homeLabel?: string
  locations?: readonly Location[]
  onImportSettings?: (settings: ResolvedState) => void
  boardControls?: BoardControls
  savedBoards?: { boards: readonly Board[]; activeBoard: string }
  /** Replay the guided tour (the popover closes first). */
  onStartTour?: () => void
}

export default function SettingsMenu(props: SettingsMenuProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: MouseEvent): void => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="popover-anchor" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className="btn btn-icon"
        data-tour="settings"
        aria-label="Settings"
        aria-haspopup="dialog"
        aria-expanded={open}
        title="Settings"
        onClick={() => setOpen((v) => !v)}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
          <circle cx="16" cy="7" r="2.2" />
          <circle cx="8" cy="17" r="2.2" />
        </svg>
      </button>
      {open ? (
        <div className="popover" role="dialog" aria-label="Settings">
          <SettingsPanel
            theme={props.theme}
            timeFormat={props.timeFormat}
            workHours={props.workHours}
            homeLabel={props.homeLabel}
            locations={props.locations}
            onImportSettings={props.onImportSettings}
            boardControls={props.boardControls}
            savedBoards={props.savedBoards}
            onTheme={props.onTheme}
            onTimeFormat={props.onTimeFormat}
            onWorkHours={props.onWorkHours}
            onSortByOffset={() => {
              props.onSortByOffset()
              setOpen(false)
            }}
            onStartTour={
              props.onStartTour
                ? () => {
                    setOpen(false)
                    props.onStartTour?.()
                  }
                : undefined
            }
          />
        </div>
      ) : null}
    </div>
  )
}

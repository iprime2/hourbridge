import { DateTime } from 'luxon'
import AddLocation from '@renderer/components/AddLocation'
import SettingsMenu from '@renderer/components/SettingsMenu'
import Logo from '@ui/Logo'
import { BoardSwitcher, type BoardControls } from '@ui/Boards'
import type { CityOption } from '@core/cityOptions'
import type { Board, ResolvedState, ThemePreference } from '@core/persistence'
import type { TimeFormat, WorkHours } from '@core/timeEngine'
import type { Location } from '@core/timezones'
import type { CalendarDate } from '@core/useHourbridgeState'

interface ToolbarProps {
  selectedDate: CalendarDate
  homeZone: string
  /** Display name of the home city (for the working-hours setting). */
  homeLabel?: string
  /** The cities on screen (the settings list the holiday data coverage of their countries). */
  locations?: readonly Location[]
  /** Apply an imported settings file (the settings list a "Your data" section when this is given). */
  onImportSettings?: (settings: ResolvedState) => void
  timeFormat: TimeFormat
  theme: ThemePreference
  workHours: WorkHours
  excludeIds: ReadonlySet<string>
  existingZones?: ReadonlySet<string>
  now: DateTime
  addOpen?: boolean
  onAddOpenChange?: (open: boolean) => void
  onShiftDate: (days: number) => void
  onSelectDate: (date: CalendarDate) => void
  onGoToday: () => void
  onToggleFormat: () => void
  onTheme: (theme: ThemePreference) => void
  onTimeFormat: (format: TimeFormat) => void
  onWorkHours: (hours: WorkHours) => void
  onSortByOffset: () => void
  onAddLocation: (city: CityOption) => void
  onOpenWidget?: () => void
  /** Boards: a switcher here once there are two, and their section in Settings. */
  boardControls?: BoardControls
  savedBoards?: { boards: readonly Board[]; activeBoard: string }
  /** Replay the guided tour from Settings. */
  onStartTour?: () => void
}

function formatStripLabel(date: CalendarDate, homeZone: string): string {
  return DateTime.fromObject(date, { zone: homeZone }).toFormat('ccc, LLL d')
}

/** A small date strip: selected date ±3 days, in the home zone. */
function stripDates(selected: CalendarDate, homeZone: string): CalendarDate[] {
  const center = DateTime.fromObject(selected, { zone: homeZone })
  const out: CalendarDate[] = []
  for (let d = -3; d <= 3; d++) {
    const dt = center.plus({ days: d })
    out.push({ year: dt.year, month: dt.month, day: dt.day })
  }
  return out
}

export default function Toolbar({
  selectedDate,
  homeZone,
  homeLabel,
  locations,
  onImportSettings,
  timeFormat,
  theme,
  workHours,
  excludeIds,
  existingZones,
  now,
  addOpen,
  onAddOpenChange,
  onShiftDate,
  onSelectDate,
  onGoToday,
  onToggleFormat,
  onTheme,
  onTimeFormat,
  onWorkHours,
  onSortByOffset,
  onAddLocation,
  onOpenWidget,
  boardControls,
  savedBoards,
  onStartTour
}: ToolbarProps) {
  const strip = stripDates(selectedDate, homeZone)
  const today = now.setZone(homeZone)
  const center = DateTime.fromObject(selectedDate, { zone: homeZone })

  // The widget is a second Electron window. In a plain browser there is nothing to open, so the
  // button only exists when the desktop bridge (or an explicit handler) is available.
  const canOpenWidget = Boolean(onOpenWidget) || typeof window.hb?.openWidget === 'function'

  const handleOpenWidget = (): void => {
    if (onOpenWidget) {
      onOpenWidget()
      return
    }
    void window.hb?.openWidget?.()
  }

  return (
    <header className="toolbar">
      <div className="toolbar-brand">
        <Logo size={28} />
        <h1 className="toolbar-title">Hourbridge</h1>
      </div>

      <div className="date-strip" data-tour="dates" role="group" aria-label="Comparison date">
        <button
          type="button"
          className="btn btn-icon btn-ghost"
          aria-label="Previous day"
          onClick={() => onShiftDate(-1)}
        >
          ‹
        </button>
        <div className="date-strip-days">
          {strip.map((d) => {
            const isSelected =
              d.year === selectedDate.year &&
              d.month === selectedDate.month &&
              d.day === selectedDate.day
            const isToday =
              d.year === today.year && d.month === today.month && d.day === today.day
            return (
              <button
                key={`${d.year}-${d.month}-${d.day}`}
                type="button"
                className={[
                  'date-chip',
                  isSelected ? 'is-selected' : '',
                  isToday ? 'is-today' : ''
                ]
                  .filter(Boolean)
                  .join(' ')}
                aria-label={formatStripLabel(d, homeZone)}
                aria-pressed={isSelected}
                onClick={() => onSelectDate(d)}
              >
                <span className="date-chip-dow">
                  {DateTime.fromObject(d, { zone: homeZone }).toFormat('ccc')}
                </span>
                <span className="date-chip-day">{d.day}</span>
              </button>
            )
          })}
        </div>
        <button
          type="button"
          className="btn btn-icon btn-ghost"
          aria-label="Next day"
          onClick={() => onShiftDate(1)}
        >
          ›
        </button>
        <button type="button" className="btn" aria-label="Go to today" onClick={onGoToday}>
          Today
        </button>
        <span className="date-month" aria-hidden="true">
          {center.toFormat('LLLL yyyy')}
        </span>
      </div>

      <div className="toolbar-actions">
        {boardControls ? <BoardSwitcher {...boardControls} /> : null}
        <AddLocation
          excludeIds={excludeIds}
          existingZones={existingZones}
          timeFormat={timeFormat}
          now={now}
          open={addOpen}
          onOpenChange={onAddOpenChange}
          onAdd={onAddLocation}
        />
        {canOpenWidget ? (
          <button type="button" className="btn" aria-label="Open widget" onClick={handleOpenWidget}>
            Widget
          </button>
        ) : null}
        <button
          type="button"
          className="btn btn-toggle"
          aria-label={
            timeFormat === '12h' ? 'Switch to 24-hour format' : 'Switch to 12-hour format'
          }
          aria-pressed={timeFormat === '24h'}
          onClick={onToggleFormat}
        >
          {timeFormat === '12h' ? '12h' : '24h'}
        </button>
        <SettingsMenu
          theme={theme}
          timeFormat={timeFormat}
          workHours={workHours}
          homeLabel={homeLabel}
          locations={locations}
          onImportSettings={onImportSettings}
          onTheme={onTheme}
          onTimeFormat={onTimeFormat}
          onWorkHours={onWorkHours}
          onSortByOffset={onSortByOffset}
          boardControls={boardControls}
          savedBoards={savedBoards}
          onStartTour={onStartTour}
        />
      </div>
    </header>
  )
}

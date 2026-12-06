import { useId, useMemo, useState } from 'react'
import type { CalendarDay, HolidayLookup } from '@core/holidays'
import type { Meeting } from '@core/meeting'
import {
  checkRecurring,
  describeRecurrence,
  describeRecurringNote,
  formatOccurrenceDate
} from '@core/recurring'
import type { TimeFormat, WorkHours } from '@core/timeEngine'
import type { Location } from '@core/timezones'

export interface RecurringCheckProps {
  /** The home date of the meeting being planned: the first week. */
  date: CalendarDay
  meeting: Meeting
  locations: readonly Location[]
  homeZone: string
  homeLabel: string
  timeFormat: TimeFormat
  workHours: WorkHours
  holidays?: HolidayLookup
}

const WEEK_CHOICES = [4, 8, 12]

/**
 * "Repeats weekly?": the planned meeting on the same weekday and home time for the next weeks,
 * with what changes for whom — a city whose clocks change (its local time moves), public holidays,
 * days off, someone asleep. Closed until asked for, so the planner stays short.
 */
export default function RecurringCheck({
  date,
  meeting,
  locations,
  homeZone,
  homeLabel,
  timeFormat,
  workHours,
  holidays
}: RecurringCheckProps) {
  const [open, setOpen] = useState(false)
  const [weeks, setWeeks] = useState(WEEK_CHOICES[1])
  const panelId = useId()

  const check = useMemo(
    () => (open ? checkRecurring({ date, meeting, weeks, locations, homeZone, work: workHours, holidays }) : null),
    [open, date, meeting, weeks, locations, homeZone, workHours, holidays]
  )
  const flagged = check ? check.occurrences.filter((o) => o.notes.length > 0) : []
  const quiet = check ? check.occurrences.length - flagged.length : 0

  return (
    <div className="recurring">
      <button
        type="button"
        className="btn btn-ghost recurring-toggle"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
      >
        <span aria-hidden="true">{open ? '▾' : '▸'}</span> Repeats weekly?
      </button>
      {open && check ? (
        <div id={panelId} className="recurring-panel">
          <p className="recurring-head">
            {describeRecurrence(date, meeting, timeFormat)} {homeLabel}, next{' '}
            <select
              className="settings-select planner-days"
              aria-label="Weeks to check"
              value={weeks}
              onChange={(e) => setWeeks(Number(e.target.value))}
            >
              {WEEK_CHOICES.map((n) => (
                <option key={n} value={n}>
                  {n} weeks
                </option>
              ))}
            </select>
          </p>
          {check.everyWeek.length > 0 ? (
            <p className="recurring-every">
              <strong>Every week:</strong> {check.everyWeek.map((n) => describeRecurringNote(n, timeFormat)).join(' · ')}
            </p>
          ) : null}
          {flagged.length === 0 ? (
            <p className="recurring-quiet">
              No changes in these {check.occurrences.length} weeks: the same local times for everyone, and nobody is off.
            </p>
          ) : (
            <>
              <ul className="recurring-weeks" aria-label="Weeks that need a look">
                {flagged.map((o) => (
                  <li key={formatOccurrenceDate(o)} className="recurring-week">
                    <span className="recurring-date tabular">{formatOccurrenceDate(o)}</span>
                    <span className="recurring-notes">
                      {o.notes.map((n) => describeRecurringNote(n, timeFormat)).join(' · ')}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="recurring-quiet">
                {quiet === 0
                  ? 'Every week has something to check.'
                  : `The other ${quiet} ${quiet === 1 ? 'week has' : 'weeks have'} no changes.`}
              </p>
            </>
          )}
        </div>
      ) : null}
    </div>
  )
}

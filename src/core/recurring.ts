import { DateTime } from 'luxon'
import { buildTimelineForLocations } from './formatters'
import type { CalendarDay, HolidayLookup } from './holidays'
import { meetingColumns, meetingPlan, type Meeting } from './meeting'
import { daysOffDuring, holidaysDuring, isAsleepDuring } from './planner'
import { isOutsideHoursDuring, ownHours, rowName } from './people'
import type { MeetingPlan } from './share'
import { addDays, formatDayLabel } from './slotFinder'
import { DEFAULT_WORK_HOURS, formatTime, isWorkColumn, type TimeFormat, type WorkHours } from './timeEngine'
import type { Location } from './timezones'

/** How many weeks the check can look ahead (half a year: both daylight-saving changes, anywhere). */
export const MAX_RECURRING_WEEKS = 26

/** A wall-clock time in one city, and how its date sits against the home date. */
export interface LocalTime {
  hour: number
  minute: number
  /** ISO weekday there, 1 = Monday … 7 = Sunday. */
  weekday: number
  /** Its calendar date minus the home date: −1, 0 or +1. */
  dayShift: number
}

/** Something about one week of a weekly meeting that is worth a look. */
export type RecurringNote =
  /** The meeting starts at another local time there than the week before (a clock change, here or there). */
  | { kind: 'moved'; location: Location; from: LocalTime; to: LocalTime }
  | { kind: 'asleep'; location: Location }
  /** Someone with their own working hours is outside them for some of the meeting. */
  | { kind: 'offHours'; location: Location }
  | { kind: 'holiday'; location: Location; names: string[] }
  | { kind: 'dayOff'; location: Location; names: string[] }
  /** You are off: a public holiday at home (unless you work through them) or one of your days off. */
  | { kind: 'youOff'; names: string[] }
  /** The meeting is not inside your working hours that week (and you are not simply off). */
  | { kind: 'outsideYourHours' }
  /** The home wall time does not exist that day: the clocks go forward through it. */
  | { kind: 'skipped' }

export interface Occurrence {
  /** The home calendar date of this week's meeting. */
  date: CalendarDay
  /** The meeting as instants, or null when its start or end falls in a skipped hour at home. */
  plan: MeetingPlan | null
  /** Each row's local start time (in `locations` order); empty when `plan` is null. */
  times: { location: Location; start: LocalTime }[]
  /** Everything worth flagging this week, except what holds every week (see `RecurringCheck`). */
  notes: RecurringNote[]
}

export interface RecurringCheck {
  occurrences: Occurrence[]
  /**
   * Problems that hold in every week that exists (someone asleep at this time all along, say).
   * They are listed once here and left out of each week's notes, so a week's notes are what is
   * different about it.
   */
  everyWeek: RecurringNote[]
}

export interface RecurringSearch {
  /** The home date of the first meeting; the others are the same weekday, a week apart. */
  date: CalendarDay
  meeting: Meeting
  weeks: number
  locations: readonly Location[]
  homeZone: string
  work?: WorkHours
  holidays?: HolidayLookup
}

function localTime(instant: DateTime, zone: string, home: CalendarDay): LocalTime {
  const local = instant.setZone(zone)
  const dayShift = Math.round(
    DateTime.utc(local.year, local.month, local.day).diff(DateTime.utc(home.year, home.month, home.day), 'days').days
  )
  return { hour: local.hour, minute: local.minute, weekday: local.weekday, dayShift }
}

function sameTime(a: LocalTime, b: LocalTime): boolean {
  return a.hour === b.hour && a.minute === b.minute && a.dayShift === b.dayShift
}

/** Identifies a note that can repeat every week (the others carry dates or names that change). */
function repeatKey(note: RecurringNote): string | null {
  switch (note.kind) {
    case 'asleep':
    case 'offHours':
      return `${note.kind}:${note.location.id}`
    case 'outsideYourHours':
      return note.kind
    default:
      return null
  }
}

/**
 * The same meeting every week for `weeks` weeks from `date`: the same home wall time on the same
 * home weekday, as a weekly calendar invite keeps it. For each week, what changes for whom:
 *
 * - a city where the meeting lands at another local time than the week before, which is what a
 *   daylight-saving change (in that city or at home) does to a weekly meeting;
 * - public holidays and days off, on each row's own calendar date, as the planner judges them;
 * - someone asleep or outside their own hours, and you outside yours;
 * - a week where the home time does not exist (the clocks go forward through it).
 *
 * Problems that are there every week are collected once in `everyWeek` instead.
 */
export function checkRecurring({
  date,
  meeting,
  weeks,
  locations,
  homeZone,
  work = DEFAULT_WORK_HOURS,
  holidays
}: RecurringSearch): RecurringCheck {
  const count = Math.max(0, Math.min(MAX_RECURRING_WEEKS, Math.floor(weeks)))
  const homeId = locations.find((l) => l.isHome)?.id
  const range = meetingColumns(meeting)
  const occurrences: Occurrence[] = []
  let previous: Map<string, LocalTime> | null = null

  for (let w = 0; w < count; w++) {
    const day = addDays(date, w * 7)
    const columns = buildTimelineForLocations(day, locations, homeZone, holidays)
    const touched = columns.slice(range.start, range.end + 1)
    const plan = touched.some((c) => c.transition === 'skipped') ? null : meetingPlan(meeting, columns)
    if (!plan) {
      occurrences.push({ date: day, plan: null, times: [], notes: [{ kind: 'skipped' }] })
      continue
    }

    const notes: RecurringNote[] = []
    const times = locations.map((location) => ({ location, start: localTime(plan.start, location.iana, day) }))
    for (const { location, start } of times) {
      const before = previous?.get(location.id)
      if (before && !location.isHome && !sameTime(before, start)) {
        notes.push({ kind: 'moved', location, from: before, to: start })
      }
    }
    previous = new Map(times.map((t) => [t.location.id, t.start]))

    // You: off for a holiday or a day off, or else outside your hours.
    const homeHolidays = work.holidaysOff === false ? [] : [...(columns[0]?.homeHolidays ?? [])]
    const youOff = [...homeHolidays, ...(columns[0]?.homeDaysOff ?? [])]
    if (youOff.length) notes.push({ kind: 'youOff', names: youOff })
    else if (!touched.every((c) => isWorkColumn(c, work))) notes.push({ kind: 'outsideYourHours' })

    const others = locations.filter((l) => l.id !== homeId)
    for (const location of others) {
      const hours = ownHours(location)
      const outside = hours ? isOutsideHoursDuring(plan, location.iana, hours) : false
      if ((!hours || outside) && isAsleepDuring(plan, location.iana)) notes.push({ kind: 'asleep', location })
      else if (outside) notes.push({ kind: 'offHours', location })
    }
    for (const { location, names } of holidaysDuring(columns, others, range)) {
      notes.push({ kind: 'holiday', location, names })
    }
    for (const { location, names } of daysOffDuring(columns, others, range)) {
      notes.push({ kind: 'dayOff', location, names })
    }
    occurrences.push({ date: day, plan, times, notes })
  }

  // What every existing week has in common is said once, not N times.
  const real = occurrences.filter((o) => o.plan)
  const everyWeek =
    real.length > 1
      ? real[0].notes.filter((note) => {
          const key = repeatKey(note)
          return key !== null && real.every((o) => o.notes.some((n) => repeatKey(n) === key))
        })
      : []
  const common = new Set(everyWeek.map(repeatKey))
  for (const o of real) o.notes = o.notes.filter((n) => !common.has(repeatKey(n)))

  return { occurrences, everyWeek }
}

const WEEKDAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

/** "9:30 AM", or "9:30 AM Tue" when it is another day there than at home. */
export function formatLocalTime(time: LocalTime, format: TimeFormat): string {
  const clock = formatTime(time.hour, time.minute, format)
  return time.dayShift === 0 ? clock : `${clock} ${WEEKDAY_SHORT[time.weekday - 1]}`
}

/** One note as a sentence for the list (it is also what a screen reader hears). */
export function describeRecurringNote(note: RecurringNote, format: TimeFormat): string {
  switch (note.kind) {
    case 'moved':
      return `${rowName(note.location)}: now ${formatLocalTime(note.to, format)}, was ${formatLocalTime(note.from, format)} (clocks changed)`
    case 'asleep':
      return `${rowName(note.location)} is asleep`
    case 'offHours':
      return `${rowName(note.location)} is outside their hours`
    case 'holiday':
      return `${rowName(note.location)}: public holiday (${note.names.join(', ')})`
    case 'dayOff':
      return `${rowName(note.location)}: day off (${note.names.join(', ')})`
    case 'youOff':
      return `You are off (${note.names.join(', ')})`
    case 'outsideYourHours':
      return 'Outside your working hours'
    case 'skipped':
      return 'This time does not exist at home that day: the clocks go forward'
  }
}

/** "Mon, Mar 30" for a week's date. */
export function formatOccurrenceDate(occurrence: Occurrence): string {
  return formatDayLabel(occurrence.date)
}

/** "Every Monday at 1:30 PM": the meeting as a weekly invite would name it (home time). */
export function describeRecurrence(date: CalendarDay, meeting: Meeting, format: TimeFormat): string {
  const weekday = DateTime.utc(date.year, date.month, date.day).toFormat('cccc')
  const start = formatTime(Math.floor(meeting.startMinute / 60), meeting.startMinute % 60, format)
  return `Every ${weekday} at ${start}`
}

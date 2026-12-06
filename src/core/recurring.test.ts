import { describe, expect, it } from 'vitest'
import {
  checkRecurring,
  describeRecurringNote,
  formatLocalTime,
  MAX_RECURRING_WEEKS,
  type RecurringCheck,
  type RecurringNote
} from '@core/recurring'
import type { HolidayLookup } from '@core/holidays'
import type { Location } from '@core/timezones'
import type { WorkHours } from '@core/timeEngine'

const IST: Location = { id: 'ist', label: 'IST', iana: 'Asia/Kolkata', isHome: true }
const LONDON: Location = { id: 'london', label: 'London', iana: 'Europe/London' }
const SYDNEY: Location = { id: 'syd', label: 'Sydney', iana: 'Australia/Sydney' }
const TOKYO: Location = { id: 'tokyo', label: 'Tokyo', iana: 'Asia/Tokyo' }
const WORK: WorkHours = { start: 9, end: 17 }

/** A holiday lookup with a fixed list: `zone|yyyy-m-d`. */
const holidaysOn = (...days: string[]): HolidayLookup => (zone, d) =>
  days.includes(`${zone}|${d.year}-${d.month}-${d.day}`) ? ['Test Day'] : []

const say = (note: RecurringNote) => describeRecurringNote(note, '12h')
/** "2025-03-31: London: now 9:00 AM, …" for each week with notes, so a result reads at a glance. */
const weeks = (check: RecurringCheck) =>
  check.occurrences.map(
    ({ date, notes }) =>
      `${date.year}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}: ${notes.map(say).join('; ')}`
  )

// Mondays from 17 March 2025, 1:30–2:00 PM in India (+5:30, no daylight saving). London moves
// to summer time on Sunday 30 March, Sydney back to standard time on Sunday 6 April; Tokyo has none.
const standup = {
  date: { year: 2025, month: 3, day: 17 },
  meeting: { startMinute: 13 * 60 + 30, minutes: 30 },
  weeks: 5,
  locations: [IST, LONDON, SYDNEY, TOKYO],
  homeZone: IST.iana,
  work: WORK
}

describe('checkRecurring', () => {
  it('flags each city in the week its clocks change, in either hemisphere', () => {
    expect(weeks(checkRecurring(standup))).toEqual([
      '2025-03-17: ',
      '2025-03-24: ',
      '2025-03-31: London: now 9:00 AM, was 8:00 AM (clocks changed)',
      '2025-04-07: Sydney: now 6:00 PM, was 7:00 PM (clocks changed)',
      '2025-04-14: '
    ])
  })

  it('gives every row its local start time each week, with exact instants', () => {
    const { occurrences } = checkRecurring(standup)
    expect(occurrences[0].plan?.start.toUTC().toISO()).toBe('2025-03-17T08:00:00.000Z')
    expect(occurrences[0].plan?.end.toUTC().toISO()).toBe('2025-03-17T08:30:00.000Z')
    const at = (week: number) => occurrences[week].times.map((t) => formatLocalTime(t.start, '24h'))
    expect(at(0)).toEqual(['13:30', '08:00', '19:00', '17:00'])
    expect(at(4)).toEqual(['13:30', '09:00', '18:00', '17:00'])
  })

  it('shows the weekday when it is another date there, and says once what holds every week', () => {
    // 9:30 PM in India is 1:00 AM the next day in Tokyo and 3:00 AM or 2:00 AM in Sydney: asleep every
    // week (the clock change does not wake Sydney up), and outside your hours.
    const late = checkRecurring({ ...standup, meeting: { startMinute: 21 * 60 + 30, minutes: 30 }, weeks: 3 })
    expect(formatLocalTime(late.occurrences[0].times[3].start, '12h')).toBe('1:00 AM Tue')
    expect(late.everyWeek.map(say)).toEqual(['Outside your working hours', 'Sydney is asleep', 'Tokyo is asleep'])
    expect(late.occurrences.every((o) => !o.notes.some((n) => n.kind === 'asleep' && n.location.id === 'tokyo'))).toBe(true)
  })

  it('keeps a problem on the weeks it happens when it is not there every week', () => {
    // Tom works 9–5 London time: 8:00 AM is outside his hours until London's clocks change.
    const tom: Location = { ...LONDON, person: 'Tom', hours: { start: 9, end: 17 } }
    const check = checkRecurring({ ...standup, locations: [IST, tom], weeks: 4 })
    expect(check.everyWeek).toEqual([])
    expect(check.occurrences.map((o) => o.notes.map((n) => n.kind))).toEqual([
      ['offHours'],
      ['offHours'],
      ['moved'],
      []
    ])
    expect(say(check.occurrences[0].notes[0])).toBe('Tom (London) is outside their hours')
  })

  it("flags another city's public holiday and a row's own day off, on its own date", () => {
    const priya: Location = { ...TOKYO, person: 'Priya', daysOff: [{ from: '2025-03-24', name: 'Leave' }] }
    const check = checkRecurring({
      ...standup,
      locations: [IST, LONDON, priya],
      weeks: 2,
      holidays: holidaysOn('Europe/London|2025-3-17')
    })
    expect(weeks(check)).toEqual([
      '2025-03-17: London: public holiday (Test Day)',
      '2025-03-24: Priya (Tokyo): day off (Leave)'
    ])
  })

  it('treats a holiday at home as your day off, unless you work through holidays', () => {
    const holidays = holidaysOn('Asia/Kolkata|2025-3-24')
    expect(weeks(checkRecurring({ ...standup, locations: [IST], weeks: 2, holidays }))).toEqual([
      '2025-03-17: ',
      '2025-03-24: You are off (Test Day)'
    ])
    const working = checkRecurring({ ...standup, locations: [IST], weeks: 2, holidays, work: { ...WORK, holidaysOff: false } })
    expect(working.occurrences.flatMap((o) => o.notes)).toEqual([])
  })

  it('counts your own days off (the home row), whatever holidaysOff says', () => {
    const home: Location = { ...IST, daysOff: [{ from: '2025-03-24', name: 'Diwali trip' }] }
    const check = checkRecurring({ ...standup, locations: [home], weeks: 2, work: { ...WORK, holidaysOff: false } })
    expect(check.occurrences[1].notes.map(say)).toEqual(['You are off (Diwali trip)'])
  })

  it('reports a week whose home time does not exist, and compares the next week with the last real one', () => {
    // Home New York: 2:00 AM on Sunday 9 March 2025 is skipped. London stays on GMT until the 30th,
    // so the meeting moves there from 7:00 AM to 6:00 AM.
    const ny: Location = { id: 'ny', label: 'New York', iana: 'America/New_York', isHome: true }
    const check = checkRecurring({
      date: { year: 2025, month: 3, day: 2 },
      meeting: { startMinute: 2 * 60, minutes: 30 },
      weeks: 3,
      locations: [ny, LONDON],
      homeZone: ny.iana,
      work: { start: 0, end: 23, days: [1, 2, 3, 4, 5, 6, 7] }
    })
    expect(check.occurrences[1].plan).toBeNull()
    expect(weeks(check)).toEqual([
      '2025-03-02: ',
      '2025-03-09: This time does not exist at home that day: the clocks go forward',
      '2025-03-16: London: now 6:00 AM, was 7:00 AM (clocks changed)'
    ])
  })

  it('keeps the home wall time through a repeated hour (the first copy, as the grid does)', () => {
    // 1:30 AM on Sunday 2 November 2025 happens twice in New York; the first is EDT (05:30 UTC).
    const ny: Location = { id: 'ny', label: 'New York', iana: 'America/New_York', isHome: true }
    const check = checkRecurring({
      date: { year: 2025, month: 10, day: 26 },
      meeting: { startMinute: 90, minutes: 15 },
      weeks: 2,
      locations: [ny],
      homeZone: ny.iana
    })
    expect(check.occurrences.map((o) => o.plan?.start.toUTC().toISO())).toEqual([
      '2025-10-26T05:30:00.000Z',
      '2025-11-02T05:30:00.000Z'
    ])
  })

  it('handles a 45-minute zone and keeps the number of weeks within limits', () => {
    const ktm: Location = { id: 'ktm', label: 'Kathmandu', iana: 'Asia/Kathmandu' }
    const check = checkRecurring({ ...standup, locations: [IST, ktm], weeks: 100 })
    expect(check.occurrences).toHaveLength(MAX_RECURRING_WEEKS)
    expect(formatLocalTime(check.occurrences[0].times[1].start, '12h')).toBe('1:45 PM')
    expect(checkRecurring({ ...standup, weeks: 0 }).occurrences).toEqual([])
  })
})

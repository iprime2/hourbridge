/** @vitest-environment jsdom */
import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DateTime } from 'luxon'
import PlannerBar from '@ui/PlannerBar'
import type { HolidayLookup } from '@core/holidays'
import { summarizePlanner } from '@core/planner'
import { buildDayTimeline } from '@core/timeEngine'
import type { Location } from '@core/timezones'

const IST: Location = { id: 'ist', label: 'IST', iana: 'Asia/Kolkata', isHome: true }
const LONDON: Location = { id: 'london', label: 'London', iana: 'Europe/London' }
const TOKYO: Location = { id: 'tokyo', label: 'Tokyo', iana: 'Asia/Tokyo' }
const WORK = { start: 9, end: 17 }
// Monday 17 March 2025; London's clocks go forward on Sunday 30 March.
const MONDAY = { year: 2025, month: 3, day: 17 }

function plannerBar(
  meeting: { startMinute: number; minutes: number },
  people: Location[] = [IST, LONDON],
  holidays?: HolidayLookup,
  withUpcoming = true
) {
  const columns = buildDayTimeline(MONDAY, people.map((l) => l.iana), IST.iana)
  render(
    <PlannerBar
      meeting={meeting}
      columns={columns}
      locations={people}
      homeZone={IST.iana}
      timeFormat="12h"
      workHours={WORK}
      summary={summarizePlanner(columns, people, WORK)}
      title=""
      onTitle={vi.fn()}
      onSelectRange={vi.fn()}
      onResize={vi.fn()}
      onStartMinute={vi.fn()}
      onClear={vi.fn()}
      upcoming={
        withUpcoming
          ? { from: MONDAY, holidays, now: DateTime.fromISO('2025-03-17T00:00:00Z'), onPick: vi.fn() }
          : undefined
      }
    />
  )
}

describe('Repeats weekly? in the planner', () => {
  it('is closed until asked, then lists the weeks a city’s local time moves', async () => {
    const user = userEvent.setup()
    plannerBar({ startMinute: 13 * 60 + 30, minutes: 30 })
    const toggle = screen.getByRole('button', { name: 'Repeats weekly?' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('list', { name: 'Weeks that need a look' })).not.toBeInTheDocument()

    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText(/Every Monday at 1:30 PM IST, next/)).toBeInTheDocument()
    const weeks = screen.getByRole('list', { name: 'Weeks that need a look' })
    expect(within(weeks).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Mon, Mar 31London: now 9:00 AM, was 8:00 AM (clocks changed)'
    ])
    expect(screen.getByText('The other 7 weeks have no changes.')).toBeInTheDocument()
  })

  it('checks as many weeks as asked, and says when nothing changes', async () => {
    const user = userEvent.setup()
    plannerBar({ startMinute: 13 * 60 + 30, minutes: 30 }, [IST, TOKYO])
    await user.click(screen.getByRole('button', { name: 'Repeats weekly?' }))
    await user.selectOptions(screen.getByRole('combobox', { name: 'Weeks to check' }), '4')
    expect(
      screen.getByText('No changes in these 4 weeks: the same local times for everyone, and nobody is off.')
    ).toBeInTheDocument()
  })

  it('names what holds every week once, and holidays on the weeks they fall', async () => {
    const user = userEvent.setup()
    // 9:30 PM IST: 1 AM in Tokyo every week. A public holiday in Tokyo on Tuesday 25 March, its date then.
    const holidays: HolidayLookup = (zone, d) =>
      zone === TOKYO.iana && d.month === 3 && d.day === 25 ? ['Test Day'] : []
    plannerBar({ startMinute: 21 * 60 + 30, minutes: 30 }, [IST, TOKYO], holidays)
    await user.click(screen.getByRole('button', { name: 'Repeats weekly?' }))
    expect(screen.getByText(/Every week:/).parentElement).toHaveTextContent(
      'Every week: Outside your working hours · Tokyo is asleep'
    )
    const weeks = screen.getByRole('list', { name: 'Weeks that need a look' })
    expect(within(weeks).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Mon, Mar 24Tokyo: public holiday (Test Day)'
    ])
  })

  it('is not offered where the planner only plans one day', () => {
    plannerBar({ startMinute: 13 * 60 + 30, minutes: 30 }, [IST, LONDON], undefined, false)
    expect(screen.queryByRole('button', { name: 'Repeats weekly?' })).not.toBeInTheDocument()
  })
})

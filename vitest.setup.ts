import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'
import { setHolidayLoader } from '@core/holidays'

// Tests never depend on the machine's time zone. The app starts a first visit with the device's
// zone as home, so pin it: UTC names no place, so a first run gets the built-in cities, IST home.
process.env.TZ = 'UTC'

// No public holidays anywhere unless a test asks for them: otherwise a test that uses the real
// "today" would pass on most days and fail on, say, 25 December or 26 January.
beforeEach(() => setHolidayLoader(null))

// The first-visit tour stays closed unless a test asks for it (it would cover every first-run App
// test): a test that wants it removes this key, as tour.ui.test.tsx does.
beforeEach(() => {
  if (typeof localStorage !== 'undefined') localStorage.setItem('hb:tour', '1')
})

afterEach(() => {
  cleanup()
  // Plain-Node test files (e.g. the service worker's) have no localStorage.
  if (typeof localStorage !== 'undefined') localStorage.removeItem('hb:state')
})

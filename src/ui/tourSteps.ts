/**
 * The first-visit tour, one list per layout. `target` names a `data-tour` attribute on the screen;
 * a step without one (or whose target is not on screen) is shown in the middle, with no highlight.
 * Keep the words true to what the app does: each step describes a real control.
 */

export interface TourStep {
  id: string
  /** The `data-tour` value of the element to highlight. */
  target?: string
  title: string
  /** One paragraph per entry. */
  body: readonly string[]
}

const WELCOME: TourStep = {
  id: 'welcome',
  title: 'Welcome to Hourbridge',
  body: [
    'Hourbridge lines up time zones so you can see at a glance who is awake, who is working, and when to meet.',
    'This short tour shows you around. It takes about a minute, and you can leave it at any time.'
  ]
}

const FINISH: TourStep = {
  id: 'finish',
  title: 'You’re all set',
  body: [
    'Your cities and settings stay on this device: there is no account and nothing is sent to a server.',
    'You can take this tour again from Settings whenever you like.'
  ]
}

export const DESKTOP_TOUR_STEPS: readonly TourStep[] = [
  WELCOME,
  {
    id: 'grid',
    target: 'grid',
    title: 'One row per city, one column per hour',
    body: [
      'Each column is one hour of your day. Read down a column to see what time it is in every city at that moment.',
      'Times are worked out for the exact day shown, so daylight-saving changes and half-hour time zones are always right.'
    ]
  },
  {
    id: 'colours',
    target: 'legend',
    title: 'What the colours mean',
    body: [
      'Green marks your working hours, pale tiles are daytime and dark tiles are night.',
      'A moon means someone is asleep during your working hours; a flag means a public holiday or a day off.'
    ]
  },
  {
    id: 'home',
    target: 'home-row',
    title: 'Your home city',
    body: [
      'Hours are shown in your home city’s time. To start with, that is the time zone of this device.',
      'Point at any row for its tools: add a person with their own working hours and days off, rename it, move it, make it home, or remove it. You can also drag rows to reorder them.'
    ]
  },
  {
    id: 'planner',
    target: 'planner',
    title: 'Plan a meeting',
    body: [
      'Click an hour, or drag across several, to plan a meeting. You’ll see each person’s local time and who would be asleep.',
      'Fine-tune the start and length, check how it falls in the weeks ahead, then copy the details, add it to your calendar, or share a link that opens in each person’s own time.',
      'With nothing selected, this is where the best times for everyone are suggested, for today and the days ahead.'
    ]
  },
  {
    id: 'dates',
    target: 'dates',
    title: 'Pick a day',
    body: [
      'Move between days here, or jump back to today.',
      'Shortcuts: T for today, and [ or ] for the previous or next day.'
    ]
  },
  {
    id: 'add',
    target: 'add',
    title: 'Add any place',
    body: [
      'Add a city or time zone. Search by city, country, an abbreviation such as PST, or an offset such as +5:30.',
      'Shortcut: Ctrl+K (⌘K on a Mac).'
    ]
  },
  {
    id: 'holidays',
    target: 'holidays',
    title: 'Holidays ahead',
    body: [
      'Public holidays coming up in your cities’ countries, so a meeting doesn’t land on one by surprise. The planner already avoids them.'
    ]
  },
  {
    id: 'settings',
    target: 'settings',
    title: 'Make it yours',
    body: [
      'Set your working hours and days, the theme and 12- or 24-hour time. Keep separate boards for different teams, and export or import your settings.'
    ]
  },
  FINISH
]

export const TOUCH_TOUR_STEPS: readonly TourStep[] = [
  WELCOME,
  {
    id: 'grid',
    target: 'grid',
    title: 'One row per city, one column per hour',
    body: [
      'Swipe sideways through the hours of your day. Each column shows what time it is in every city at that moment.',
      'Green marks your working hours, pale tiles are daytime and dark tiles are night. A moon means someone is asleep during your hours; a flag means a holiday or day off.'
    ]
  },
  {
    id: 'home',
    target: 'home-row',
    title: 'Your home city',
    body: [
      'Hours are shown in your home city’s time. To start with, that is the time zone of this device.',
      'Tap any city’s name to add a person with their own hours and days off, rename it, make it home, or remove it.'
    ]
  },
  {
    id: 'planner',
    target: 'planner',
    title: 'Plan a meeting',
    body: [
      'Tap an hour to plan a meeting. You’ll see each person’s local time and who would be asleep.',
      'Fine-tune the start and length, check the weeks ahead, then share it or add it to your calendar. With nothing selected, the best times for everyone are suggested here.'
    ]
  },
  {
    id: 'dates',
    target: 'dates',
    title: 'Pick a day',
    body: ['Move between days here, or jump back to today. Daylight-saving changes are worked out for the day you pick.']
  },
  {
    id: 'add',
    target: 'add',
    title: 'Add any place',
    body: ['Add a city or time zone. Search by city, country, an abbreviation such as PST, or an offset such as +5:30.']
  },
  {
    id: 'settings',
    target: 'settings',
    title: 'Make it yours',
    body: [
      'Set your working hours and days, the theme and 12- or 24-hour time, keep boards for different teams, and export your settings.'
    ]
  },
  FINISH
]

import { dataKey } from './auth.js'

export const MODES = { focus: 'Focus', short: 'Short break', long: 'Long break' }
export const TAGS = ['Study', 'Work', 'Health', 'Personal']
export const PRIORITIES = ['High', 'Normal', 'Low']

const DEFAULT_SETTINGS = { focus: 25, short: 5, long: 15, rounds: 4, goal: 100, autoBreak: true, sound: true, notify: false }

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7)

// Local calendar date, so the day changes at your own midnight.
export function dayKey(date = new Date()) {
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${m}-${d}`
}

export function daysAgo(n) {
  const d = new Date()
  d.setHours(12, 0, 0, 0)
  d.setDate(d.getDate() - n)
  return d
}

export const emptyDay = { done: 0, focus: 0, sessions: 0, cleared: false }

export const freshTimer = (mode, settings, round = 0) => ({
  mode, round, running: false, endAt: null, left: settings[mode] * 60,
})

// A task moved to tomorrow has a future "from" date.
export const isDue = (task, day) => !task.from || task.from <= day

export function rollOver(state) {
  const today = dayKey()
  if (state.day === today) return state
  const tasks = state.tasks
    .filter((t) => t.repeat || !t.done)
    .map((t) =>
      t.repeat
        ? { ...t, done: false, spent: 0, steps: t.steps.map((s) => ({ ...s, done: false })) }
        : t,
    )
  return { ...state, day: today, tasks }
}

export function withToday(state) {
  const due = state.tasks.filter((t) => isDue(t, state.day))
  // Tidying away a finished list must not erase the day's record.
  if (due.length === 0) return state
  const prev = state.history[state.day] || emptyDay
  const done = due.filter((t) => t.done).length
  // Pushing unfinished work to tomorrow does not count as clearing the list.
  const pushed = state.tasks.some((t) => !t.done && t.pushedOn === state.day)
  const cleared = done === due.length && !pushed
  if (prev.done === done && prev.cleared === cleared) return state
  return { ...state, history: { ...state.history, [state.day]: { ...prev, done, cleared } } }
}

export function completeSession(state) {
  const { timer, settings } = state
  if (timer.mode !== 'focus') {
    return { ...state, timer: freshTimer('focus', settings, timer.mode === 'long' ? 0 : timer.round) }
  }
  const when = dayKey(new Date(timer.endAt || Date.now()))
  const rec = state.history[when] || emptyDay
  const round = timer.round + 1
  const next = freshTimer(round >= settings.rounds ? 'long' : 'short', settings, round)
  if (settings.autoBreak) {
    next.running = true
    next.endAt = Date.now() + next.left * 1000
  }
  return {
    ...state,
    timer: next,
    tasks: state.tasks.map((t) => (t.id === state.activeId ? { ...t, spent: t.spent + 1 } : t)),
    history: {
      ...state.history,
      [when]: { ...rec, focus: rec.focus + settings.focus, sessions: rec.sessions + 1 },
    },
  }
}

// Fills in anything missing, so old data and restored backups keep working.
export function normalise(saved) {
  const settings = { ...DEFAULT_SETTINGS, ...saved?.settings }
  const state = {
    day: dayKey(), history: {}, activeId: null, notes: [],
    timer: freshTimer('focus', settings),
    ...saved,
    settings,
  }
  state.tasks = (saved?.tasks || []).map((t) => ({
    priority: 'Normal', tag: '', steps: [], spent: 0, estimate: 1, ...t,
  }))
  return rollOver(state)
}

export function load(userId) {
  try {
    return normalise(JSON.parse(localStorage.getItem(dataKey(userId))))
  } catch {
    return normalise(null)
  }
}

export function save(userId, state) {
  try {
    localStorage.setItem(dataKey(userId), JSON.stringify(state))
  } catch {
    // Storage can be blocked or full. The app still works for this visit.
  }
}

export function streaks(history) {
  let current = 0
  // Today only breaks the streak once it is over.
  let i = history[dayKey()]?.cleared ? 0 : 1
  while (history[dayKey(daysAgo(i))]?.cleared) {
    current++
    i++
  }
  let best = 0
  let run = 0
  let last = null
  for (const key of Object.keys(history).sort()) {
    if (!history[key].cleared) continue
    const t = new Date(`${key}T12:00:00`).getTime()
    run = last && Math.round((t - last) / 86400000) === 1 ? run + 1 : 1
    last = t
    best = Math.max(best, run)
  }
  return { current, best }
}

export function totals(history) {
  const all = Object.values(history)
  const sum = (key) => all.reduce((n, d) => n + d[key], 0)
  const done = sum('done')
  const focus = sum('focus')
  const xp = done * 10 + focus
  return {
    done,
    focus,
    sessions: sum('sessions'),
    cleared: all.filter((d) => d.cleared).length,
    most: Math.max(0, ...all.map((d) => d.sessions)),
    level: Math.floor(xp / 200) + 1,
    into: xp % 200,
  }
}

export const duration = (min) => (min < 60 ? `${min}m` : `${Math.floor(min / 60)}h ${min % 60}m`)
export const clock = (s) =>
  `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

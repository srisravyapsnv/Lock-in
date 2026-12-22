import { useCallback, useEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'
import Tasks from './Tasks.jsx'
import Side from './Side.jsx'
import Timer from './Timer.jsx'
import Stats from './Stats.jsx'
import Settings from './Settings.jsx'
import * as sfx from './sound.js'
import { dataKey } from './auth.js'
import {
  PRIORITIES, clock, completeSession, dayKey, daysAgo, freshTimer, isDue, load, rollOver, save,
  streaks, totals, uid, withToday,
} from './store.js'

const VIEWS = [['Today', 'today'], ['Stats', 'stats'], ['Settings', 'settings']]
const COLORS = ['#3d5afe', '#c8f451', '#ff8a34', '#cbb8ff', '#ffffff']

const secondsLeft = (timer) =>
  timer.running ? Math.max(0, Math.ceil((timer.endAt - Date.now()) / 1000)) : timer.left

function burst(from, count) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const rect = from?.getBoundingClientRect()
  const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2
  const y = rect ? rect.top + rect.height / 2 : window.innerHeight / 2
  for (let i = 0; i < count; i++) {
    const bit = document.createElement('i')
    bit.className = 'confetti'
    bit.style.background = COLORS[i % COLORS.length]
    bit.style.left = `${x}px`
    bit.style.top = `${y}px`
    document.body.appendChild(bit)
    const angle = Math.random() * Math.PI * 2
    const speed = 60 + Math.random() * (count > 30 ? 380 : 110)
    const dx = Math.cos(angle) * speed
    const dy = Math.sin(angle) * speed
    bit.animate(
      [
        { transform: 'translate(0,0) rotate(0)', opacity: 1 },
        { transform: `translate(${dx}px,${dy}px) rotate(${dx * 2}deg)`, opacity: 1, offset: 0.6 },
        { transform: `translate(${dx * 1.15}px,${dy + 160}px) rotate(${dx * 3}deg)`, opacity: 0 },
      ],
      { duration: 800 + Math.random() * 600, easing: 'cubic-bezier(.2,.7,.4,1)' },
    ).onfinish = () => bit.remove()
  }
}

const greeting = () => {
  const h = new Date().getHours()
  return h < 5 ? 'Still up' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

export default function App({ user, onLogout }) {
  const [state, setState] = useState(() => load(user.id))
  const [view, setView] = useState('Today')
  const [left, setLeft] = useState(() => secondsLeft(state.timer))
  const [locked, setLocked] = useState(false)
  const [noiseOn, setNoiseOn] = useState(false)
  const [party, setParty] = useState(false)
  const [toast, setToast] = useState(null)
  const inputRef = useRef(null)
  const noteRef = useRef(null)
  const stateRef = useRef(state)
  stateRef.current = state

  const { tasks, timer, settings, history, activeId } = state
  const activeTask = tasks.find((t) => t.id === activeId && !t.done && isDue(t, state.day))
  const streak = streaks(history).current
  const { level, into } = totals(history)

  const update = useCallback((fn) => setState((s) => withToday(fn(rollOver(s)))), [])
  const patch = (id, changes) =>
    update((s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...changes } : t)) }))

  useEffect(() => save(user.id, state), [user.id, state])

  // Keep two open tabs in step with each other.
  useEffect(() => {
    const sync = (e) => {
      if (e.key !== dataKey(user.id)) return
      if (e.newValue === null) onLogout()
      else setState(load(user.id))
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [user.id, onLogout])

  // One clock for the countdown and the midnight reset. It reads real time,
  // so it stays accurate when the tab is in the background.
  useEffect(() => {
    const tick = () => {
      const s = stateRef.current
      const remaining = secondsLeft(s.timer)
      if (s.timer.running && remaining === 0) {
        const fresh = Date.now() - s.timer.endAt < 60000
        const message = s.timer.mode === 'focus' ? 'Focus session done. Take a break.' : 'Break over. Back to work.'
        const next = withToday(completeSession(rollOver(s)))
        stateRef.current = next
        setState(next)
        if (fresh) {
          if (s.settings.sound) sfx.chime()
          if (s.settings.notify) {
            try {
              new Notification('Lock In', { body: message, icon: '/favicon.svg' })
            } catch {
              // Some mobile browsers do not allow page notifications.
            }
          }
          setToast({ text: message })
        }
        return
      }
      setLeft(remaining)
      setState((prev) => rollOver(prev))
    }
    tick()
    const id = setInterval(tick, 250)
    return () => clearInterval(id)
  }, [timer])

  useEffect(() => {
    document.title = timer.running ? `${clock(left)} ${timer.mode === 'focus' ? 'Focus' : 'Break'}` : 'Lock In'
  }, [left, timer.running, timer.mode])

  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(null), 5000)
    return () => clearTimeout(id)
  }, [toast])

  useEffect(() => () => {
    sfx.setNoise(false)
    document.title = 'Lock In'
  }, [])

  const newTask = (fields) => ({
    id: uid(), estimate: 1, repeat: false, priority: 'Normal', tag: '', steps: [], spent: 0, done: false, ...fields,
  })
  const addTask = (s, task) => ({
    ...s,
    tasks: [...s.tasks, task],
    activeId: s.tasks.some((t) => t.id === s.activeId && !t.done) ? s.activeId : task.id,
  })

  const actions = {
    add: (fields) => {
      const task = newTask(fields)
      update((s) => addTask(s, task))
    },
    patch,
    patchState: (changes) => update((s) => ({ ...s, ...changes })),
    toggle: (id, el) => {
      const task = tasks.find((t) => t.id === id)
      if (!task.done) {
        const last =
          tasks.every((t) => !isDue(t, state.day) || t.done || t.id === id) &&
          !tasks.some((t) => !t.done && t.pushedOn === state.day)
        burst(el, last ? 140 : 18)
        if (settings.sound) (last ? sfx.chime : sfx.pop)()
        if (last) {
          setParty(true)
          setTimeout(() => setParty(false), 5000)
          setToast({ text: 'List cleared. Today counts toward your streak.' })
        }
      }
      update((s) => {
        const next = s.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
        const open = (t) => !t.done && isDue(t, s.day)
        const still = next.some((t) => t.id === s.activeId && open(t))
        return { ...s, tasks: next, activeId: still ? s.activeId : next.find(open)?.id ?? null }
      })
    },
    postpone: (id) => update((s) => ({
      ...s,
      tasks: s.tasks.map((t) => {
        if (t.id !== id) return t
        return isDue(t, s.day)
          ? { ...t, from: dayKey(daysAgo(-1)), pushedOn: s.day }
          : { ...t, from: undefined, pushedOn: undefined }
      }),
      activeId: s.activeId === id ? s.tasks.find((t) => t.id !== id && !t.done && isDue(t, s.day))?.id ?? null : s.activeId,
    })),
    remove: (id) => {
      const index = tasks.findIndex((t) => t.id === id)
      const task = tasks[index]
      update((s) => ({ ...s, tasks: s.tasks.filter((t) => t.id !== id) }))
      setToast({
        text: 'Task deleted',
        undo: () => update((s) => {
          if (s.tasks.some((t) => t.id === id)) return s
          const next = [...s.tasks]
          next.splice(index, 0, task)
          return { ...s, tasks: next }
        }),
      })
    },
    move: (fromId, toId) => update((s) => {
      const next = [...s.tasks]
      const from = next.findIndex((t) => t.id === fromId)
      const to = next.findIndex((t) => t.id === toId)
      if (from < 0 || to < 0) return s
      next.splice(to, 0, ...next.splice(from, 1))
      return { ...s, tasks: next }
    }),
    moveUp: (id) => update((s) => {
      const i = s.tasks.findIndex((t) => t.id === id)
      if (i < 1) return s
      const next = [...s.tasks]
      ;[next[i - 1], next[i]] = [next[i], next[i - 1]]
      return { ...s, tasks: next }
    }),
    sort: () => update((s) => ({
      ...s,
      tasks: [...s.tasks].sort((a, b) => PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority)),
    })),
    park: (text) => update((s) => ({ ...s, notes: [{ id: uid(), text }, ...s.notes] })),
    dropNote: (id) => update((s) => ({ ...s, notes: s.notes.filter((n) => n.id !== id) })),
    noteToTask: (note) => {
      const task = newTask({ title: note.text })
      update((s) => addTask({ ...s, notes: s.notes.filter((n) => n.id !== note.id) }, task))
    },
    toggleTimer: () => {
      if (settings.sound) sfx.unlock()
      update((s) => {
        const t = s.timer
        const remaining = secondsLeft(t)
        return {
          ...s,
          timer: t.running
            ? { ...t, running: false, endAt: null, left: remaining }
            : { ...t, running: true, endAt: Date.now() + remaining * 1000 },
        }
      })
    },
    setMode: (mode) => {
      if (mode !== timer.mode) update((s) => ({ ...s, timer: freshTimer(mode, s.settings, s.timer.round) }))
    },
    reset: () => update((s) => ({ ...s, timer: freshTimer(s.timer.mode, s.settings, s.timer.round) })),
    skip: () => update((s) => {
      const { mode, round } = s.timer
      const next = mode === 'focus' ? 'short' : 'focus'
      return { ...s, timer: freshTimer(next, s.settings, mode === 'long' ? 0 : round) }
    }),
    toggleNoise: () => {
      sfx.setNoise(!noiseOn)
      setNoiseOn(!noiseOn)
    },
    enterLock: () => {
      setView('Today')
      setLocked(true)
      document.documentElement.requestFullscreen?.().catch(() => {})
    },
  }

  const exitLock = () => {
    setLocked(false)
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
  }

  const changeSetting = (key, value) =>
    update((s) => {
      const next = { ...s.settings, [key]: value }
      const idle = !s.timer.running && key === s.timer.mode
      return { ...s, settings: next, timer: idle ? freshTimer(s.timer.mode, next, s.timer.round) : s.timer }
    })

  const keys = useRef(null)
  keys.current = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
    if (e.key === 'Escape') return locked && exitLock()
    if (e.target.closest('input, select, textarea')) return
    if (e.code === 'Space' && !e.target.closest('button')) {
      e.preventDefault()
      actions.toggleTimer()
    } else if (e.key.toLowerCase() === 'n' && !locked) {
      e.preventDefault()
      setView('Today')
      setTimeout(() => inputRef.current?.focus())
    } else if (e.key.toLowerCase() === 'd' && !locked) {
      e.preventDefault()
      setView('Today')
      setTimeout(() => noteRef.current?.focus())
    } else if (e.key.toLowerCase() === 'f') {
      locked ? exitLock() : actions.enterLock()
    }
  }
  useEffect(() => {
    const onKey = (e) => keys.current(e)
    // The browser swallows Esc in full screen, so follow the full screen state too.
    const onFullscreen = () => !document.fullscreenElement && setLocked(false)
    window.addEventListener('keydown', onKey)
    document.addEventListener('fullscreenchange', onFullscreen)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('fullscreenchange', onFullscreen)
    }
  }, [])

  const logout = () => {
    // Stop the clock so no focus time is counted while logged out.
    save(user.id, {
      ...state,
      timer: timer.running ? { ...timer, running: false, endAt: null, left: secondsLeft(timer) } : timer,
    })
    onLogout()
  }

  const mood = party ? 'party' : timer.mode !== 'focus' ? 'rest' : timer.running ? 'focus' : 'idle'
  const timerProps = { timer, settings, left, task: activeTask, mood, noiseOn, actions }

  if (locked) {
    return (
      <main className={`lockscreen mode-${timer.mode}`}>
        <button className="btn exit" onClick={exitLock}><Icon name="close" /> Leave full screen</button>
        <Timer {...timerProps} locked />
        {toast && <Toast toast={toast} close={() => setToast(null)} />}
      </main>
    )
  }

  return (
    <div className="shell">
      <aside className="rail">
        <div className="logo">Lock In</div>
        <nav>
          {VIEWS.map(([name, icon]) => (
            <button key={name} aria-current={view === name ? 'page' : undefined} onClick={() => setView(name)}>
              <Icon name={icon} /> {name}
            </button>
          ))}
        </nav>
        <div className="level">
          <strong>Level {level}</strong>
          <div className="meterbar"><i style={{ width: `${into / 2}%` }} /></div>
          <span>{200 - into} XP to level {level + 1}</span>
        </div>
        <button className="logout" onClick={logout}><Icon name="logout" /> Log out</button>
      </aside>

      <main className="content" key={view}>
        <header className="head">
          <div>
            <h1>{view === 'Today' ? `${greeting()}, ${user.username}` : view === 'Stats' ? 'Your progress' : 'Settings'}</h1>
            <p>{new Date().toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          </div>
          <div className="streak" title="Days in a row with every task finished">
            <strong>{streak}</strong> day streak
          </div>
        </header>

        {view === 'Today' && (
          <>
            <Timer {...timerProps} />
            <div className="workspace">
              <Tasks tasks={tasks} day={state.day} activeId={activeId} inputRef={inputRef} actions={actions} />
              <Side state={state} noteRef={noteRef} actions={actions} />
            </div>
          </>
        )}
        {view === 'Stats' && <Stats history={history} />}
        {view === 'Settings' && (
          <Settings
            user={user}
            state={state}
            onChange={changeSetting}
            onRestore={(data) => setState(data)}
            onDeleted={onLogout}
          />
        )}
      </main>

      {toast && <Toast toast={toast} close={() => setToast(null)} />}
    </div>
  )
}

function Toast({ toast, close }) {
  return (
    <div className="toast" role="status" key={toast.text}>
      {toast.text}
      {toast.undo && <button onClick={() => { toast.undo(); close() }}>Undo</button>}
      <button onClick={close} aria-label="Dismiss"><Icon name="close" size={16} /></button>
    </div>
  )
}

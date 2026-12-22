import { useState } from 'react'
import Icon from './Icon.jsx'
import { duration, emptyDay, isDue } from './store.js'

export default function Side({ state, noteRef, actions }) {
  const [text, setText] = useState('')
  const rec = state.history[state.day] || emptyDay
  const due = state.tasks.filter((t) => isDue(t, state.day))
  const done = due.filter((t) => t.done).length
  const goal = state.settings.goal
  const pct = Math.min(100, Math.round((rec.focus / goal) * 100))

  function submit(e) {
    e.preventDefault()
    if (!text.trim()) return
    actions.park(text.trim())
    setText('')
  }

  return (
    <div className="side">
      <section className="panel goal">
        <h2>Today</h2>
        <div className="stat">
          <span>Focus goal</span>
          <strong>{duration(rec.focus)} of {duration(goal)}</strong>
        </div>
        <div className="meterbar"><i style={{ width: `${pct}%` }} /></div>
        <div className="stat">
          <span>Tasks</span>
          <strong>{done} of {due.length}</strong>
        </div>
        <div className="meterbar"><i style={{ width: `${due.length ? (done / due.length) * 100 : 0}%` }} /></div>
        <p className="fine">Finish every task today to add to your streak.</p>
      </section>

      <section className="panel notes">
        <h2>Distraction pad</h2>
        <p className="fine">Something else on your mind? Write it here and get back to work.</p>
        <form onSubmit={submit}>
          <input ref={noteRef} value={text} onChange={(e) => setText(e.target.value)} placeholder="Reply to Sam later" aria-label="New note" maxLength={120} />
          <button className="btn square" aria-label="Save note"><Icon name="plus" /></button>
        </form>
        <ul>
          {state.notes.map((n) => (
            <li key={n.id}>
              <span>{n.text}</span>
              <button onClick={() => actions.noteToTask(n)} title="Turn into a task" aria-label="Turn into a task"><Icon name="today" size={16} /></button>
              <button onClick={() => actions.dropNote(n.id)} title="Delete note" aria-label="Delete note"><Icon name="close" size={16} /></button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

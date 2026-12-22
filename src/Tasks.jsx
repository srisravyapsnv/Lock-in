import { useLayoutEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'
import { PRIORITIES, TAGS, isDue, uid } from './store.js'

const FILTERS = ['To do', 'Done', 'Later', 'All']
const BLANK = { title: '', estimate: 1, repeat: false, priority: 'Normal', tag: '' }

// Slides rows to their new place when the order changes.
function useSlide(ref) {
  const last = useRef(new Map())
  useLayoutEffect(() => {
    const next = new Map()
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    for (const el of ref.current?.children || []) {
      const top = el.offsetTop
      const before = last.current.get(el.dataset.id)
      if (!still && before !== undefined && before !== top) {
        el.animate([{ transform: `translateY(${before - top}px)` }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.3,1.3,.5,1)' })
      }
      next.set(el.dataset.id, top)
    }
    last.current = next
  })
}

export default function Tasks({ tasks, day, activeId, inputRef, actions }) {
  const [draft, setDraft] = useState(BLANK)
  const [filter, setFilter] = useState('To do')
  const [tag, setTag] = useState('')
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(null)
  const [openId, setOpenId] = useState(null)
  const [step, setStep] = useState('')
  const [dragId, setDragId] = useState(null)
  const [leaving, setLeaving] = useState(null)
  const listRef = useRef(null)
  useSlide(listRef)

  const due = tasks.filter((t) => isDue(t, day))
  const counts = {
    'To do': due.filter((t) => !t.done).length,
    Done: due.filter((t) => t.done).length,
    Later: tasks.length - due.length,
    All: tasks.length,
  }
  const shown = tasks.filter((t) => {
    const inFilter =
      filter === 'All' ? true : filter === 'Later' ? !isDue(t, day) : isDue(t, day) && (filter === 'Done') === t.done
    return inFilter && (!tag || t.tag === tag) && t.title.toLowerCase().includes(query.trim().toLowerCase())
  })

  function submit(e) {
    e.preventDefault()
    if (!draft.title.trim()) return inputRef.current.focus()
    actions.add({ ...draft, title: draft.title.trim() })
    setDraft({ ...BLANK, tag: draft.tag })
    setFilter('To do')
    setQuery('')
    setTag('')
  }

  function saveEdit(e) {
    e.preventDefault()
    if (editing.title.trim()) actions.patch(editing.id, { title: editing.title.trim() })
    setEditing(null)
  }

  function addStep(e, t) {
    e.preventDefault()
    if (!step.trim()) return
    actions.patch(t.id, { steps: [...t.steps, { id: uid(), text: step.trim(), done: false }] })
    setStep('')
  }

  function remove(id) {
    setLeaving(id)
    setTimeout(() => {
      actions.remove(id)
      setLeaving(null)
    }, 220)
  }

  return (
    <section className="panel tasks" aria-label="Tasks">
      <h2>Your list</h2>

      <form className="add" onSubmit={submit}>
        <div className="add-row">
          <input ref={inputRef} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="What needs doing?" aria-label="New task" maxLength={120} />
          <button className="btn add-btn" type="submit"><Icon name="plus" /> <span>Add task</span></button>
        </div>
        <div className="add-options">
          <label>Priority
            <select value={draft.priority} onChange={(e) => setDraft({ ...draft, priority: e.target.value })}>
              {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
            </select>
          </label>
          <label>Tag
            <select value={draft.tag} onChange={(e) => setDraft({ ...draft, tag: e.target.value })}>
              <option value="">None</option>
              {TAGS.map((p) => <option key={p}>{p}</option>)}
            </select>
          </label>
          <label>Pomodoros
            <select value={draft.estimate} onChange={(e) => setDraft({ ...draft, estimate: Number(e.target.value) })}>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n}>{n}</option>)}
            </select>
          </label>
          <label>
            <input type="checkbox" checked={draft.repeat} onChange={(e) => setDraft({ ...draft, repeat: e.target.checked })} />
            Every day
          </label>
        </div>
      </form>

      <div className="toolbar">
        <div className="filters" role="group" aria-label="Show">
          {FILTERS.map((f) => (
            <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>{f} <b>{counts[f]}</b></button>
          ))}
        </div>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" aria-label="Search tasks" />
        <select value={tag} onChange={(e) => setTag(e.target.value)} aria-label="Filter by tag">
          <option value="">All tags</option>
          {TAGS.map((p) => <option key={p}>{p}</option>)}
        </select>
        <button className="link" onClick={actions.sort}>Sort by priority</button>
      </div>

      {shown.length === 0 ? (
        <p className="empty" key={filter}>
          {tasks.length === 0
            ? 'Nothing here yet. Add the first thing you want finished today.'
            : query || tag
              ? 'No tasks match. Clear the search or tag filter.'
              : { 'To do': 'Nothing left for today.', Done: 'Nothing finished yet.', Later: 'Nothing waiting for tomorrow.', All: '' }[filter]}
        </p>
      ) : (
        <ul className="list" ref={listRef}>
          {shown.map((t) => {
            const later = !isDue(t, day)
            const stepsDone = t.steps.filter((s) => s.done).length
            return (
              <li
                key={t.id}
                data-id={t.id}
                className={[t.done && 'done', t.id === activeId && 'active', t.id === dragId && 'dragging', t.id === leaving && 'leaving', `p-${t.priority}`].filter(Boolean).join(' ')}
                draggable={!editing && openId !== t.id}
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/plain', t.id)
                  setDragId(t.id)
                }}
                onDragEnd={() => setDragId(null)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault()
                  if (dragId) actions.move(dragId, t.id)
                }}
              >
                <div className="row">
                  <button className="check" role="checkbox" aria-checked={t.done} disabled={later} aria-label={`Mark "${t.title}" as ${t.done ? 'not done' : 'done'}`} onClick={(e) => actions.toggle(t.id, e.currentTarget)}>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l5 5L20 6" /></svg>
                  </button>

                  {editing?.id === t.id ? (
                    <form className="edit" onSubmit={saveEdit}>
                      <input autoFocus value={editing.title} maxLength={120} aria-label="Task name" onChange={(e) => setEditing({ ...editing, title: e.target.value })} onBlur={saveEdit} onKeyDown={(e) => e.key === 'Escape' && setEditing(null)} />
                    </form>
                  ) : (
                    <button className="task-main" onClick={() => !t.done && !later && actions.patchState({ activeId: t.id })} aria-pressed={t.id === activeId}>
                      <span className="task-title"><span>{t.title}</span></span>
                      <span className="task-meta">
                        {t.priority !== 'Normal' && <span className={`tag pri-${t.priority}`}>{t.priority}</span>}
                        {t.tag && <span className="tag">{t.tag}</span>}
                        {t.repeat && <span className="tag">Daily</span>}
                        {later && <span className="tag">Tomorrow</span>}
                        {t.id === activeId && <span className="tag now-tag">Focusing</span>}
                        <span>{t.spent}/{t.estimate} pomodoros</span>
                        {t.steps.length > 0 && <span>{stepsDone}/{t.steps.length} steps</span>}
                      </span>
                    </button>
                  )}

                  <div className="row-actions">
                    <button onClick={() => { setOpenId(openId === t.id ? null : t.id); setStep('') }} aria-expanded={openId === t.id} aria-label="Steps" title="Break into steps"><Icon name="steps" size={17} /></button>
                    {!t.done && (
                      <button onClick={() => actions.postpone(t.id)} aria-pressed={later} aria-label={later ? 'Bring back to today' : 'Move to tomorrow'} title={later ? 'Bring back to today' : 'Move to tomorrow'}><Icon name="later" size={17} /></button>
                    )}
                    <button onClick={() => actions.patch(t.id, { repeat: !t.repeat })} aria-pressed={t.repeat} aria-label="Repeat every day" title="Repeat every day"><Icon name="repeat" size={17} /></button>
                    <button onClick={() => actions.moveUp(t.id)} disabled={tasks[0].id === t.id} aria-label="Move up" title="Move up"><Icon name="up" size={17} /></button>
                    <button onClick={() => setEditing({ id: t.id, title: t.title })} aria-label="Edit task" title="Edit"><Icon name="edit" size={17} /></button>
                    <button onClick={() => remove(t.id)} aria-label="Delete task" title="Delete"><Icon name="close" size={17} /></button>
                  </div>
                </div>

                {openId === t.id && (
                  <div className="steps">
                    {t.steps.map((s) => (
                      <div key={s.id} className="step">
                        <label className={s.done ? 'struck' : ''}>
                          <input type="checkbox" checked={s.done} onChange={() => actions.patch(t.id, { steps: t.steps.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)) })} />
                          {s.text}
                        </label>
                        <button aria-label={`Remove step ${s.text}`} onClick={() => actions.patch(t.id, { steps: t.steps.filter((x) => x.id !== s.id) })}><Icon name="close" size={14} /></button>
                      </div>
                    ))}
                    <form onSubmit={(e) => addStep(e, t)}>
                      <input autoFocus value={step} onChange={(e) => setStep(e.target.value)} placeholder="Add a small step, then press Enter" aria-label="New step" maxLength={100} />
                    </form>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

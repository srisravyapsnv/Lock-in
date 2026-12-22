import { dayKey, daysAgo, duration, emptyDay, streaks, totals } from './store.js'

export default function Stats({ history }) {
  const { current, best } = streaks(history)
  const all = totals(history)
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = daysAgo(6 - i)
    return { date, ...(history[dayKey(date)] || emptyDay) }
  })
  const max = Math.max(60, ...week.map((d) => d.focus))
  const sinceMonday = (new Date().getDay() + 6) % 7
  const grid = Array.from({ length: 84 }, (_, i) => {
    const offset = 77 + sinceMonday - i
    const date = daysAgo(offset)
    return { date, future: offset < 0, ...(history[dayKey(date)] || emptyDay) }
  })
  const badges = [
    ['First session', 'Finish one focus session', all.sessions, 1],
    ['Clean sweep', 'Clear your whole list once', all.cleared, 1],
    ['Deep day', 'Four focus sessions in one day', all.most, 4],
    ['On a roll', 'Keep a 3 day streak', best, 3],
    ['Locked in', 'Keep a 7 day streak', best, 7],
    ['Unbreakable', 'Keep a 30 day streak', best, 30],
    ['Ten hours', 'Focus for 10 hours in total', Math.floor(all.focus / 60), 10],
    ['Centurion', 'Finish 100 tasks', all.done, 100],
  ]
  const cards = [
    [current, 'day streak', 'orange'],
    [best, 'best streak', 'lime'],
    [duration(all.focus), 'total focus', 'blue'],
    [all.done, 'tasks finished', 'lilac'],
  ]

  return (
    <>
      <ul className="cards">
        {cards.map(([value, label, color]) => (
          <li key={label} className={color}><strong>{value}</strong>{label}</li>
        ))}
      </ul>

      <div className="charts">
        <section className="panel">
          <h2>Focus time, last 7 days</h2>
          <div className="week">
            {week.map((d) => (
              <div key={dayKey(d.date)}>
                <span>{d.focus ? duration(d.focus) : '0'}</span>
                <div className="col">{d.focus > 0 && <i style={{ height: `${(d.focus / max) * 100}%` }} />}</div>
                <span>{d.date.toLocaleDateString('en', { weekday: 'short' })}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="panel">
          <h2>Last 12 weeks</h2>
          <div className="heat">
            {grid.map((d) => (
              <i key={dayKey(d.date)} className={d.future ? 'future' : d.cleared ? 'cleared' : d.done || d.sessions ? 'partial' : ''} title={`${d.date.toDateString()}: ${d.done} tasks, ${duration(d.focus)} focus`} />
            ))}
          </div>
          <p className="legend"><i className="cleared" /> List cleared <i className="partial" /> Some progress <i /> No activity</p>
        </section>
      </div>

      <h2 className="section-title">Badges</h2>
      <ul className="badges">
        {badges.map(([name, how, have, need]) => (
          <li key={name} className={have >= need ? 'earned' : ''}>
            <strong>{name}</strong>
            <span>{how}</span>
            <div className="meterbar"><i style={{ width: `${Math.min(100, (have / need) * 100)}%` }} /></div>
            <span>{have >= need ? 'Earned' : `${have} of ${need}`}</span>
          </li>
        ))}
      </ul>
    </>
  )
}

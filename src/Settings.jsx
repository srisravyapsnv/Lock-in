import { useState } from 'react'
import { changePassword, deleteAccount } from './auth.js'
import { normalise } from './store.js'

const NUMBERS = [
  ['focus', 'Focus minutes', 180],
  ['short', 'Short break minutes', 60],
  ['long', 'Long break minutes', 90],
  ['rounds', 'Sessions before a long break', 8],
  ['goal', 'Daily focus goal in minutes', 960],
]
const TOGGLES = [
  ['autoBreak', 'Start breaks automatically'],
  ['sound', 'Play sounds'],
  ['notify', 'Notify me when a session ends'],
]

export default function Settings({ user, state, onChange, onRestore, onDeleted }) {
  const [msg, setMsg] = useState({})
  const [pass, setPass] = useState({ current: '', next: '', remove: '' })
  const [backup, setBackup] = useState('')
  const [confirming, setConfirming] = useState(false)
  const { settings } = state
  const say = (where, text) => setMsg({ [where]: text })
  const note = (where) => msg[where] && <p className="notice" role="status">{msg[where]}</p>

  async function toggle(key, value) {
    if (key === 'notify' && value) {
      let permission = 'denied'
      try {
        permission = await Notification.requestPermission()
      } catch {
        permission = 'denied'
      }
      if (permission !== 'granted') return say('timer', 'Notifications are blocked. Allow them for this site in your browser settings.')
    }
    onChange(key, value)
  }

  async function password(e) {
    e.preventDefault()
    try {
      await changePassword(user.id, pass.current, pass.next)
      setPass({ ...pass, current: '', next: '' })
      say('password', 'Password changed.')
    } catch (err) {
      say('password', err.message)
    }
  }

  async function copy() {
    const text = JSON.stringify(state)
    try {
      await navigator.clipboard.writeText(text)
      say('backup', 'Backup copied. Paste it somewhere safe.')
    } catch {
      setBackup(text)
      say('backup', 'Copy the text in the box and keep it somewhere safe.')
    }
  }

  function restore() {
    try {
      const data = JSON.parse(backup)
      if (!Array.isArray(data.tasks) || typeof data.history !== 'object') throw new Error()
      onRestore(normalise(data))
      setBackup('')
      say('backup', 'Backup restored.')
    } catch {
      say('backup', 'That is not a Lock In backup. Paste the whole text you copied.')
    }
  }

  async function remove(e) {
    e.preventDefault()
    try {
      await deleteAccount(user.id, pass.remove)
      onDeleted()
    } catch (err) {
      say('remove', err.message)
    }
  }

  return (
    <div className="settings">
      <section className="panel">
        <h2>Timer</h2>
        {NUMBERS.map(([key, label, max]) => (
          <label className="setting" key={key}>
            {label}
            <input type="number" min="1" max={max} key={settings[key]} defaultValue={settings[key]}
              onBlur={(e) => {
                const n = Math.round(Number(e.target.value))
                const value = n >= 1 ? Math.min(n, max) : settings[key]
                e.target.value = value
                if (value !== settings[key]) onChange(key, value)
              }}
              onKeyDown={(e) => e.key === 'Enter' && e.target.blur()}
            />
          </label>
        ))}
        {TOGGLES.map(([key, label]) => (
          <label className="setting" key={key}>
            {label}
            <input type="checkbox" checked={settings[key]} onChange={(e) => toggle(key, e.target.checked)} />
          </label>
        ))}
        {note('timer')}
        <h2>Keyboard shortcuts</h2>
        <dl className="keys">
          <dt><kbd>Space</kbd></dt><dd>Start or pause the timer</dd>
          <dt><kbd>N</kbd></dt><dd>Add a new task</dd>
          <dt><kbd>D</kbd></dt><dd>Write in the distraction pad</dd>
          <dt><kbd>F</kbd></dt><dd>Full screen focus</dd>
          <dt><kbd>Esc</kbd></dt><dd>Leave full screen focus</dd>
        </dl>
      </section>

      <section className="panel">
        <h2>Account</h2>
        <p><strong>{user.username}</strong><br />{user.email}</p>
        <form className="stack" onSubmit={password}>
          <input type="password" autoComplete="current-password" placeholder="Current password" aria-label="Current password" value={pass.current} onChange={(e) => setPass({ ...pass, current: e.target.value })} required />
          <input type="password" autoComplete="new-password" placeholder="New password" aria-label="New password" value={pass.next} onChange={(e) => setPass({ ...pass, next: e.target.value })} required />
          <button className="btn">Change password</button>
          {note('password')}
        </form>

        <h2>Backup</h2>
        <div className="stack">
          <button className="btn" onClick={copy}>Copy my data</button>
          <textarea rows="3" placeholder="Paste a backup here to restore it" aria-label="Backup text" value={backup} onChange={(e) => setBackup(e.target.value)} />
          <button className="btn" onClick={restore} disabled={!backup.trim()}>Restore backup</button>
          {note('backup')}
        </div>

        <h2>Delete account</h2>
        {confirming ? (
          <form className="stack" onSubmit={remove}>
            <p>This erases your tasks, streak and stats on this device.</p>
            <input type="password" autoFocus placeholder="Your password" aria-label="Password to delete account" value={pass.remove} onChange={(e) => setPass({ ...pass, remove: e.target.value })} required />
            <button className="btn danger">Delete account for good</button>
            <button className="btn" type="button" onClick={() => setConfirming(false)}>Keep my account</button>
            {note('remove')}
          </form>
        ) : (
          <button className="btn" onClick={() => setConfirming(true)}>Delete account</button>
        )}
      </section>
    </div>
  )
}

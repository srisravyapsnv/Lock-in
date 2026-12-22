import { useState } from 'react'
import Mascot from './Mascot.jsx'
import { checkSignup, hasAccounts, logIn, signUp } from './auth.js'

const EMPTY = { username: '', email: '', identifier: '', password: '' }
const WORDS = ['Plan it', 'Lock in', 'Cross it off', 'Take a break', 'Show up tomorrow']

const strength = (p) =>
  [p.length >= 8, /[a-z]/.test(p) && /[A-Z]/.test(p), /\d/.test(p), /[^A-Za-z0-9]/.test(p) || p.length >= 14].filter(Boolean).length

export default function Auth({ onLogin }) {
  const [mode, setMode] = useState(() => (hasAccounts() ? 'login' : 'signup'))
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [notice, setNotice] = useState('')
  const [remember, setRemember] = useState(true)
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [typing, setTyping] = useState(false)
  const [opened, setOpened] = useState(false)
  const [shake, setShake] = useState(0)
  const signup = mode === 'signup'

  const set = (key) => (e) => {
    setForm({ ...form, [key]: e.target.value })
    setErrors({ ...errors, [key]: undefined, form: undefined })
  }

  function swap(next) {
    setMode(next)
    setErrors({})
    setNotice('')
    setShow(false)
    setForm(EMPTY)
  }

  function fail(found) {
    setErrors(found)
    setShake((n) => n + 1)
  }

  async function submit(e) {
    e.preventDefault()
    if (busy) return
    setNotice('')
    try {
      if (signup) {
        const found = checkSignup(form)
        if (Object.keys(found).length) return fail(found)
        setBusy(true)
        await signUp(form)
        setMode('login')
        setForm({ ...EMPTY, identifier: form.username.trim() })
        setShow(false)
        setNotice('Account created. Log in to continue.')
      } else {
        if (!form.identifier.trim() || !form.password) return fail({ form: 'Fill in both fields.' })
        setBusy(true)
        const user = await logIn(form.identifier, form.password, remember)
        setOpened(true)
        setTimeout(() => onLogin(user), 700)
        return
      }
    } catch (err) {
      fail({ form: err.message })
    }
    setBusy(false)
  }

  const field = (key, label, props) => (
    <div className="field">
      <label htmlFor={key}>{label}</label>
      <input id={key} value={form[key]} onChange={set(key)} aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `${key}-error` : undefined} {...props} />
      {errors[key] && <p className="error" id={`${key}-error`}>{errors[key]}</p>}
    </div>
  )

  return (
    <main className={`auth ${opened ? 'leaving' : ''}`}>
      <section className="auth-art">
        <div className="logo">Lock In</div>
        <h1>Shut the noise out.</h1>
        <Mascot mood={opened ? 'party' : typing && !show ? 'shy' : 'idle'} />
        <div className="ticker" aria-hidden="true">
          <div>
            {[...WORDS, ...WORDS, ...WORDS, ...WORDS].map((w, i) => <span key={i}>{w}</span>)}
          </div>
        </div>
      </section>

      <section className="auth-side">
        <div className={`auth-box ${shake ? (shake % 2 ? 'shake-a' : 'shake-b') : ''}`}>
          <div className="switch" role="group" aria-label="Account">
            <span className={`slider ${signup ? '' : 'right'}`} />
            <button type="button" aria-pressed={signup} onClick={() => swap('signup')}>Sign up</button>
            <button type="button" aria-pressed={!signup} onClick={() => swap('login')}>Log in</button>
          </div>

          <form key={mode} onSubmit={submit} noValidate>
            <h2>{signup ? 'Create your account' : 'Welcome back'}</h2>
            {notice && <p className="notice" role="status">{notice}</p>}
            {signup ? (
              <>
                {field('username', 'Username', { autoComplete: 'username', autoFocus: true })}
                {field('email', 'Email', { type: 'email', autoComplete: 'email' })}
              </>
            ) : (
              field('identifier', 'Username or email', { autoComplete: 'username', autoFocus: !form.identifier })
            )}
            {field('password', 'Password', {
              type: show ? 'text' : 'password',
              autoComplete: signup ? 'new-password' : 'current-password',
              autoFocus: !signup && Boolean(form.identifier),
              onFocus: () => setTyping(true),
              onBlur: () => setTyping(false),
            })}
            {signup && (
              <div className={`meter s${strength(form.password)}`} aria-label={`Password strength ${strength(form.password)} of 4`}>
                <i /><i /><i /><i />
              </div>
            )}
            <div className="auth-row">
              <label><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show password</label>
              {!signup && <label><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Stay logged in</label>}
            </div>
            {errors.form && <p className="error" role="alert">{errors.form}</p>}
            <button className="btn primary wide" type="submit" disabled={busy}>
              {busy ? (signup ? 'Creating account' : 'Logging in') : signup ? 'Create account' : 'Log in'}
            </button>
          </form>
          <p className="fine">Your account is saved on this device only, so there is no email password reset.</p>
        </div>
      </section>
    </main>
  )
}

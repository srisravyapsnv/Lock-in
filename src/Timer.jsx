import Icon from './Icon.jsx'
import Mascot from './Mascot.jsx'
import { MODES, clock } from './store.js'

export default function Timer({ timer, settings, left, task, mood, noiseOn, actions, locked }) {
  const total = settings[timer.mode] * 60
  const progress = Math.min(1, Math.max(0, 1 - left / total))
  const ticks = 40

  return (
    <section className={`timer mode-${timer.mode}`} aria-label="Pomodoro timer">
      <div className="timer-main">
        <div className="segmented" role="group" aria-label="Timer type">
          {Object.entries(MODES).map(([key, label]) => (
            <button key={key} aria-pressed={timer.mode === key} onClick={() => actions.setMode(key)}>{label}</button>
          ))}
        </div>

        <div className="time" role="timer" aria-label={clock(left)}>
          {clock(left).split('').map((c, i) => (
            <span key={i} className={c === ':' ? 'colon' : 'digit'} aria-hidden="true">
              <b key={c}>{c}</b>
            </span>
          ))}
        </div>

        <div className="ticks" role="progressbar" aria-label="Session progress" aria-valuenow={Math.round(progress * 100)}>
          {Array.from({ length: ticks }, (_, i) => <i key={i} className={i < Math.floor(progress * ticks) ? 'full' : ''} />)}
        </div>

        <p className="now">
          {timer.mode !== 'focus'
            ? 'Stand up, drink some water and look away from the screen.'
            : task
              ? <>Working on <strong>{task.title}</strong></>
              : 'Pick a task from your list, then start.'}
        </p>

        <div className="controls">
          <button className="btn primary start" onClick={actions.toggleTimer}>
            <Icon name={timer.running ? 'pause' : 'play'} />
            {timer.running ? 'Pause' : left < total ? 'Resume' : 'Start'}
          </button>
          <button className="btn square" onClick={actions.reset} aria-label="Reset timer" title="Reset"><Icon name="reset" /></button>
          <button className="btn square" onClick={actions.skip} aria-label="Skip to next session" title="Skip"><Icon name="skip" /></button>
          <button className="btn square" onClick={actions.toggleNoise} aria-pressed={noiseOn} aria-label="Background noise" title="Background noise"><Icon name="sound" /></button>
          {!locked && (
            <button className="btn square" onClick={actions.enterLock} aria-label="Full screen focus" title="Full screen focus"><Icon name="expand" /></button>
          )}
        </div>

        <div className="rounds" aria-label={`${timer.round} of ${settings.rounds} sessions before a long break`}>
          {Array.from({ length: settings.rounds }, (_, i) => <i key={i} className={i < timer.round ? 'full' : ''} />)}
          <span>until a long break</span>
        </div>
      </div>
      <Mascot mood={mood} />
    </section>
  )
}

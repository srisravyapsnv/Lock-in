// Sounds are generated in the browser, so there are no audio files to load.
let ctx = null
let noise = null

function audio() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)()
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

function tone(freq, start, length, type = 'square', volume = 0.06) {
  const a = audio()
  const osc = a.createOscillator()
  const gain = a.createGain()
  const t = a.currentTime + start
  osc.type = type
  osc.frequency.value = freq
  gain.gain.setValueAtTime(volume, t)
  gain.gain.exponentialRampToValueAtTime(0.001, t + length)
  osc.connect(gain).connect(a.destination)
  osc.start(t)
  osc.stop(t + length)
}

export const unlock = () => audio()
export const pop = () => {
  tone(520, 0, 0.08)
  tone(780, 0.07, 0.12)
}
export const chime = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.16, 0.4, 'triangle', 0.18))

// Soft brown noise to cover up the room while you work.
export function setNoise(on) {
  if (!on) {
    noise?.stop()
    noise = null
    return
  }
  if (noise) return
  const a = audio()
  const buffer = a.createBuffer(1, a.sampleRate * 6, a.sampleRate)
  const data = buffer.getChannelData(0)
  let last = 0
  for (let i = 0; i < data.length; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02
    data[i] = last * 3.5
  }
  noise = a.createBufferSource()
  noise.buffer = buffer
  noise.loop = true
  const gain = a.createGain()
  gain.gain.value = 0.14
  noise.connect(gain).connect(a.destination)
  noise.start()
}

// Web Audio API — cero assets, todo sintético

let ctx: AudioContext | null = null

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    } catch {
      return null
    }
  }
  return ctx
}

export function soundsEnabled(): boolean {
  return localStorage.getItem('finni_sounds') !== 'false'
}

function guard(): AudioContext | null {
  if (!soundsEnabled()) return null
  const c = getCtx()
  if (!c) return null
  // Respeta silencio del sistema iOS
  if (c.state === 'suspended') c.resume()
  return c
}

function note(
  c: AudioContext,
  type: OscillatorType,
  freq: number,
  start: number,
  duration: number,
  gainPeak = 0.3,
) {
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.connect(gain)
  gain.connect(c.destination)
  osc.type = type
  osc.frequency.setValueAtTime(freq, start)
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(gainPeak, start + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration)
  osc.start(start)
  osc.stop(start + duration)
}

export function playIngreso() {
  const c = guard()
  if (!c) return
  const t = c.currentTime
  note(c, 'triangle', 587.33, t,        0.18, 0.25) // D5
  note(c, 'triangle', 880,    t + 0.12, 0.25, 0.25) // A5
}

export function playGasto() {
  const c = guard()
  if (!c) return
  const t = c.currentTime
  note(c, 'triangle', 440,    t,        0.12, 0.2)  // A4
  note(c, 'triangle', 277.18, t + 0.09, 0.18, 0.2)  // C#4
}

export function playDelete() {
  const c = guard()
  if (!c) return
  const t = c.currentTime
  // Swoosh con noise bandpass + tono descendente
  const buf = c.createBuffer(1, c.sampleRate * 0.15, c.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const src = c.createBufferSource()
  src.buffer = buf
  const filter = c.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = 1800
  filter.Q.value = 0.8
  const gain = c.createGain()
  gain.gain.setValueAtTime(0.15, t)
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15)
  src.connect(filter)
  filter.connect(gain)
  gain.connect(c.destination)
  src.start(t)
  note(c, 'sine', 300, t, 0.2, 0.15)
}

export function playSuccess() {
  const c = guard()
  if (!c) return
  const t = c.currentTime
  note(c, 'triangle', 659.25, t,        0.12, 0.3)  // E5
  note(c, 'triangle', 783.99, t + 0.1,  0.12, 0.3)  // G5
  note(c, 'triangle', 1046.5, t + 0.2,  0.2,  0.3)  // C6
  note(c, 'sine',     2093,   t + 0.3,  0.15, 0.1)  // C7 brillo
}

export function playError() {
  const c = guard()
  if (!c) return
  const t = c.currentTime
  note(c, 'square', 220, t,        0.12, 0.15)
  note(c, 'square', 196, t + 0.12, 0.15, 0.15)
}

export function playClick() {
  const c = guard()
  if (!c) return
  note(c, 'sine', 1200, c.currentTime, 0.04, 0.08)
}

export function playSheetOpen() {
  const c = guard()
  if (!c) return
  const t = c.currentTime
  const buf = c.createBuffer(1, c.sampleRate * 0.1, c.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const src = c.createBufferSource()
  src.buffer = buf
  const filter = c.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = 2200
  filter.Q.value = 1
  const gain = c.createGain()
  gain.gain.setValueAtTime(0.08, t)
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1)
  src.connect(filter)
  filter.connect(gain)
  gain.connect(c.destination)
  src.start(t)
}

export function playSheetClose() {
  const c = guard()
  if (!c) return
  const t = c.currentTime
  const buf = c.createBuffer(1, c.sampleRate * 0.1, c.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const src = c.createBufferSource()
  src.buffer = buf
  const filter = c.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = 1100
  filter.Q.value = 1
  const gain = c.createGain()
  gain.gain.setValueAtTime(0.08, t)
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1)
  src.connect(filter)
  filter.connect(gain)
  gain.connect(c.destination)
  src.start(t)
}

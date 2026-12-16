// Seconds on the 136.4 s MP3. Approximate vocal landmarks, then instrumental practice.
// Start, turn, floor bounce, rebound, contact, step, finish.
const reps = [
  [0, 4, 7, 8, 10, 11, 13],
  [13, 23, 26, 27, 29, 30, 31.5],
  [31.5, 34, 38, 39, 42.3, 44, 45.5],
  [45.5, 48, 49, 50, 58, 60, 62],
  [62, 67, 69, 70, 75, 76, 77.5],
  [77.5, 80, 84, 85, 88.6, 90.5, 91.5],
  [91.5, 92, 92.6, 93, 94.5, 95, 96],
]
for (let t = 96; t < 136; t += 8)
  reps.push([t, t + 1, t + 2, t + 3, t + 5, t + 6, t + 8])
export function pose(t) {
  const [start, turn, bounce, glass, hit, step, end] = reps
    .filter((r) => t >= r[0])
    .pop()
  const ease = (a, b) => {
    const x = Math.min(1, Math.max(0, (t - a) / (b - a)))
    return x * x * (3 - 2 * x)
  }
  const reset = ease(step + 0.15, end),
    swing = ease(hit - 0.65, hit + 0.65) - reset,
    low = ease(turn, bounce) - ease(hit, step),
    coil =
      ease(turn - 0.35, Math.min(turn + 1.5, bounce)) *
      (1 - ease(hit - 0.65, hit + 0.65)),
    stride = ease(hit + 0.15, step) - reset
  const [cue, focus] =
    t >= 136
      ? ['Finish', 'Ready']
      : t >= step
        ? ['Recover balance', 'Ankle']
        : t > hit + 0.15
          ? ['Step into court', 'Ankle']
          : t >= hit - 0.45
            ? ['Meet the falling ball', 'Forearm']
            : t >= glass
              ? ['Track the rebound low', 'Knees']
              : t >= bounce
                ? ['Let the ball reach the glass', 'Knees']
                : t >= turn - 0.35
                  ? ['Turn side-on', 'Shoulders']
                  : ['Leave space behind you', 'Feet']
  return {
    cue,
    focus,
    coil,
    low,
    stride,
    swing,
    bend: Math.round(14 * low - 17 * stride),
    start,
    bounce,
    glass,
    hit,
    step,
    end,
  }
}
export function clock(draw) {
  const $ = (id) => document.getElementById(id),
    slider = $('time'),
    play = $('play'),
    audio = new Audio()
  let t = 0,
    started = null,
    rate = 1,
    frame,
    url
  function show(v) {
    t = Math.min(136.4, Math.max(0, v))
    slider.value = t
    $('stamp').textContent = t.toFixed(2) + ' s'
    const p = pose(t)
    $('cue').textContent = p.cue
    $('focus').textContent = p.focus
    draw(p, t)
  }
  function stop() {
    cancelAnimationFrame(frame)
    started = null
    audio.pause()
    play.textContent = 'Play'
  }
  function tick() {
    show(
      audio.src
        ? audio.currentTime
        : t + ((performance.now() - started) * rate) / 1000,
    )
    started = performance.now()
    if (t >= 136.39 || audio.ended) stop()
    else frame = requestAnimationFrame(tick)
  }
  function seek(v) {
    show(v)
    if (audio.src) audio.currentTime = t
    if (started !== null) started = performance.now()
  }
  play.onclick = async () => {
    if (started !== null) return stop()
    if (t >= 136.39) seek(0)
    started = performance.now()
    play.textContent = 'Pause'
    if (audio.src) {
      audio.currentTime = t
      audio.playbackRate = rate
      try {
        await audio.play()
      } catch {
        stop()
        $('sound').textContent = 'Cannot play this file'
        return
      }
    }
    if (started !== null) tick()
  }
  slider.oninput = () => seek(+slider.value)
  $('speed').onchange = (e) => {
    rate = +e.target.value
    audio.playbackRate = rate
  }
  document
    .querySelectorAll('[data-t]')
    .forEach((b) => (b.onclick = () => seek(+b.dataset.t)))
  $('file').onchange = (e) => {
    const f = e.target.files[0]
    if (!f) return
    stop()
    if (url) URL.revokeObjectURL(url)
    audio.src = url = URL.createObjectURL(f)
    $('sound').textContent = f.name
  }
  audio.onloadedmetadata = () => {
    if (Math.abs(audio.duration - 136.4) > 0.5)
      $('sound').textContent = 'Different duration. Cues may drift.'
  }
  // OFFLINE_TRACK
  show(0)
  play.disabled = false
}

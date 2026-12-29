// Ton, Bildschirm wach halten
let ctx = null, lock = null, want = false;
export function unlock() { // muss aus einem Fingertipp heraus aufgerufen werden
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'transient';
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state !== 'running') ctx.resume();
  } catch { /* ohne Ton weiter */ }
}
export function beep(kind = 'ende') {
  if (!ctx || ctx.state !== 'running') return;
  const notes = kind === 'ende' ? [[880, 0, .16], [880, .24, .16], [1320, .48, .38]] : [[660, 0, .09]];
  for (const [f, t, d] of notes) {
    const o = ctx.createOscillator(), g = ctx.createGain(), s = ctx.currentTime + t;
    o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.6, s + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, s + d);
    o.connect(g).connect(ctx.destination); o.start(s); o.stop(s + d + 0.02);
  }
}
async function acquire() { try { if (want && !lock && document.visibilityState === 'visible') { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); if (!want) lock.release(); } } catch { lock = null; } }
export const wach = (on) => { want = on; if (on) acquire(); else lock?.release(); };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { acquire(); if (ctx && ctx.state !== 'running') ctx.resume?.().catch(() => {}); } });

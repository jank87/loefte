// Beispielverlauf für das Beispielprofil: 8 Wochen, mit den echten Regeln der App erzeugt.
import { EX } from './exercises.js';
import { buildWeek } from './plan.js';
import { suggest, nextSet } from './progress.js';
export function beispiel(profile, wochen = 8, now = Date.now()) {
  const sessions = []; let plan = null, z = 7; const rnd = () => (z = (z * 16807) % 2147483647) / 2147483647;
  for (let w = 0; w < wochen; w++) {
    plan = buildWeek(profile, plan);
    plan.days.forEach((day, d) => {
      if (w === 4 && d === 2) return; // eine ausgelassene Einheit
      const start = now - ((wochen - w) * 7 - d * 2 - 1) * 864e5 - 36e5 * (2 + rnd() * 2); let t = start + 5e5;
      const items = day.items.map((p) => { const it = { ...p, vor: suggest(p.ex, p.range, sessions, profile, start), done: [] }; it.stufe = it.vor.stufe;
        for (let k = 0; k < p.sets; k++) { const n = nextSet(it, profile), rir = [1, 2, 2, 1, 0][Math.floor(rnd() * 5)]; it.done.push({ w: n.w, r: Math.max(1, Math.min(p.range[1], n.r + (rir && rnd() > 0.45 ? (EX[p.ex].halten ? 5 : 1) : 0))), rir, at: (t += 1.7e5) }); }
        const { ex, role, range, sets, done, stufe } = it; return { ex, role, range, sets, done, stufe }; });
      sessions.push({ id: `probe${w}${d}`, start, ende: t, items });
    });
  }
  return { sessions, plan: buildWeek(profile, plan) };
}

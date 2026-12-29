// Aufwärmen: Kreislauf, Mobilität, leichte Sätze der ersten Grundübung. Harte Obergrenze 10 Minuten.
import { EX } from './exercises.js';
export const WARM_MAX = 600;
export const warmBudget = (min) => Math.min(WARM_MAX, min <= 30 ? 300 : min <= 45 ? 420 : min <= 60 ? 510 : 600);
export const WARM_MOVES = {
  marschieren: { name: 'Marschieren auf der Stelle', tipp: 'Knie locker anheben, Arme mitschwingen. Langsam schneller werden.' },
  armkreisen: { name: 'Armkreisen', tipp: 'Große, ruhige Kreise. Nach der Hälfte die Richtung wechseln.' },
  hueftbeuge: { name: 'Hüftbeuge ohne Gewicht', tipp: 'Hüfte nach hinten schieben, Rücken lang lassen.' },
  kniebeugeFrei: { name: 'Tiefe Kniebeuge ohne Gewicht', tipp: 'Unten kurz bleiben, Knie sanft nach außen drücken.' },
};
const MOB = { knie: 'kniebeugeFrei', huefte: 'hueftbeuge', 'druecken-h': 'armkreisen', 'druecken-v': 'armkreisen', 'ziehen-h': 'armkreisen', 'ziehen-v': 'armkreisen' };
const MOB_LAST = { kniebeugeFrei: { knie: 2, huefte: 1 }, hueftbeuge: { lws: 2 }, armkreisen: { schulter: 3 }, marschieren: {} };

// weightFor(ex) liefert das vorgeschlagene Arbeitsgewicht, round(ex, kg) rundet auf ladbares Gewicht
export function buildWarmup(items, p, weightFor, round) {
  const budget = warmBudget(p.dauer), parts = [];
  parts.push({ typ: 'Kreislauf', move: 'marschieren', sek: budget <= 300 ? 80 : budget <= 420 ? 110 : 140 });
  const mobs = [...new Set(items.map((i) => MOB[EX[i.ex].muster]).filter(Boolean))]
    .filter((m) => !Object.entries(p.beschwerden || {}).some(([r, s]) => s && (MOB_LAST[m][r] || 0) >= (s === 2 ? 2 : 3)));
  for (const m of mobs) parts.push({ typ: 'Mobilität', move: m, sek: budget <= 300 ? 35 : 45 });
  const first = items.find((i) => i.role === 'grund' && EX[i.ex].kg);
  if (first) {
    const w = weightFor(first.ex), sek = budget <= 300 ? 55 : 75;
    const steps = budget <= 300 ? [[0.5, 8], [0.75, 4]] : [[0.4, 10], [0.6, 6], [0.8, 3]], seen = new Set();
    for (const [pct, wdh] of steps) {
      const kg = round(first.ex, w * pct); if (seen.has(kg)) continue; seen.add(kg);
      parts.push({ typ: 'Aufwärmsatz', move: first.ex, ex: first.ex, kg, wdh, sek });
      if (kg >= w) break;
    }
  }
  let sum = 0; // harte Grenze, unabhängig von allen Annahmen oben
  return parts.filter((t) => (sum + t.sek <= Math.min(budget, WARM_MAX) ? (sum += t.sek) : 0));
}

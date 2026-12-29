// Steigerung: erst Wiederholungen, dann das kleinste Mehrgewicht. Jeder Vorschlag hat eine Begründung.
import { EX } from './exercises.js';
const DAY = 864e5;
export const fmt = (n) => (Math.round(n * 100) / 100).toLocaleString('de-DE');
export const satz = (e, s) => (e?.kg ? `${fmt(+s.w)} × ${+s.r}${e.halten ? ' s' : ''}` : `${+s.r}${e?.halten ? ' s' : ''}`);
export const stepOf = (e, p) => p.schritte?.[e.geraet] || 2.5;
export const minOf = (e, p) => (e.geraet === 'langhantel' ? p.stange || 20 : stepOf(e, p));
export function roundKg(e, p, kg, mode = 'down') {
  const s = stepOf(e, p), m = minOf(e, p);
  return Math.max(m, m + Math[mode === 'down' ? 'floor' : 'round']((kg - m) / s + 1e-6) * s);
}
export function historyOf(id, sessions) {
  return sessions.filter((s) => s.items.some((i) => i.ex === id && i.done.length)).sort((a, b) => a.start - b.start)
    .map((s) => { const i = s.items.find((x) => x.ex === id && x.done.length); return { at: s.start, sets: i.done, range: i.range, plan: i.sets, stufe: i.stufe, pain: i.schmerz }; });
}
const weak = (h) => h.sets.reduce((a, s) => a + s.r, 0) / h.sets.length < h.range[0];
const topDone = (h, range) => h.sets.length >= Math.min(h.plan, 2) && h.sets.every((s) => s.r >= range[1] && s.rir >= 1);

export function suggest(id, range, sessions, p, now = Date.now()) {
  const e = EX[id], hist = historyOf(id, sessions), schmerz = sessions.some((s) => s.start >= (hist.at(-1)?.at ?? 0) && s.items.some((i) => i.ex === id && i.schmerz)), last = hist.at(-1) && { ...hist.at(-1), pain: schmerz }, prev = hist.at(-2), unit = e.halten ? 'Sekunden' : 'Wiederholungen';
  if (!e.kg) {
    const top = e.stufen.length - 1;
    if (!last) return { w: 0, r: range[0], stufe: p.erfahrung === 0 && e.bw && !e.halten && /^(druecken|ziehen)/.test(e.muster) ? 0 : e.start, grund: `Erster Versuch: Starte mit ${range[0]} sauberen ${unit}.` };
    let st = last.stufe ?? e.start; const gap = (now - last.at) / DAY, low = Math.min(...last.sets.map((s) => s.r));
    if (last.pain) return { w: 0, r: range[0], stufe: Math.max(0, st - 1), grund: 'Letztes Mal hattest du Schmerzen. Starte eine Stufe leichter.' };
    if (gap >= 14) return { w: 0, r: range[0], stufe: st, grund: `Letztes Training vor ${Math.floor(gap)} Tagen. Steig am unteren Ende wieder ein.` };
    if (topDone(last, range)) return st < top ? { w: 0, r: range[0], stufe: st + 1, grund: `Alle Sätze am oberen Ende. Weiter mit der Stufe „${e.stufen[st + 1]}“.` } : { w: 0, r: low + (e.halten ? 5 : 1), stufe: st, grund: 'Höchste Stufe erreicht. Steigere jetzt nur noch die Menge.' };
    if (prev && weak(last) && weak(prev)) return { w: 0, r: range[0], stufe: Math.max(0, st - 1), grund: 'Zweimal unter dem Zielbereich. Eine Stufe leichter und sauber aufbauen.' };
    return { w: 0, r: Math.max(range[0], Math.min(range[1], low + (e.halten ? 5 : 1))), stufe: st, grund: `Letztes Mal ${low} ${unit}. Versuch heute etwas mehr.` };
  }
  const step = stepOf(e, p);
  if (!last) {
    const k = p.gewichte?.[id];
    if (k) return { w: roundKg(e, p, k), r: range[0], grund: 'Dein angegebenes Arbeitsgewicht. Passe es an, wenn es heute nicht passt.' };
    return { w: minOf(e, p) * (e.geraet === 'langhantel' ? 1 : 2), r: range[0], tasten: true, grund: e.geraet === 'langhantel' ? 'Noch kein Gewicht bekannt. Beginne mit der leeren Stange und taste dich hoch.' : 'Noch kein Gewicht bekannt. Beginne sehr leicht und taste dich hoch.' };
  }
  const w = Math.max(...last.sets.map((s) => s.w)), top = last.sets.filter((s) => s.w === w), low = Math.min(...top.map((s) => s.r)), gap = (now - last.at) / DAY;
  if (last.pain) return { w: roundKg(e, p, w * 0.9), r: range[0], grund: 'Letztes Mal hattest du Schmerzen. Heute rund 10 % leichter und nur, wenn es beschwerdefrei geht.' };
  if (gap >= 14) { const f = gap >= 28 ? 0.8 : 0.9; return { w: roundKg(e, p, w * f), r: range[0], grund: `Letztes Training vor ${Math.floor(gap)} Tagen. Vorsichtiger Einstieg mit etwa ${Math.round((1 - f) * 100)} % weniger.` }; }
  if (prev && weak(last) && weak(prev)) {
    const lo = roundKg(e, p, w * 0.95);
    return lo < w && lo >= w * 0.9 - 1e-6 ? { w: lo, r: range[0], grund: `Zwei schwache Einheiten in Folge. ${fmt(w - lo)} kg weniger, damit du wieder sauber in den Zielbereich kommst.` }
      : { w, r: range[0], grund: 'Zwei schwache Einheiten in Folge. Gewicht halten, der nächstkleinere Schritt wäre zu groß.' };
  }
  if (topDone({ ...last, sets: top }, range) && top.length >= Math.min(2, last.plan)) return { w: w + step, r: range[0], grund: `Alle Sätze mit ${range[1]} ${unit} und noch Reserve. Zeit für ${fmt(step)} kg mehr.` };
  if (low >= range[1]) return { w, r: range[1], grund: 'Oberes Ende erreicht, aber ohne Reserve. Bestätige das Gewicht noch einmal.' };
  return { w, r: Math.max(range[0], Math.min(range[1], low + (e.halten ? 5 : 1))), grund: low < range[0] ? 'Letztes Mal knapp unter dem Zielbereich. Gleiches Gewicht, neuer Versuch.' : `Gleiches Gewicht, aber etwas mehr als zuletzt (${low}).` };
}

// Anpassung innerhalb der Einheit nach jedem Satz
export function nextSet(it, p) {
  const e = EX[it.ex], s = it.done.at(-1);
  if (!s) return { w: it.vor.w, r: it.vor.r, text: it.vor.grund };
  if (!e.kg) return { w: 0, r: Math.max(e.halten ? 10 : 1, s.rir === 0 ? s.r - (e.halten ? 5 : 1) : s.r), text: s.rir === 0 ? 'Das war am Limit. Etwas weniger ist jetzt in Ordnung.' : 'Gleiche Menge noch einmal.' };
  const step = stepOf(e, p);
  if (it.vor.tasten && s.rir >= 3) {
    const up = s.rir >= 4 ? Math.max(2 * step, Math.round(s.w * 0.15 / step) * step) : step;
    return { w: s.w + up, r: it.range[0], text: `Noch zu leicht. Taste dich mit ${fmt(up)} kg mehr heran.` };
  }
  if (s.r < it.range[0] && s.w > minOf(e, p)) { const w = Math.min(s.w - step, roundKg(e, p, s.w * 0.92)); return { w: Math.max(minOf(e, p), w), r: it.range[0], text: 'Unter dem Zielbereich. Geh etwas runter und bleib sauber.' }; }
  return { w: s.w, r: Math.max(it.range[0], s.rir === 0 ? s.r - (e.halten ? 5 : 1) : s.r), text: it.vor.tasten ? 'Das passt als Arbeitsgewicht.' : 'Gleiches Gewicht noch einmal.' };
}

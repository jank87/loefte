// Regelbasierte Planung: läuft komplett auf dem Gerät.
import { EXERCISES, EX, PATTERNS, REGIONS, isBW, allowed } from './exercises.js';
import { warmBudget } from './warmup.js';

const GOALS = {
  muskel: { name: 'Muskelaufbau', grund: [[8, 12], [6, 10], [6, 10]], zusatz: [10, 15], pause: [120, 75] },
  kraft: { name: 'Kraft', grund: [[5, 8], [4, 6], [3, 6]], zusatz: [8, 12], pause: [180, 90] },
  fitness: { name: 'Allgemeine Fitness', grund: [[8, 12], [8, 12], [8, 12]], zusatz: [12, 15], pause: [90, 60] },
  fett: { name: 'Fettabbau', grund: [[8, 12], [8, 12], [8, 12]], zusatz: [12, 15], pause: [90, 45] },
};
export { GOALS };
const BLOCK_WEEKS = [6, 5, 4];
const SEK_PRO_WDH = 4;
export const WECHSEL = { grund: 90, zusatz: 60 }; // Umbau und Einstellen zwischen Übungen

export function rangeFor(e, p, role) {
  const x = p.erfahrung;
  if (e.halten) return x === 0 ? [20, 40] : e.seite ? [20, 45] : [30, 60];
  if (isBW(e)) return e.level >= 3 ? [[3, 8], [4, 10], [5, 12]][x] : [[6, 12], [8, 15], [10, 20]][x];
  const g = GOALS[p.ziel];
  return role === 'grund' ? g.grund[x] : g.zusatz;
}
export const setSec = (it) => (EX[it.ex].halten ? it.range[1] + 5 : it.range[1] * SEK_PRO_WDH) * (EX[it.ex].seite ? 2 : 1);
export const itemSec = (it) => it.sets * setSec(it) + (it.sets - 1) * it.rest + WECHSEL[it.role];
export const bwShare = (items) => {
  let b = 0, n = 0; for (const it of items) { n += it.sets; if (isBW(EX[it.ex])) b += it.sets; } return n ? b / n : 0;
};

function why(e, p, role, weeks) {
  const m = PATTERNS[e.muster];
  const t = [role === 'grund' ? `Deine Grundübung im Muster „${m}“. Sie bleibt ${weeks} Wochen gleich, damit du Fortschritt messen kannst.`
    : e.muster === 'rumpf' ? `Deckt den Rumpf ab${e.bw ? ' und zählt zum Körpergewichtsanteil' : ''}. Wechselt von Einheit zu Einheit.` : `Zusatzübung im Muster „${m}“, wechselt von Einheit zu Einheit.`];
  if (p.uebungen?.[e.id] === 'ja') t.push('Du magst sie.');
  const care = Object.entries(p.beschwerden || {}).filter(([r, s]) => s && (e.last[r] || 0) > 0).map(([r]) => REGIONS[r]);
  if (care.length) t.push(`Belastet ${care.join(' und ')} nur in vertretbarem Maß. Achte trotzdem darauf.`);
  return t.join(' ');
}
const like = (p) => (a, b) => (p.uebungen?.[b.id] === 'ja') - (p.uebungen?.[a.id] === 'ja');

const PATS = ['knie', 'huefte', 'druecken-h', 'druecken-v', 'ziehen-h', 'ziehen-v'];
// Grundübungen: möglichst mit Gewicht, passend zur Erfahrung. Mit jedem Block rotieren sie.
function pickMains(p, block, prev) {
  const mains = {};
  for (const pat of PATS) {
    const alt = prev?.[pat];
    if (alt && EX[alt] && allowed(EX[alt], p)) { mains[pat] = alt; continue; }
    const c = EXERCISES.filter((e) => e.muster === pat && e.grund && allowed(e, p));
    const best = [c.filter((e) => e.kg), c.filter((e) => !e.bw), c].find((x) => x.length) || [];
    const fern = (e) => Math.abs(e.level - 1 - p.erfahrung) + (pat === 'ziehen-h' && e.last.lws >= 3 ? 1.5 : 0) + (e.level - 1 > p.erfahrung ? 1 : 0);
    const pool = best.slice().sort((x, y) => like(p)(x, y) || fern(x) - fern(y)), gern = pool.filter((e) => p.uebungen?.[e.id] === 'ja');
    const nah = gern.length ? gern : pool.filter((e) => fern(e) <= fern(pool[0]) + 1);
    mains[pat] = nah.length ? nah[block % nah.length].id : null;
  }
  return mains;
}

// Erstellt die Einheiten einer Trainingswoche. prev = bisheriger Plan (für Block, Woche und Abwechslung).
export function buildWeek(p, prev = null, { neuerBlock = false, gleicheWoche = false } = {}) {
  const weeks = BLOCK_WEEKS[p.erfahrung];
  let block = prev?.block ?? 0, week = prev ? prev.week + (gleicheWoche ? 0 : 1) : 1;
  if (prev && (week > weeks || neuerBlock)) { block++; week = 1; }
  const mains = pickMains(p, block, prev && prev.block === block && !neuerBlock ? prev.mains : null), offset = prev?.offset ?? 0;
  const g = GOALS[p.ziel], notes = [], days = [];
  let verlauf = prev?.verlauf || (prev?.lastAcc ? [prev.lastAcc] : []), bw = 0, all = 0, short = false; // Zusatzübungen der letzten Einheiten
  const limit = p.dauer * 60, warm = warmBudget(p.dauer);
  const ease = p.haeufigkeit === 0 && block === 0 && week <= 2; // sanfter Einstieg
  const target = Math.max(2, [3, 3, 4][p.erfahrung] + (p.dauer >= 60 && p.erfahrung ? 1 : 0) - (ease ? 1 : 0)), max = [4, 5, 5][p.erfahrung];
  const levelOk = (e) => e.level - 1 <= p.erfahrung;

  for (let d = 0; d < p.tage; d++) {
    const n = offset + d;
    const alt = (a, b) => (mains[a] && mains[b] ? mains[n % 2 ? b : a] : mains[a] || mains[b]);
    const legs = n % 2 ? [mains.huefte, mains.knie] : [mains.knie, mains.huefte];
    const ids = [...legs, alt('druecken-h', 'druecken-v'), alt('ziehen-v', 'ziehen-h')].filter(Boolean);
    const last = verlauf.at(-1) || [], used = (id) => verlauf.slice(-6).filter((v) => v.includes(id)).length, heute = new Set(ids.map((i) => EX[i].muster));
    // Kandidaten: nie dieselbe Zusatzübung wie in der letzten Einheit, sofern Alternativen da sind
    const pick = (pool, k) => { const f = pool.filter((e) => !last.includes(e.id)), c = f.length ? f : pool, l = c.filter(levelOk);
      return (l.length ? l : c).map((e, i) => ({ e, cost: used(e.id) * 8 + (heute.has(e.muster) ? 5 : 0) - (p.uebungen?.[e.id] === 'ja' ? 6 : 0) + ((i * 7 + n * 5) % 11) * 0.3 })).sort((a, b) => a.cost - b.cost).slice(0, k); };
    const core = EXERCISES.filter((e) => e.muster === 'rumpf' && allowed(e, p));
    const extra = EXERCISES.filter((e) => e.muster !== 'rumpf' && allowed(e, p) && !Object.values(mains).includes(e.id));
    const cores = [...pick(core.filter((e) => e.bw), 3), ...pick(core.filter((e) => !e.bw), 2)], extras = [...pick(extra.filter((e) => e.bw), 3), ...pick(extra.filter((e) => !e.bw), 4)];
    let best = null;
    for (const scale of [1, 0.85, 0.7, 0.55]) {
      const mk = (id, role, sets) => ({ ex: id, role, range: rangeFor(EX[id], p, role), rest: Math.round(g.pause[role === 'grund' ? 0 : 1] * scale / 5) * 5, sets });
      const m = ids.length, mbw = ids.map((i) => EX[i].bw);
      const base = ids.map((i) => mk(i, 'grund', 1)), one = base.map((it) => setSec(it) + it.rest), fix = base.reduce((t, it) => t + WECHSEL.grund - it.rest, 0);
      const acc = (x, sets) => { const it = mk(x.e.id, 'zusatz', sets); return { it, sek: sets ? itemSec(it) : 0, bw: x.e.bw ? sets : 0, sets, cost: sets ? x.cost : 14 }; };
      const cs = cores.flatMap((c) => (m ? [1, 2, 3, 4] : [2, 3, 4]).map((k) => acc(c, k))), xs = extras.flatMap((c) => [2, 3].map((k) => acc(c, k)));
      if (!cs.length) cs.push(null); xs.push(null);
      for (let ms = m ? 2 * m : 0; ms <= max * m; ms++) {
        const sets = ids.map((_, i) => Math.floor(ms / m) + (i < ms % m ? 1 : 0));
        const mt = fix + sets.reduce((t, k, i) => t + k * one[i], 0), mb = sets.reduce((t, k, i) => t + (mbw[i] ? k : 0), 0), mc = sets.reduce((t, k) => t + (k - target) ** 2 * 3, 0);
        if (warm + mt > limit) break;
        for (const c of cs) for (const x of xs) {
          const t = warm + mt + (c?.sek || 0) + (x?.sek || 0); if (t > limit) continue;
          const b = mb + (c?.bw || 0) + (x?.bw || 0), a = ms + (c?.sets || 0) + (x?.sets || 0); if (!a) continue;
          const dev = Math.abs((bw + b) / (all + a) - 0.2);
          const score = -(1 - scale) * 60 - dev * 1000 * (dev > 0.05 ? 4 : 1) - Math.max(0, Math.abs(b / a - 0.2) - 0.05) * 300 - mc
            - (c ? (c.sets - 2.5) ** 2 * 3 + c.cost : 0) - (x ? (x.sets - 2.5) ** 2 * 3 + x.cost : 14);
          if (!best || score > best.score) best = { score, sets, c, x, t, b, a, dev, scale, base };
        }
      }
      if (best && best.dev <= 0.05 && !(scale === 1 && best.c && best.c.sets < 2)) break;
    }
    if (!best) { days.push(null); continue; }
    const items = best.base.map((it, i) => ({ ...it, sets: best.sets[i] })); for (const z of [best.x, best.c]) if (z?.sets) items.push(z.it);
    if (best.scale < 1) short = true;
    bw += best.b; all += best.a;
    verlauf = [...verlauf, items.filter((it) => it.role === 'zusatz').map((it) => it.ex)].slice(-8);
    items.forEach((it) => { it.warum = why(EX[it.ex], p, it.role, weeks); });
    days.push({ nr: d + 1, items, sek: best.t, warm, done: false });
  }
  const ok = days.filter(Boolean), share = all ? bw / all : 0;
  const fehlt = [['knie', 'Knie-dominant'], ['huefte', 'Hüft-dominant']].filter(([k]) => !mains[k]).map((x) => x[1]);
  if (!mains['druecken-h'] && !mains['druecken-v']) fehlt.push('Drücken');
  if (!mains['ziehen-h'] && !mains['ziehen-v']) fehlt.push('Ziehen');
  if (!EXERCISES.some((e) => e.muster === 'rumpf' && allowed(e, p))) fehlt.push('Rumpf');
  if (fehlt.length) notes.push(`Mit deinen Angaben gibt es keine passende Übung für: ${fehlt.join(', ')}.`);
  if (all && Math.abs(share - 0.2) > 0.0501) notes.push(`Das Verhältnis 20/80 ist mit den verfügbaren Übungen gerade nicht erreichbar. Aktuell sind es ${Math.round(share * 100)} % Körpergewicht.`);
  if (short) notes.push(`Damit alles in ${p.dauer} Minuten passt, sind einige Pausen kürzer als für dein Ziel üblich.`);
  if (ease) notes.push('Du steigst neu ein. Die ersten zwei Wochen haben deshalb weniger Sätze.');
  return { block, week, weeks, mains, offset: offset + p.tage, verlauf, days: ok, share, notes, created: Date.now() };
}

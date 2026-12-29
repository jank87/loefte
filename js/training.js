// Trainingsmodus: Aufwärmen → Satz → Reserve → Pause → … → Abschluss. Jeder Schritt wird sofort gespeichert.
import * as db from './db.js';
import { EX, REGIONS, isBW, alternatives, schonend, PATTERNS, volumen, einheit, kgText } from './exercises.js';
import { buildWeek, rangeFor, itemSec, bwShare, WECHSEL } from './plan.js';
import { buildWarmup, WARM_MOVES, WARM_MAX } from './warmup.js';
import { suggest, nextSet, historyOf, roundKg, stepOf, minOf, fmt, satz } from './progress.js';
import { $, root, esc, icoBtn, figSvg, mountFigs, layer, closeLayer, toast, ask, detail, mmss, min, figOf } from './ui.js';
import { parse } from './onboarding.js';
import { unlock, beep, wach } from './signal.js';

let S, A, timer = null, hold = null, onExit; // S = App-Zustand, A = laufendes Training
const save = () => db.set('active', A);
const item = () => A.items[A.cur], ex = () => EX[item().ex];

export function start(state, day, exit) {
  unlock();
  const p = state.profile, now = Date.now();
  const items = day.items.map((it) => { const vor = suggest(it.ex, it.range, state.sessions, p, now); return { ...it, done: [], vor, stufe: vor.stufe }; });
  const parts = buildWarmup(day.items, p, (id) => items.find((i) => i.ex === id).vor.w, (id, kg) => roundKg(EX[id], p, kg));
  state.active = { id: `t${now}`, start: now, items, cur: 0, phase: 'warm', plan: state.plan.created, tag: state.plan.days.indexOf(day), warm: { parts, i: 0, start: now, end: now + parts[0].sek * 1000 }, draft: { w: items[0].vor.w, r: items[0].vor.r } };
  resume(state, exit); save();
}
export function resume(state, exit) {
  S = state; A = state.active; onExit = exit; hold = null; wach(true); render();
  clearInterval(timer); timer = setInterval(tick, 200);
}
export function stop() { clearInterval(timer); timer = null; wach(false); }
function leave() { stop(); onExit(); }
const go = (phase) => { A.phase = phase; save(); render(); };

/* ---------- Ablauf ---------- */
function warmNext() {
  const w = A.warm; w.i++; w.left = null;
  if (w.i >= w.parts.length) return go('satz');
  w.end = Date.now() + w.parts[w.i].sek * 1000; save(); render();
}
function nextIndex() { for (let i = A.cur; i < A.items.length; i++) if (!A.items[i].skip && A.items[i].done.length < A.items[i].sets) return i; return A.items.findIndex((i) => !i.skip && i.done.length < i.sets); }
function setDraft() { const n = nextSet(item(), S.profile); A.draft = { w: n.w, r: n.r }; A.tipp = n.text; }
function pauseFor(sec) { const n = Date.now(); A.pause = { start: n, end: n + sec * 1000, sig: false }; go('pause'); }
function commit(rir) {
  const it = item(), old = A.cur;
  it.done.push({ ...A.pending, rir, at: Date.now() }); A.pending = null; A.letzter = old;
  const n = nextIndex();
  if (n < 0) return go('fertig');
  A.cur = n; setDraft(); pauseFor(n === old ? it.rest : WECHSEL[it.role]);
}
function advance() { // nach Überspringen oder Abbruch
  const n = nextIndex(); if (n < 0) return go('fertig'); A.cur = n; setDraft(); go('satz');
}
function undo() {
  const i = A.letzter; if (i == null || !A.items[i].done.length) return;
  const s = A.items[i].done.pop(); A.cur = i; A.draft = { w: s.w, r: s.r }; A.tipp = 'Korrigiere den letzten Satz und bestätige ihn neu.'; A.letzter = null; go('satz');
}
function swap(id) {
  const it = item(), e = EX[id], range = rangeFor(e, S.profile, it.role), vor = suggest(id, range, S.sessions, S.profile), quote = () => bwShare(A.items.filter((i) => !i.skip)), before = quote();
  const neu = { ex: id, role: it.role, range, rest: it.rest, sets: Math.max(1, it.sets - it.done.length), warum: `Getauscht gegen ${EX[it.ex].name}.`, done: [], vor, stufe: vor.stufe };
  if (it.schmerz) { it.skip = true; A.items.splice(A.cur + 1, 0, neu); A.cur++; } else if (it.done.length) { it.sets = it.done.length; A.items.splice(A.cur + 1, 0, neu); A.cur++; } else A.items[A.cur] = neu;
  setDraft(); go('satz');
  if (isBW(e) !== isBW(EX[it.ex])) toast(`Körpergewicht heute: ${Math.round(before * 100)} % → ${Math.round(quote() * 100)} %`, 4000);
}
async function finish(keep) {
  stop();
  const items = A.items.filter((i) => i.done.length || i.schmerz || i.skip).map(({ ex: x, role, range, sets, done, stufe, schmerz, skip }) => ({ ex: x, role, range, sets, done, stufe, schmerz, skip }));
  if (!keep || !A.items.some((i) => i.done.length)) { await db.set('active', undefined); S.active = null; return onExit(); }
  const ses = { id: A.id, start: A.start, ende: A.items.flatMap((i) => i.done).reduce((m, s) => Math.max(m, s.at), A.start), items };
  let plan = structuredClone(S.plan);
  const d = plan.created === A.plan ? plan.days[A.tag] : plan.days.find((x) => !x.done); if (d) d.done = true;
  if (plan.days.every((x) => x.done)) plan = buildWeek(S.profile, plan);
  await db.finish(ses, plan); S.sessions.push(ses); S.plan = plan; S.active = null; onExit();
}

/* ---------- Anzeige ---------- */
const scheiben = (kg) => { let r = Math.round((kg - (S.profile.stange || 20)) * 50) / 100; const out = []; for (const p of [20, 15, 10, 5, 2.5, 1.25, 0.5, 0.25]) while (r >= p - 1e-6) { out.push(p); r = Math.round((r - p) * 100) / 100; } return out; };
function platesHtml() {
  const e = ex(); if (e.geraet !== 'langhantel') return '';
  const s = scheiben(A.draft.w), h = { 20: 28, 15: 25, 10: 21, 5: 17, 2.5: 14, 1.25: 11 };
  return `<div class="plates" id="plates"><i class="ax"></i>${s.map((p) => `<i style="height:${h[p] || 9}px"></i>`).join('')}<i class="ax" style="width:8px"></i><span>${s.length ? `Je Seite ${s.map(fmt).join(' + ')} kg` : 'Leere Stange'}</span></div>`;
}
const ziel = (it) => `${it.range[0]}–${it.range[1]} ${einheit(EX[it.ex]).replace('Wiederholungen', 'Wdh.')}`;
function letzte(it) {
  const h = historyOf(it.ex, S.sessions).at(-1), e = EX[it.ex];
  return h ? `Zuletzt: ${h.sets.map((s) => satz(e, s)).join(', ')}` : 'Zuletzt: noch keine Werte';
}
const rest = () => A.items.filter((i) => !i.skip).reduce((t, i) => t + (i.done.length < i.sets ? itemSec({ ...i, sets: i.sets - i.done.length }) : 0), 0);

function render() {
  root.querySelectorAll('.veil,.full').forEach((e) => e.remove());
  root.classList.remove('go', 'neu');
  root.innerHTML = { warm: warmView, satz: satzView, rir: rirView, pause: pauseView, fertig: fertigView }[A.phase]();
  mountFigs(root); tick();
}
const head = (mid) => `<div class="top">${icoBtn('x', 't-exit', 'Training verlassen')}<span class="mut sm">${mid}</span><span style="width:44px"></span></div>`;
function warmView() {
  const w = A.warm, t = w.parts[w.i], m = WARM_MOVES[t.move], e = EX[t.ex];
  return `${head('Aufwärmen')}<div class="tr"><div class="wparts">${w.parts.map((_, i) => `<i class="${i < w.i ? 'd' : i === w.i ? 'c' : ''}"></i>`).join('')}</div>
  <div class="figbox">${figSvg(t.move, { label: m?.name || e.name })}</div>
  <h1>${e ? `${e.name}, leicht` : m.name}</h1><p class="setline">${e ? `<b>${fmt(t.kg)} ${kgText(e)} × ${t.wdh}${e.seite ? ' je Seite' : ''}</b>` : t.typ}</p><p class="cue">${e ? 'Zügig, aber sauber. Danach kurz durchatmen.' : m.tipp}</p>
  <div class="num warmt" id="t" role="timer" style="margin:14px 0"></div>
  <div class="tri"><button class="btn sec" data-a="t-wpause">${w.left != null ? 'Weiter' : 'Pause'}</button><button class="btn sec" data-a="t-wskip">Teil überspringen</button></div>
  <button class="btn txt" data-a="t-wall">Aufwärmen beenden</button></div>`;
}
function satzView() {
  const it = item(), e = ex(), n = it.done.length + 1;
  return `${head(`Übung ${A.cur + 1} von ${A.items.length}, noch ca. ${min(rest())} Min.`)}<div class="tr">
  <div class="figbox">${figSvg(it.ex, { label: e.name })}</div>
  <h1>${e.name}</h1><div class="setline"><b>Satz ${n} von ${it.sets}</b><span class="mut">Ziel ${ziel(it)}</span></div>
  <p class="cue">${e.hinweis}</p><p class="lastp">${letzte(it)}</p>
  ${e.stufen ? `<p class="lastp">Stufe: ${e.stufen[it.stufe]} <button data-a="t-stufe" style="color:var(--accent);font-weight:600;padding:12px 8px;margin:-12px 0">Ändern</button></p>` : ''}
  <div class="inputs" ${e.kg ? '' : 'style="grid-template-columns:1fr"'}>
  ${e.kg ? stepper('w', e.je ? 'kg je Hantel' : 'Gewicht in kg', fmt(A.draft.w)) : ''}${stepper('r', einheit(e), A.draft.r)}</div>
  ${platesHtml()}
  ${e.halten ? `<button class="btn" data-a="t-hold" id="hold">Halten starten</button>` : ''}
  <button class="btn ${e.halten ? 'txt' : ''}" data-a="t-satz" ${e.halten ? '' : 'style="margin-top:6px"'}>${e.halten ? 'Ohne Timer eintragen' : 'Satz fertig'}</button>
  <div class="acts"><button data-a="t-swap">Tauschen</button><button data-a="t-info">Anleitung</button><button class="p" data-a="t-pain">Schmerzen</button></div></div>`;
}
const stepper = (k, l, v) => `<div class="stp"><label for="in-${k}">${l}</label><input id="in-${k}" data-d="${k}" inputmode="decimal" autocomplete="off" value="${v}"><div class="pm"><button data-a="t-minus" data-d="${k}" aria-label="${l} verringern">−</button><button data-a="t-plus" data-d="${k}" aria-label="${l} erhöhen">+</button></div></div>`;
function rirView() {
  const e = ex(), q = A.pending, opts = e.halten ? ['0', '5', '10', '20', '30+'] : ['0', '1', '2', '3', '4+'];
  return `${head(e.name)}<div class="tr"><div style="flex:1;display:grid;align-content:center"><p class="mut">${e.kg ? `${fmt(q.w)} ${kgText(e)}, ` : ''}${q.r} ${einheit(e)} geschafft</p>
  <h1 style="margin-top:8px">${e.halten ? 'Wie viele Sekunden wären noch sauber möglich gewesen?' : 'Wie viele saubere Wiederholungen wären noch möglich gewesen?'}</h1></div>
  <p class="mut sm" style="margin-bottom:12px">Umrandet ist der Bereich, in dem du trainieren solltest.</p>
  <div class="rir">${opts.map((o, i) => `<button class="num" data-a="t-rir" data-v="${i}">${o}</button>`).join('')}</div><button class="btn txt" style="margin-top:10px" data-a="t-back">Zurück zum Satz</button></div>`;
}
const R = 46, U = 2 * Math.PI * R;
function pauseView() {
  const it = item(), e = ex(), neu = !it.done.length;
  return `${head(neu ? 'Übungswechsel' : 'Pause')}<div class="tr"><div class="ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="bg" cx="50" cy="50" r="${R}"/><circle class="fg" id="arc" cx="50" cy="50" r="${R}" stroke-dasharray="${U}"/></svg><div><span class="num" id="t" role="timer"></span><span class="mut" id="tl"></span></div></div>
  <div style="margin:16px 0"><p class="mut sm">Als Nächstes</p><h2 style="margin-top:2px">${e.name}, Satz ${it.done.length + 1} von ${it.sets}</h2><p style="margin-top:4px"><b>${e.kg ? `${fmt(A.draft.w)} ${kgText(e)}, ` : ''}${A.draft.r} ${einheit(e)}</b></p><p class="mut sm" style="margin-top:4px">${esc(A.tipp || '')}</p></div>
  <div class="tri" id="tri"><button class="btn sec" data-a="t-less">−15 s</button><button class="btn sec" data-a="t-more">+15 s</button></div>
  <button class="btn" data-a="t-skip" id="weiter">Pause überspringen</button>
  ${A.letzter != null ? '<button class="btn txt" data-a="t-undo">Letzten Satz korrigieren</button>' : ''}<p class="mut sm" style="text-align:center">Bei gesperrtem iPhone kann der Ton ausbleiben.</p></div>`;
}
function fertigView() {
  const d = A.items.flatMap((i) => i.done.map((s) => ({ ...s, ex: i.ex }))), vol = d.reduce((a, s) => a + volumen(EX[s.ex], s), 0), end = d.reduce((m, s) => Math.max(m, s.at), A.start);
  return `${head('Geschafft')}<div class="scroll"><h1 style="margin:14px 0 20px">Training geschafft${S.profile.name ? `, ${esc(S.profile.name)}` : ''}</h1><div class="num sum">${d.length}</div><p class="mut">Sätze in ${Math.max(1, min((end - A.start) / 1000))} Min., ${fmt(Math.round(vol))} kg bewegt</p>
  <ul class="list" style="margin-top:22px">${A.items.map((i) => `<li><span>${EX[i.ex].name}</span><span class="r mut">${i.done.length ? i.done.map((s) => satz(EX[i.ex], s)).join('<br>') : 'Ausgelassen'}</span></li>`).join('')}</ul></div>
  <div class="foot"><button class="btn" data-a="t-save">Training speichern</button>${A.letzter != null ? '<button class="btn txt" data-a="t-undo">Letzten Satz korrigieren</button>' : ''}</div>`;
}

function tick() {
  const now = Date.now(), t = $('#t');
  if (A.phase === 'warm') {
    const w = A.warm;
    if (now - w.start >= WARM_MAX * 1000) { beep(); toast('10 Minuten Aufwärmen sind um.'); return go('satz'); } // harte Obergrenze, auch bei Pause
    if (w.left != null) { t.textContent = mmss(w.left); return; }
    if (now >= w.end) { beep(); return warmNext(); }
    t.textContent = mmss((w.end - now) / 1000);
  } else if (A.phase === 'pause') {
    const { start, end } = A.pause, left = (end - now) / 1000;
    if (left > 0) { t.textContent = mmss(left); $('#tl').textContent = ''; $('#arc').style.strokeDashoffset = U * (1 - Math.min(1, (end - now) / Math.max(1, end - start))); if (root.classList.contains('go')) render(); return; }
    t.textContent = '+' + mmss(Math.floor(-left)); $('#tl').textContent = 'Weiter geht’s'; $('#arc').style.strokeDashoffset = 0;
    if (!root.classList.contains('go')) {
      root.classList.add('go'); $('#weiter').textContent = 'Nächster Satz';
      if (!A.pause.sig) { A.pause.sig = true; save(); root.classList.add('neu'); beep(); navigator.vibrate?.([200, 100, 200]); }
    }
  } else if (hold) {
    const s = (now - hold.start) / 1000, b = $('#hold'), f = $('#in-r'); if (!b) return;
    if (s < 0) { b.textContent = `Position einnehmen: ${Math.ceil(-s)}`; return; }
    if (!hold.on) { hold.on = true; beep('kurz'); }
    if (s >= item().range[1] && !hold.top) { hold.top = true; beep(); }
    f.value = Math.floor(s); b.textContent = 'Stopp';
  }
}

/* ---------- Aktionen ---------- */
function readDraft() {
  for (const i of root.querySelectorAll('input[data-d]')) { const v = parse(i.value); if (v != null && v >= 0) A.draft[i.dataset.d] = i.dataset.d === 'r' ? Math.min(999, Math.round(v)) : Math.min(999, v); }
}
function setPlates() { const el = $('#plates'); if (el) el.outerHTML = platesHtml(); }
const alt = (region) => (region ? schonend : alternatives)(ex(), S.profile, A.items.filter((i) => !i.skip).map((i) => i.ex), region);
const altHtml = (list) => (list.length ? list.map((a) => `<button class="opt" data-a="t-alt" data-v="${a.id}"><span>${a.name}<small>${a.muster === ex().muster ? '' : `${PATTERNS[a.muster]}, schont die Stelle. `}${a.geraetText}</small></span></button>`).join('') : '<p class="note">Mit deinem Equipment und deinen Einschränkungen gibt es für dieses Bewegungsmuster keine weitere passende Übung.</p>');

export const actions = {
  't-exit': async () => {
    const any = A.items.some((i) => i.done.length);
    const r = await ask('Training unterbrechen?', 'Dein Stand ist gespeichert. Du kannst später genau hier weitermachen.', [['Weiter trainieren', '', 0], ['Später fortsetzen', 'sec', 'spaeter'], ...(any ? [['Beenden und speichern', 'sec', 'ende']] : []), ['Verwerfen', 'red', 'weg']]);
    if (r === 'spaeter') leave(); else if (r === 'ende') finish(true); else if (r === 'weg') { if (!any || (await ask('Wirklich verwerfen?', 'Alle Sätze dieses Trainings gehen verloren.', [['Behalten', '', 0], ['Verwerfen', 'red', 1]]))) finish(false); }
  },
  't-wpause': () => { unlock(); const w = A.warm, n = Date.now(); if (w.left != null) { w.end = n + w.left * 1000; w.left = null; } else w.left = (w.end - n) / 1000; save(); render(); },
  't-wskip': () => { unlock(); warmNext(); }, 't-wall': () => { unlock(); go('satz'); },
  't-plus': (b) => bump(b, 1), 't-minus': (b) => bump(b, -1),
  't-satz': () => { unlock(); readDraft(); hold = null; if (!A.draft.r) return toast('Trag mindestens 1 ein.'); A.pending = { ...A.draft }; go('rir'); },
  't-hold': () => { unlock(); if (!hold) { hold = { start: Date.now() + 5000 }; $('[data-a=t-satz]').style.visibility = 'hidden'; return tick(); } let s = Math.floor((Date.now() - hold.start) / 1000); if (ex().seite && hold.erst == null && s > 0) { hold = { start: Date.now() + 5000, erst: s }; toast('Jetzt die andere Seite'); return tick(); } s = Math.min(s, hold.erst ?? s); hold = null; if (s < 1) return render(); A.draft.r = s; A.pending = { ...A.draft }; go('rir'); },
  't-rir': (b) => { unlock(); commit(+b.dataset.v); }, 't-back': () => { A.pending = null; go('satz'); },
  't-less': () => { A.pause.end = Math.max(Date.now(), A.pause.end - 15000); save(); tick(); },
  't-more': () => { const n = Date.now(); if (A.pause.end < n) { A.pause = { start: n, end: n + 15000, sig: false }; save(); return render(); } A.pause.end += 15000; save(); tick(); },
  't-skip': () => go('satz'), 't-undo': undo, 't-save': () => finish(true),
  't-info': () => { const el = layer(detail(ex(), S.profile, false), 'full'); el.dataset.t = 1; },
  't-swap': () => { hold = null; layer(`<h2>Übung tauschen</h2><p class="mut" style="margin:6px 0 16px">${PATTERNS[ex().muster]}, ähnliche Belastung.</p><div class="opts">${altHtml(alt())}</div><button class="btn txt" data-a="zu">Schließen</button>`); },
  't-alt': (b) => { closeLayer(b.closest('.veil')); swap(b.dataset.v); },
  't-stufe': async () => { const e = ex(), r = await ask('Welche Stufe passt heute?', 'Von leicht nach schwer.', e.stufen.map((s, i) => [s, i === item().stufe ? '' : 'sec', i])); if (r != null) { readDraft(); item().stufe = r; go('satz'); } },
  't-pain': () => { hold = null; painSheet(); },
  't-region': (b) => { const r = b.dataset.v; closeLayer(b.closest('.veil')); painSheet(r); },
  't-pskip': (b) => { markPain(b); item().skip = true; closeLayer(b.closest('.veil')); advance(); },
  't-palt': (b) => { markPain(b); closeLayer(b.closest('.veil')); swap(b.dataset.v); },
};
const markPain = (b) => { item().schmerz = b.closest('.veil').dataset.region || true; };
function painSheet(region) {
  const el = layer(`<h2>Übung jetzt abbrechen</h2><p style="margin:8px 0 14px">Trainiere nicht in den Schmerz hinein. Bei starken oder anhaltenden Schmerzen hol dir ärztlichen Rat. Bei Brustschmerz oder Atemnot ruf sofort die 112.</p>
  <p class="mut sm">Wo tut es weh?</p><div class="chips wrap" style="margin:8px 0 18px">${Object.entries(REGIONS).map(([k, l]) => `<button class="chip" style="background:var(--s2);${region === k ? 'background:var(--ink)' : ''}" data-a="t-region" data-v="${k}" aria-pressed="${region === k}">${l}</button>`).join('')}</div>
  <div class="opts">${altHtml(alt(region)).replaceAll('t-alt', 't-palt')}<button class="btn red" data-a="t-pskip">Übung heute auslassen</button><button class="btn txt" data-a="zu">Zurück zur Übung</button></div>`);
  if (region) el.dataset.region = region;
}
function bump(b, s) {
  readDraft(); const k = b.dataset.d, e = ex();
  if (k === 'w') { const st = stepOf(e, S.profile), m = minOf(e, S.profile); A.draft.w = Math.min(999, Math.max(e.geraet === 'langhantel' ? m : st, Math.round((A.draft.w + s * st) * 100) / 100)); } else A.draft.r = Math.min(999, Math.max(1, A.draft.r + s * (e.halten ? 5 : 1)));
  $(`#in-${k}`).value = k === 'w' ? fmt(A.draft.w) : A.draft.r; setPlates(); save();
}
export function onInput(i) { if (i.dataset.d && A) { readDraft(); setPlates(); save(); } }

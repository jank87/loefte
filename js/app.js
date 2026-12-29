import * as db from './db.js';
import { EX, EXERCISES, PATTERNS, MUSCLES, volumen, einheit, kgText } from './exercises.js';
import { linie, balken } from './charts.js';
import { beispiel } from './demo.js';
import { buildWeek, GOALS } from './plan.js';
import { suggest, fmt, satz } from './progress.js';
import { $, root, esc, icon, icoBtn, figSvg, mountFigs, layer, closeLayer, toast, ask, detail, figControls, min } from './ui.js';
import * as ob from './onboarding.js';
import * as T from './training.js';

const S = { profile: null, plan: null, active: null, sessions: [], settings: {}, view: 'heute', filter: '' };
const DAY = 864e5, frame = window.self !== window.top, ios = /iP(hone|od|ad)/.test(navigator.userAgent);
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let draft = null, step = 0, edit = false, dauerhaft = true, update = null;
const saveP = () => Promise.all([db.set('profile', S.profile), db.set('plan', S.plan)]);
const datum = (t) => new Date(t).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'long' });

/* ---------- Start ---------- */
async function load() {
  const [p, plan, active, set, ses] = await Promise.all([db.get('profile'), db.get('plan'), db.get('active'), db.get('settings'), db.sessions()]);
  S.profile = p ? { ...ob.defaults(), ...p } : null; S.plan = plan || null; S.active = active || null; S.settings = set || {}; S.sessions = ses || [];
  if (S.profile && !S.plan) { S.plan = buildWeek(S.profile); await saveP(); }
}
async function boot() {
  dauerhaft = await db.open(); await load();
  if (S.profile) navigator.storage?.persist?.().catch(() => {});
  if (S.active && Date.now() - lastTouch(S.active) < 4 * 36e5) T.resume(S, home);
  else if (S.profile) render(); else { const d = await db.get('entwurf').catch(() => null); if (d) { draft = { ...ob.defaults(), ...d.p }; step = d.i; obRender(); } else welcome(); }
}
const lastTouch = (a) => Math.max(a.start, a.pause?.end || 0, ...a.items.flatMap((i) => i.done.map((s) => s.at)));
const home = () => { root.classList.remove('go', 'neu'); S.view = 'heute'; render(); };

/* ---------- Ersteinrichtung ---------- */
function welcome() {
  root.innerHTML = `<div class="scroll" style="padding-top:calc(var(--t) + 20px);display:flex;flex-direction:column"><div style="flex:1;min-height:260px;margin:0 -8px">${figSvg('kniebeuge', { label: 'Animierte Kniebeuge' })}</div>
  <h1 style="font-size:46px;margin-top:20px">Dein Training, Satz für Satz</h1><p class="mut" style="margin-top:12px">Ein paar Fragen, dann steht dein Ganzkörperplan. Alles bleibt auf diesem iPhone.</p>
  ${ios && !standalone && !frame ? '<div class="note" style="margin-top:16px">Leg die App zuerst über das Teilen-Menü auf den Home-Bildschirm und öffne sie dort. Safari und die installierte App speichern getrennt.</div>' : ''}</div>
  <div class="foot"><button class="btn" data-a="ob-start">Einrichten</button><button class="btn txt" data-a="ob-demo">Erst mit Beispielprofil ansehen</button><label class="btn txt" style="cursor:pointer">Backup einspielen<input type="file" accept=".json,application/json" data-file hidden></label></div>`;
  mountFigs();
}
function obRender() { closeAll(); root.innerHTML = ob.screen(step, draft, edit); const i = $('.field input'); if (i && matchMedia('(hover:hover)').matches) i.focus(); }
const closeAll = () => root.querySelectorAll('.veil,.full').forEach((e) => e.remove());
const keepDraft = () => { if (!edit) db.set('entwurf', { p: draft, i: step }); };
function obCheck() { ob.readInputs(draft, root); const e = ob.STEPS[step]?.check?.(draft); if (e) { ob.err(e); return false; } return true; }
async function obDone() {
  const bad = ob.STEPS.findIndex((s) => s.check?.(draft)); if (bad >= 0) { step = bad; back2sum = true; obRender(); ob.err(ob.STEPS[bad].check(draft)); return; }
  if (S.profile?.probe) { await db.wipe(); S.sessions = []; S.active = null; } // Beispieldaten nie mit echten mischen
  S.profile = draft; delete S.profile.probe; S.plan = buildWeek(S.profile); S.settings.seit ||= Date.now();
  await Promise.all([saveP(), db.set('settings', S.settings), db.set('entwurf', undefined)]);
  navigator.storage?.persist?.().catch(() => {}); draft = null; back2sum = false; S.view = 'plan'; render();
}
let back2sum = false;

/* ---------- Ansichten ---------- */
const TABS = { heute: 'Heute', plan: 'Plan', uebungen: 'Übungen', fortschritt: 'Fortschritt' };
function render(keepScroll) {
  const y = keepScroll ? $('.scroll', root)?.scrollTop : 0;
  root.innerHTML = `<header class="top"><h2 style="font-size:19px">${TABS[S.view]}</h2>${icoBtn('profil', 'profil', 'Profil und Einstellungen')}</header><main class="scroll">${VIEW[S.view]()}</main>
  <nav class="tabs">${Object.entries(TABS).map(([k, l]) => `<button data-a="tab" data-v="${k}" ${S.view === k ? 'aria-current="page"' : ''}>${icon(k)}${l}</button>`).join('')}</nav>`;
  if (y) $('.scroll', root).scrollTop = y; mountFigs();
}
const nextDay = () => S.plan.days.find((d) => !d.done);
function banner() {
  const out = [], p = S.profile, last = S.settings.backup || S.settings.seit || Infinity;
  if (!dauerhaft) out.push('<div class="note warn">Dieser Browser speichert nichts dauerhaft. Nach dem Schließen sind deine Eingaben weg.</div>');
  if (update) out.push('<div class="note">Eine neue Version ist bereit.<button class="btn sec" data-a="update">Jetzt aktualisieren</button></div>');
  if (p.probe) out.push('<div class="note">Du siehst ein Beispielprofil mit ausgedachten Trainings. Beim Einrichten werden sie gelöscht.<button class="btn sec" data-a="ob-start">Eigenes Profil einrichten</button></div>');
  if (p.gesundheit.length && !p.abgeklaert) out.push('<div class="note warn">Lass vor dem ersten Training ärztlich abklären, ob und wie du trainieren darfst.<button class="btn sec" data-a="abgeklaert">Ist ärztlich abgeklärt</button></div>');
  if (S.sessions.length && Date.now() - last > 28 * DAY) out.push('<div class="note">Dein letztes Backup ist über 4 Wochen her.<button class="btn sec" data-a="export">Backup sichern</button></div>');
  return out.length ? `<div class="stack" style="margin-bottom:18px">${out.join('')}</div>` : '';
}
const zeile = (it) => { const e = EX[it.ex]; return `<button data-a="uebung" data-v="${it.ex}"><span>${e.name}</span><span class="r mut">${it.sets} × ${it.range[0]}–${it.range[1]}${e.halten ? ' s' : ''}</span></button>`; };
const VIEW = {
  heute() {
    const d = nextDay(); if (!d) return banner() + '<p class="note">Mit deinen Angaben lässt sich keine Einheit planen. Ändere Equipment, Beschwerden oder Übungen im Profil.</p>';
    const a = S.active, it = d.items[0], v = suggest(it.ex, it.range, S.sessions, S.profile), cur = S.plan.days.indexOf(d) + 1;
    const top = `<div class="hero">${figSvg((a?.items[a.cur] || it).ex, { label: EX[it.ex].name })}</div>`;
    if (a) return `${banner()}${top}<h1>Training läuft noch</h1><p class="mut" style="margin:8px 0 18px">${a.items.reduce((n, i) => n + i.done.length, 0)} Sätze vom ${datum(a.start)} sind gespeichert.</p><button class="btn" data-a="weiter">Training fortsetzen</button><button class="btn txt" data-a="verwerfen">Training verwerfen</button>`;
    return `${banner()}${top}<h1>Einheit ${cur} von ${S.plan.days.length}</h1>
    <div class="facts"><div><b class="num">${min(d.sek)}</b><span>Minuten</span></div><div><b class="num">${d.items.length}</b><span>Übungen</span></div><div><b class="num">${d.items.reduce((n, i) => n + i.sets, 0)}</b><span>Sätze</span></div></div>
    <button class="btn" data-a="los">Training starten</button>
    <div class="list" style="margin-top:14px">${d.items.map(zeile).join('')}</div>
    <div class="note" style="margin-top:10px"><h3>${EX[it.ex].name}: ${EX[it.ex].kg ? `${fmt(v.w)} ${kgText(EX[it.ex])}` : `${v.r} ${einheit(EX[it.ex])}`}</h3><p class="mut">${v.grund}</p></div>`;
  },
  plan() {
    const p = S.plan, b = Math.round(p.share * 100), nx = nextDay();
    return `<h1 style="margin:6px 0 4px">Woche ${p.week} von ${p.weeks}</h1><p class="mut">${GOALS[S.profile.ziel].name}, ${S.profile.tage} Einheiten zu höchstens ${S.profile.dauer} Minuten</p>
    <div style="margin:22px 0 8px"><h3>Arbeitssätze dieser Woche</h3><div class="ratio" role="img" aria-label="${b} Prozent Körpergewicht, ${100 - b} Prozent Geräte und Gewichte"><i style="width:${b}%"></i><i style="flex:1"></i></div><div class="key"><span><b>${b} %</b> Körpergewicht</span><span><b>${100 - b} %</b> Geräte und Gewichte</span></div></div>
    ${p.notes.length ? `<div class="note" style="margin-top:16px">${p.notes.map((n) => `<p>${esc(n)}</p>`).join('')}</div>` : ''}
    ${p.days.map((d) => `<section style="margin-top:28px"><div class="row"><h2>Einheit ${d.nr}</h2><span class="${d === nx ? '' : 'mut'}" style="${d === nx ? 'color:var(--accent);font-weight:650' : ''}">${d.done ? 'Erledigt' : d === nx ? 'Als Nächstes' : `${min(d.sek)} Min.`}</span></div>
    <ul class="list" style="margin-top:4px">${d.items.map((i) => `<li style="display:block"><button class="row" style="width:100%;text-align:left;min-height:32px" data-a="uebung" data-v="${i.ex}"><b style="font-weight:600">${EX[i.ex].name}</b><span class="mut">${i.sets} × ${i.range[0]}–${i.range[1]}${EX[i.ex].halten ? ' s' : ''}</span></button><p class="mut sm">${esc(i.warum)}</p></li>`).join('')}</ul></section>`).join('')}
    <button class="btn sec" style="margin-top:26px" data-a="neuplan">Plan neu erstellen</button>`;
  },
  uebungen() {
    return `<input class="such" type="search" id="such" placeholder="Übung suchen" aria-label="Übung suchen" value="${esc(S.suche || '')}" autocomplete="off">
    <div class="chips"><button class="chip" data-a="filter" data-v="" aria-pressed="${!S.filter}">Alle</button>${Object.entries(PATTERNS).map(([m, l]) => `<button class="chip" data-a="filter" data-v="${m}" aria-pressed="${S.filter === m}">${l}</button>`).join('')}</div><div id="exl">${exListe()}</div>`;
  },
  fortschritt() {
    const ses = S.sessions.slice().sort((a, b) => a.start - b.start);
    if (!ses.length) return '<h1 style="margin:6px 0 10px">Noch keine Einheiten</h1><p class="mut">Nach deinem ersten Training siehst du hier Diagramme, Bestleistungen und alle Einheiten.</p>';
    const kurz = (t) => new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' }), mo = montag(Date.now());
    const wochen = Array.from({ length: 8 }, (_, i) => { const d = new Date(mo); d.setDate(d.getDate() - (7 - i) * 7); const e = new Date(d); e.setDate(e.getDate() + 7); const w = ses.filter((s) => s.start >= d.getTime() && s.start < e.getTime());
      return { x: kurz(d), lang: i === 7 ? 'Diese Woche' : `Woche ab ${kurz(d)}`, n: w.length, v: w.reduce((t, s) => t + s.items.reduce((u, it) => u + it.done.reduce((q, x) => q + volumen(EX[it.ex], x), 0), 0), 0) }; });
    const zahl = {}; ses.forEach((s) => s.items.forEach((i) => { if (i.done.length && EX[i.ex]) zahl[i.ex] = (zahl[i.ex] || 0) + 1; }));
    const wahl = Object.keys(zahl).sort((x, y) => zahl[y] - zahl[x]), id = zahl[S.kurve] ? S.kurve : wahl[0], e = EX[id];
    const pkt = ses.filter((s) => s.items.some((i) => i.ex === id && i.done.length)).slice(-16).map((s) => { const d = s.items.filter((i) => i.ex === id).flatMap((i) => i.done), b = beste(d); return { x: kurz(s.start), lang: datum(s.start), y: e.kg ? b.w : b.r, text: e.kg ? `${fmt(b.w)} ${kgText(e)} × ${b.r}` : `${b.r} ${einheit(e)}` }; });
    const best = wahl.map((k) => { const x = EX[k]; let top = null; ses.forEach((s) => s.items.filter((i) => i.ex === k).forEach((i) => i.done.forEach((q) => { if (!top || q.w > top.w || (q.w === top.w && q.r > top.r)) top = { ...q, t: s.start }; }))); return `<li><span>${x.name}<br><small class="mut">${datum(top.t)}</small></span><b class="r">${x.kg ? `${fmt(top.w)} kg × ${top.r}` : `${top.r} ${x.halten ? 's' : 'Wdh.'}`}</b></li>`; });
    return `<div style="height:6px"></div><label for="kurve" class="mut sm" style="display:block;margin-bottom:6px">Übung</label><select class="sel" id="kurve">${wahl.map((k) => `<option value="${k}" ${k === id ? 'selected' : ''}>${EX[k].name}</option>`).join('')}</select>
    ${linie(e.kg ? `Bestes Gewicht je Einheit in ${kgText(e)}` : `Beste Leistung je Einheit in ${einheit(e)}`, '', pkt)}
    ${balken('Trainingsvolumen pro Woche in Tonnen', 't', wochen.map((w) => ({ x: w.x, lang: w.lang, y: w.v / 1000, text: `${(w.v / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1 })} t` })))}
    ${balken('Einheiten pro Woche', '', wochen.map((w) => ({ x: w.x, lang: w.lang, y: w.n, text: `${w.n} ${w.n === 1 ? 'Einheit' : 'Einheiten'}` })), { ziel: S.profile.tage, ganz: 1 })}
    <h2>Bestleistungen</h2><ul class="list">${best.slice(0, 8).join('')}</ul>${best.length > 8 ? `<details class="grp"><summary>Weitere ${best.length - 8} Übungen</summary><ul class="list">${best.slice(8).join('')}</ul></details>` : ''}
    <h2 style="margin-top:28px">Einheiten</h2><div class="list">${ses.slice(-40).reverse().map((s) => `<button data-a="einheit" data-v="${esc(s.id)}"><span>${datum(s.start)}</span><span class="r mut">${s.items.reduce((n, i) => n + i.done.length, 0)} Sätze</span></button>`).join('')}</div>`;
  },
};
const montag = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; };
const beste = (l) => l.reduce((a, s) => (s.w > a.w || (s.w === a.w && s.r > a.r) ? s : a));
function exListe() {
  const q = (S.suche || '').trim().toLowerCase(), l = EXERCISES.filter((e) => (!S.filter || e.muster === S.filter) && (!q || `${e.name} ${e.geraetText} ${PATTERNS[e.muster]} ${e.haupt.map((m) => MUSCLES[m]).join(' ')}`.toLowerCase().includes(q)));
  return l.length ? `<div class="list">${l.map((e) => `<button class="exrow" data-a="uebung" data-v="${e.id}">${figSvg(e.id, { still: 1, label: e.name })}<span><b style="font-weight:650;font-size:18px">${e.name}</b><br><span class="mut sm">${PATTERNS[e.muster]}<br>${e.geraetText}</span>${S.profile.uebungen[e.id] === 'nein' ? '<br><span class="bad sm">Ausgeschlossen</span>' : S.profile.uebungen[e.id] === 'ja' ? '<br><span class="sm" style="color:var(--accent)">Mag ich</span>' : ''}</span></button>`).join('')}</div>` : '<p class="note">Keine Übung gefunden. Versuch einen anderen Begriff oder „Alle“.</p>';
}
function profil() {
  closeAll();
  layer(`<div class="top">${icoBtn('back', 'zu', 'Zurück')}</div><div class="scroll gap"><h1>Profil und Einstellungen</h1>${ob.summary(S.profile).replaceAll('ob-jump', 'ob-edit')}
  <div class="stack"><h2>Backup</h2><p class="mut">${S.settings.backup ? `Zuletzt gesichert: ${datum(S.settings.backup)}` : 'Noch nicht gesichert.'} Die Datei enthält alle Angaben und Trainings.</p><button class="btn sec" data-a="export">Backup sichern</button><label class="btn sec" style="cursor:pointer">Backup einspielen<input type="file" accept=".json,application/json" data-file hidden></label></div>
  <div class="stack"><h2>Ton und Bildschirm</h2><p class="mut">Der Pausenton kommt nur, solange die App offen ist. Bei gesperrtem iPhone oder im Stummmodus kann er ausbleiben. Während des Trainings bleibt der Bildschirm an, wenn dein iPhone es zulässt.</p></div>
  <div class="stack"><h2>Alles löschen</h2><button class="btn red" data-a="reset">Profil und Trainings löschen</button></div></div>`, 'full');
}

/* ---------- Backup ---------- */
async function doExport() {
  const text = JSON.stringify(await db.exportAll(), null, 1), d = new Date(), name = `loefte-backup-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
  const file = new File([text], name, { type: 'application/json' });
  if (frame) { layer(`<h2>Backup</h2><p class="mut" style="margin:6px 0 12px">In dieser Vorschau sind Downloads gesperrt. In der installierten App bekommst du eine Datei.</p><textarea readonly>${esc(text)}</textarea><button class="btn txt" data-a="zu">Schließen</button>`); return; }
  if (ios && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch (e) { if (e.name === 'AbortError') return; download(file); } } else download(file);
  S.settings.backup = Date.now(); await db.set('settings', S.settings); toast('Backup gesichert'); if ($('.full')) profil(); else render();
}
function download(file) { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); }
async function doImport(file) {
  try {
    let b; try { b = JSON.parse(await file.text()); } catch { throw new Error('Die Datei lässt sich nicht lesen. Wähle eine Løfte-Sicherung mit der Endung .json.'); }
    const d = db.checkBackup(b);
    if (!(await ask('Backup einspielen?', `${d.sessions.length} Trainings vom ${new Date(b.exportiert).toLocaleDateString('de-DE')}. Alle jetzigen Daten auf diesem Gerät werden ersetzt.`, [['Daten ersetzen', '', 1], ['Abbrechen', 'txt', 0]]))) return;
    await db.importAll(b); await load(); closeAll(); S.view = 'heute'; render(); toast('Backup eingespielt');
  } catch (e) { toast(e.message, 5000); }
}

/* ---------- Ereignisse ---------- */
const act = {
  tab: (b) => { S.view = b.dataset.v; render(); }, profil, zu: (b) => closeLayer(b.closest('.veil,.full')),
  uebung: (b) => { const e = EX[b.dataset.v]; layer(detail(e, S.profile), 'full'); },
  'fig-pause': figControls, 'fig-slow': figControls, filter: (b) => { S.filter = b.dataset.v; render(); },
  wahl: async (b) => {
    const id = b.dataset.e, v = b.dataset.v; if (v) S.profile.uebungen[id] = v; else delete S.profile.uebungen[id];
    b.parentNode.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    const drin = S.plan.days.some((d) => !d.done && d.items.some((i) => i.ex === id)); if (v === 'nein' && drin) { S.plan = buildWeek(S.profile, S.plan, { gleicheWoche: true }); toast('Ausgeschlossen, dein Plan ist angepasst'); }
    await saveP(); if ($('.tabs')) { const l = b.closest('.full'); const y = $('main.scroll')?.scrollTop; $('main.scroll').innerHTML = VIEW[S.view](); $('main.scroll').scrollTop = y; mountFigs(); }
  },
  einheit: (b) => { const s = S.sessions.find((x) => x.id === b.dataset.v); layer(`<h2>${datum(s.start)}</h2><ul class="list" style="margin:8px 0">${s.items.map((i) => `<li><span>${esc(EX[i.ex]?.name || i.ex)}${i.schmerz ? '<br><span class="bad sm">Wegen Schmerzen abgebrochen</span>' : ''}</span><span class="r mut">${i.done.map((x) => satz(EX[i.ex], x)).join('<br>') || 'Ausgelassen'}</span></li>`).join('')}</ul><button class="btn txt" data-a="zu">Schließen</button>`); },
  los: async () => {
    const p = S.profile;
    if (p.gesundheit.length && !p.abgeklaert) { if (!(await ask('Erst ärztlich abklären', 'Du hast im Gesundheitscheck etwas angegeben. Lass vor dem Training abklären, ob und wie du trainieren darfst.', [['Noch nicht starten', '', 0], ['Ist abgeklärt, starten', 'sec', 1]]))) return; p.abgeklaert = true; await db.set('profile', p); }
    T.start(S, nextDay(), home);
  },
  weiter: () => T.resume(S, home),
  verwerfen: async () => { if (await ask('Training verwerfen?', 'Alle Sätze dieses Trainings gehen verloren.', [['Behalten', '', 0], ['Verwerfen', 'red', 1]])) { S.active = null; await db.set('active', undefined); render(); } },
  neuplan: async () => { if (await ask('Plan neu erstellen?', 'Die Woche beginnt neu. Deine Trainings und Gewichte bleiben erhalten.', [['Neu erstellen', '', 1], ['Abbrechen', 'txt', 0]])) { S.plan = buildWeek(S.profile, S.plan, { gleicheWoche: true }); await saveP(); render(); } },
  abgeklaert: async () => { S.profile.abgeklaert = true; await saveP(); render(); },
  export: doExport, update: () => update?.postMessage('aktualisieren'),
  reset: async () => { if (await ask('Wirklich alles löschen?', 'Profil, Plan und alle Trainings werden von diesem Gerät entfernt. Das lässt sich nur mit einem Backup rückgängig machen.', [['Behalten', '', 0], ['Alles löschen', 'red', 1]])) { await db.wipe(); Object.assign(S, { profile: null, plan: null, active: null, sessions: [], settings: {}, view: 'heute' }); closeAll(); welcome(); } },
  'ob-start': () => { draft = ob.defaults(); step = 0; edit = false; back2sum = false; obRender(); },
  'ob-demo': async () => { S.profile = { ...ob.defaults(), alter: 30, groesse: 178, gewicht: 78, gewichte: { kniebeuge: 60, rdl: 55, bankdruecken: 50, latzug: 45, schulterdruecken: 30, kabelrudern: 40, lh_rudern: 40, hipthrust: 70, splitsquat: 14, kh_bank: 20, latzug_eng: 45, kb_schulter: 12, kb_rudern: 16, kh_rudern: 22, kh_schulter: 14 }, probe: true }; const b = beispiel(S.profile); S.plan = b.plan; S.sessions = b.sessions; await saveP(); await db.addSessions(b.sessions); S.view = 'heute'; render(); },
  'ob-set': (b) => { ob.readInputs(draft, root); ob.setOpt(draft, b.dataset.k, b.dataset.v); keepDraft(); const s = $('.scroll', root), y = s.scrollTop, o = [...root.querySelectorAll('#ob details')].map((d) => d.open); $('#ob').innerHTML = ob.STEPS[step].html(draft); root.querySelectorAll('#ob details').forEach((d, i) => { d.open = o[i]; }); s.scrollTop = y; },
  'ob-next': () => { if (!obCheck()) return; step = back2sum ? ob.STEPS.length : step + 1; keepDraft(); obRender(); },
  'ob-back': () => { ob.readInputs(draft, root); if (back2sum && step < ob.STEPS.length) step = ob.STEPS.length; else step--; if (step < 0) { step = 0; return S.profile ? render() : welcome(); } keepDraft(); obRender(); },
  'ob-jump': (b) => { step = +b.dataset.i; back2sum = true; obRender(); }, 'ob-fertig': obDone,
  'ob-edit': (b) => { draft = structuredClone(S.profile); step = +b.dataset.i; edit = true; obRender(); },
  'ob-cancel': () => { edit = false; draft = null; render(); profil(); },
  'ob-save': async () => {
    if (!obCheck()) return; const s = ob.STEPS[step]; S.profile = draft; edit = false; draft = null;
    if (s.plan) { S.plan = buildWeek(S.profile, S.plan, { gleicheWoche: true }); toast('Gespeichert, dein Plan ist angepasst'); } else toast('Gespeichert');
    await saveP(); render(); profil();
  },
  ...T.actions,
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]');
  if (b) { const r = act[b.dataset.a]?.(b); r?.catch?.((x) => { console.error(x); toast('Speichern fehlgeschlagen. Sichere dein Backup und starte die App neu.', 5000); }); }
  else if (e.target.classList?.contains('veil')) e.target.remove();
});
document.addEventListener('input', (e) => { if (e.target.dataset.d) T.onInput(e.target); else if (e.target.dataset.k && draft) { ob.readInputs(draft, root); keepDraft(); } });
document.addEventListener('input', (e) => { if (e.target.id === 'such') { S.suche = e.target.value; $('#exl').innerHTML = exListe(); mountFigs(); } });
document.addEventListener('change', (e) => { if (e.target.id === 'kurve') { S.kurve = e.target.value; render(true); } if ('file' in e.target.dataset && e.target.files[0]) { doImport(e.target.files[0]); e.target.value = ''; } });
document.addEventListener('focusin', (e) => { if (e.target.matches?.('.stp input,.mini')) e.target.select(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches?.('input')) { e.target.blur(); $('[data-a=ob-next],[data-a=ob-save]')?.click(); } if (e.key === 'Escape') closeLayer(); });

if ('serviceWorker' in navigator && !frame) {
  const hadController = !!navigator.serviceWorker.controller; let reloaded = false;
  navigator.serviceWorker.register('sw.js').then((reg) => {
    const ready = () => { if (reg.waiting && navigator.serviceWorker.controller) { update = reg.waiting; if (S.profile && !S.active && $('.tabs')) render(true); } };
    ready(); reg.addEventListener('updatefound', () => reg.installing?.addEventListener('statechange', ready));
  }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController && !reloaded) { reloaded = true; location.reload(); } });
}
boot().catch((e) => { console.error(e); root.innerHTML = '<div class="scroll" style="padding-top:80px"><h1>Start fehlgeschlagen</h1><p class="mut" style="margin-top:10px">Schließe die App ganz und öffne sie erneut. Bleibt der Fehler, spiel dein Backup nach einer Neuinstallation ein.</p></div>'; });

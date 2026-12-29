import { EXERCISES, EQUIP, REGIONS, PATTERNS, allowed } from './exercises.js';
import { GOALS } from './plan.js';
import { esc, icoBtn, $ } from './ui.js';
import { fmt } from './progress.js';

export const defaults = () => ({ name: '', alter: null, geschlecht: '', groesse: null, gewicht: null, ziel: 'muskel', erfahrung: 1, haeufigkeit: 2, tage: 3, dauer: 60, equipment: Object.keys(EQUIP),
  schritte: { langhantel: 2.5, geraete: 5, kurzhantel: 2, kettlebell: 4 }, stange: 20, beschwerden: {}, uebungen: {}, gewichte: {}, gesundheit: [], abgeklaert: false });
const ERF = ['Einsteiger', 'Etwas Erfahrung', 'Fortgeschritten'], HAEUF = ['Gar nicht', '1-mal pro Woche', '2- bis 3-mal pro Woche', 'Öfter'], GES = { w: 'Weiblich', m: 'Männlich', d: 'Divers', '': 'Keine Angabe' };
export const HEALTH = { herz: 'Herz-Kreislauf-Erkrankung', brust: 'Schmerz oder Druck in der Brust', schwindel: 'Schwindel oder Ohnmacht', op: 'Operation oder Verletzung in den letzten Monaten', schwanger: 'Schwangerschaft' };
const BSTAT = ['Keine', 'Leicht', 'Deutlich'];
const opt = (k, v, on, label, small = '', st = '') => `<button class="opt" data-a="ob-set" data-k="${k}" data-v="${v}" aria-pressed="${on}"><span>${label}${small ? `<small>${small}</small>` : ''}</span>${st ? `<span class="st">${st}</span>` : ''}</button>`;
const one = (k, map) => (p) => `<div class="opts">${Object.entries(map).map(([v, l]) => (Array.isArray(l) ? opt(k, v, String(p[k]) === v, l[0], l[1]) : opt(k, v, String(p[k]) === v, l))).join('')}</div>`;
const zahl = (k, unit, lo, hi) => ({ html: (p) => `<div class="field"><input id="ob-${k}" data-k="${k}" inputmode="decimal" autocomplete="off" value="${p[k] == null ? '' : fmt(p[k])}" aria-label="${unit}"><span>${unit}</span></div>`,
  check: (p) => (p[k] >= lo && p[k] <= hi ? '' : `Bitte gib einen Wert zwischen ${lo} und ${hi} ein.`) });
export const parse = (s) => { const n = parseFloat(String(s).replace(',', '.')); return Number.isFinite(n) ? n : null; };

export const STEPS = [
  { id: 'name', t: 'Wie heißt du?', s: 'Optional. Der Name bleibt wie alle Daten nur auf deinem iPhone.', html: (p) => `<div class="field t"><input id="ob-name" data-k="name" autocomplete="off" maxlength="30" value="${esc(p.name)}" aria-label="Name" placeholder="Name"></div>`, show: (p) => p.name || 'Kein Name', label: 'Name' },
  { id: 'alter', label: 'Alter', t: 'Wie alt bist du?', ...zahl('alter', 'Jahre', 14, 99), show: (p) => (p.alter ? `${p.alter} Jahre` : 'Fehlt') },
  { id: 'geschlecht', label: 'Geschlecht', t: 'Welches Geschlecht hast du?', s: 'Optional. Die Angabe verändert deinen Plan nicht.', html: one('geschlecht', GES), show: (p) => GES[p.geschlecht] },
  { id: 'groesse', label: 'Größe', t: 'Wie groß bist du?', ...zahl('groesse', 'cm', 120, 230), show: (p) => (p.groesse ? `${fmt(p.groesse)} cm` : 'Fehlt') },
  { id: 'gewicht', label: 'Körpergewicht', t: 'Wie viel wiegst du?', s: 'Startgewichte werden daraus nicht geschätzt.', ...zahl('gewicht', 'kg', 35, 250), show: (p) => (p.gewicht ? `${fmt(p.gewicht)} kg` : 'Fehlt') },
  { id: 'ziel', label: 'Ziel', t: 'Was ist dein Ziel?', plan: 1, html: one('ziel', { muskel: ['Muskelaufbau', 'Mittlere Wiederholungen, mittlere Pausen'], kraft: ['Kraft', 'Wenige Wiederholungen, lange Pausen'], fitness: ['Allgemeine Fitness', 'Ausgewogen, zügige Pausen'], fett: ['Fettabbau', 'Zügige Pausen, Muskeln erhalten'] }), show: (p) => GOALS[p.ziel].name },
  { id: 'erfahrung', label: 'Erfahrung', t: 'Wie viel Erfahrung hast du mit Krafttraining?', plan: 1, html: one('erfahrung', { 0: ['Einsteiger', 'Weniger als 6 Monate'], 1: ['Etwas Erfahrung', '6 Monate bis 2 Jahre'], 2: ['Fortgeschritten', 'Mehr als 2 Jahre regelmäßig'] }), show: (p) => ERF[p.erfahrung] },
  { id: 'haeufigkeit', label: 'Bisher', t: 'Wie oft trainierst du zurzeit?', plan: 1, html: one('haeufigkeit', { ...HAEUF }), show: (p) => HAEUF[p.haeufigkeit] },
  { id: 'tage', label: 'Trainingstage', t: 'An wie vielen Tagen pro Woche willst du trainieren?', s: 'Jede Einheit trainiert den ganzen Körper. Lass möglichst einen Tag Pause dazwischen.', plan: 1, html: (p) => `<div class="opts cols">${[2, 3, 4].map((n) => opt('tage', n, p.tage === n, `<span class="num">${n}</span>`)).join('')}</div>`, show: (p) => `${p.tage} pro Woche` },
  { id: 'dauer', label: 'Dauer', t: 'Wie lange soll eine Einheit dauern?', s: 'Inklusive Aufwärmen, Pausen und Umbau.', plan: 1, html: (p) => `<div class="opts cols">${[30, 45, 60, 75, 90].map((n) => opt('dauer', n, p.dauer === n, `<span class="num">${n}</span>`, 'Minuten')).join('')}</div>`, show: (p) => `${p.dauer} Minuten` },
  { id: 'equipment', label: 'Equipment', t: 'Welches Equipment hast du?', s: 'Mehrfachauswahl. Körpergewicht geht immer.', plan: 1, html: (p) => `<div class="opts">${Object.entries(EQUIP).map(([v, l]) => opt('equipment', v, p.equipment.includes(v), l)).join('')}</div>`, show: (p) => (p.equipment.length ? `${p.equipment.length} von 5` : 'Nur Körpergewicht') },
  { id: 'schritte', label: 'Gewichtsschritte', t: 'Was sind deine kleinsten Gewichtsschritte?', s: 'Bei der Langhantel zählt das Gesamtgewicht: zwei 1,25-kg-Scheiben sind 2,5 kg.',
    html: (p) => `<ul class="list">${[['langhantel', 'Langhantel'], ['geraete', 'Geräte und Kabelzug'], ['kurzhantel', 'Kurzhanteln'], ['kettlebell', 'Kettlebells']].filter(([k]) => p.equipment.includes(k)).map(([k, l]) => `<li><label for="st-${k}">${l}</label><span><input class="mini" id="st-${k}" data-k="schritte.${k}" inputmode="decimal" value="${fmt(p.schritte[k])}"> kg</span></li>`).join('')}${p.equipment.includes('langhantel') ? `<li><label for="st-stange">Leere Stange</label><span><input class="mini" id="st-stange" data-k="stange" inputmode="decimal" value="${fmt(p.stange)}"> kg</span></li>` : ''}</ul>`,
    check: (p) => (p.equipment.some((k) => k !== 'band' && !(p.schritte[k] >= 0.5 && p.schritte[k] <= 20)) ? 'Schritte müssen zwischen 0,5 und 20 kg liegen.' : p.equipment.includes('langhantel') && !(p.stange >= 5 && p.stange <= 30) ? 'Die Stange muss zwischen 5 und 30 kg wiegen.' : ''), show: (p) => (p.equipment.includes('langhantel') ? `Langhantel ${fmt(p.schritte.langhantel)} kg` : 'Ansehen') },
  { id: 'beschwerden', label: 'Beschwerden', t: 'Hast du Beschwerden oder Einschränkungen?', s: 'Tippe mehrfach: „Leicht“ meidet stark belastende Übungen, „Deutlich“ auch mittel belastende.', plan: 1,
    html: (p) => `<div class="opts">${Object.entries(REGIONS).map(([v, l]) => opt('beschwerden', v, !!p.beschwerden[v], l, '', BSTAT[p.beschwerden[v] || 0])).join('')}</div>`, show: (p) => { const n = Object.entries(p.beschwerden).filter(([, s]) => s).map(([k]) => REGIONS[k]); return n.length ? n.join(', ') : 'Keine'; } },
  { id: 'uebungen', label: 'Übungen', t: 'Welche Übungen magst du, welche nicht?', s: 'Tippe mehrfach: Mag ich, Ausgeschlossen, Neutral. Ausgeschlossene Übungen tauchen nie auf, auch nicht beim Tauschen.', plan: 1,
    html: (p) => Object.entries(PATTERNS).map(([m, l]) => { const l2 = EXERCISES.filter((e) => e.muster === m && allowed(e, { ...p, uebungen: {} })), n = l2.filter((e) => p.uebungen[e.id]).length; return l2.length ? `<details class="grp"><summary>${l}<span class="mut sm">${n ? `${n} gewählt` : `${l2.length} Übungen`}</span></summary><div class="opts">${l2.map((e) => { const s = p.uebungen[e.id]; return opt('uebungen', e.id, s === 'ja', e.name, '', s === 'ja' ? 'Mag ich' : s === 'nein' ? 'Ausgeschlossen' : 'Neutral').replace('class="opt"', `class="opt ${s === 'nein' ? 'no' : ''}"`); }).join('')}</div></details>` : ''; }).join(''), show: (p) => { const v = Object.values(p.uebungen), n = v.filter((x) => x === 'nein').length, j = v.filter((x) => x === 'ja').length; return n || j ? `${j} bevorzugt, ${n} ausgeschlossen` : 'Alle neutral'; } },
  { id: 'gewichte', label: 'Arbeitsgewichte', t: 'Kennst du schon Arbeitsgewichte?', s: 'Optional. Gemeint ist ein Gewicht, das du für saubere Sätze im Zielbereich nutzt. Leer heißt: Wir tasten uns heran.',
    html: (p) => `<ul class="list">${EXERCISES.filter((e) => e.kg && e.grund && p.equipment.includes(e.geraet) && p.uebungen[e.id] !== 'nein').map((e) => `<li><label for="gw-${e.id}">${e.name}${e.je ? '<br><small class="mut">je Hantel</small>' : ''}</label><span><input class="mini" id="gw-${e.id}" data-k="gewichte.${e.id}" inputmode="decimal" value="${p.gewichte[e.id] ? fmt(p.gewichte[e.id]) : ''}"> kg</span></li>`).join('') || '<li class="mut">Keine Übungen mit Gewicht ausgewählt.</li>'}</ul>`,
    check: (p) => (Object.values(p.gewichte).some((x) => x != null && !(x > 0 && x <= 500)) ? 'Gewichte müssen zwischen 1 und 500 kg liegen.' : ''), show: (p) => { const n = Object.values(p.gewichte).filter(Boolean).length; return n ? `${n} angegeben` : 'Herantasten'; } },
  { id: 'gesundheit', label: 'Gesundheitscheck', t: 'Trifft etwas davon auf dich zu?', s: 'Wähle alles aus, was zutrifft. Wenn nichts zutrifft, geh einfach weiter.',
    html: (p) => `<div class="opts">${Object.entries(HEALTH).map(([v, l]) => opt('gesundheit', v, p.gesundheit.includes(v), l)).join('')}</div>${p.gesundheit.length ? '<div class="note warn" style="margin-top:16px">Lass vor dem ersten Training ärztlich abklären, ob und wie du trainieren darfst. Bei akutem Brustschmerz oder Atemnot ruf sofort die 112.</div>' : ''}`, show: (p) => (p.gesundheit.length ? 'Ärztlich abklären' : 'Nichts angegeben') },
];
const cyc = { undefined: 'ja', ja: 'nein', nein: undefined };
export function setOpt(p, k, v) {
  if (k === 'equipment' || k === 'gesundheit') { p[k] = p[k].includes(v) ? p[k].filter((x) => x !== v) : [...p[k], v]; if (k === 'gesundheit') p.abgeklaert = false; }
  else if (k === 'beschwerden') { p.beschwerden[v] = ((p.beschwerden[v] || 0) + 1) % 3; if (!p.beschwerden[v]) delete p.beschwerden[v]; }
  else if (k === 'uebungen') { const n = cyc[p.uebungen[v]]; if (n) p.uebungen[v] = n; else delete p.uebungen[v]; }
  else p[k] = typeof defaults()[k] === 'number' ? Number(v) : v;
}
export function readInputs(p, scope) {
  for (const i of scope.querySelectorAll('input[data-k]')) { const k = i.dataset.k, v = k === 'name' ? i.value.trim() : parse(i.value); const [a, b] = k.split('.'); if (b) { if (v == null) delete p[a][b]; else p[a][b] = v; } else p[a] = v; }
}
export const summary = (p) => `<ul class="list">${STEPS.map((s, i) => `<button data-a="ob-jump" data-i="${i}"><span class="mut">${s.label}</span><span class="r" style="flex:0 1 auto">${esc(s.show(p))}</span></button>`).join('')}</ul>`;
export function screen(i, p, edit) {
  const s = STEPS[i], n = STEPS.length + 1;
  const head = edit ? `<div class="top">${icoBtn('back', 'ob-cancel', 'Zurück')}</div>` : `<div class="top" style="gap:14px;padding-right:20px">${icoBtn('back', 'ob-back', 'Zurück')}<div class="bar" role="progressbar" aria-valuemin="1" aria-valuemax="${n}" aria-valuenow="${i + 1}" aria-label="Fortschritt"><i style="width:${((i + 1) / n) * 100}%"></i></div><span class="mut sm">${i + 1} von ${n}</span></div>`;
  if (!s) return `${head}<div class="scroll"><h1 style="margin:18px 0 8px">Stimmt alles?</h1><p class="mut" style="margin-bottom:14px">Tippe auf eine Zeile, um sie zu ändern.</p>${summary(p)}</div><div class="foot"><button class="btn" data-a="ob-fertig">Plan erstellen</button></div>`;
  return `${head}<div class="scroll"><h1 style="margin:18px 0 8px">${s.t}</h1><p class="mut" style="margin-bottom:22px">${s.s || ''}</p><div id="ob">${s.html(p)}</div><p class="bad" id="ob-err" role="alert" style="margin-top:14px"></p></div><div class="foot"><button class="btn" data-a="${edit ? 'ob-save' : 'ob-next'}">${edit ? 'Speichern' : 'Weiter'}</button></div>`;
}
export const err = (t) => { const e = $('#ob-err'); if (e) e.textContent = t; };

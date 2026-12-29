import { Figure } from './figure.js';
import { MOVES } from './moves.js';
import { EXERCISES, EX, MUSCLES, PATTERNS, REGIONS, alternatives } from './exercises.js';
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (s, r = document) => r.querySelector(s);
export const root = $('#app');
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
const I = {
  heute: '<path d="M4 9v6M7 6v12M17 6v12M20 9v6M7 12h10"/>', plan: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  uebungen: '<circle cx="12" cy="5" r="2.2"/><path d="M12 8v6M6 10l6-1 6 1M12 14l-4 6M12 14l4 6"/>', fortschritt: '<path d="M4 19h16M7 15v-4M12 15V6M17 15V9"/>',
  profil: '<circle cx="12" cy="8.5" r="3.7"/><path d="M4.8 20c1-4 4-5.6 7.2-5.6s6.200 1.600 7.200 5.600"/>', back: '<path d="M15 5l-7 7 7 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', right: '<path d="M9 5l7 7-7 7"/>',
};
export const icon = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
export const icoBtn = (n, a, label) => `<button class="ico" data-a="${a}" aria-label="${label}">${icon(n)}</button>`;
export const mmss = (s) => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const min = (s) => Math.round(s / 60);

/* Figuren: <svg data-move> wird nach dem Rendern belebt */
export const figSvg = (move, { wrong = 0, still = 0, cam = 0, label = '' } = {}) => `<svg class="fig" data-move="${move}" data-wrong="${wrong}" data-still="${still}" data-cam="${cam}" role="img" aria-label="${esc(label || 'Animation')}"></svg>`;
for (const e of EXERCISES) Object.assign(MOVES[e.id], { muscles: { p: e.haupt, s: e.hilf } });
const live = new Map();
const faul = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { faul.unobserve(x.target); if (x.target.isConnected) belebe(x.target); } }), { rootMargin: '300px' }) : null;
export function mountFigs(scope = document) {
  for (const [el] of live) if (!el.isConnected) { live.get(el).pause(); live.delete(el); }
  for (const el of scope.querySelectorAll('svg[data-move]')) {
    if (live.has(el)) continue;
    if (faul && el.dataset.still === '1') faul.observe(el); else belebe(el);
  }
}
function belebe(el) {
    const m = MOVES[el.dataset.move], r = el.getBoundingClientRect(), still = el.dataset.still === '1', wrong = el.dataset.wrong === '1';
    const f = new Figure(el, m, { wrong, cam: el.dataset.cam === '1' ? m.wrongCam || m.cam : undefined, aspect: r.width && r.height ? r.width / r.height : 1, paused: still || calm.matches, k: still || calm.matches ? m.thumb ?? 0.8 : 0 });
    live.set(el, f);
}
export const figOf = (el) => live.get(el);

/* Sheet und Vollbild-Ebene */
export function layer(html, cls = 'sheet') {
  const el = document.createElement('div');
  el.className = cls === 'sheet' ? 'veil' : cls; el.innerHTML = cls === 'sheet' ? `<div class="sheet" role="dialog" aria-modal="true">${html}</div>` : html;
  root.appendChild(el); mountFigs(el);
  return el;
}
export const closeLayer = (el) => (el || [...root.querySelectorAll(':scope>.veil,:scope>.full')].at(-1))?.remove();
export function toast(t, ms = 2600) { const e = document.createElement('div'); e.className = 'toast'; e.setAttribute('role', 'status'); e.textContent = t; document.body.appendChild(e); setTimeout(() => e.remove(), ms); }
export function ask(title, text, buttons) { // buttons: [[Beschriftung, Klasse, Wert]]
  return new Promise((ok) => {
    const el = layer(`<h2>${title}</h2><p class="mut" style="margin:8px 0 18px">${text}</p><div class="stack">${buttons.map(([t, c], i) => `<button class="btn ${c}" data-i="${i}">${t}</button>`).join('')}</div>`);
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b || e.target === el) { e.stopPropagation(); el.remove(); ok(b ? buttons[b.dataset.i][2] : undefined); } });
  });
}
export function detail(e, profile, wahl = true) {
  const alts = alternatives(e, profile), rest = alts.length < 2 ? alternatives(e, { equipment: Object.keys({ geraete: 1, langhantel: 1, kurzhantel: 1, kettlebell: 1, band: 1 }), uebungen: profile.uebungen }).filter((x) => !alts.includes(x)).slice(0, 2) : [];
  const st = profile.uebungen?.[e.id] || '', care = Object.entries(profile.beschwerden || {}).filter(([r, s]) => s && (e.last[r] || 0) >= (s === 2 ? 2 : 3)).map(([r]) => REGIONS[r]);
  return `<div class="top">${icoBtn('back', 'zu', 'Zurück')}<span></span></div><div class="scroll gap">
  <div><h1>${e.name}</h1><p class="mut" style="margin-top:6px">${PATTERNS[e.muster]}. ${e.geraetText}. ${['', 'Einsteiger', 'Mittel', 'Fortgeschritten'][e.level]}.</p>
  <div class="stage" style="margin-top:8px">${figSvg(e.id, { label: `Animation: ${e.name}` })}</div>
  <div class="ctl"><button data-a="fig-pause" aria-pressed="${calm.matches}">${calm.matches ? 'Abspielen' : 'Pause'}</button><button data-a="fig-slow" aria-pressed="false">Langsam</button></div></div>
  <div class="mus">${e.haupt.map((m) => `<span><i></i>${MUSCLES[m]}</span>`).join('')}${e.hilf.map((m) => `<span class="h mut"><i></i>${MUSCLES[m]}</span>`).join('')}</div>
  <div class="note">${e.hinweis}</div>
  <div><h2>Startposition</h2><ul class="dots">${e.setup.map((s) => `<li>${s}</li>`).join('')}</ul></div>
  <div><h2>Ausführung</h2><ol class="steps">${e.schritte.map((s) => `<li>${s}</li>`).join('')}</ol></div>
  <div><h2>Atmung</h2><p style="margin-top:6px">${e.atmung}</p></div>
  <div><h2 style="margin-bottom:10px">Richtig und falsch</h2><div class="cmp"><div class="ok">${figSvg(e.id, { cam: 1, label: 'Richtig: ' + e.richtig })}<b>Richtig</b>${e.richtig}</div><div class="ko">${figSvg(e.id, { cam: 1, wrong: 1, label: 'Falsch: ' + e.falsch })}<b>Falsch</b>${e.falsch}</div></div></div>
  <div><h2>Typische Fehler</h2><ul class="err">${e.fehler.map(([a, b]) => `<li><h3>${a}</h3><p>${b}</p></li>`).join('')}</ul></div>
  <div class="note warn">${e.warnung}${care.length ? ` Wegen deiner Angabe zu ${care.join(' und ')} plant die App diese Übung nicht ein.` : ''}</div>
  <div><h2>Alternativen</h2><div class="list">${[...alts, ...rest].map((a) => `<button data-a="uebung" data-v="${a.id}"><span>${a.name}</span><span class="r mut">${a.geraetText}</span></button>`).join('')}</div></div>
  ${wahl ? `<div><h2 style="margin-bottom:10px">Deine Einstellung</h2><div class="seg" role="group">${[['ja', 'Mag ich'], ['', 'Neutral'], ['nein', 'Nie zeigen']].map(([v, l]) => `<button data-a="wahl" data-v="${v}" data-e="${e.id}" aria-pressed="${st === v}">${l}</button>`).join('')}</div></div>` : ''}</div>`;
}
export function figControls(btn) {
  const layerEl = btn.closest('.full'), f = figOf($('.stage .fig', layerEl)); if (!f) return;
  if (btn.dataset.a === 'fig-slow') { const on = btn.getAttribute('aria-pressed') !== 'true'; f.speed = on ? 0.4 : 1; btn.setAttribute('aria-pressed', on); }
  else { const stop = f.on; stop ? f.pause() : f.play(); btn.setAttribute('aria-pressed', stop); btn.textContent = stop ? 'Abspielen' : 'Pause'; }
}

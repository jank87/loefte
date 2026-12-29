// Diagramme als SVG, ohne Bibliothek. Eine Datenreihe je Diagramm, Antippen zeigt den genauen Wert.
import { esc } from './ui.js';
const W = 350, H = 176, L = 40, R = 14, T = 14, B = 26;
const nice = (max) => { if (max <= 0) return 1; const e = 10 ** Math.floor(Math.log10(max)); return [1, 2, 4, 6, 8, 10].map((x) => x * e).find((x) => x >= max); };
const nr = (v) => (Math.round(v * 100) / 100).toLocaleString('de-DE');
const achse = (lo, hi, n, unit) => Array.from({ length: n + 1 }, (_, i) => { const v = lo + ((hi - lo) * i) / n, y = H - B - ((H - B - T) * i) / n; return `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" class="grid"/><text x="${L - 7}" y="${y + 4}" text-anchor="end">${nr(v)}</text>`; }).join('');
const rahmen = (id, titel, unit, data, inner, wert) => `<figure class="chart" data-chart><figcaption><h3>${titel}</h3><p class="ro" aria-live="polite">${wert}</p></figcaption>
  <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(titel)}">${inner}</svg>
  <details><summary>Als Tabelle</summary><table><tbody>${data.map((d) => `<tr><th scope="row">${esc(d.lang || d.x)}</th><td>${esc(d.text)}</td></tr>`).join('')}</tbody></table></details></figure>`;

// data: [{x: Achsentext, y: Zahl, text: Wert mit Einheit, lang: ausführliches Datum}]
export function linie(titel, unit, data) {
  const ys = data.map((d) => d.y), mn = Math.min(...ys), mx = Math.max(...ys), pad = Math.max((mx - mn) * 0.15, mx * 0.03, 1);
  const st = [1, 2, 2.5, 5, 10, 20, 25, 50, 100].find((s) => s * 4 >= mx - mn + 2 * pad) || 100, lo = Math.max(0, Math.floor((mn - pad) / st) * st); let hi = lo + 4 * st; while (hi < mx) hi += 4 * st;
  const px = (i) => (data.length < 2 ? (L + W - R) / 2 : L + 8 + ((W - R - L - 16) * i) / (data.length - 1)), py = (v) => H - B - ((H - B - T) * (v - lo)) / (hi - lo);
  const step = Math.max(1, Math.ceil(data.length / 4)), last = data.at(-1);
  return rahmen('l', titel, unit, data, `${achse(lo, hi, 4, unit)}<path d="M${data.map((d, i) => `${px(i).toFixed(1)} ${py(d.y).toFixed(1)}`).join('L')}" class="ln"/>
    ${data.map((d, i) => `<circle cx="${px(i)}" cy="${py(d.y)}" r="${i === data.length - 1 ? 5 : 3.5}" class="pt${i === data.length - 1 ? ' on' : ''}" data-i="${i}"/>${(data.length - 1 - i) % step === 0 ? `<text x="${Math.min(px(i), W - R - 14)}" y="${H - 7}" text-anchor="middle">${esc(d.x)}</text>` : ''}`).join('')}
    ${data.map((d, i) => { const w = data.length < 2 ? W : (W - R - L) / data.length; return `<rect x="${data.length < 2 ? 0 : px(i) - w / 2}" y="0" width="${w}" height="${H}" class="hit" data-i="${i}" data-t="${esc(`${d.lang || d.x}: ${d.text}`)}"/>`; }).join('')}`, `${esc(last.lang || last.x)}: <b>${esc(last.text)}</b>`);
}
export function balken(titel, unit, data, { ziel, ganz } = {}) {
  let hi = nice(Math.max(...data.map((d) => d.y), ziel || 0)), n = 4; if (ganz) { hi = Math.max(Math.ceil(hi), 4); n = hi; }
  const bw = (W - R - L) / data.length, w = Math.min(26, bw - 6), py = (v) => H - B - ((H - B - T) * v) / hi, last = data.at(-1);
  return rahmen('b', titel, unit, data, `${achse(0, hi, n, unit)}${data.map((d, i) => { const x = L + bw * i + (bw - w) / 2, y = py(d.y), h = H - B - y, r = Math.min(4, h); return `${h > 0 ? `<path d="M${x} ${H - B}V${y + r}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}V${H - B}z" class="bar1${i === data.length - 1 ? ' on' : ''}" data-i="${i}"/>` : ''}<text x="${x + w / 2}" y="${H - 7}" text-anchor="middle">${esc(d.x)}</text>`; }).join('')}
    ${ziel ? `<line x1="${L}" x2="${W - R}" y1="${py(ziel)}" y2="${py(ziel)}" class="ziel"/><text x="${W - R}" y="${py(ziel) - 5}" text-anchor="end" class="zt">Geplant: ${ziel}</text>` : ''}
    ${data.map((d, i) => `<rect x="${L + bw * i}" y="0" width="${bw}" height="${H}" class="hit" data-i="${i}" data-t="${esc(`${d.lang || d.x}: ${d.text}`)}"/>`).join('')}`, `${esc(last.lang || last.x)}: <b>${esc(last.text)}</b>`);
}
const zeig = (e) => {
  const h = e.target.closest?.('.hit'); if (!h) return; const f = h.closest('[data-chart]'), [a, ...b] = h.dataset.t.split(': ');
  const ro = f.querySelector('.ro'), s = document.createElement('b'); s.textContent = b.join(': '); ro.replaceChildren(`${a}: `, s);
  f.querySelectorAll('.pt,.bar1').forEach((x) => x.classList.toggle('on', x.dataset.i === h.dataset.i));
};
document.addEventListener('pointerover', zeig); document.addEventListener('pointerdown', zeig);

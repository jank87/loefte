// IndexedDB mit zwei Speichern: „kv“ (Profil, Plan, laufendes Training, Einstellungen) und „sessions“.
// Interner Name bleibt „eisenzeit“, damit Daten aus der ersten Version erhalten bleiben.
const NAME = 'eisenzeit', VERSION = 1;
let db = null, mem = null;
const req = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
export async function open() {
  try {
    const r = indexedDB.open(NAME, VERSION);
    r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('sessions', { keyPath: 'id' }); };
    db = await req(r);
    db.onversionchange = () => db.close();
  } catch { mem = { kv: new Map(), sessions: new Map() }; }
  return !mem; // false = kein dauerhafter Speicher
}
const tx = (stores, mode, fn) => new Promise((ok, no) => {
  const t = db.transaction(stores, mode, mode === 'readwrite' ? { durability: 'strict' } : undefined);
  let out; t.oncomplete = () => ok(out); t.onerror = t.onabort = () => no(t.error); out = fn(t);
});
export const get = async (k) => (mem ? structuredClone(mem.kv.get(k)) : req(db.transaction('kv').objectStore('kv').get(k)));
export const set = (k, v) => (mem ? void mem.kv.set(k, structuredClone(v)) : tx(['kv'], 'readwrite', (t) => void (v === undefined ? t.objectStore('kv').delete(k) : t.objectStore('kv').put(v, k))));
export const sessions = async () => (mem ? [...mem.sessions.values()] : req(db.transaction('sessions').objectStore('sessions').getAll()));
// Einheit abschließen: Verlauf, Plan und laufendes Training in einer Transaktion
export const finish = (session, plan) => {
  if (mem) { mem.sessions.set(session.id, session); mem.kv.set('plan', plan); mem.kv.delete('active'); return; }
  return tx(['kv', 'sessions'], 'readwrite', (t) => { t.objectStore('sessions').put(session); t.objectStore('kv').put(plan, 'plan'); t.objectStore('kv').delete('active'); });
};
export const addSessions = (l) => (mem ? void l.forEach((s) => mem.sessions.set(s.id, s)) : tx(['sessions'], 'readwrite', (t) => { l.forEach((s) => t.objectStore('sessions').put(s)); }));
const KEYS = ['profile', 'plan', 'active', 'settings'];
export async function exportAll() {
  const data = { sessions: await sessions() };
  for (const k of KEYS) data[k] = (await get(k)) ?? null;
  return { app: 'loefte', schema: 1, exportiert: new Date().toISOString(), data };
}
export function checkBackup(b) {
  if (!['loefte', 'eisenzeit'].includes(b?.app) || !b.data) throw new Error('Das ist keine Løfte-Sicherung.');
  if (b.schema > 1) throw new Error('Die Sicherung stammt aus einer neueren App-Version. Aktualisiere zuerst die App.');
  const { profile, sessions: s, plan } = b.data;
  const okItems = (a) => Array.isArray(a) && a.every((i) => typeof i.ex === 'string');
  if (!profile || typeof profile.tage !== 'number' || !Array.isArray(profile.equipment) || !Array.isArray(s) || !s.every((x) => x.id && typeof x.start === 'number' && okItems(x.items) && x.items.every((i) => Array.isArray(i.done)))
    || (plan && !(Array.isArray(plan.days) && plan.days.every((d) => okItems(d.items))))) throw new Error('Die Datei ist beschädigt oder unvollständig. Deine Daten wurden nicht verändert.');
  return b.data;
}
export async function importAll(b) {
  const d = checkBackup(b);
  if (mem) { mem.sessions = new Map(d.sessions.map((s) => [s.id, s])); KEYS.forEach((k) => (d[k] ? mem.kv.set(k, d[k]) : mem.kv.delete(k))); return; }
  await tx(['kv', 'sessions'], 'readwrite', (t) => {
    const kv = t.objectStore('kv'), se = t.objectStore('sessions'); se.clear(); d.sessions.forEach((s) => se.put(s));
    KEYS.forEach((k) => (d[k] ? kv.put(d[k], k) : kv.delete(k)));
  });
}
export const wipe = () => (mem ? (mem.kv.clear(), mem.sessions.clear()) : tx(['kv', 'sessions'], 'readwrite', (t) => { t.objectStore('kv').clear(); t.objectStore('sessions').clear(); }));

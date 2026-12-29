/**
 * Prove "anti-panico": guasti a caso, chiusure improvvise e più finestre.
 * Regola unica: ogni parola scritta si deve ritrovare, in una nota o nel cestino.
 * In caso di errore il messaggio riporta il seme, per ripetere la stessa sequenza.
 */
'use strict';

function random(seed) { // mulberry32: stessa sequenza a parità di seme
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const dump = (w) => Object.fromEntries(Object.keys(w.localStorage).map(k => [k, w.localStorage.getItem(k)]));
const everything = (app) => [...app.run('tabs'), ...app.run('trash')].map(t => t.content).join('\n');
const fire = (app, type) => app.window.dispatchEvent(new app.window.Event(type, { cancelable: true }));

module.exports = { random, dump, everything, fire };

#!/usr/bin/env node
/* Testy silnika i przejście każdego zadania na 3 gwiazdki. Użycie: node tools/test.js [id zadania] */
require('../js/data.js'); require('../js/engine.js'); require('../js/levels.js');
const KS = globalThis.KS, only = process.argv[2]; let bad = 0;
const cp = require('child_process'), os = require('os');
const ok = (c, m) => { if (!c) bad++; console.log((c ? '  ok   ' : '  BŁĄD ') + m); };
const run = (s, n) => { for (let i = 0; i < n; i++) s.step(); };
const n = (s, id, z) => s.counts(z)[s.idx[id]];

if (!only) {
  console.log('Silnik');
  let s = new KS.Sim(60, 60); s.rect('oil', 0, 40, 60, 6); s.rect('brine', 0, 30, 60, 6); s.rect('water', 0, 20, 60, 6); run(s, 1500);
  ok(s.mean('oil').y < s.mean('water').y && s.mean('water').y < s.mean('brine').y, 'olej nad wodą, woda nad solanką');
  ok(n(s, 'oil') === 360 && n(s, 'water') + n(s, 'brine') === 720, 'ciecze nie giną podczas mieszania');
  s = new KS.Sim(60, 60); s.rect('water', 0, 10, 10, 30); run(s, 800);
  const L = n(s, 'water', [0, 0, 30, 60]), P = n(s, 'water', [30, 0, 30, 60]); ok(Math.abs(L - P) < 40, `woda wyrównuje poziom (${L}/${P})`);
  s = new KS.Sim(40, 40); s.rect('ice', 10, 30, 10, 10); run(s, 4000); ok(n(s, 'ice') === 0 && n(s, 'water') === 100, 'lód topi się w pokoju, masa zostaje');
  s = new KS.Sim(40, 40); s.build([['cup', 'iron', 10, 20, 20, 12]]); s.rect('water', 12, 24, 16, 6); s.rect('heater', 10, 32, 20, 2); run(s, 1500); ok(s.seen.get('water>steam') > 20, 'woda na grzałce wrze');
  s = new KS.Sim(40, 40); s.rect('acid', 0, 30, 20, 10); s.rect('base', 20, 30, 20, 10); run(s, 3000); ok(n(s, 'acid') < 4 && n(s, 'base') < 4, 'kwas i zasada zobojętniają się 1:1');
  s = new KS.Sim(40, 40); s.rect('glass', 0, 30, 40, 10); s.rect('acid', 0, 20, 40, 10); run(s, 1000); ok(n(s, 'glass') === 400, 'kwas nie rusza szkła');
  s = new KS.Sim(40, 40); s.rect('wood', 5, 20, 30, 20); s.rect('fire', 5, 17, 30, 3); run(s, 4000); ok(n(s, 'wood') < 450, `drewno się pali (zostało ${n(s, 'wood')} z 600)`);
  const ids = new Set(KS.SUBSTANCES.map(x => x.id)); ok(KS.REACTIONS.every(r => [r.a, r.b, ...r.to].every(x => ids.has(x))), 'reguły używają istniejących substancji');
  ok(new Set(KS.REACTIONS.map(r => r.id)).size === KS.REACTIONS.length, 'identyfikatory reguł są różne');
  ok(KS.REACTIONS.every(r => r.title.includes('|') && r.note.includes('|')) && KS.LEVELS.every(l => [l.title, l.goal, l.lesson, ...l.hints].every(t => t.split('|').length === 2)), 'wszystkie teksty mają wersję angielską');
}

/* Rozwiązania: [krok, substancja, x, y, promień, ile pikseli] – pędzel powtarzany aż do podanej liczby */
const pour = (id, x, y, r, num, at) => ({ at: at || 0, id, x, y, r, num });
const wall = (id, x, y0, y1, at) => ({ at: at || 0, id, wall: [x, y0, y1] });
const row = (id, x0, x1, y, at) => ({ at: at || 0, id, row: [x0, x1, y] });
const SOL = {
  tub: [pour('water', 80, 40, 4, 560)], lift: [pour('water', 62, 20, 4, 700)], dam: [wall('rock', 80, 58, 95)],
  layers: [pour('water', 80, 40, 4, 180), pour('salt', 80, 40, 3, 45, 400), pour('oil', 80, 30, 4, 95, 1200)],
  forest: [pour('water', 10, 78, 7, 200), pour('water', 12, 78, 8, 100, 60)], spring: [row('lava', 68, 90, 32)],
  still: [row('heater', 26, 55, 78)], glassworks: [row('lava', 54, 106, 68)], gate: [pour('acid', 68, 50, 1, 40), pour('acid', 68, 50, 1, 10, 500), pour('acid', 68, 50, 1, 10, 900)],
  neutral: [pour('base', 80, 60, 5, 224)], wreck: [row('salt', 40, 120, 70), pour('water', 80, 40, 8, 440, 120)],
  hydro: [pour('hydrogen', 80, 40, 6, 190), pour('fire', 80, 30, 2, 9, 300)], garden: [row('seed', 60, 100, 70), pour('water', 80, 50, 14, 190, 150)],
  lungs: [row('seed', 46, 114, 80), pour('water', 80, 60, 16, 95, 150)], balance: [pour('snail', 50, 80, 6, 4), pour('snail', 105, 80, 6, 4)],
  onsen: Array.from({ length: 22 }, (_, i) => pour('lava', i % 2 ? 57 : 103, 72, 1, 2, i * 10)), alchemy: [pour('mruk', 50, 50, 4, 60), pour('bulgot', 50, 40, 4, 50, 100), pour('kapiryt', 50, 40, 4, 90, 1500)]
};
/* bez argumentu: każde zadanie w osobnym procesie, kilka naraz */
function all() {
  const q = KS.LEVELS.map(l => l.id), out = {}; let live = 0;
  const next = () => {
    while (live < Math.max(1, Math.min(6, os.cpus().length >> 1)) && q.length) { const id = q.shift(); live++; cp.execFile(process.execPath, [__filename, id], (e, so) => { live--; out[id] = so; if (e) bad++; next(); }); }
    if (!live && !q.length) { KS.LEVELS.forEach(l => process.stdout.write(out[l.id])); console.log(bad ? `\nBłędy: ${bad}` : '\nWszystko w porządku'); process.exit(bad ? 1 : 0); }
  };
  console.log('Zadania'); next();
}
if (!only) all(); else for (const L of KS.LEVELS) {
  if (L.id !== only) continue; if (L.quiz) { console.log('  –    ' + L.id + ' (pytanie)'); continue; }
  let wins = 0, info = ''; const seeds = [11, 222, 3333, 44444, 555];
  for (const seed of seeds) {
    const { sim, capy } = KS.startLevel(L, seed); let spent = 0, hold = 0, won = 0, lost = 0; const left = SOL[L.id].map(a => Object.assign({ todo: a.num }, a));
    for (let t = 0; t < 7200 && !won && !lost; t++) {
      for (const a of left) if (t >= a.at) {
        const o = { allow: L.allow, soft: true, max: a.todo };
        if (a.wall) { for (let y = a.wall[1]; y <= a.wall[2]; y++) spent += sim.paint(a.wall[0], y, 0, a.id, o); a.wall = null; a.todo = 0; a.at = 1e9; }
        else if (a.row) { for (let x = a.row[0]; x <= a.row[1]; x++) spent += sim.paint(x, a.row[2], 0, a.id, o); a.row = null; a.at = 1e9; }
        else if (a.todo > 0) { const k = sim.paint(a.x, a.y, a.r, a.id, o); a.todo -= k; spent += k; }
      }
      sim.step(); if (capy) capy.step(sim); sim.events.length = 0;
      if (t % 5 === 0) {
        if (L.fail && L.fail.some(g => !KS.goalState(g, sim, capy).ok)) lost = t;
        hold = L.goals.every(g => KS.goalState(g, sim, capy).ok) ? hold + 5 : 0; if (hold >= L.hold) won = t;
      }
    }
    if (won && spent <= L.budget[2]) wins++;
    info += won ? ` ${(won / 60).toFixed(0)}s/${spent}px` : ` ${lost ? 'porażka' : 'brak'}[${L.goals.map(g => { const q = KS.goalState(g, sim, capy); return q.n || q.val; })}]${capy ? ` capy ${capy.x | 0},${capy.y | 0} ${capy.temp && capy.temp.toFixed(0)}` : ''} {${[...sim.counts()].map((c, i) => c && i ? sim.subs[i].id + ':' + c : '').filter(Boolean).join(' ')}}`;
  }
  /* bez żadnego ruchu nie wolno wygrać */
  const z = KS.startLevel(L, 9); let h = 0, idle = false;
  for (let t = 0; t < 5400 && !idle; t++) { z.sim.step(); if (z.capy) z.capy.step(z.sim); if (t % 5 === 0) { h = L.goals.every(g => KS.goalState(g, z.sim, z.capy).ok) && !(L.fail || []).some(g => !KS.goalState(g, z.sim, z.capy).ok) ? h + 5 : 0; idle = h >= L.hold; } }
  ok(wins >= 4 && !idle, `${L.id}: 3★ ${wins}/5${idle ? ' WYGRYWA SIĘ SAMO' : ''} |${info}`);
}
if (only) process.exit(bad ? 1 : 0);

#!/usr/bin/env node
/* Rysuje icon.svg z pikseli: kapibara na plaży pod warstwami piasku, wody i lawy. */
const fs = require('fs'), path = require('path'), N = 24, g = Array.from({ length: N }, () => Array(N).fill('#17332e'));
const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < N && y < N) g[y][x] = c; };
for (let x = 0; x < N; x++) { const s = 17 + Math.round(Math.sin(x / 3.2)); for (let y = s; y < N; y++) set(x, y, y < s + 3 ? ['#efcf7c', '#f5da92', '#e3bd62'][(x * 5 + y * 3) % 3] : y < 22 ? (x * 7 + y) % 9 ? '#3f9be8' : '#6bb6f2' : (x * 3 + y) % 5 ? '#ff4d2e' : '#ffb02e'); }
[[4, 2], [5, 5], [3, 8], [6, 9], [19, 3], [20, 7], [18, 1]].forEach(([x, y], i) => set(x, y, i % 2 ? '#ffd75e' : '#efcf7c'));
const C = ['.........e..e..', '........bbbbbb.', '...hhhhhbbkbbbb', '.hhhbbbbbbbbbsn', 'hhbbbbbbbbbbsss', 'hbbbbbbbbbbbsss', 'bbbbbbbbbbbbbs.', 'bbbbbbbbbbbbb..', '.bbbbbbbbbbbb..', '.ll.LL...ll.LL.', '.ll.LL...ll.LL.'], K = { h: '#d6a47a', b: '#b98258', s: '#a3714b', e: '#7a4f31', k: '#2b1a10', n: '#3b2414', l: '#7a4f31', L: '#8a5c3b' };
C.forEach((r, y) => [...r].forEach((c, x) => { if (K[c]) set(x + 4, y + 7, K[c]); }));
let o = ''; g.forEach((r, y) => { for (let x = 0; x < N;) { let w = 1; while (r[x + w] === r[x]) w++; o += `<path fill="${r[x]}" d="M${x} ${y}h${w}v1h-${w}z"/>`; x += w; } });
fs.writeFileSync(path.join(__dirname, '..', 'icon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" shape-rendering="crispEdges"><clipPath id="r"><path d="M4 0h16v1h2v1h1v2h1v16h-1v2h-1v1h-2v1H4v-1H2v-1H1v-2H0V4h1V2h1V1h2z"/></clipPath><g clip-path="url(#r)">${o}</g></svg>\n`);

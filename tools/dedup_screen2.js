// 全库筛选去重 v2：题干重叠系数 + 选项模糊匹配（Dice 二分片），更宽松地找同题
const fs = require('fs');
const D = 'C:/Users/dd/Doubao/chats/2026-12-26/new-chat/PMP刷题/app/src/main/assets/www/data';
const files = ['bank_p','bank_r1','bank_r2','bank_b','bank_en','bank_sg','bank_pp','bank_ts','bank_ol','bank_br'];
const zh = JSON.parse(fs.readFileSync(D + '/bank_zh.json', 'utf8'));
let all = [];
for (const f of files) {
  const arr = JSON.parse(fs.readFileSync(D + '/' + f + '.json', 'utf8'));
  for (const q of arr) all.push(Object.assign({ src: f.replace('bank_','') }, q));
}
const norm = s => (s || '').toString().toLowerCase().replace(/[\s\p{P}\p{S}]/gu, '');
const grams = (s, n) => { const t = norm(s), set = new Set(); for (let i = 0; i + n <= t.length; i++) set.add(t.substr(i, n)); return set; };
const dice = (a, b) => { if (!a.size || !b.size) return 0; let c = 0; for (const k of a) if (b.has(k)) c++; return 2 * c / (a.size + b.size); };
const overlap = (a, b) => { if (!a.size || !b.size) return 0; let c = 0; for (const k of a) if (b.has(k)) c++; return c / Math.min(a.size, b.size); };
const items = all.map(q => {
  const z = zh[q.id];
  const qq = z ? z.q : q.q, oo = z ? z.o : q.o;
  return { id: q.id, src: q.src, q: qq, o: oo, a: q.a, sq: grams(qq, 2), so: oo.map(o => grams(o, 2)) };
});
console.log('题目总数', items.length, '有中译', items.filter(x => zh[x.id]).length);
function optFuzzy(A, B) {
  if (!A.so.length || !B.so.length) return 0;
  let s = 0;
  for (const o of A.so) { let m = 0; for (const p of B.so) m = Math.max(m, dice(o, p)); s += m; }
  return s / A.so.length;
}
const idx = new Map();
items.forEach((it, i) => { for (const k of it.sq) { if (!idx.has(k)) idx.set(k, []); idx.get(k).push(i); } });
const pairs = [];
for (let i = 0; i < items.length; i++) {
  const shared = new Map();
  for (const k of items[i].sq) {
    const p = idx.get(k); if (!p || p.length > 500) continue;
    for (const j of p) if (j > i) shared.set(j, (shared.get(j) || 0) + 1);
  }
  for (const [j, c] of shared) {
    if (c < 6) continue;
    const sc = overlap(items[i].sq, items[j].sq);
    if (sc < 0.5) continue;
    const of = optFuzzy(items[i], items[j]);
    if (sc >= 0.62 || (sc >= 0.5 && of >= 0.55)) pairs.push({ a: items[i].id, b: items[j].id, sc: +sc.toFixed(3), of: +of.toFixed(3) });
  }
}
pairs.sort((x, y) => (y.sc + y.of) - (x.sc + x.of));
const map = new Map(items.map(x => [x.id, x]));
console.log('可疑对:', pairs.length, '\n');
pairs.forEach((p, k) => {
  const A = map.get(p.a), B = map.get(p.b);
  console.log(`${String(k + 1).padStart(2)}. [${A.id}·${A.src}] ~ [${B.id}·${B.src}]  stem=${p.sc} opt=${p.of}`);
  console.log('    A: ' + A.q.replace(/\n/g, ' ').slice(0, 100));
  console.log('    B: ' + B.q.replace(/\n/g, ' ').slice(0, 100));
  console.log('    A选项: ' + A.o.map((x, i2) => i2 + ')' + x.slice(0, 22)).join(' | ').slice(0, 150));
  console.log('    B选项: ' + B.o.map((x, i2) => i2 + ')' + x.slice(0, 22)).join(' | ').slice(0, 150));
});
fs.writeFileSync('C:/Users/dd/Doubao/chats/2026-12-26/new-chat/PMP刷题/tools/dup_report.json',
  JSON.stringify({ total: items.length, pairs }, null, 1), 'utf8');

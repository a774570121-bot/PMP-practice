// 中文 100 题（P/R1/R2/B）与英文系列逐一比对，输出最佳匹配，判断是否为同一道题
const fs = require('fs');
const D = 'C:/Users/dd/Doubao/chats/2026-12-26/new-chat/PMP刷题/app/src/main/assets/www/data';
const zh = JSON.parse(fs.readFileSync(D + '/bank_zh.json', 'utf8'));
const load = f => JSON.parse(fs.readFileSync(D + '/' + f + '.json', 'utf8'));
const cur = [].concat(load('bank_p'), load('bank_r1'), load('bank_r2'), load('bank_b'));
const en = [].concat(load('bank_en'), load('bank_sg'), load('bank_pp'), load('bank_ts'), load('bank_ol'), load('bank_br'));
const norm = s => (s || '').toString().toLowerCase().replace(/[\s\p{P}\p{S}]/gu, '');
const grams = (s, n) => { const t = norm(s), set = new Set(); for (let i = 0; i + n <= t.length; i++) set.add(t.substr(i, n)); return set; };
const dice = (a, b) => { if (!a.size || !b.size) return 0; let c = 0; for (const k of a) if (b.has(k)) c++; return 2 * c / (a.size + b.size); };
const mk = q => { const z = zh[q.id]; const qq = z ? z.q : q.q, oo = z ? z.o : q.o; return { id: q.id, q: qq, o: oo, sq: grams(qq, 2), so: oo.map(o => grams(o, 2)) }; };
const A = cur.map(mk), B = en.map(mk);
const optF = (a, b) => { let s = 0; for (const o of a.so) { let m = 0; for (const p of b.so) m = Math.max(m, dice(o, p)); s += m; } return s / a.so.length; };
const stemO = (a, b) => { let c = 0; for (const k of a.sq) if (b.sq.has(k)) c++; return c / Math.min(a.sq.size, b.sq.size); };
const res = [];
for (const a of A) {
  let best = null;
  for (const b of B) {
    const of = optF(a, b), sc = stemO(a, b);
    if (!best || (of + sc) > (best.of + best.sc)) best = { b, of, sc };
  }
  res.push({ a: a.id, b: best.b.id, of: +best.of.toFixed(2), sc: +best.sc.toFixed(2) });
}
res.sort((x, y) => (y.of + y.sc) - (x.of + x.sc));
const twins = res.filter(r => r.of >= 0.45 && r.sc >= 0.45);
const near = res.filter(r => !(r.of >= 0.45 && r.sc >= 0.45) && (r.of >= 0.4 || r.sc >= 0.5));
console.log('中文100题 × 英文系列：判定为同题 =', twins.length);
twins.forEach(r => console.log(`  ${r.a} = ${r.b}  opt=${r.of} stem=${r.sc}`));
console.log('\n边界情况（需人工判断）:', near.length);
near.forEach(r => console.log(`  ${r.a} ~ ${r.b}  opt=${r.of} stem=${r.sc}`));
fs.writeFileSync('C:/Users/dd/Doubao/chats/2026-12-26/new-chat/PMP刷题/tools/twin_pairs.json', JSON.stringify({ twins, near, all: res }, null, 1), 'utf8');

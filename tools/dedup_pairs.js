// 选项指纹全量配对：找出跨系列的同一道题（按选项相似度为主）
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
const items = all.map(q => {
  const z = zh[q.id];
  const qq = z ? z.q : q.q, oo = z ? z.o : q.o;
  return { id: q.id, src: q.src, q: qq, o: oo, a: q.a, sq: grams(qq, 2), so: oo.map(o => grams(o, 2)), elen: (z ? z.e : q.e || '').length };
});
function optFuzzy(A, B) {
  let s = 0;
  for (const o of A.so) { let m = 0; for (const p of B.so) m = Math.max(m, dice(o, p)); s += m; }
  return s / A.so.length;
}
function stemOverlap(A, B) { let c = 0; for (const k of A.sq) if (B.sq.has(k)) c++; return c / Math.min(A.sq.size, B.sq.size); }
const out = [];
for (let i = 0; i < items.length; i++) {
  for (let j = i + 1; j < items.length; j++) {
    if (items[i].src === items[j].src) continue;
    const of = optFuzzy(items[i], items[j]);
    if (of < 0.45) continue;
    const sc = stemOverlap(items[i], items[j]);
    if (sc < 0.45) continue;
    out.push({ a: items[i].id, b: items[j].id, opt: +of.toFixed(2), stem: +sc.toFixed(2), ea: items[i].elen, eb: items[j].elen });
  }
}
out.sort((x, y) => (y.opt + y.stem) - (x.opt + x.stem));
console.log('跨系列 选项指纹≥0.45 且 题干重叠≥0.45 的对数:', out.length);
out.forEach(p => console.log(`${p.a} ~ ${p.b}  opt=${p.opt} stem=${p.stem} 解析长度 ${p.ea}/${p.eb}`));
fs.writeFileSync('C:/Users/dd/Doubao/chats/2026-12-26/new-chat/PMP刷题/tools/dup_pairs.json', JSON.stringify(out, null, 1), 'utf8');

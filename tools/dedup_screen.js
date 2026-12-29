// 全库筛选去重：题干相似度 + 选项集合相似度，输出候选重复对
const fs = require('fs');
const D = 'C:/Users/dd/Doubao/chats/2026-12-26/new-chat/PMP刷题/app/src/main/assets/www/data';
const files = ['bank_p','bank_r1','bank_r2','bank_b','bank_en','bank_sg','bank_pp','bank_ts','bank_ol','bank_br'];
const zh = JSON.parse(fs.readFileSync(D + '/bank_zh.json', 'utf8'));
let all = [];
for (const f of files) {
  const arr = JSON.parse(fs.readFileSync(D + '/' + f + '.json', 'utf8'));
  for (const q of arr) all.push(Object.assign({ src: f.replace('bank_','') }, q));
}
const norm = s => (s || '').toString().toLowerCase()
  .replace(/[老师]某|某位/g, '')
  .replace(/[\s\p{P}\p{S}]/gu, '');
function sh(s) {
  const set = new Set();
  const t = norm(s);
  for (let i = 0; i + 2 <= t.length; i++) set.add(t.substr(i, 2));
  return set;
}
const jac = (a, b) => { if (!a.size || !b.size) return 0; let c = 0; for (const k of a) if (b.has(k)) c++; return c / (a.size + b.size - c); };
function optKey(o) { return o.map(x => norm(x).slice(0, 40)).sort(); }
function optSim(a, b) {
  const A = new Set(optKey(a)), B = new Set(optKey(b));
  let c = 0; for (const k of A) if (B.has(k)) c++;
  return c / Math.max(A.size, B.size);
}
const items = all.map(q => {
  const z = zh[q.id];
  return {
    id: q.id, src: q.src,
    q: z ? z.q : q.q,
    qEn: q.q,
    o: z ? z.o : q.o,
    sq: sh(z ? z.q : q.q)
  };
});
console.log('题目总数', items.length, '其中有中译', items.filter(x => zh[x.id]).length);

// 精确重复：题干规范化后完全一致
const byKey = new Map();
for (const it of items) {
  const k = norm(it.qEn).slice(0, 160) || norm(it.q);
  if (!byKey.has(k)) byKey.set(k, []);
  byKey.get(k).push(it);
}
const exact = [...byKey.values()].filter(g => g.length > 1);
console.log('题干完全相同的组:', exact.length);
exact.forEach(g => console.log('  ' + g.map(x => x.id).join(' = ')));

// 相似对（倒排，题干二元组）
const idx = new Map();
items.forEach((it, i) => { for (const k of it.sq) { if (!idx.has(k)) idx.set(k, []); idx.get(k).push(i); } });
const pairs = [];
for (let i = 0; i < items.length; i++) {
  const shared = new Map();
  for (const k of items[i].sq) {
    const p = idx.get(k); if (!p || p.length > 400) continue;
    for (const j of p) if (j > i) shared.set(j, (shared.get(j) || 0) + 1);
  }
  for (const [j, c] of shared) {
    if (c < 8) continue;
    const jq = jac(items[i].sq, items[j].sq);
    const jo = optSim(items[i].o, items[j].o);
    if (jq >= 0.55) pairs.push({ a: items[i].id, b: items[j].id, jq: +jq.toFixed(3), jo: +jo.toFixed(3) });
    else if (jq >= 0.40 && jo >= 0.6) pairs.push({ a: items[i].id, b: items[j].id, jq: +jq.toFixed(3), jo: +jo.toFixed(3) });
  }
}
pairs.sort((x, y) => (y.jq + y.jo) - (x.jq + x.jo));
console.log('候选相似对:', pairs.length);
const map = new Map(items.map(x => [x.id, x]));
pairs.slice(0, 60).forEach(p => {
  const A = map.get(p.a), B = map.get(p.b);
  console.log(`\n[${p.a} · ${A.src}] vs [${p.b} · ${B.src}]  stem=${p.jq} opt=${p.jo}`);
  console.log('  A: ' + A.q.replace(/\n/g, ' ').slice(0, 90));
  console.log('  B: ' + B.q.replace(/\n/g, ' ').slice(0, 90));
});
fs.writeFileSync('C:/Users/dd/Doubao/chats/2026-12-26/new-chat/PMP刷题/tools/dup_report.json',
  JSON.stringify({ total: items.length, exact: exact.map(g => g.map(x => x.id)), pairs }, null, 1), 'utf8');
console.log('\n已写 tools/dup_report.json');

// 去重执行：删除与中文 100 题重复的英文孪生题 + 2 道同题异源，前者把更完整的解析并入保留题
const fs = require('fs');
const D = 'C:/Users/dd/Doubao/chats/2026-12-26/new-chat/PMP刷题/app/src/main/assets/www/data';
const pairs = [
  ['R08','EN017'],['R09','EN020'],['P14','EN028'],['P13','EN026'],['P15','EN030'],
  ['R05','EN019'],['B01','EN021'],['P16','EN031'],['B05','EN025'],['P12','EN032'],
  ['P18','EN040'],['P08','EN008'],['P09','EN009'],['P20','EN034'],['P06','EN006'],
  ['P10','EN010'],['R03','EN014'],['R13','EN068'],['P07','EN007'],['R06','EN022'],
  ['B03','EN023'],['B04','EN024'],['P19','EN033'],['R04','EN015'],['P17','EN035'],
  ['R01','EN011'],['P02','EN001'],['P11','EN029'],['R10','EN012'],['R07','EN016'],
  ['P05','EN005']
];
const zh = JSON.parse(fs.readFileSync(D + '/bank_zh.json', 'utf8'));
const files = ['bank_p','bank_r1','bank_r2','bank_b','bank_en','bank_sg','bank_pp','bank_ts','bank_ol','bank_br'];
const banks = {};
for (const f of files) banks[f] = JSON.parse(fs.readFileSync(D + '/' + f + '.json', 'utf8'));
const findIn = id => { for (const f of files) { const q = banks[f].find(x => x.id === id); if (q) return { f, q }; } return null; };

const drop = new Set(['PP012', 'T2065']);   // 同题异源：保留 R21 / PP060
let merged = 0, skipped = [];
for (const [keep, del] of pairs) {
  const k = findIn(keep), d = findIn(del);
  if (!k || !d) { skipped.push(keep + '/' + del + ' 缺'); continue; }
  const ka = String(k.q.a), da = String(d.q.a);
  const ze = zh[del] ? zh[del].e : '';
  if (ka === da && ze && (!zh[keep] || ze.length > zh[keep].e.length)) {
    if (zh[keep]) zh[keep].e = ze; else zh[keep] = { q: k.q.q, o: k.q.o, e: ze };
    merged++;
  } else if (ka !== da) skipped.push(keep + '/' + del + ' 答案不同，仅删不并解析');
  drop.add(del);
}
// 执行删除
let removed = {};
for (const f of files) {
  const before = banks[f].length;
  banks[f] = banks[f].filter(q => !drop.has(q.id));
  removed[f] = before - banks[f].length;
  fs.writeFileSync(D + '/' + f + '.json', JSON.stringify(banks[f]), 'utf8');
}
for (const id of drop) delete zh[id];
fs.writeFileSync(D + '/bank_zh.json', JSON.stringify(zh), 'utf8');
const total = files.reduce((s, f) => s + banks[f].length, 0);
console.log('合并更完整解析:', merged, '道');
if (skipped.length) console.log('注意:', skipped.join(' | '));
console.log('各文件删除:', JSON.stringify(removed));
console.log('题库总量:', total, '| bank_zh:', Object.keys(zh).length);

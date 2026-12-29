const fs = require('fs'), path = require('path');
const DATA = process.argv[2];
const OUT = process.argv[3];
const files = ['bank_p','bank_r1','bank_r2','bank_b','bank_en','bank_sg','bank_pp','bank_ts','bank_ol','bank_br','bank_mx','bank_v1','bank_v2','bank_v3','bank_v4','bank_v5'];
let all = [];
for (const f of files) {
  const p = path.join(DATA, f + '.json');
  const arr = JSON.parse(fs.readFileSync(p, 'utf8'));
  all = all.concat(arr);
  console.log(f, arr.length);
}
const zh = JSON.parse(fs.readFileSync(path.join(DATA, 'bank_zh.json'), 'utf8'));
// 去重 id 保护
const seen = new Set(); const dup = [];
all = all.filter(q => { if (seen.has(q.id)) { dup.push(q.id); return false; } seen.add(q.id); return true; });
if (dup.length) console.log('重复id已剔除:', dup.join(','));
const js = 'window.BANK=' + JSON.stringify(all) + ';\nwindow.BANK_ZH=' + JSON.stringify(zh) + ';\n';
fs.writeFileSync(OUT, js, 'utf8');
console.log('BANK 合计', all.length, '| BANK_ZH', Object.keys(zh).length, '| bank.js', (fs.statSync(OUT).size/1024).toFixed(0) + ' KB');

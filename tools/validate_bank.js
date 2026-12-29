// 题库校验器：检查格式是否符合 App 要求
// 用法：node tools/validate_bank.js <json文件...>
const fs = require('fs');

const DOM_OK = ['P', 'R', 'B'];
let bad = 0, total = 0;
const seen = new Map();

for (const file of process.argv.slice(2)) {
  const items = JSON.parse(fs.readFileSync(file, 'utf8'));
  items.forEach((q, i) => {
    total++;
    const at = `${file.split(/[\\/]/).pop()} 第 ${i + 1} 条${q.id ? '（' + q.id + '）' : ''}`;
    const err = [];
    if (!q.id) err.push('缺 id');
    else if (seen.has(q.id)) err.push(`id 重复（与 ${seen.get(q.id)} 冲突）`);
    else seen.set(q.id, `${file.split(/[\\/]/).pop()}#${i + 1}`);
    if (!DOM_OK.includes(q.d)) err.push(`d 必须是 P/R/B，当前为 ${JSON.stringify(q.d)}`);
    if (!q.q || typeof q.q !== 'string') err.push('缺题干 q');
    if (!Array.isArray(q.o)) err.push('选项 o 必须是数组');
    else if (q.o.length < 4 || q.o.length > 5) err.push(`选项必须是 4 或 5 个，当前 ${q.o.length} 个`);
    else if (q.o.some(o => !o || typeof o !== 'string')) err.push('有空选项');
    const nOpt = Array.isArray(q.o) ? q.o.length : 0;
    if (Array.isArray(q.a)) {
      if (!q.a.length) err.push('多选答案数组为空');
      else if (q.a.some(x => typeof x !== 'number' || x < 0 || x >= nOpt)) err.push(`多选答案下标越界：${JSON.stringify(q.a)}`);
      else if (new Set(q.a).size !== q.a.length) err.push('多选答案有重复下标');
      else if (q.a.length < 2) err.push('多选答案只有 1 项，应写成数字');
    } else if (typeof q.a !== 'number' || q.a < 0 || q.a >= Math.max(nOpt, 4)) {
      err.push(`答案下标 a 必须是 0–${Math.max(nOpt, 4) - 1}，当前为 ${JSON.stringify(q.a)}`);
    }
    if (!q.e || typeof q.e !== 'string') err.push('缺解析 e');
    if (q.lang && q.lang !== 'en' && q.lang !== 'zh') err.push(`lang 只能省略或填 en/zh，当前为 ${JSON.stringify(q.lang)}`);

    if (err.length) { bad++; console.log('✗ ' + at + '：' + err.join('；')); }
  });
  console.log(`— ${file}：${items.length} 条`);
}

console.log(`\n合计 ${total} 条，问题 ${bad} 条`);
process.exit(bad ? 1 : 0);
